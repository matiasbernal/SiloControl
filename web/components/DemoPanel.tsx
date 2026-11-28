"use client";

import { fmt, nf } from "@/lib/format";
import { type DemoEvent, type SimState, fireEvent, pend, toggleGw, toggleNet } from "@/lib/sim";

type Props = { S: SimState; act: () => void; onReset: () => void };

/** Pausa, velocidad y reinicio. Se usa en el encabezado (escritorio) y en el panel de demo (celular). */
export function SimControls({ S, act, onReset, light }: Props & { light?: boolean }) {
  return (
    <div className={`ctl ${light ? "light" : ""}`}>
      <span className="clock">{fmt(S.t)}</span>
      <button
        aria-label="Pausar o reanudar"
        onClick={() => {
          S.run = !S.run;
          act();
        }}
      >
        {S.run ? "Pausar" : "Reanudar"}
      </button>
      <select
        aria-label="Velocidad"
        value={S.speed}
        onChange={(e) => {
          S.speed = +e.target.value;
          act();
        }}
      >
        <option value={1}>1 hora por segundo</option>
        <option value={6}>6 horas por segundo</option>
        <option value={24}>1 día por segundo</option>
      </select>
      <button onClick={onReset}>Reiniciar</button>
    </div>
  );
}

const EVENTS: { k: DemoEvent; label: string; cls?: string }[] = [
  { k: "rotura", label: "Romper la bolsa", cls: "dang" },
  { k: "det", label: "Iniciar deterioro del grano" },
  { k: "mov", label: "Animal sobre la bolsa" },
  { k: "fix", label: "Reparar y normalizar" },
];

export default function DemoPanel({ S, act, onReset }: Props) {
  const d = S.delta;
  const lp = S.bags.filter((b) => b.link === "lora").reduce((s, b) => s + pend(b), 0);
  const bp = S.bags.filter((b) => b.link === "ble").reduce((s, b) => s + pend(b), 0);

  return (
    <div className="dash">
      <div className="card demo">
        <h3>
          <span className="badge">Panel de demo</span>Motor de eventos: provocá situaciones reales
        </h3>
        <p className="note" style={{ marginTop: 0 }}>
          No es parte de la app del productor: sirve para simular lo que pasa en el campo durante la presentación.
        </p>
        <div className="only-mobile" style={{ marginBottom: 12 }}>
          <SimControls S={S} act={act} onReset={onReset} light />
        </div>
        <div className="ev">
          <label>
            Bolsa
            <select
              value={S.sel}
              onChange={(e) => {
                S.sel = e.target.value;
                act();
              }}
            >
              {S.bags.map((b) => (
                <option key={b.id}>{b.id}</option>
              ))}
            </select>
          </label>
          {EVENTS.map((ev) => (
            <button
              key={ev.k}
              className={ev.cls}
              onClick={() => {
                fireEvent(S, S.sel, ev.k);
                act();
              }}
            >
              {ev.label}
            </button>
          ))}
          <button
            onClick={() => {
              toggleGw(S);
              act();
            }}
          >
            {S.gw ? "Cortar gateway" : "Reconectar gateway"}
          </button>
          <button
            onClick={() => {
              toggleNet(S);
              act();
            }}
          >
            {S.online ? "Quitar señal al celular" : "Devolver señal al celular"}
          </button>
        </div>
      </div>

      <div className="card demo">
        <h3>Cómo viaja cada dato</h3>
        <div className="flow">
          <div className="nd">
            <b>Sensores LoRa</b>
            {lp ? `${nf(lp)} lecturas guardadas` : "enviando cada hora"}
          </div>
          <div className={`ar ${S.gw ? (d.lora > 0 ? "on" : "") : "cut"}`}>
            LoRa, km de alcance
            <br />
            {nf(S.cnt.lora)}
          </div>
          <div className={`nd ${S.gw ? "" : "down"}`}>
            <b>Gateway en el casco</b>
            {S.gw ? "online (Starlink o 4G)" : "sin conexión"}
          </div>
          <div className={`ar ${S.gw && d.lora > 0 ? "on" : ""}`}>Internet</div>
          <div className="nd">
            <b>Nube</b>
            {nf(S.cloud.size)} lecturas · {S.cnt.dup} duplicadas descartadas
          </div>
          <div className={`ar ${d.cloud > 0 ? "on" : ""}`}>reglas de alerta</div>
          <div className="nd">
            <b>Tablero + WhatsApp</b>
            {S.active.size} alertas activas
          </div>
          <div className="nd">
            <b>Sensores Bluetooth</b>
            {nf(bp)} lecturas guardadas
          </div>
          <div className={`ar ${d.ble > 0 ? "on" : ""}`}>
            Bluetooth, al pasar cerca
            <br />
            {nf(S.cnt.ble)}
          </div>
          <div className={`nd ${S.online ? "" : "down"}`}>
            <b>Celular offline-first</b>
            {S.phone.length} en cola · {S.online ? "con señal" : "sin señal"}
          </div>
          <div className={`ar ${S.online ? (d.phone > 0 ? "on" : "") : "cut"}`}>
            cuando hay señal
            <br />
            {nf(S.cnt.phone)}
          </div>
          <div className="nd">
            <b>Nube</b>misma base, sin duplicados
          </div>
          <div className="ar sp" />
          <div className="nd sp" />
        </div>
        <p className="note">
          El QR nunca cambia: solo tiene el link fijo de la bolsa. Los datos viven en la nube. Cada lectura tiene un ID
          único (sensor + hora), así que si llega dos veces se descarta.
        </p>
      </div>

      <div className="card demo">
        <h3>Registro del sistema</h3>
        <div className="log">
          {S.log.map((l, i) => (
            <div key={i} className={l.src}>
              [{fmt(l.t)}] {l.msg}
            </div>
          ))}
        </div>
      </div>
      <p className="note">Campo, productor, bolsas y lecturas son datos de ejemplo generados por la simulación.</p>
    </div>
  );
}
