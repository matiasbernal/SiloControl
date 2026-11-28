// Cliente de la API. Si no hay API (por ejemplo, la demo estática de GitHub Pages),
// todo sigue funcionando en modo simulación.
import type { BagRecord, Grain, ManualOp } from "./sim";

export interface RemoteState {
  bags: BagRecord[];
  prices: Record<Grain, number>;
  retiros: { bag: string; t: number; tn: number; quedan: number; grano: Grain }[];
  inspecciones: { bag: string; t: number; estado: string; hum: string; notas: string }[];
}

export async function loadRemote(): Promise<RemoteState | null> {
  try {
    const r = await fetch("/api/bolsas", { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j.bags) ? j : null;
  } catch {
    return null;
  }
}

/* ---------- cola offline persistente ---------- */
// Cada carga manual entra a esta cola (guardada en el celular) y sale cuando la API la confirma.
// Sobrevive a recargar la página o cerrar el navegador.

const KEY = "silocontrol.outbox";

const read = (): ManualOp[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};
const write = (q: ManualOp[]) => localStorage.setItem(KEY, JSON.stringify(q));

export const outboxSize = () => read().length;

export function enqueue(op: ManualOp) {
  // La foto es un blob local: no viaja a la base en el MVP.
  const clean = { ...op, ...(op.k === "insp" ? { photo: null } : {}) } as ManualOp;
  write([...read().filter((o) => o.id !== op.id), clean]);
  void flushOutbox();
}

let flushing = false;
export async function flushOutbox(): Promise<number> {
  if (flushing || typeof navigator !== "undefined" && !navigator.onLine) return read().length;
  flushing = true;
  try {
    for (const op of read()) {
      const r = await fetch("/api/ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(op),
      }).catch(() => null);
      // 4xx: dato inválido, no tiene sentido reintentarlo. Red caída o 5xx: queda en cola.
      if (!r || r.status >= 500) break;
      write(read().filter((o) => o.id !== op.id));
    }
  } finally {
    flushing = false;
  }
  return read().length;
}

let priceTimer: ReturnType<typeof setTimeout> | undefined;
export function savePrices(p: Record<Grain, number>) {
  clearTimeout(priceTimer);
  priceTimer = setTimeout(() => {
    fetch("/api/precios", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    }).catch(() => {});
  }, 600);
}

export async function resetRemote() {
  localStorage.removeItem(KEY);
  await fetch("/api/reset", { method: "POST" }).catch(() => null);
}
