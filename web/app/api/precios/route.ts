import { ensureSchema, sql } from "@/lib/db";
import { GRAINS_SET } from "@/lib/seed";

/** Guarda los precios de referencia (USD/t) por grano. */
export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "JSON inválido" }, { status: 400 });
  await ensureSchema();
  for (const [g, v] of Object.entries(body)) {
    const usd = Number(v);
    if (!GRAINS_SET.has(g) || !(usd >= 0)) continue;
    await sql`INSERT INTO prices VALUES (${g}, ${usd}) ON CONFLICT (grano) DO UPDATE SET usd = EXCLUDED.usd`;
  }
  return Response.json({ ok: true });
}
