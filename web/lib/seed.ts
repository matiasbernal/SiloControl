// Datos iniciales de las bolsas. Los usa el motor (modo demo sin base) y el
// endpoint /api/reset para cargar la base. Sin dependencias de React ni del DOM.

import { DAY } from "./format";

export type Grain = "Soja" | "Maíz" | "Trigo";
export type LinkType = "lora" | "ble";

/** Lo que se guarda de cada bolsa en la base. Fechas en ms. */
export interface BagRecord {
  id: string;
  grano: Grain;
  tn: number;
  hum: number;
  emb: number;
  insp: number;
  x: number;
  y: number;
  link: LinkType;
}

export const GRAINS_SET = new Set<string>(["Soja", "Maíz", "Trigo"]);

export const DEFAULT_PRICES: Record<Grain, number> = { Soja: 300, Maíz: 180, Trigo: 200 };

/** Hora "actual" de la simulación: sábado 28/11/2026 08:00. */
export const T0 = new Date(2026, 10, 28, 8, 0).getTime();

const b = (
  id: string,
  grano: Grain,
  tn: number,
  hum: number,
  dias: number,
  x: number,
  y: number,
  insp: number,
): BagRecord => ({ id, grano, tn, hum, emb: T0 - dias * DAY, insp: T0 - insp * DAY, x, y, link: "lora" });

export const DEFAULT_BAGS: BagRecord[] = [
  b("B-01", "Soja", 210, 12.8, 95, 140, 70, 6),
  b("B-02", "Soja", 195, 13.1, 92, 140, 118, 6),
  b("B-03", "Maíz", 240, 14.6, 60, 290, 86, 9),
  b("B-04", "Maíz", 230, 13.9, 58, 290, 134, 9),
  b("B-05", "Trigo", 180, 13.5, 150, 210, 210, 25),
  b("B-06", "Soja", 205, 12.9, 40, 500, 60, 4),
  b("B-07", "Maíz", 220, 14.0, 190, 500, 170, 12),
  b("B-08", "Trigo", 160, 13.2, 20, 500, 280, 3),
];

/** Posición en el mapa para una bolsa nueva (n = número de bolsa). */
export const slotFor = (n: number) => ({ x: 180 + ((n * 37) % 100), y: 315 + ((n * 7) % 25) });
