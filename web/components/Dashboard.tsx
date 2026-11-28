"use client";

import { fmt, ago, DAY, nf } from "@/lib/format";
import { GRAINS, LBL, type SimState, pend, status } from "@/lib/sim";
import Co2Chart from "./Co2Chart";
import FieldMap from "./FieldMap";

type Props = {
  S: SimState;
  act: () => void;
  onPick: (id: string) => void;
  onPrices?: (p: SimState["price"]) => void;
};

export default function Dashboard({ S, act, onPick, onPrices }: Props) {
  const tot = { Soja: 0, Maíz: 0, Trigo: 0 };
  let val = 0,
    bad = 0,
    warn = 0,
    buf = 0;
  for (const b of S.bags) {
    tot[b.grano] += b.tn;
    val += b.tn * (S.price[b.grano] || 0);
    const st = status(S, b.id);
    if (st === "bad") bad++;
    else if (st === "warn") warn++;
    buf += pend(b);
  }
  const tt = tot.Soja + tot.Maíz + tot.Trigo;

  return (
    <div className="dash">
      <div className="kpis">
        <div className="kpi">
          <div className="v">
            {nf(tt)} <small>t</small>
          </div>
          <div className="l">
            Soja {nf(tot.Soja)} · Maíz {nf(tot.Maíz)} · Trigo {nf(tot.Trigo)}
          </div>
        </div>
        <div className="kpi">
          <div className="v">
            <small>USD</small> {nf(val / 1000)} <small>mil</small>
          </div>
          <div className="l">Valor estimado del stock</div>
        </div>
        <div className="kpi">
          <div className="v" style={{ color: bad ? "var(--bad)" : "inherit" }}>
            {bad} <small>{bad === 1 ? "urgente" : "urgentes"}</small>
          </div>
          <div className="l">
            {warn} {warn === 1 ? "bolsa" : "bolsas"} en atención
          </div>
        </div>
        <div className="kpi">
          <div className="v">{nf(buf + S.phone.length)}</div>
          <div className="l">
            Datos sin llegar a la nube ({nf(buf)} en sensores, {S.phone.length} en celular)
          </div>
        </div>
      </div>

      <div className="two">
        <div className="card map">
          <h3>Campo La Esperanza, Casilda: mapa de silobolsas</h3>
          <FieldMap S={S} onPick={onPick} />
          <div className="legend">
            <span>
              <i className="dot" />
              Sin novedades
            </span>
            <span>
              <i className="dot warn" />
              Atención
            </span>
            <span>
              <i className="dot bad" />
              Urgente
            </span>
            <span>
              <i className="dot stale" />
              Sin datos recientes
            </span>
            <span>Todas las bolsas dentro del alcance de la red LoRa de la cooperativa</span>
          </div>
        </div>
        <div className="card">
          <h3>Alertas</h3>
          <div className="feed">
            {S.feed.length ? (
              S.feed.map((a, i) => (
                <div key={i} className={`al ${a.lvl}`}>
                  <b>{a.bag}</b> · {a.msg}
                  <div className="sub">{fmt(a.t)}</div>
                </div>
              ))
            ) : (
              <p className="sub">Sin alertas.</p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>CO2 dentro de la bolsa {S.sel}: últimas 96 horas</h3>
        <Co2Chart S={S} />
        <p className="note">
          Lo que conoce la nube: tres sensores por bolsa (uno cada ~20 m). Líneas punteadas: 8.000 ppm atención, 12.000
          ppm urgente, 1.200 ppm posible rotura. Umbrales de ejemplo para la demo.
        </p>
      </div>

      <div className="card">
        <h3>Inventario en silobolsas</h3>
        <div className="prices">
          {GRAINS.map((g) => (
            <label key={g}>
              {g} (USD/t)
              <input
                type="number"
                inputMode="decimal"
                value={S.price[g]}
                onChange={(e) => {
                  S.price[g] = +e.target.value || 0;
                  onPrices?.({ ...S.price });
                  act();
                }}
              />
            </label>
          ))}
          <span className="note">Precios de referencia editables, no son cotizaciones reales.</span>
        </div>
        <div className="tblwrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Bolsa</th>
                <th>Grano</th>
                <th className="r">Toneladas</th>
                <th className="r">Días</th>
                <th className="r hide-m">CO2 máx.</th>
                <th className="hide-m">Último dato</th>
                <th className="hide-m">Enlace</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {S.bags.map((b) => {
                const st = status(S, b.id);
                let mx = 0,
                  lt = 0;
                b.nodes.forEach((n) => {
                  const a = S.byNode[n.id] || [];
                  const L = a[a.length - 1];
                  if (L) {
                    mx = Math.max(mx, L.co2);
                    lt = Math.max(lt, L.t);
                  }
                });
                return (
                  <tr key={b.id} className={`click ${b.id === S.sel ? "sel" : ""}`} onClick={() => onPick(b.id)}>
                    <td>
                      <b>{b.id}</b>
                    </td>
                    <td>{b.grano}</td>
                    <td className="r">{nf(b.tn)}</td>
                    <td className="r">{Math.round((S.t - b.emb) / DAY)}</td>
                    <td className="r hide-m">{mx ? nf(mx) : "-"}</td>
                    <td className="hide-m">{ago(lt, S.t)}</td>
                    <td className="hide-m">{S.gw ? "LoRa" : "Sin gateway"}</td>
                    <td>
                      <span className={`chip ${st}`}>{LBL[st]}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <h3 style={{ marginTop: 16 }}>Historial de retiros</h3>
        {S.retiros.length ? (
          <div className="tblwrap">
            <table>
              <thead>
                <tr>
                  <th>Bolsa</th>
                  <th>Grano</th>
                  <th className="r">Retiradas</th>
                  <th className="r">Quedan</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {S.retiros.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <b>{r.bag}</b>
                    </td>
                    <td>{r.grano}</td>
                    <td className="r">{nf(r.tn)} t</td>
                    <td className="r">{nf(r.quedan)} t</td>
                    <td>{fmt(r.t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="sub">Todavía no hay retiros. Se cargan desde la ficha de cada bolsa en el celular.</p>
        )}
      </div>
    </div>
  );
}
