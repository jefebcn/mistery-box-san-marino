import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionValue } from "@/lib/admin/session";
import { adminRpc } from "@/lib/admin/api";
import type { Subscriber } from "@/lib/admin/types";

function cell(value: string): string {
  // evita che Excel interpreti la cella come formula
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  if (!verifySessionValue(request.cookies.get(SESSION_COOKIE)?.value)) {
    return new Response("Non autorizzato", { status: 401 });
  }
  let list: Subscriber[];
  try {
    list = await adminRpc<Subscriber[]>("admin_list_subscribers");
  } catch {
    return new Response("Errore", { status: 500 });
  }
  const rows = [["email", "iscritto_il", "da_dove"], ...list.map((s) => [s.email, s.createdAt, s.source])];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="iscritti-mistery-box-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
