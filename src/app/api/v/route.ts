import { createHmac } from "node:crypto";
import { db, isDbConfigured } from "@/lib/supabase";
import { deviceOf, isBot, sourceOf } from "@/lib/traffic/classify";

/**
 * Contatore visite: riceve il segnale del browser e lo salva senza dati personali.
 * Il visitatore è un'impronta di IP + browser che cambia ogni giorno (HMAC con un segreto
 * del server): l'IP non si salva e non si può seguire nessuno da un giorno all'altro.
 */
export async function POST(req: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const token = process.env.ADMIN_API_TOKEN;
  if (!token || !isDbConfigured()) return done;

  // solo dal nostro sito
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== host) return done;

  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done;

  let body: { p?: unknown; r?: unknown; u?: unknown; f?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return done;
  }
  const path = typeof body.p === "string" ? body.p.split("?")[0].slice(0, 200) : "";
  if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return done;

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
  const visitor = createHmac("sha256", `${token}:visite`).update(`${day}|${ip}|${ua}`).digest("hex").slice(0, 32);

  const { error } = await db().rpc("track_view", {
    p_token: token,
    p_view: {
      path,
      visitor,
      device: deviceOf(ua),
      country: req.headers.get("x-vercel-ip-country") ?? "",
      source: sourceOf({
        utm: typeof body.u === "string" ? body.u.slice(0, 40) : "",
        ua,
        referrer: typeof body.r === "string" ? body.r.slice(0, 300) : "",
        ownHost: host,
        first: body.f === true,
      }),
    },
  });
  if (error) console.error("track_view", error.message);
  return done;
}
