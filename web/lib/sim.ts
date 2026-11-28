// Motor de simulación de SiloControl. Portado del artefacto del equipo
// (docs/referencia/simulacion-artefacto.html) sin cambiar los números.
// TypeScript puro: no depende de React ni del DOM.

import { DAY, H, ago, fmt, nf, pad } from "./format";
import { type BagRecord, type Grain, type LinkType, DEFAULT_BAGS, DEFAULT_PRICES, T0, slotFor } from "./seed";

export { DEFAULT_PRICES, T0 };
export type { BagRecord, Grain, LinkType };

export type Level = "ok" | "stale" | "warn" | "bad";
export type Via = "lora" | "ble" | "phone";
export type LogSrc = Via | "nube" | "dup";
export type Screen = "home" | "scan" | "ficha" | "insp" | "retiro" | "alta";

export const GRAINS: Grain[] = ["Soja", "Maíz", "Trigo"];
export const LIM: Record<Grain, number> = { Soja: 13, Maíz: 14.5, Trigo: 14 };
export const RANK: Record<Level, number> = { ok: 0, stale: 1, warn: 2, bad: 3 };
export const LBL: Record<Level, string> = {
  ok: "Sin novedades",
  stale: "Sin datos",
  warn: "Atención",
  bad: "Urgente",
};
export const INSP_ESTADOS = [
  "Sin novedades",
  "Rotura o agujero",
  "Animales o pisadas",
  "Agua acumulada",
  "Parche realizado",
];


export interface Reading {
  id: string; // sensor@hora, clave de deduplicación en la nube
  node: string;
  bag: string;
  t: number;
  co2: number;
  temp: number;
  hr: number;
  bat: number;
  mov: boolean;
}

export interface SensorNode {
  id: string;
  base: number;
  co2: number;
  temp: number;
  hr: number;
  bat: number;
  mode: "ok" | "deterioro" | "rotura";
  det: number;
  mov: boolean;
  buf: Reading[];
}

export interface InspOp {
  id: string; // generado en el celular: un reintento offline no duplica
  k: "insp";
  bag: string;
  t: number;
  estado: string;
  hum: string;
  notas: string;
  photo: string | null;
}
export interface RetiroOp {
  id: string;
  k: "retiro";
  bag: string;
  t: number;
  tn: number;
}
export interface AltaOp {
  id: string;
  k: "alta";
  bagId?: string; // lo completa el motor al aplicarla
  t: number;
  grano: Grain;
  tn: number;
  hum: number;
  link: LinkType;
}
export type ManualOp = InspOp | RetiroOp | AltaOp;
export type PhoneItem = { k: "lect"; r: Reading } | ManualOp;

export interface Bag {
  id: string;
  grano: Grain;
  tn: number;
  hum: number;
  emb: number;
  x: number;
  y: number;
  link: LinkType;
  insp: number;
  photo: string | null;
  lastInsp?: InspOp;
  nodes: SensorNode[];
}

export interface Alert {
  bag: string;
  type: string;
  lvl: Level;
  msg: string;
}
export interface FeedItem {
  bag: string;
  lvl: Level;
  msg: string;
  t: number;
}
export interface Retiro {
  bag: string;
  grano: Grain;
  tn: number;
  quedan: number;
  t: number;
}
export interface LogItem {
  t: number;
  src: LogSrc;
  msg: string;
}
export interface Toast {
  id: number;
  msg: string;
  cls?: "bad";
}

type Counters = { lora: number; ble: number; phone: number; cloud: number; dup: number; buf: number };

export interface SimState {
  t: number;
  run: boolean;
  speed: number;
  gw: boolean;
  online: boolean;
  screen: Screen;
  sel: string;
  phone: PhoneItem[];
  cloud: Set<string>;
  byNode: Record<string, Reading[]>;
  active: Map<string, Alert>;
  feed: FeedItem[];
  log: LogItem[];
  cnt: Counters;
  prev: Counters;
  /** Diferencia de contadores desde el último render (para animar el diagrama). */
  delta: Counters;
  quiet: boolean;
  preSync: boolean;
  retiros: Retiro[];
  price: Record<Grain, number>;
  step: { lora: number; buf: number; sample: Reading | null };
  bags: Bag[];
  toasts: Toast[];
  toastSeq: number;
  /** Se llama con cada carga manual ya aplicada (para subirla a la base). */
  onOp?: (op: ManualOp) => void;
}

