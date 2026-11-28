import { loadState } from "@/lib/db";

/** Estado del productor: bolsas, precios, retiros e inspecciones. */
export async function GET() {
  try {
    return Response.json(await loadState());
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
