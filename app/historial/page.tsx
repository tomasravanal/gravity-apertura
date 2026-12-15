"use client";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { api, fechaCorta, fechaLarga } from "@/lib/cliente";
import { colorDe, fmtEstrellas } from "@/lib/estado";
import { signo } from "@/lib/plan";
import { tipoDe } from "@/lib/incidentes";
import type { Sesion } from "@/lib/types";
import type { Nota, ResAbridor, ResAp } from "@/app/api/historial/route";

type Datos = { sesion: Sesion; aperturas: ResAp[]; abridores: ResAbridor[]; media: number; tipos: Record<string, number> };

const pct = (a: number, t: number) => (t ? `${Math.round((a / t) * 100)}%` : "—");
const horas = (h: number | null) => (h == null ? "—" : `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, "0")} min`);
const est = (s: number, n: number) => (n ? fmtEstrellas(s / n) : "—");

export default function Historial() {
  const [d, setD] = useState<Datos | null>(null);
  const [err, setErr] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const cargar = () => api<Datos>("/api/historial").then(setD).catch((e) => setErr(e.message));
  useEffect(() => { cargar(); }, []);
  const jefe = d?.sesion.r === "jefe";
  const tipos = Object.entries(d?.tipos || {}).sort((a, b) => b[1] - a[1]);
  const maxTipo = tipos[0]?.[1] || 1;

  return (
    <>
      <Barra s={d?.sesion} />
      <header className="band">
        <div className="in">
          <h1>Historial de <b>aperturas</b></h1>
          <p className="lead">Cómo salió cada apertura y cómo evoluciona cada abridor: estrellas de los escaladores, dificultad percibida e incidentes. Sirve para corregir lo que se repite y reconocer lo que sale bien.</p>
          {err && <p className="aviso mal">{err}</p>}
        </div>
      </header>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <h2>Aperturas</h2>
          <p className="mut small">Toca una apertura para ver {jefe ? "y escribir " : ""}sus lecciones. «Justo» es la parte de los votos que dice que el boulder calza con su color; «a revisar» son boulders que la mayoría siente fáciles o difíciles.</p>
          <div className="scroll">
            <table className="tabla hist">
              <thead><tr><th>Apertura</th><th>Boulders</th><th>Zonas listas</th><th>Duración</th><th>Estrellas</th><th>Justo</th><th>A revisar</th><th>Incidentes</th><th>Favorito</th></tr></thead>
              <tbody>
                {d?.aperturas.map((a) => (
                  <Fragment key={a.id}>
                    <tr className="clic" onClick={() => setAbierta(abierta === a.id ? null : a.id)}>
                      <td><b>{fechaLarga(a.fecha)}</b><div className="mut small">{a.modalidad}{a.nombre ? ` · ${a.nombre}` : ""}{a.nota ? " · 📝" : ""}</div></td>
                      <td>{a.boulders}/{a.meta}</td>
                      <td>{a.zonasListas}/{a.zonasTotal}</td>
                      <td className="small">{horas(a.horas)}</td>
                      <td>{a.nest ? <><b>{est(a.estrellas, a.nest)}</b> <span className="stars">★</span> <span className="mut small">({a.nest})</span></> : <span className="mut">—</span>}</td>
                      <td>{pct(a.justo, a.facil + a.justo + a.dificil)}</td>
                      <td>{a.malGraduados || <span className="mut">0</span>}</td>
                      <td>{a.incidentes ? <Link href={`/incidentes`} onClick={(e) => e.stopPropagation()}>{a.incidentes}{a.graves ? ` (${a.graves} grave${a.graves > 1 ? "s" : ""})` : ""}</Link> : <span className="mut">0</span>}</td>
                      <td className="small">{a.mejor ? <><span className="punto" style={{ background: colorDe(a.mejor.color)?.hex }} /> {a.mejor.codigo} {a.mejor.color} {signo(a.mejor.nivel)} · {fmtEstrellas(a.mejor.prom)}★<div className="mut">{a.mejor.abridor}</div></> : <span className="mut">—</span>}</td>
                    </tr>
                    {abierta === a.id && <tr><td colSpan={9}><Lecciones a={a} jefe={jefe} onGuardar={cargar} /></td></tr>}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          {d && !d.aperturas.length && <p className="mut">Todavía no hay aperturas.</p>}
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <h2>{jefe ? "Cómo evoluciona cada abridor" : "Tu evolución"}</h2>
          <p className="mut small">Incidentes cada 100 boulders abiertos, comparados con el promedio del equipo ({(d?.media || 0).toFixed(1).replace(".", ",")}). Las barras muestran cada apertura en orden: la altura es el promedio de estrellas y el punto rojo marca incidentes.</p>
          <div className="abrs">
            {d?.abridores.map((f) => <FichaAbridor key={f.nombre} f={f} media={d.media} jefe={jefe} />)}
          </div>
          {d && !d.abridores.length && <p className="mut">Aún no hay boulders a tu nombre.</p>}
        </div>
      </section>

      {jefe && tipos.length > 0 && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="in">
            <h2>Lo que más se repite</h2>
            <div className="sec">
              {tipos.map(([k, n]) => (
                <div key={k} className="barra-tipo">
                  <span>{tipoDe(k).t}</span>
                  <div className="bt"><i style={{ width: `${(n / maxTipo) * 100}%` }} /></div>
                  <b>{n}</b>
                </div>
              ))}
              <p className="mut small" style={{ marginBottom: 0 }}>Si un tipo encabeza la lista varias aperturas seguidas, conviene reforzarlo en la charla de inicio con todo el equipo.</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function FichaAbridor({ f, media, jefe }: { f: ResAbridor; media: number; jefe: boolean }) {
  const votos = f.facil + f.justo + f.dificil;
  const alta = f.incidentes >= 2 && f.tasa >= media * 1.5;
  const tipos = Object.entries(f.tipos).sort((a, b) => b[1] - a[1]);
  return (
    <div className="sec abr">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <h3 style={{ margin: 0 }}>{f.nombre}</h3>
        <span className="mut small">{f.aperturas} apertura{f.aperturas === 1 ? "" : "s"}</span>
      </div>
      <div className="mini-kpis">
        <div><b>{f.boulders}</b><span>boulders</span></div>
        <div><b>{est(f.estrellas, f.nest)}</b><span>estrellas</span></div>
        <div><b>{pct(f.justo, votos)}</b><span>justo</span></div>
        <div><b style={{ color: alta ? "var(--rojo)" : undefined }}>{f.incidentes}</b><span>incidentes · {f.tasa.toFixed(1).replace(".", ",")}/100</span></div>
      </div>
      <Serie f={f} />
      {tipos.length > 0 && <p className="small" style={{ margin: "8px 0 0" }}>{tipos.map(([k, n]) => `${tipoDe(k).t}: ${n}`).join(" · ")}</p>}
      {f.apoyo.length > 0 ? (
        <div className="aviso jefe">
          <b>{jefe ? "Foco de apoyo" : "Para mejorar"}</b>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{f.apoyo.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      ) : (
        f.boulders > 0 && <p className="aviso bien">Sin alertas. {f.nest >= 3 && f.estrellas / f.nest >= 4 ? "Sus boulders son de los mejor evaluados." : ""}</p>
      )}
      {jefe && f.incidentes > 0 && <Link className="small" href={`/incidentes?abridor=${encodeURIComponent(f.nombre)}`}>Ver sus incidentes</Link>}
    </div>
  );
}

// Una barra por apertura: altura según estrellas promedio, punto rojo si hubo incidentes
function Serie({ f }: { f: ResAbridor }) {
  const s = f.serie.slice(-12);
  if (s.length < 2) return null;
  return (
    <div className="serie" aria-label="Evolución por apertura">
      {s.map((p) => {
        const prom = p.nest ? p.estrellas / p.nest : 0;
        return (
          <div key={p.id} title={`${fechaCorta(p.fecha)}: ${p.boulders} boulders${p.nest ? ` · ${fmtEstrellas(prom)}★` : ""}${p.incidentes ? ` · ${p.incidentes} incidente(s)` : ""}`}>
            {p.incidentes > 0 && <i className="pto" />}
            <span style={{ height: `${prom ? 8 + (prom / 5) * 40 : 4}px`, opacity: prom ? 1 : 0.3 }} />
          </div>
        );
      })}
    </div>
  );
}

function Lecciones({ a, jefe, onGuardar }: { a: ResAp; jefe: boolean; onGuardar: () => void }) {
  const [bien, setBien] = useState(a.nota?.bien || "");
  const [mejorar, setMejorar] = useState(a.nota?.mejorar || "");
  const [msg, setMsg] = useState("");
  const n: Nota | null = a.nota;
  if (!jefe) {
    return n ? (
      <div className="lecc"><div><b>Qué salió bien</b><p>{n.bien || "—"}</p></div><div><b>Qué mejorar</b><p>{n.mejorar || "—"}</p></div></div>
    ) : <p className="mut small">El jefe todavía no escribe las lecciones de esta apertura.</p>;
  }
  return (
    <div>
      <div className="lecc">
        <div><label className="l" htmlFor={`b-${a.id}`}>Qué salió bien</label><textarea id={`b-${a.id}`} rows={3} value={bien} onChange={(e) => setBien(e.target.value)} placeholder="Ej.: la zona D terminó a tiempo con revisión cruzada completa." /></div>
        <div><label className="l" htmlFor={`m-${a.id}`}>Qué mejorar la próxima vez</label><textarea id={`m-${a.id}`} rows={3} value={mejorar} onChange={(e) => setMejorar(e.target.value)} placeholder="Ej.: faltaron llaves de 10 en la zona B; los azules + quedaron duros." /></div>
      </div>
      <div className="fila" style={{ marginTop: 8 }}>
        <button className="btn pri chico" onClick={async () => {
          try { await api("/api/historial", { method: "PUT", body: JSON.stringify({ id: a.id, bien, mejorar }) }); setMsg("Guardado."); onGuardar(); } catch (e) { setMsg((e as Error).message); }
        }}>Guardar lecciones</button>
        {msg && <span className="mut small">{msg}</span>}
        {n && <span className="mut small">Última edición: {n.por}</span>}
      </div>
    </div>
  );
}