const zero = (): Counters => ({ lora: 0, ble: 0, phone: 0, cloud: 0, dup: 0, buf: 0 });

function mkBag(r: BagRecord): Bag {
  return {
    ...r,
    photo: null,
    nodes: [1, 2, 3].map((i) => {
      const base = 3000 + Math.random() * 2000;
      return {
        id: r.id + "-S" + i,
        base,
        co2: base,
        temp: 20,
        hr: 62,
        bat: 45 + Math.random() * 55,
        mode: "ok" as const,
        det: 0,
        mov: false,
        buf: [],
      };
    }),
  };
}

/** Crea el estado inicial: 8 bolsas, 96 h de historia ya simuladas. Llamar solo en el cliente. */
export function createSim(
  price: Record<Grain, number> = DEFAULT_PRICES,
  speed = 6,
  records: BagRecord[] = DEFAULT_BAGS,
): SimState {
  const S: SimState = {
    t: T0 - 96 * H,
    run: true,
    speed,
    gw: true,
    online: true,
    screen: "home",
    sel: "B-03",
    phone: [],
    cloud: new Set(),
    byNode: {},
    active: new Map(),
    feed: [],
    log: [],
    cnt: zero(),
    prev: zero(),
    delta: zero(),
    quiet: true,
    preSync: false,
    retiros: [],
    price: { ...price },
    step: { lora: 0, buf: 0, sample: null },
    bags: [],
    toasts: [],
    toastSeq: 0,
  };
  S.bags = records.map(mkBag);
  // B-03 arranca con deterioro en el sensor 2 (escenario de la demo).
  const b3 = S.bags.find((b) => b.id === "B-03");
  if (b3) {
    b3.nodes[1].mode = "deterioro";
    b3.nodes[1].det = 4;
  }
  for (let i = 0; i < 96; i++) {
    S.preSync = i < 24;
    hourStep(S, true);
  }
  S.preSync = false;
  S.t = T0;
  evalAlerts(S);
  S.quiet = false;
  log(
    S,
    "nube",
    `Sistema iniciado. ${S.bags.length} bolsas, ${S.bags.length * 3} sensores. Todas dentro de la red LoRa de la cooperativa. Bluetooth queda de respaldo si el gateway se cae.`,
  );
  S.prev = { ...S.cnt };
  return S;
}

export function hourStep(S: SimState, pre: boolean) {
  S.t += H;
  const hr = new Date(S.t).getHours();
  const amb = 21 + 7 * Math.sin(((hr - 9) / 24) * 2 * Math.PI);
  for (const b of S.bags) {
    for (const n of b.nodes) {
      let target = n.base,
        k = 0.25;
      if (n.mode === "deterioro") {
        n.det += 1;
        // Tope en ~30.000 ppm (rango de un NDIR de rango alto) para que la demo larga no se dispare.
        target = n.base + Math.min(n.det, 85) * 320;
      }
      if (n.mode === "rotura") {
        target = 470;
        k = 0.6;
      }
      n.co2 = Math.max(420, n.co2 + (target - n.co2) * k + (Math.random() - 0.5) * 260);
      n.temp += (amb * 0.35 + 19 * 0.65 + Math.min(n.det, 85) * 0.07 - n.temp) * 0.3;
      n.hr += ((n.mode === "rotura" ? 80 : 62 + Math.min(n.det, 85) * 0.12) - n.hr) * 0.3 + (Math.random() - 0.5);
      n.bat = Math.max(0, n.bat - 0.015);
      const r: Reading = {
        id: n.id + "@" + S.t,
        node: n.id,
        bag: b.id,
        t: S.t,
        co2: Math.round(n.co2),
        temp: +n.temp.toFixed(1),
        hr: Math.round(n.hr),
        bat: Math.round(n.bat),
        mov: n.mov,
      };
      n.mov = false;
      if (b.link === "lora" && S.gw) {
        if (n.buf.length) flushNode(S, n, "lora");
        send(S, r, "lora", pre);
        if (!pre) {
          S.step.lora++;
          S.step.sample = r;
          // Reenvío ocasional: la nube lo descarta por ID.
          if (Math.random() < 0.03) send(S, r, "lora", false);
        }
      } else if (pre && S.preSync) {
        send(S, r, "ble", true);
      } else {
        n.buf.push(r);
        if (n.buf.length > 3000) n.buf.shift();
        if (!pre) {
          S.step.buf++;
          S.cnt.buf++;
        }
      }
    }
  }
}

