"use client";

import { useEffect, useRef, useState } from "react";
import { H, nf } from "@/lib/format";
import type { SimState } from "@/lib/sim";

const CL = ["#1f4a33", "#e0ac2b", "#2a6fdb"];
const THRESHOLDS: [number, string][] = [
  [12000, "#d7372b"],
  [8000, "#d9961a"],
  [1200, "#7f8e96"],
];

export default function Co2Chart({ S }: { S: SimState }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 0, H: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const b = S.bags.find((x) => x.id === S.sel);
  const { W, H: Hh } = size;
  let content: React.ReactNode = null;

  if (W && b) {
    const t1 = S.t,
      t0 = t1 - 96 * H,
      p = { l: W < 520 ? 44 : 60, r: 12, t: 34, b: 28 }; // arriba queda una franja para la leyenda
    const series = b.nodes.map((n) => (S.byNode[n.id] || []).filter((r) => r.t >= t0));
    let ymax = 14000;
    series.forEach((s) => s.forEach((r) => (ymax = Math.max(ymax, r.co2))));
    // 12 % de aire arriba para que la línea no toque el borde; múltiplo de 4000 para que las 4 divisiones sean redondas.
    ymax = Math.ceil((ymax * 1.12) / 4000) * 4000;
    const X = (t: number) => p.l + ((t - t0) / (t1 - t0)) * (W - p.l - p.r);
    const Y = (v: number) => p.t + (1 - v / ymax) * (Hh - p.t - p.b);
    const grid = [0, 1, 2, 3, 4].map((i) => (ymax / 4) * i);

    content = (
      <>
        {grid.map((v) => (
          <g key={v}>
            <line x1={p.l} x2={W - p.r} y1={Y(v)} y2={Y(v)} stroke="currentColor" opacity=".1" />
            <text x={p.l - 6} y={Y(v) + 4} fontSize="12" textAnchor="end" fill="currentColor" opacity=".6">
              {W < 520 ? Math.round(v / 1000) + "k" : nf(v)}
            </text>
          </g>
        ))}
        {THRESHOLDS.map(([v, c]) => (
          <line key={v} x1={p.l} x2={W - p.r} y1={Y(v)} y2={Y(v)} stroke={c} strokeDasharray="5 5" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <text
            key={i}
            x={X(t0 + i * 24 * H)}
            y={Hh - 8}
            fontSize="12"
            textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}
            fill="currentColor"
            opacity=".6"
          >
            {i === 4 ? "ahora" : "-" + (4 - i) * 24 + " h"}
          </text>
        ))}
        {series.map((sr, i) => {
          const L = sr[sr.length - 1];
          return (
            <g key={i}>
              {sr.length > 1 && (
                <polyline
                  fill="none"
                  stroke={CL[i]}
                  strokeWidth="2.5"
                  points={sr.map((r) => X(r.t).toFixed(1) + "," + Y(r.co2).toFixed(1)).join(" ")}
                />
              )}
              {L && <circle cx={X(L.t)} cy={Y(L.co2)} r="4" fill={CL[i]} />}
            </g>
          );
        })}
        {b.nodes.map((n, i) => (
          <g key={n.id}>
            <rect x={p.l + i * 58} y={6} width="10" height="10" fill={CL[i]} />
            <text x={p.l + 14 + i * 58} y={15} fontSize="12" fill="currentColor">
              S{i + 1}
            </text>
          </g>
        ))}
        {series.every((x) => !x.length) && (
          <text x={W / 2} y={Hh / 2} textAnchor="middle" fontSize="14" fill="currentColor" opacity=".7">
            <tspan x={W / 2}>Sin datos en la nube en las últimas 96 h:</tspan>
            <tspan x={W / 2} dy="18">hay que descargarlos con el celular</tspan>
          </text>
        )}
      </>
    );
  }

  return (
    <div className="fig" ref={box}>
      <svg role="img" aria-label={`CO2 de la bolsa ${S.sel} en las últimas 96 horas`}>
        {content}
      </svg>
    </div>
  );
}
