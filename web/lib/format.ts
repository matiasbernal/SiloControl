export const H = 3600e3;
export const DAY = 24 * H;

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

export const pad = (n: number) => String(n).padStart(2, "0");

/** "sáb 28/11 08:00" */
export const fmt = (t: number) => {
  const d = new Date(t);
  return `${DIAS[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:00`;
};

/** "28/11/2026" */
export const fmtD = (t: number) => {
  const d = new Date(t);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** Número redondeado con separador de miles es-AR. */
export const nf = (n: number) => Math.round(n).toLocaleString("es-AR");

/** "hace N h" relativo a la hora simulada `now`. */
export const ago = (t: number, now: number) => {
  if (!t) return "nunca";
  const h = Math.round((now - t) / H);
  return h < 1 ? "recién" : h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
};
