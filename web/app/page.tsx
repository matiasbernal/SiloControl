"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Dashboard from "@/components/Dashboard";
import DemoPanel, { SimControls } from "@/components/DemoPanel";
import MobilePreview from "@/components/MobilePreview";
import PhoneApp from "@/components/PhoneApp";
import { type RemoteState, enqueue, flushOutbox, loadRemote, outboxSize, resetRemote, savePrices } from "@/lib/api";
import { type SimState, type Toast, commit, createSim, tick } from "@/lib/sim";

/** Arma el motor con las bolsas de la base (o las de la demo si no hay base). */
function boot(remote: RemoteState | null, speed = 6) {
  const S = createSim(remote?.prices, speed, remote?.bags);
  if (remote) {
    S.retiros = remote.retiros.map((r) => ({ bag: r.bag, grano: r.grano, tn: r.tn, quedan: r.quedan ?? 0, t: r.t }));
    S.onOp = enqueue;
  }
  return S;
}

type Tab = "app" | "tablero" | "demo";

export default function Home() {
  // El motor usa Math.random y la hora: se crea solo en el cliente.
  const sim = useRef<SimState | null>(null);
  const [, setVersion] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tab, setTab] = useState<Tab>("app");
  // "db": conectada a la base en Vercel. "demo": sin API (por ejemplo, GitHub Pages).
  const [mode, setMode] = useState<"db" | "demo" | null>(null);
  const [pending, setPending] = useState(0);
  const [preview, setPreview] = useState(false);

  const act = useCallback(() => {
    const S = sim.current;
    if (!S) return;
    commit(S);
    const fresh = S.toasts.splice(0);
    if (fresh.length) {
      setToasts((t) => [...fresh.reverse(), ...t].slice(0, 3));
      fresh.forEach((x) => setTimeout(() => setToasts((t) => t.filter((y) => y.id !== x.id)), 4200));
    }
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    loadRemote().then((remote) => {
      if (!alive) return;
      sim.current = boot(remote);
      setMode(remote ? "db" : "demo");
      act();
    });
    const id = setInterval(() => {
      const S = sim.current;
      if (!S || !S.run) return;
      tick(S);
      act();
    }, 1000);
    // La cola del celular se vacía sola cuando hay conexión.
    const sync = () => flushOutbox().then(setPending);
    const sid = setInterval(() => {
      setPending(outboxSize());
      void sync();
    }, 4000);
    window.addEventListener("online", sync);
    return () => {
      alive = false;
      clearInterval(id);
      clearInterval(sid);
      window.removeEventListener("online", sync);
    };
  }, [act]);

  const S = sim.current;
  if (!S) return <div style={{ padding: 24 }}>Cargando simulación…</div>;

  const reset = async () => {
    const old = sim.current!;
    if (mode === "db") {
      await resetRemote();
      sim.current = boot(await loadRemote(), old.speed);
    } else sim.current = createSim(old.price, old.speed);
    act();
  };
  const pick = (id: string) => {
    S.sel = id;
    S.screen = "ficha";
    act();
  };

  return (
    <>
      <header className="top">
        <div>
          <div className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo-silocontrol-icon.png`} alt="" width={48} height={48} />
            <h1>SiloControl</h1>
          </div>
          <span className={`dbbadge ${mode === "db" ? "on" : ""}`}>
            {mode === "db"
              ? `Base de datos conectada${pending ? ` · ${pending} cargas por subir` : ""}`
              : "Modo demo: sin base de datos"}
          </span>
          <p>
            Monitoreo de silobolsas para el productor chico, sin mínimo: sensores en cada bolsa y una red LoRa compartida que pone la cooperativa. El
            productor ve el estado de cada bolsa, recibe alertas y lleva el stock en toneladas.
          </p>
        </div>
        <div className="toprt">
          <SimControls S={S} act={act} onReset={reset} />
          <button className="mbtn" onClick={() => setPreview(true)}>
            📱 Ver versión celular
          </button>
        </div>
      </header>
      {preview && <MobilePreview onClose={() => setPreview(false)} />}

      <div className="main" data-tab={tab}>
        <div className="phonewrap">
          <div className="phone">
            <PhoneApp S={S} act={act} />
          </div>
          <p className="note" style={{ textAlign: "center" }}>
            App de campo del productor (celular)
          </p>
        </div>
        <Dashboard S={S} act={act} onPick={pick} onPrices={mode === "db" ? savePrices : undefined} />
      </div>

      <div className="foot">
        <DemoPanel S={S} act={act} onReset={reset} />
      </div>

      <nav className="tabs" aria-label="Secciones">
        {(
          [
            ["app", "App"],
            ["tablero", "Tablero"],
            ["demo", "Demo"],
          ] as [Tab, string][]
        ).map(([k, l]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </nav>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={t.cls}>
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
}
