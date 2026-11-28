"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { DAY, ago, fmtD, nf, pad } from "@/lib/format";
import {
  GRAINS,
  INSP_ESTADOS,
  LBL,
  type Grain,
  type LinkType,
  type Screen,
  type SimState,
  bagAlerts,
  lastOf,
  log,
  pend,
  phonePend,
  queueOp,
  status,
  syncBle,
  toast,
  toggleNet,
} from "@/lib/sim";
import Qr from "./Qr";

type Props = { S: SimState; act: () => void };

export default function PhoneApp({ S, act }: Props) {
  const scr = useRef<HTMLDivElement>(null);
  const [connecting, setConnecting] = useState(false);

  // Al cambiar de pantalla o de bolsa, volver arriba.
  useEffect(() => {
    scr.current?.scrollTo({ top: 0 });
    // En un celular real la app ocupa toda la página: se scrollea la ventana.
    if (window.matchMedia("(max-width: 760px)").matches) window.scrollTo({ top: 0 });
  }, [S.screen, S.sel]);

  const go = (screen: Screen, sel?: string) => {
    if (sel) S.sel = sel;
    S.screen = screen;
    act();
  };

  const b = S.bags.find((x) => x.id === S.sel);
  const q = S.phone.length;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget.dataset.form;
    if (form === "insp" && b) {
      const file = fd.get("foto");
      let photo: string | null = null;
      try {
        if (file instanceof File && file.size) photo = URL.createObjectURL(file);
      } catch {}
      toast(S, S.online ? "Inspección guardada y subida" : "Inspección guardada en el celular, se sube al volver la señal");
      queueOp(S, {
        k: "insp",
        bag: b.id,
        t: S.t,
        estado: String(fd.get("estado")),
        hum: String(fd.get("hum") || ""),
        notas: String(fd.get("notas") || "").slice(0, 200),
        photo,
      });
      S.screen = "ficha";
    }
    if (form === "retiro" && b) {
      const tn = Math.max(0, +(fd.get("tn") || 0));
      if (!tn) return;
      toast(S, S.online ? "Retiro registrado: stock actualizado" : "Retiro guardado offline, se envía al volver la señal");
      queueOp(S, { k: "retiro", bag: b.id, t: S.t, tn });
      S.screen = "ficha";
    }
    if (form === "alta") {
      toast(S, S.online ? "Bolsa creada con su QR" : "Bolsa guardada offline");
      queueOp(S, {
        k: "alta",
        t: S.t,
        grano: String(fd.get("grano")) as Grain,
        tn: Math.max(1, +(fd.get("tn") || 1)),
        hum: +(fd.get("hum") || 13) || 13,
        link: String(fd.get("link")) as LinkType,
      });
      S.screen = "home";
    }
    act();
  };

  let body: React.ReactNode = null;

  if (S.screen === "home") {
    const altas = S.phone.filter((p) => p.k === "alta");
    body = (
      <>
        <h2>Mis silobolsas</h2>
        <div className="sub">Juan Pérez · Campo La Esperanza · socio de la cooperativa</div>
        <button className="pri big" onClick={() => go("scan")}>
          Escanear QR de una bolsa
        </button>
        {S.bags.map((x) => {
          const st = status(S, x.id);
          const p = pend(x);
          return (
            <button key={x.id} className="item" onClick={() => go("ficha", x.id)}>
              <i className={`dot ${st}`} />
              <span style={{ flex: 1 }}>
                <b>
                  {x.id} · {x.grano}
                </b>
                <span className="sub">
                  {nf(x.tn)} t · {S.gw ? "LoRa en vivo" : "gateway caído"}
                  {p ? ` · ${p} lecturas en el sensor` : ""}
                </span>
              </span>
              <span className={`chip ${st}`}>{LBL[st]}</span>
            </button>
          );
        })}
        {altas.map((p, i) =>
          p.k === "alta" ? (
            <div key={i} className="item">
              <i className="dot stale" />
              <span>
                <b>Nueva · {p.grano}</b>
                <span className="sub">{p.tn} t · pendiente de subir</span>
              </span>
            </div>
          ) : null,
        )}
        <button className="big" onClick={() => go("alta")}>
          + Dar de alta una bolsa
        </button>
      </>
    );
  } else if (S.screen === "scan") {
    body = (
      <>
        <button className="back" onClick={() => go("home")}>
          ← Volver
        </button>
        <h2>Escanear QR</h2>
        <div className="view" />
        <div className="sub" style={{ marginBottom: 8 }}>
          Simulación: tocá el QR de la bolsa que tenés enfrente.
        </div>
        <div className="qrs">
          {S.bags.map((x) => (
            <button
              key={x.id}
              onClick={() => {
                toast(S, `QR leído: abre silocontrol.app/b/${x.id}`);
                log(S, "phone", `QR escaneado: ${x.id} (solo un ID, los datos se buscan en la base)`);
                go("ficha", x.id);
              }}
            >
              <Qr id={x.id} />
              <span>{x.id}</span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (S.screen === "ficha" && b) {
    const st = status(S, b.id),
      al = bagAlerts(S, b.id),
      pp = pend(b),
      pq = phonePend(S, b.id);
    const lastT = Math.max(0, ...b.nodes.map((n) => lastOf(S, n)?.t ?? 0));
    body = (
      <>
        <button className="back" onClick={() => go("home")}>
          ← Mis bolsas
        </button>
        <h2>
          {b.id} · {b.grano}
        </h2>
        <div className="sub">
          {nf(b.tn)} t · embolsada el {fmtD(b.emb)} ({Math.round((S.t - b.emb) / DAY)} días)
        </div>
        <p>
          <span className={`chip ${st}`}>{LBL[st]}</span>
        </p>
        {al.map((a) => (
          <div key={a.type} className={`al ${a.lvl}`}>
            {a.msg}
          </div>
        ))}
        <div className="box">
          <div className="sens">
            <span />
            <span className="sub">CO2 ppm</span>
            <span className="sub">Temp.</span>
            <span className="sub">HR aire</span>
            {b.nodes.map((n, i) => {
              const L = lastOf(S, n);
              return (
                <Row key={n.id} label={`S${i + 1}`}>
                  {L ? (
                    <>
                      <span className="n" style={{ color: L.co2 > 8000 || L.co2 < 1200 ? "var(--bad)" : "inherit" }}>
                        {nf(L.co2)}
                      </span>
                      <span className="n">{L.temp}°</span>
                      <span className="n">{L.hr}%</span>
                    </>
                  ) : (
                    <>
                      <span>-</span>
                      <span>-</span>
                      <span>-</span>
                    </>
                  )}
                </Row>
              );
            })}
          </div>
          <div className="sub" style={{ marginTop: 6 }}>
            Último dato en el celular: {ago(lastT, S.t)}
          </div>
        </div>
        {pp > 0 && <div className="al">{pp} lecturas guardadas en los sensores, todavía sin enviar</div>}
        {pq > 0 && <div className="al stale">{pq} registros en este celular esperando señal</div>}
        {pp > 0 && (
          <button
            className="pri big"
            disabled={connecting}
            onClick={() => {
              setConnecting(true);
              setTimeout(() => {
                syncBle(S, b.id);
                setConnecting(false);
                act();
              }, 700);
            }}
          >
            {connecting ? "Conectando…" : "Descargar por Bluetooth (respaldo)"}
          </button>
        )}
        <div className="row2">
          <button onClick={() => go("insp")}>Nueva inspección</button>
          <button onClick={() => go("retiro")}>Retirar grano</button>
        </div>
        <div className="box">
          <dl className="kv">
            <dt>Humedad al embolsar</dt>
            <dd>{b.hum}%</dd>
            <dt>Última inspección</dt>
            <dd>{ago(b.insp, S.t)}</dd>
            <dt>Enlace de sensores</dt>
            <dd>Red LoRa de la cooperativa · Bluetooth de respaldo</dd>
            <dt>Batería mínima</dt>
            <dd>{Math.min(...b.nodes.map((n) => Math.round(n.bat)))}%</dd>
            <dt>Valor estimado</dt>
            <dd>USD {nf(b.tn * (S.price[b.grano] || 0))}</dd>
          </dl>
        </div>
        {b.photo && (
          <div className="box">
            <div className="sub">Foto de la última inspección</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="photo" src={b.photo} alt={`Foto de la inspección de ${b.id}`} />
          </div>
        )}
        <div className="box" style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: 12, alignItems: "center" }}>
          <Qr id={b.id} />
          <div className="sub">
            QR fijo pegado en la bolsa. Solo contiene el link silocontrol.app/b/{b.id}. Los datos se leen de la nube.
          </div>
        </div>
      </>
    );
  } else if (S.screen === "insp" && b) {
    body = (
      <>
        <button className="back" onClick={() => go("ficha")}>
          ← {b.id}
        </button>
        <h2>Inspección de {b.id}</h2>
        <form data-form="insp" onSubmit={submit}>
          <label htmlFor="iE">Estado de la bolsa</label>
          <select id="iE" name="estado">
            {INSP_ESTADOS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
          <label htmlFor="iH">Humedad medida (%)</label>
          <input id="iH" name="hum" type="number" step="0.1" inputMode="decimal" placeholder="Ej. 13,4" />
          <label htmlFor="iF">Foto</label>
          <input id="iF" name="foto" type="file" accept="image/*" />
          <label htmlFor="iN">Notas</label>
          <textarea id="iN" name="notas" rows={3} placeholder="Ej. agujero chico en la cabecera" />
          <button className="pri big" type="submit">
            Guardar inspección
          </button>
        </form>
        <div className="sub">Se guarda primero en el celular. Si no hay señal, se sube sola cuando vuelva.</div>
      </>
    );
  } else if (S.screen === "retiro" && b) {
    body = (
      <>
        <button className="back" onClick={() => go("ficha")}>
          ← {b.id}
        </button>
        <h2>Retirar de {b.id}</h2>
        <div className="sub">
          Disponible: {nf(b.tn)} t de {b.grano}
        </div>
        <form data-form="retiro" onSubmit={submit}>
          <label htmlFor="rT">Toneladas a retirar</label>
          <input id="rT" name="tn" type="number" min={1} max={b.tn} defaultValue={Math.min(60, b.tn)} required />
          <button className="pri big" type="submit">
            Confirmar retiro
          </button>
        </form>
        <div className="sub">Se descuenta del stock de la bolsa y queda registrado en el historial.</div>
      </>
    );
  } else if (S.screen === "alta") {
    body = (
      <>
        <button className="back" onClick={() => go("home")}>
          ← Mis bolsas
        </button>
        <h2>Nueva silobolsa</h2>
        <form data-form="alta" onSubmit={submit}>
          <label htmlFor="aG">Grano</label>
          <select id="aG" name="grano">
            {GRAINS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <div className="row2">
            <div>
              <label htmlFor="aT">Toneladas</label>
              <input id="aT" name="tn" type="number" defaultValue={200} min={1} required />
            </div>
            <div>
              <label htmlFor="aH">Humedad (%)</label>
              <input id="aH" name="hum" type="number" step="0.1" defaultValue={13} required />
            </div>
          </div>
          <input type="hidden" name="link" value="lora" />
          <div className="sub" style={{ marginTop: 10 }}>
            Se instalan 3 sensores LoRa. Mandan solos por la red LoRa de la cooperativa. Se suma al abono, sin mínimo.
          </div>
          <button className="pri big" type="submit">
            Guardar y generar QR
          </button>
        </form>
      </>
    );
  }

  return (
    <div className="scr" ref={scr}>
      <div className="sbar">
        <span>{pad(new Date(S.t).getHours())}:00</span>
        <span>{q ? `${q} en cola` : "Todo sincronizado"}</span>
        <button
          className={S.online ? "" : "off"}
          onClick={() => {
            toggleNet(S);
            act();
          }}
        >
          {S.online ? "Con señal" : "Sin señal"}
        </button>
      </div>
      <div className="pv">{body}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="sub">{label}</span>
      {children}
    </>
  );
}
