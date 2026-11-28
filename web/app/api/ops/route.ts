import { ensureSchema, insertBag, sql } from "@/lib/db";
import { GRAINS_SET, slotFor } from "@/lib/seed";

/**
 * Carga manual del celular: inspección, retiro o alta.
 * Idempotente por id: si el celular reintenta (cola offline), no se aplica dos veces.
 */
export async function POST(req: Request) {
  let op: Record<string, unknown>;
  try {
    op = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const id = String(op.id || "");
  const k = String(op.k || "");
  const t = Number(op.t);
  if (!id || !["insp", "retiro", "alta"].includes(k) || !Number.isFinite(t))
    return Response.json({ error: "Faltan datos" }, { status: 400 });

  await ensureSchema();
  const bag = String(k === "alta" ? op.bagId : op.bag);
  if (!/^B-\d{2,3}$/.test(bag)) return Response.json({ error: "Bolsa inválida" }, { status: 400 });

  let data: Record<string, unknown> = {};
  if (k === "insp")
    data = {
      estado: String(op.estado ?? "").slice(0, 60),
      hum: String(op.hum ?? "").slice(0, 10),
      notas: String(op.notas ?? "").slice(0, 200),
    };
  if (k === "retiro") {
    const tn = Number(op.tn);
    if (!(tn > 0)) return Response.json({ error: "Toneladas inválidas" }, { status: 400 });
    data = { tn };
  }
  if (k === "alta") {
    const grano = String(op.grano);
    const tn = Number(op.tn),
      hum = Number(op.hum);
    if (!GRAINS_SET.has(grano) || !(tn > 0) || !(hum > 0))
      return Response.json({ error: "Datos de la bolsa inválidos" }, { status: 400 });
    data = { grano, tn, hum };
  }

  // Registrar la operación primero: si ya estaba, no se vuelve a aplicar.
  const ins = await sql`INSERT INTO ops (id, kind, bag, t, data)
    VALUES (${id}, ${k}, ${bag}, ${new Date(t)}, ${JSON.stringify(data)})
    ON CONFLICT (id) DO NOTHING RETURNING id`;
  if (!ins.length) return Response.json({ ok: true, duplicada: true });

  if (k === "insp") await sql`UPDATE bags SET insp = ${new Date(t)} WHERE id = ${bag}`;
  if (k === "retiro") {
    const r = await sql`UPDATE bags SET tn = GREATEST(0, tn - ${data.tn as number}) WHERE id = ${bag} RETURNING tn, grano`;
    if (r.length)
      await sql`UPDATE ops SET data = ${JSON.stringify({ ...data, quedan: Number(r[0].tn), grano: r[0].grano })} WHERE id = ${id}`;
  }
  if (k === "alta") {
    const n = Number(bag.slice(2));
    await insertBag({
      id: bag,
      grano: data.grano as "Soja",
      tn: data.tn as number,
      hum: data.hum as number,
      emb: t,
      insp: t,
      link: "lora",
      ...slotFor(n),
    });
  }
  return Response.json({ ok: true });
}
