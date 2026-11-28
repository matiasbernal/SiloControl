// Acceso a la base (Neon Postgres). Solo se importa desde las rutas de /api.
import { neon } from "@neondatabase/serverless";
import { type BagRecord, DEFAULT_BAGS, DEFAULT_PRICES, type Grain } from "./seed";

export const sql = neon(process.env.DATABASE_URL!);

// Una sola vez por instancia: dos CREATE TABLE simultáneos pueden chocar en Postgres.
let schemaReady: Promise<void> | null = null;
export function ensureSchema() {
  schemaReady ??= createSchema().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

async function createSchema() {
  await sql`CREATE TABLE IF NOT EXISTS bags (
    id text PRIMARY KEY,
    grano text NOT NULL,
    tn numeric NOT NULL,
    hum numeric NOT NULL,
    emb timestamptz NOT NULL,
    insp timestamptz NOT NULL,
    x int NOT NULL,
    y int NOT NULL,
    link text NOT NULL DEFAULT 'lora',
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  // Cargas manuales del celular. El id lo genera el celular: un reintento offline no duplica.
  await sql`CREATE TABLE IF NOT EXISTS ops (
    id text PRIMARY KEY,
    kind text NOT NULL,
    bag text NOT NULL,
    t timestamptz NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS prices (grano text PRIMARY KEY, usd numeric NOT NULL)`;
}

/** Borra todo y vuelve a cargar las 8 bolsas de la demo. */
export async function reseed() {
  await ensureSchema();
  await sql`DELETE FROM ops`;
  await sql`DELETE FROM bags`;
  await sql`DELETE FROM prices`;
  for (const b of DEFAULT_BAGS) await insertBag(b);
  for (const [g, usd] of Object.entries(DEFAULT_PRICES)) await sql`INSERT INTO prices VALUES (${g}, ${usd})`;
}

export async function insertBag(b: BagRecord) {
  await sql`INSERT INTO bags (id, grano, tn, hum, emb, insp, x, y, link)
    VALUES (${b.id}, ${b.grano}, ${b.tn}, ${b.hum}, ${new Date(b.emb)}, ${new Date(b.insp)}, ${b.x}, ${b.y}, ${b.link})
    ON CONFLICT (id) DO NOTHING`;
}

type Row = Record<string, unknown>;
const ms = (v: unknown) => new Date(v as string).getTime();

export async function loadState() {
  await ensureSchema();
  let bags = await sql`SELECT * FROM bags ORDER BY id`;
  if (!bags.length) {
    await reseed();
    bags = await sql`SELECT * FROM bags ORDER BY id`;
  }
  const prices = await sql`SELECT * FROM prices`;
  const retiros = await sql`SELECT bag, t, data FROM ops WHERE kind = 'retiro' ORDER BY t DESC, created_at DESC LIMIT 50`;
  const insps = await sql`SELECT bag, t, data FROM ops WHERE kind = 'insp' ORDER BY t DESC LIMIT 50`;
  return {
    bags: bags.map(
      (r: Row): BagRecord => ({
        id: r.id as string,
        grano: r.grano as Grain,
        tn: Number(r.tn),
        hum: Number(r.hum),
        emb: ms(r.emb),
        insp: ms(r.insp),
        x: Number(r.x),
        y: Number(r.y),
        link: (r.link as "lora") ?? "lora",
      }),
    ),
    prices: Object.fromEntries(prices.map((p: Row) => [p.grano, Number(p.usd)])) as Record<Grain, number>,
    retiros: retiros.map((r: Row) => ({ bag: r.bag, t: ms(r.t), ...(r.data as object) })),
    inspecciones: insps.map((r: Row) => ({ bag: r.bag, t: ms(r.t), ...(r.data as object) })),
  };
}