export function send(S: SimState, r: Reading, via: Via, quiet: boolean) {
  if (S.cloud.has(r.id)) {
    S.cnt.dup++;
    if (!quiet) log(S, "dup", `Lectura repetida de ${r.node} (${fmt(r.t)}): ya estaba en la nube, se descarta`);
    return false;
  }
  S.cloud.add(r.id);
  (S.byNode[r.node] ||= []).push(r);
  if (!quiet) {
    S.cnt[via]++;
    S.cnt.cloud++;
  }
  return true;
}

function flushNode(S: SimState, n: SensorNode, via: Via) {
  const items = n.buf.splice(0);
  let ok = 0;
  for (const r of items) if (send(S, r, via, true)) ok++;
  S.byNode[n.id]?.sort((a, b) => a.t - b.t);
  S.cnt[via] += ok;
  S.cnt.cloud += ok;
  if (items.length) log(S, via, `${n.id}: ${items.length} lecturas guardadas en el sensor llegaron a la nube`);
}

/** El celular se conecta por Bluetooth a la bolsa y descarga lo que guardaron los sensores. */
export function syncBle(S: SimState, bagId: string) {
  const b = S.bags.find((x) => x.id === bagId);
  if (!b) return;
  let tot = 0;
  for (const n of b.nodes) {
    const items = n.buf.splice(0);
    tot += items.length;
    for (const r of items) S.phone.push({ k: "lect", r });
  }
  S.cnt.ble += tot;
  log(S, "ble", `Celular conectado por Bluetooth a ${b.id}: descargó ${tot} lecturas`);
  toast(S, `${b.id}: ${tot} lecturas descargadas por Bluetooth`);
  if (S.online) flushPhone(S);
  else log(S, "phone", `Sin señal: ${S.phone.length} registros esperan en el celular`);
}

/** Sube la cola del celular a la nube (solo si hay señal). */
export function flushPhone(S: SimState) {
  if (!S.phone.length) return;
  const q = S.phone.splice(0);
  let lect = 0,
    ops = 0;
  const touched = new Set<string>();
  for (const it of q) {
    if (it.k === "lect") {
      if (send(S, it.r, "phone", true)) {
        lect++;
        touched.add(it.r.node);
      }
    } else {
      ops++;
      applyOp(S, it);
      S.onOp?.(it);
    }
  }
  touched.forEach((id) => S.byNode[id].sort((a, b) => a.t - b.t));
  S.cnt.phone += q.length;
  S.cnt.cloud += lect;
  log(S, "phone", `Celular con señal: subió ${lect} lecturas y ${ops} cargas manuales a la nube`);
  evalAlerts(S);
}

function applyOp(S: SimState, it: ManualOp) {
  if (it.k === "insp") {
    const b = S.bags.find((x) => x.id === it.bag);
    if (!b) return;
    b.insp = it.t;
    if (it.photo) b.photo = it.photo;
    b.lastInsp = it;
    S.feed.unshift({
      bag: b.id,
      lvl: it.estado === "Sin novedades" || it.estado === "Parche realizado" ? "ok" : "warn",
      msg: `Inspección: ${it.estado}${it.hum ? ` · humedad medida ${it.hum}%` : ""}${it.notas ? ` · ${it.notas}` : ""}`,
      t: it.t,
    });
    if (it.estado === "Parche realizado")
      b.nodes.forEach((n) => {
        n.mode = "ok";
        n.det = 0;
      });
  }
  if (it.k === "retiro") {
    const b = S.bags.find((x) => x.id === it.bag);
    if (!b) return;
    const tn = Math.min(b.tn, it.tn);
    b.tn = Math.round((b.tn - tn) * 10) / 10;
    S.retiros.unshift({ bag: b.id, grano: b.grano, tn, quedan: b.tn, t: it.t });
    S.feed.unshift({ bag: b.id, lvl: "ok", msg: `Retiro de ${nf(tn)} t. Quedan ${nf(b.tn)} t`, t: it.t });
  }
  if (it.k === "alta") {
    const n = S.bags.length + 1,
      id = it.bagId || "B-" + pad(n);
    it.bagId = id;
    if (S.bags.some((x) => x.id === id)) return;
    const nb = mkBag({ id, grano: it.grano, tn: it.tn, hum: it.hum, emb: it.t, insp: it.t, link: it.link, ...slotFor(n) });
    S.bags.push(nb);
    S.feed.unshift({ bag: id, lvl: "ok", msg: `Bolsa nueva dada de alta: ${it.grano}, ${it.tn} t, con 3 sensores`, t: it.t });
  }
}

