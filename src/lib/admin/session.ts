import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

/**
 * Sessione dell'admin: un cookie firmato con SESSION_SECRET che scade dopo 12 ore.
 * Password e segreto stanno solo nelle variabili d'ambiente di Vercel.
 * Se cambi ADMIN_PASSWORD, tutte le sessioni aperte decadono.
 */
export const SESSION_COOKIE = "mb_admin";
export const SESSION_HOURS = 12;

export function isAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_PASSWORD.length >= 10 &&
      process.env.SESSION_SECRET &&
      process.env.SESSION_SECRET.length >= 32,
  );
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** Confronto a tempo costante, così la risposta non dice quanti caratteri sono giusti. */
export function checkPassword(input: string): boolean {
  if (!isAdminConfigured()) return false;
  return timingSafeEqual(sha256(input), sha256(process.env.ADMIN_PASSWORD!));
}

function sign(payload: string): string {
  const key = `${process.env.SESSION_SECRET}|${sha256(process.env.ADMIN_PASSWORD!).toString("hex")}`;
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createSessionValue(now = Date.now()): string {
  const payload = `v1.${now + SESSION_HOURS * 3600_000}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionValue(value: string | undefined, now = Date.now()): boolean {
  if (!value || !isAdminConfigured()) return false;
  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  if (!Number.isFinite(expires) || expires < now) return false;
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`));
  const given = Buffer.from(parts[2]);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function isLoggedIn(): Promise<boolean> {
  return verifySessionValue((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Da chiamare in ogni pagina e azione dell'admin.
 * connection(): le pagine admin si generano solo alla richiesta, mai in anticipo.
 */
export async function requireAdmin(): Promise<void> {
  await connection();
  if (!(await isLoggedIn())) redirect("/admin/login");
}

export async function startSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, createSessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
}
