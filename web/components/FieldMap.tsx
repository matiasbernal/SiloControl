import { type Level, type SimState, status } from "@/lib/sim";

const COL: Record<Level, string> = { ok: "var(--ok)", warn: "var(--warn)", bad: "var(--bad)", stale: "var(--stale)" };

export default function FieldMap({ S, onPick }: { S: SimState; onPick: (id: string) => void }) {
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Mapa del campo con silobolsas">
      <defs>
        <pattern id="crop" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#cfe0c4" />
          <path d="M0 5h10" stroke="#b5cfa6" strokeWidth="3" />
        </pattern>
        <pattern id="crop2" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#e9dcae" />
          <path d="M5 0v10" stroke="#dccb8d" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#d8cfb4" />
      <rect x="10" y="10" width="380" height="250" fill="url(#crop)" rx="6" />
      <rect x="410" y="10" width="220" height="340" fill="url(#crop2)" rx="6" />
      <rect x="10" y="275" width="380" height="75" fill="url(#crop)" rx="6" />
      <path d="M0 267H400M400 0V360" stroke="#b9a77c" strokeWidth="10" />
      {/* Ondas de radio del gateway: cubre todas las bolsas. Tachadas si se cae. */}
      {[18, 32, 46].map((r) => (
        <path
          key={r}
          d={`M${110 - r * 0.7} ${268 - r * 0.7}A${r} ${r} 0 0 1 ${110 + r * 0.7} ${268 - r * 0.7}`}
          fill="none"
          stroke={S.gw ? "#1f4a33" : "#d7372b"}
          strokeWidth="2.5"
          strokeDasharray={S.gw ? undefined : "4 4"}
          opacity=".8"
        />
      ))}
      <rect x="40" y="285" width="60" height="40" fill="#f4f1ea" stroke="#6b5a3a" />
      <path d="M36 287l34-20 34 20" fill="#9c3d2b" />
      <path d="M110 330V270" stroke="#333" strokeWidth="3" />
      <circle cx="110" cy="268" r="6" fill={S.gw ? "#e0ac2b" : "#d7372b"} />
      <text x="120" y="290" fontSize="13" fontWeight="700" fill="#1d2a20">
        Red LoRa de la cooperativa {S.gw ? "(online)" : "(caída)"}
      </text>
      {S.bags.map((b) => {
        const st = status(S, b.id),
          sel = b.id === S.sel;
        return (
          <g key={b.id} style={{ cursor: "pointer" }} onClick={() => onPick(b.id)}>
            <rect x={b.x - 6} y={b.y - 24} width="112" height="44" fill="transparent" />
            {sel && (
              <rect x={b.x - 5} y={b.y - 5} width="110" height="24" rx="12" fill="none" stroke="#1d2a20" strokeWidth="2" />
            )}
            <rect x={b.x} y={b.y + 4} width="100" height="14" rx="7" fill="#0002" />
            <rect x={b.x} y={b.y} width="100" height="14" rx="7" fill="#f7f7f2" stroke={COL[st]} strokeWidth="3" />
            {[22, 50, 78].map((o) => (
              <circle key={o} cx={b.x + o} cy={b.y + 7} r="3" fill={b.link === "lora" ? "#1f4a33" : "#2a6fdb"} />
            ))}
            <circle cx={b.x + 108} cy={b.y - 8} r="6" fill={COL[st]} />
            <text x={b.x} y={b.y - 6} fontSize="13" fontWeight="700" fill="#1d2a20">
              {b.id} · {b.grano}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