/** Reglas de alerta. El umbral de rotura es más bajo que el de atención: cuando entra aire, el CO2 cae. */
export function evalAlerts(S: SimState) {
  const now = S.t,
    found = new Map<string, Alert>();
  for (const b of S.bags) {
    const add = (type: string, lvl: Level, msg: string) => {
      const k = b.id + "|" + type,
        ex = found.get(k);
      if (!ex || RANK[lvl] > RANK[ex.lvl]) found.set(k, { bag: b.id, type, lvl, msg });
    };
    let lastT = 0;
    b.nodes.forEach((n, i) => {
      const a = S.byNode[n.id] || [];
      if (!a.length) return;
      const L = a[a.length - 1];
      lastT = Math.max(lastT, L.t);
      const prev = a.slice(-8, -1),
        avg = prev.length ? prev.reduce((s, r) => s + r.co2, 0) / prev.length : L.co2;
      if (L.co2 < 1200 && (avg > 2000 || L.co2 < 800))
        add("rotura", "bad", `Posible rotura cerca del sensor ${i + 1}: el CO2 cayó a ${nf(L.co2)} ppm, entró aire`);
      else if (L.co2 > 12000) add("det", "bad", `Deterioro activo en sensor ${i + 1}: CO2 ${nf(L.co2)} ppm`);
      else if (L.co2 > 8000) add("det", "warn", `CO2 en aumento en sensor ${i + 1}: ${nf(L.co2)} ppm`);
      if (a.slice(-6).some((r) => r.mov)) add("mov", "warn", `Movimiento detectado en sensor ${i + 1}: posible animal o golpe`);
      if (L.bat < 20) add("bat", "warn", `Batería baja en sensor ${i + 1} (${L.bat}%)`);
    });
    if (now - lastT > 24 * H)
      add(
        "stale",
        "stale",
        `${lastT ? "Sin datos en la nube " + ago(lastT, now) : "Todavía sin datos en la nube"}${
          S.gw ? ": revisar los sensores" : ": gateway caído, pasar con el celular y descargar por Bluetooth"
        }`,
      );
    const d = (now - b.emb) / DAY;
    if (d > 180) add("dias", "warn", `${Math.round(d)} días embolsada: conviene priorizar su venta`);
    const di = (now - b.insp) / DAY;
    if (di > 21) add("insp", "warn", `Sin inspección visual hace ${Math.round(di)} días`);
    if (b.hum > LIM[b.grano]) add("hum", "warn", `Embolsada con ${b.hum}% de humedad (referencia ${LIM[b.grano]}%)`);
  }
  for (const [k, a] of found) {
    const o = S.active.get(k);
    if (!o || o.lvl !== a.lvl) {
      S.feed.unshift({ ...a, t: now });
      if (a.lvl === "bad" && !S.quiet) toast(S, `WhatsApp a Juan (simulado): ${a.bag}. ${a.msg}`, "bad");
    }
  }
  for (const [k, o] of S.active) {
    if (!found.has(k) && o.type !== "stale" && !S.quiet)
      S.feed.unshift({ bag: o.bag, lvl: "ok", msg: `Resuelto: ${o.msg.split(":")[0]}`, t: now });
  }
  S.active = found;
  if (S.feed.length > 40) S.feed.length = 40;
}

/* ---------- consultas ---------- */

export const bagAlerts = (S: SimState, id: string) =>
  [...S.active.values()].filter((a) => a.bag === id).sort((a, b) => RANK[b.lvl] - RANK[a.lvl]);
export const status = (S: SimState, id: string): Level => {
  const a = bagAlerts(S, id);
  return a.length ? a[0].lvl : "ok";
};
export const pend = (b: Bag) => b.nodes.reduce((s, n) => s + n.buf.length, 0);
export const phonePend = (S: SimState, id: string) =>
  S.phone.filter((p) => (p.k === "lect" ? p.r.bag === id : p.k !== "alta" && p.bag === id)).length;

/** Última lectura conocida de un sensor: en la nube o en la cola del celular. */
export function lastOf(S: SimState, n: SensorNode): Reading | null {
  const a = S.byNode[n.id] || [];
  let L = a[a.length - 1] || null;
  for (const p of S.phone) if (p.k === "lect" && p.r.node === n.id && (!L || p.r.t > L.t)) L = p.r;
  return L;
}

