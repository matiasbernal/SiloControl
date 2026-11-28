import { useMemo } from "react";

/** QR simulado: patrón fijo derivado del ID de la bolsa (no es un QR legible). */
function qrSvg(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const N = 21;
  let s = "";
  const rnd = () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5;
    h >>>= 0;
    return h % 100;
  };
  const fin = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="7" height="7" fill="#000"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#000"/>`;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const inF = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inF && rnd() < 48) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#000"/>`;
    }
  return `<svg viewBox="-1 -1 23 23" role="img" aria-label="QR de ${id} (simulado)"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>${s}${fin(0, 0)}${fin(14, 0)}${fin(0, 14)}</svg>`;
}

export default function Qr({ id }: { id: string }) {
  const html = useMemo(() => qrSvg(id), [id]);
  return <span className="qr" style={{ display: "block", width: "100%" }} dangerouslySetInnerHTML={{ __html: html }} />;
}
