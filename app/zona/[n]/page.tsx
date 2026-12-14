"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Barra } from "@/components/Barra";
import { Campo } from "@/components/Campo";
import { api, fechaLarga } from "@/lib/cliente";
import {
  ABRIDOR_CHECKS, CIERRE, COLORES, DURANTE, NIVELES_NOTA, PREPARAR, REGLAS, REVISION_CHECKS, ZONAS, altLabel,
} from "@/lib/protocolo";
import { alturaInfo, colorDe, estadoBoulder, mismo, necesitaJefe, ordenBoulders, resumenZona, tonoEstado } from "@/lib/estado";
import { cobertura, nombreSlot, signo, slotsZona, type Plan } from "@/lib/plan";
import { zonaVacia, type Apertura, type Boulder, type Op, type Sesion, type Zona } from "@/lib/types";

const PH = ["#8BCB4C", "#d8b81a", "#375B9A", "#DD4236", "#8645A6", "#231F20"];

// aplica cambios localmente (optimista) para que la pantalla responda al instante
function local(z: Zona, ops: Op[]): Zona {
  const out = structuredClone(z) as unknown as Record<string, unknown>;
  for (const o of ops) {
    let cur = out;
    for (let i = 0; i < o.path.length - 1; i++) {
      if (typeof cur[o.path[i]] !== "object" || cur[o.path[i]] === null) cur[o.path[i]] = {};
      cur = cur[o.path[i]] as Record<string, unknown>;
    }
    const k = o.path[o.path.length - 1];
    if (o.op === "del") delete cur[k]; else cur[k] = o.value;
  }
  return out as unknown as Zona;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export default function ZonaPage() {
  const { n: nStr } = useParams<{ n: string }>();
  const n = Number(nStr);
  const zinfo = ZONAS.find((z) => z.n === n);
  const [id, setId] = useState<string | null>(null);
  const [s, setS] = useState<Sesion | null>(null);
  const [ap, setAp] = useState<Apertura | null>(null);
  const [z, setZ] = useState<Zona | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [toast, setToast] = useState("");
  const [rep, setRep] = useState("");
  const pend = useRef(0);

  useEffect(() => { setId(new URLSearchParams(location.search).get("id")); }, []);

  const cargar = useCallback(async () => {
    if (!id || pend.current) return;
    try {
      const j = await api<{ sesion: Sesion; apertura: Apertura; zona: Zona; plan: Plan }>(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`);
      if (pend.current) return;
      setS(j.sesion); setAp(j.apertura); setZ(j.zona); setPlan(j.plan);
    } catch (e) { setToast((e as Error).message); }
  }, [id, n]);

  useEffect(() => { cargar(); const t = setInterval(cargar, 8000); return () => clearInterval(t); }, [cargar]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!z || !location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el && !el.dataset.visto) { el.dataset.visto = "1"; el.scrollIntoView({ block: "start" }); }
  }, [z]);

  async function guardar(ops: Op[]) {
    if (!id || !z) return;
    setZ((cur) => (cur ? local(cur, ops) : cur));
    pend.current++;
    try {
      const j = await api<{ zona: Zona }>(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`, { method: "PATCH", body: JSON.stringify({ ops }) });
      pend.current--;
      if (!pend.current) setZ(j.zona);
    } catch (e) {
      pend.current--;
      setToast((e as Error).message);
      cargar();
    }
  }
  const set = (path: string[], value: unknown) => guardar([{ op: "set", path, value }]);

  if (!zinfo) return <main className="band"><p>Zona inexistente. <Link href="/">Volver</Link></p></main>;
  if (!z || !s) return (<><Barra s={s} id={id} /><main className="band"><div className="in mut">Cargando la tarjeta de {zinfo.nombre}…</div></main></>);

  const jefe = s.r === "jefe";
  const r = resumenZona(z);
  const bs = ordenBoulders(z);
  const yo = s.name;
  const soyAbridor = z.abridor && mismo(z.abridor, yo);
  const slots = slotsZona(plan, n);
  const cub = cobertura(slots, bs.map(([, b]) => b));
  const meta = slots.length;
  const modalidad = plan?.modalidad || ap?.modalidad || "Liga";

  const agregar = () => {
    const sig = bs.reduce((m, [, b]) => Math.max(m, b.n), 0) + 1;
    const libre = slots.find((_, i) => !cub[i]);
    const b: Boulder = {
      n: sig, color: libre?.color || "", nivel: libre?.nivel || "", altura: "", linea: "", abridor: z.abridor || yo, abridorChecks: {}, revisor: "", revChecks: {},
      expuesto: false, okJefe: false, obs: "", createdAt: new Date().toISOString(),
    };
    const id2 = uid();
    guardar([{ op: "set", path: ["boulders", id2], value: b }]);
    setTimeout(() => document.getElementById(`b-${id2}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
  };

  return (
    <>
      <Barra s={s} id={id} />
      <header className="band">
        <div className="in">
          <Link href={`/?id=${encodeURIComponent(id!)}`} className="small mut">← Todas las zonas</Link>
          <div className="zhead" style={{ marginTop: 8 }}>
            <h1>Tarjeta de <b>{zinfo.nombre}</b></h1>
            <span className={`pill ${tonoEstado[r.estado]}`} style={{ fontSize: 16 }}>{r.estado} · {Math.round(r.progreso * 100)}%</span>
          </div>
          <p className="lead">{ap ? `Apertura del ${fechaLarga(ap.fecha)}${ap.nombre ? ` · ${ap.nombre}` : ""}.` : ""} {modalidad}: {meta} boulders en esta zona, nunca por sobre la seguridad ni la calidad.</p>
          <div className="meta">
            <div>
              <label className="l" htmlFor="ab">Abridor responsable</label>
              <div className="fila" style={{ flexWrap: "nowrap" }}>
                <Campo id="ab" value={z.abridor} placeholder="Nombre" onSave={(v) => set(["abridor"], v.trim())} />
                {!soyAbridor && <button className="btn chico" onClick={() => set(["abridor"], yo)}>Soy yo</button>}
              </div>
            </div>
            <div>
              <span className="l">Modalidad</span>
              <div style={{ fontSize: 18, fontWeight: 600, paddingTop: 8 }}>{modalidad} <span className="mut small">{modalidad === "Liga" ? "· cada boulder dentro de su zona" : "· se pueden cruzar líneas entre zonas"}</span></div>
            </div>
          </div>
          <div className="rules">{REGLAS.map((x) => <div className="rule" key={x[0]}><b>{x[0]}</b><span>{x[1]}</span></div>)}</div>
        </div>
      </header>

      <main className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          {/* 1 Preparar */}
          <section className="sec" id="preparar">
            <header><span className="num" style={{ background: PH[0] }}>1</span><h3>Preparar la zona</h3><small>Antes de instalar · {PREPARAR.filter((i) => z.prep[i.k]).length}/{PREPARAR.length}</small></header>
            {PREPARAR.map((i) => (
              <label key={i.k} className={`it ${z.prep[i.k] ? "done" : ""}`}>
                <input type="checkbox" checked={!!z.prep[i.k]} onChange={(e) => set(["prep", i.k], e.target.checked)} />
                <span>{i.t}</span>
              </label>
            ))}
          </section>

          {/* 2 Durante */}
          <section className="sec">
            <header><span className="num" style={{ background: PH[1] }}>2</span><h3>Mientras instalas</h3><small>Se cumple en cada presa</small></header>
            <ul className="recu">{DURANTE.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>

          {/* 3 Boulders */}
          <section className="sec" id="boulders">
            <header>
              <span className="num" style={{ background: PH[2] }}>3</span><h3>Boulders de la zona</h3>
              <small>{r.aprobados}/{bs.length} aprobados · meta {meta}</small>
            </header>
            <div className="box" style={{ marginBottom: 12 }}>
              <b>Te toca abrir hoy</b> <span className="mut small">· {cub.filter(Boolean).length} de {meta} listos</span>
              <div className="asig">
                {slots.map((sl, i) => {
                  const c = colorDe(sl.color)!;
                  return <span key={i} className={`slot ${cub[i] ? "ok" : ""}`} style={{ background: c.hex, color: c.ink }}>{cub[i] ? "✓ " : ""}{c.c} {signo(sl.nivel)} <small>{sl.nivel === "-" ? c.menos : c.mas}</small></span>;
                })}
                {!slots.length && <span className="mut">El jefe todavía no asigna boulders a esta zona.</span>}
              </div>
              <p className="small mut" style={{ margin: "8px 0 0" }}>{NIVELES_NOTA}</p>
            </div>
            <p className="mut small" style={{ margin: "0 0 4px" }}>
              Quien abre marca su parte y pide revisión. Otro abridor revisa y aprueba. Si el boulder supera 4 m o tiene una posición expuesta sobre 3 m, además lo aprueba el jefe.
            </p>
            {!r.prepOk && <div className="aviso mal">Termina la preparación de la zona antes de instalar.</div>}
            {bs.map(([bid, b]) => (
              <BoulderCard key={bid} bid={bid} b={b} yo={yo} jefe={jefe}
                set={(p, v) => set(["boulders", bid, ...p], v)}
                del={() => { if (window.confirm?.(`¿Borrar el boulder ${b.n}?`) !== false) guardar([{ op: "del", path: ["boulders", bid] }]); }}
              />
            ))}
            <div className="fila" style={{ marginTop: 14 }}>
              <button className="btn pri" onClick={agregar}>Agregar boulder {bs.length + 1}{slots.find((_, i) => !cub[i]) ? ` · ${nombreSlot(slots.find((_, i) => !cub[i])!)}` : ""}</button>
            </div>
          </section>

          {/* 4 Cierre */}
          <section className="sec" id="cierre">
            <header><span className="num" style={{ background: PH[3] }}>4</span><h3>Cierre de la zona</h3><small>Al terminar · {CIERRE.filter((i) => z.cierre[i.k]).length}/{CIERRE.length}</small></header>
            {CIERRE.map((i) => (
              <label key={i.k} className={`it ${z.cierre[i.k] ? "done" : ""}`}>
                <input type="checkbox" checked={!!z.cierre[i.k]} onChange={(e) => set(["cierre", i.k], e.target.checked)} />
                <span>{i.t}</span>
              </label>
            ))}
          </section>

          {/* 5 Reportes */}
          <section className="sec" id="reportes">
            <header><span className="num" style={{ background: PH[4] }}>5</span><h3>Reportes de daños y riesgos</h3><small>{r.reportes} abiertos</small></header>
            <p className="mut small" style={{ margin: 0 }}>Daños en muro, presas, tornillos, colchonetas o volúmenes, y faltantes. El jefe los marca como resueltos.</p>
            {Object.entries(z.reportes || {}).sort((a, b) => a[1].at.localeCompare(b[1].at)).map(([rid, x]) => (
              <div key={rid} className="it" style={{ cursor: "default", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ textDecoration: x.resuelto ? "line-through" : undefined, color: x.resuelto ? "var(--mut)" : undefined }}>
                  {x.texto} <span className="mut small">· {x.autor}, {new Date(x.at).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}</span>
                </span>
                {jefe && <button className="btn chico" onClick={() => set(["reportes", rid, "resuelto"], !x.resuelto)}>{x.resuelto ? "Reabrir" : "Resuelto"}</button>}
              </div>
            ))}
            <form className="fila" style={{ marginTop: 10, flexWrap: "nowrap" }} onSubmit={(e) => {
              e.preventDefault();
              const t = rep.trim(); if (!t) return;
              set(["reportes", uid()], { texto: t, autor: yo, at: new Date().toISOString(), resuelto: false });
              setRep("");
            }}>
              <input aria-label="Nuevo reporte" value={rep} onChange={(e) => setRep(e.target.value)} placeholder="Ej.: inserto dañado bajo el desplome, falta tornillo M10 de 60" />
              <button className="btn">Reportar</button>
            </form>
          </section>

          {/* 6 Aprobación */}
          <section className="sec" id="aprobacion" style={{ background: z.jefe.aprobado ? "#8BCB4C33" : undefined }}>
            <header><span className="num" style={{ background: PH[5] }}>6</span><h3>Aprobación del jefe de abridores</h3></header>
            <div className="final">
              <div>
                {z.jefe.aprobado ? (
                  <b>Zona aprobada por {z.jefe.por} a las {new Date(z.jefe.at).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}. Lista para el público.</b>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 20 }}>
                    <Req ok={r.prepOk} t="Preparación completa" />
                    <Req ok={bs.length > 0 && r.aprobados === bs.length} t={`Todos los boulders aprobados (${r.aprobados}/${bs.length})`} />
                    <Req ok={r.cierreOk} t="Cierre completo" />
                    <Req ok={r.reportes === 0} t="Sin reportes abiertos" />
                    <li className="mut">{cub.every(Boolean) ? "✓" : "·"} Asignación del día cubierta ({cub.filter(Boolean).length}/{meta}). Es una referencia, no bloquea.</li>
                  </ul>
                )}
                <p className="small mut" style={{ margin: "6px 0 0" }}>Si alguien cambia algo después de aprobada, la zona vuelve a quedar pendiente.</p>
              </div>
              {jefe ? (
                z.jefe.aprobado
                  ? <button className="btn" onClick={() => set(["jefe"], { aprobado: false, por: "", at: "" })}>Quitar aprobación</button>
                  : <button className="btn ok" disabled={!r.listaParaJefe} onClick={() => set(["jefe"], { aprobado: true, por: yo, at: new Date().toISOString() })}>Aprobar zona</button>
              ) : (
                !z.jefe.aprobado && <span className="mut small">Solo el jefe de abridores puede aprobar.</span>
              )}
            </div>
          </section>
        </div>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function Req({ ok, t }: { ok: boolean; t: string }) {
  return <li style={{ color: ok ? undefined : "var(--rojo)" }}>{ok ? "✓ " : "✗ "}{t}</li>;
}

function BoulderCard({ bid, b, yo, jefe, set, del }: {
  bid: string; b: Boulder; yo: string; jefe: boolean;
  set: (p: string[], v: unknown) => void; del: () => void;
}) {
  const e = estadoBoulder(b);
  const h = alturaInfo(b);
  const c = colorDe(b.color);
  const abridorOk = ABRIDOR_CHECKS.every((i) => b.abridorChecks?.[i.k]);
  const revMismo = b.revisor.trim() !== "" && mismo(b.revisor, b.abridor);
  const puedoRevisar = !mismo(yo, b.abridor);
  const [abierto, setAbierto] = useState(e !== "Aprobado");
  return (
    <details className="bl" id={`b-${bid}`} style={{ borderColor: c?.hex }} open={abierto}
      onToggle={(ev) => setAbierto((ev.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <b>Boulder {b.n}</b>
        {c && <span className="pill" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(b.nivel)} · {b.nivel === "-" ? c.menos : b.nivel === "+" ? c.mas : c.v}</span>}
        <span className={`pill ${tonoEstado[e]}`}>{e === "Aprobado" ? "Aprobado" : e === "Abriendo" ? "No habilitado · abriendo" : e === "Por revisar" ? "No habilitado · por revisar" : e === "Falta jefe" ? "No habilitado · falta OK del jefe" : "Bloqueado"}</span>
        {b.linea && !abierto && <span className="mut small">{b.linea}</span>}
        <span className="flecha" />
      </summary>
      <div className="grid">
        <div className="col">
          <h4>Color de chapa</h4>
          <div className="chips">
            {COLORES.map((x) => (
              <button key={x.c} className={`chip ${b.color === x.c ? "on" : ""}`} style={{ background: x.hex, color: x.ink }}
                onClick={() => set(["color"], b.color === x.c ? "" : x.c)} aria-pressed={b.color === x.c}>{x.c}</button>
            ))}
          </div>
          <h4 style={{ marginTop: 10 }}>Nivel dentro del color</h4>
          <div className="niv" role="group" aria-label="Nivel">
            {(["-", "+"] as const).map((nv) => (
              <button key={nv} className={b.nivel === nv ? "on" : ""} aria-pressed={b.nivel === nv} onClick={() => set(["nivel"], b.nivel === nv ? "" : nv)}>
                {signo(nv)} {c ? <small style={{ fontWeight: 500 }}>{nv === "-" ? c.menos : c.mas}</small> : null}
              </button>
            ))}
          </div>
          <div className="fila" style={{ marginTop: 10, flexWrap: "nowrap" }}>
            <div style={{ flex: 1 }}>
              <label className="l" htmlFor={`alt-${bid}`}>Altura máx. de la secuencia (m){c ? ` · techo ${altLabel(c)}` : ""}</label>
              <Campo id={`alt-${bid}`} inputMode="decimal" value={b.altura} placeholder="Ej.: 3,2" onSave={(v) => set(["altura"], v.trim())} />
            </div>
          </div>
          <label className="it" style={{ borderTop: 0, paddingLeft: 0 }}>
            <input type="checkbox" checked={!!b.expuesto} onChange={(ev) => set(["expuesto"], ev.target.checked)} />
            <span>Tiene una posición expuesta sobre 3 m</span>
          </label>
          {(b.color || b.altura) && <div className={`aviso ${h.excede ? "mal" : necesitaJefe(b) ? "jefe" : h.ok ? "bien" : "mal"}`}>{b.expuesto && !h.jefe && h.ok ? "Posición expuesta: necesita aprobación del jefe de abridores" : h.msg}</div>}
          {necesitaJefe(b) && !h.excede && (
            jefe
              ? <label className="it" style={{ borderTop: 0, paddingLeft: 0 }}><input type="checkbox" checked={!!b.okJefe} onChange={(ev) => set(["okJefe"], ev.target.checked)} /><span><b>OK del jefe:</b> evalué la altura y la exposición y la caída es segura.</span></label>
              : <div className="small mut" style={{ marginTop: 6 }}>{b.okJefe ? "✓ Aprobado por el jefe de abridores" : "Pendiente del jefe de abridores"}</div>
          )}
          <label className="l" htmlFor={`ln-${bid}`} style={{ marginTop: 10 }}>Ubicación o nombre de la línea</label>
          <Campo id={`ln-${bid}`} value={b.linea} placeholder="Ej.: desplome izquierdo, inicio en la placa" onSave={(v) => set(["linea"], v)} />
        </div>

        <div className="col">
          <h4>Abridor: {b.abridor || "—"}</h4>
          {ABRIDOR_CHECKS.map((i) => (
            <label key={i.k} className={`it ${b.abridorChecks?.[i.k] ? "done" : ""}`}>
              <input type="checkbox" checked={!!b.abridorChecks?.[i.k]} onChange={(ev) => set(["abridorChecks", i.k], ev.target.checked)} />
              <span>{i.t}</span>
            </label>
          ))}
          {!abridorOk && <p className="small mut" style={{ margin: "6px 0 0" }}>Al completar estos 3 puntos, pide la revisión a otro abridor.</p>}
        </div>

        <div className="col">
          <h4>Revisión cruzada</h4>
          <div className="fila" style={{ flexWrap: "nowrap" }}>
            <Campo value={b.revisor} placeholder="Revisor (otro abridor)" onSave={(v) => set(["revisor"], v.trim())} />
            {puedoRevisar && !mismo(b.revisor, yo) && <button className="btn chico" onClick={() => set(["revisor"], yo)}>Reviso yo</button>}
          </div>
          {revMismo && <div className="aviso mal">El revisor tiene que ser otro abridor.</div>}
          {REVISION_CHECKS.map((i) => {
            const dis = !abridorOk || !b.revisor.trim() || revMismo;
            return (
              <label key={i.k} className={`it ${b.revChecks?.[i.k] ? "done" : ""}`}>
                <input type="checkbox" disabled={dis} checked={!!b.revChecks?.[i.k]} onChange={(ev) => set(["revChecks", i.k], ev.target.checked)} />
                <span>{i.t}</span>
              </label>
            );
          })}
          <label className="l" htmlFor={`ob-${bid}`} style={{ marginTop: 8 }}>Observaciones o correcciones</label>
          <Campo id={`ob-${bid}`} multiline value={b.obs} placeholder="Si hay un defecto: se corrige y se vuelve a revisar" onSave={(v) => set(["obs"], v)} />
        </div>
      </div>
      <div className="fila" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button className="btn chico" onClick={del} aria-label={`Borrar boulder ${b.n}`}>Borrar boulder</button>
      </div>
    </details>
  );
}