/* ---------- efectos ---------- */

export function log(S: SimState, src: LogSrc, msg: string) {
  S.log.unshift({ t: S.t, src, msg });
  if (S.log.length > 80) S.log.length = 80;
}

export function toast(S: SimState, msg: string, cls?: "bad") {
  S.toasts.push({ id: ++S.toastSeq, msg, cls });
}

/** Avanza la simulación `S.speed` horas (un segundo real). */
export function tick(S: SimState) {
  S.step = { lora: 0, buf: 0, sample: null };
  for (let i = 0; i < S.speed; i++) hourStep(S, false);
  const smp = S.step.sample;
  if (S.step.lora && smp)
    log(
      S,
      "lora",
      `${S.step.lora} lecturas: sensor → LoRa → gateway → nube. Ejemplo: ${JSON.stringify({
        sensor: smp.node,
        t: smp.t / 1000, // epoch en segundos, como lo manda el nodo
        co2: smp.co2,
        temp: smp.temp,
        hr: smp.hr,
        bat: smp.bat,
        mov: smp.mov,
      })}`,
    );
  if (S.step.buf) log(S, "ble", `${S.step.buf} lecturas quedaron guardadas en la memoria de los sensores (gateway caído)`);
  evalAlerts(S);
}

/** Calcula cuánto cambió cada contador desde el render anterior. Llamar una vez por render. */
export function commit(S: SimState) {
  const d = zero();
  (Object.keys(d) as (keyof Counters)[]).forEach((k) => (d[k] = S.cnt[k] - (S.prev[k] || 0)));
  S.delta = d;
  S.prev = { ...S.cnt };
}

/* ---------- operaciones del celular (offline-first) ---------- */

export type NewOp = Omit<InspOp, "id"> | Omit<RetiroOp, "id"> | Omit<AltaOp, "id">;

export function queueOp(S: SimState, newOp: NewOp) {
  const op = { ...newOp, id: crypto.randomUUID() } as ManualOp;
  S.phone.push(op);
  const name = op.k === "insp" ? "inspección" : op.k === "retiro" ? "retiro" : "alta";
  log(S, "phone", `Carga manual guardada en el celular (${name})`);
  if (S.online) flushPhone(S);
}

export function toggleNet(S: SimState) {
  S.online = !S.online;
  log(S, "phone", S.online ? "El celular recuperó la señal" : "El celular se quedó sin señal (lote sin cobertura)");
  if (S.online) flushPhone(S);
}

export function toggleGw(S: SimState) {
  S.gw = !S.gw;
  log(
    S,
    "lora",
    S.gw
      ? "Gateway reconectado: los sensores LoRa mandan lo que guardaron"
      : "Tormenta: el gateway se cayó. Los sensores LoRa guardan las lecturas en su memoria (hasta 3000 cada uno)",
  );
  if (S.gw) S.bags.filter((b) => b.link === "lora").forEach((b) => b.nodes.forEach((n) => flushNode(S, n, "lora")));
  evalAlerts(S);
}

export type DemoEvent = "rotura" | "det" | "mov" | "fix";

export function fireEvent(S: SimState, bagId: string, k: DemoEvent) {
  const b = S.bags.find((x) => x.id === bagId);
  if (!b) return;
  if (k === "rotura") {
    b.nodes.forEach((n) => {
      n.mode = "rotura";
      n.det = 0;
    });
    log(S, "nube", `EVENTO: se rompió ${b.id}. El aire entra y el CO2 empieza a caer.`);
  }
  if (k === "det") {
    b.nodes[1].mode = "deterioro";
    log(S, "nube", `EVENTO: el grano de ${b.id} empieza a respirar (humedad): el CO2 sube de a poco.`);
  }
  if (k === "mov") {
    b.nodes[Math.floor(Math.random() * 3)].mov = true;
    log(S, "nube", `EVENTO: un animal pisa ${b.id}. El acelerómetro lo registra en la próxima lectura.`);
  }
  if (k === "fix") {
    b.nodes.forEach((n) => {
      n.mode = "ok";
      n.det = 0;
    });
    log(S, "nube", `EVENTO: ${b.id} reparada. El CO2 vuelve a su nivel normal.`);
  }
  if (!S.gw && k !== "fix")
    toast(S, `Gateway caído: la nube se va a enterar de ${b.id} cuando vuelva o cuando alguien pase con el celular`);
  S.sel = b.id;
}
