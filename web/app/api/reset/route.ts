import { reseed } from "@/lib/db";

/** Vuelve la base al estado inicial de la demo (8 bolsas, sin cargas). Lo usa "Reiniciar". */
export async function POST() {
  try {
    await reseed();
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
