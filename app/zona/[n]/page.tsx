"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Barra } from "@/components/Barra";
import { Campo } from "@/components/Campo";
import { ElegirPersonas } from "@/components/EquipoApertura";
import { api, fechaLarga } from "@/lib/cliente";
import { comprimir, useCambios } from "@/lib/sync";
import { PRESAS_BASE, ZONAS_BASE, estiloPresa, fondoPresa, presaEn, textoPresa, zonaN, type PresaDef, type ZonaDef } from "@/lib/gimnasio";
import {
  ABRIDOR_CHECKS, CIERRE, COLORES, DURANTE, NIVELES_NOTA, PREPARAR, REGLAS, REVISION_CHECKS, altLabel,
} from "@/lib/protocolo";
import { alturaInfo, codigo, estrellasDe, fmtEstrellas, colorDe, estadoBoulder, lecturaVotos, mismo, necesitaJefe, ordenBoulders, resumenZona, ritmo, tonoEstado, votosDe } from "@/lib/estado";
import { cobertura, nombreSlot, signo, slotsZona, type Plan } from "@/lib/plan";
import { abridoresAp, abridoresZona, textoAbridores, zonaVacia, type Apertura, type Boulder, type Op, type Sesion, type Zona } from "@/lib/types";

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
  const [zdef, setZdef] = useState<ZonaDef[] | null>(null);
  const [presas, setPresas] = useState<PresaDef[]>(PRESAS_BASE);
  const zinfo = zonaN(zdef || ZONAS_BASE, n);
  const [id, setId] = useState<string | null>(null);
  const [s, setS] = useState<Sesion | null>(null);
  const [ap, setAp] = useState<Apertura | null>(null);
  const [plantel, setPlantel] = useState<string[]>([]);
  const [z, setZ] = useState<Zona | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [votos, setVotos] = useState<Record<string, number>>({});
  const [pendientes, setPendientes] = useState(0);
  const [sinRed, setSinRed] = useState(false);
  const servidor = useRef<Zona | null>(null);
  const cola = useRef<Op[][]>([]);
  const enviando = useRef(false);
  const [toast, setToast] = useState("");
  const [rep, setRep] = useState("");

  useEffect(() => { setId(new URLSearchParams(location.search).get("id")); }, []);

  const claveCola = id ? `ga-cola:${id}:${n}` : "";
  const guardarCola = () => {
    setPendientes(cola.current.length);
    try { if (claveCola) localStorage.setItem(claveCola, JSON.stringify(cola.current)); } catch { /* sin almacenamiento */ }
  };
  // lo que se ve = lo del servidor + los cambios que aún no se envían
  const pintar = () => setZ(servidor.current ? cola.current.reduce((acc, ops) => local(acc, ops), servidor.current) : null);

  const cargar = useCallback(async () => {
    if (!id) return;
    try {
      const j = await api<{ sesion: Sesion; apertura: Apertura; zonasDef: ZonaDef[]; presas: PresaDef[]; zona: Zona; plan: Plan; votos: Record<string, number>; plantel?: string[] }>(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`);
      setS(j.sesion); setAp(j.apertura); setZdef(j.zonasDef); setPresas(j.presas?.length ? j.presas : PRESAS_BASE); setPlan(j.plan); setVotos(j.votos || {}); setPlantel(j.plantel || []);
      servidor.current = j.zona;
      pintar();
    } catch (e) { setToast((e as Error).message); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n]);

  useCambios(id, cargar);
  useEffect(() => {
    if (!claveCola) return;
    try { cola.current = JSON.parse(localStorage.getItem(claveCola) || "[]"); } catch { cola.current = []; }
    setPendientes(cola.current.length);
    if (cola.current.length) enviar();
    const t = setInterval(() => { if (cola.current.length) enviar(); }, 5000);
    window.addEventListener("online", enviar);
    return () => { clearInterval(t); window.removeEventListener("online", enviar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveCola]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!z || !location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el && !el.dataset.visto) { el.dataset.visto = "1"; el.scrollIntoView({ block: "start" }); }
  }, [z]);

  // Envía los cambios en orden. Sin señal, quedan guardados en el teléfono y se reintentan solos.
  async function enviar() {
    if (enviando.current || !id) return;
    enviando.current = true;
    try {
      while (cola.current.length) {
        let r: Response;
        try {
          r = await fetch(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: cola.current[0] }),
          });
        } catch {
          setSinRed(true);
          break;
        }
        setSinRed(false);
        if (r.status === 401) { location.href = "/login"; return; }
        const j = await r.json().catch(() => ({}));
        cola.current.shift();
        guardarCola();
        if (r.ok && j.zona) servidor.current = j.zona;
        else setToast(j.error || "No se pudo guardar.");
        pintar();
      }
    } finally {
      enviando.current = false;
    }
  }

  function guardar(ops: Op[]) {
    if (!id || !z) return;
    cola.current.push(ops);
    guardarCola();
    pintar();
    enviar();
  }
  const set = (path: string[], value: unknown) => guardar([{ op: "set", path, value }]);

  if (zdef && !zinfo) return <main className="band"><p>Zona inexistente. <Link href="/">Volver</Link></p></main>;
  if (!z || !s) return (<><Barra s={s} id={id} /><main className="band"><div className="in mut">Cargando la tarjeta de la zona…</div></main></>);

  const jefe = s.r === "jefe";
  const r = resumenZona(z);
  const bs = ordenBoulders(z);
  const yo = s.name;
  const abZ = abridoresZona(z);
  const soyAbridor = abZ.some((x) => mismo(x, yo));
  const asignadaJefe = abridoresAp(ap, n).length > 0;
  const cambiarAbridores = async (l: string[]) => {
    try { await api("/api/aperturas", { method: "PATCH", body: JSON.stringify({ accion: "zona", id, n, abridores: l }) }); await cargar(); }
    catch (e) { setToast((e as Error).message); }
  };
  const slots = slotsZona(plan, n);
  const cub = cobertura(slots, bs.map(([, b]) => b));
  const meta = slots.length;
  const modalidad = plan?.modalidad || ap?.modalidad || "Liga";

  const agregar = () => {
    const sig = bs.reduce((m, [, b]) => Math.max(m, b.n), 0) + 1;
    const libre = slots.find((_, i) => !cub[i]);
    const b: Boulder = {
      n: sig, color: libre?.color || "", nivel: libre?.nivel || "", altura: "", linea: "", abridor: soyAbridor || !abZ.length ? yo : abZ[0], abridorChecks: {}, revisor: "", revChecks: {},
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
            <h1>Tarjeta de <b>{zinfo?.nombre}</b></h1>
            <span className={`pill ${tonoEstado[r.estado]}`} style={{ fontSize: 16 }}>{r.estado} · {Math.round(r.progreso * 100)}%</span>
          </div>
          <p className="lead">{ap ? `Apertura del ${fechaLarga(ap.fecha)}${ap.nombre ? ` · ${ap.nombre}` : ""}.` : ""} {modalidad}: {meta} boulders en esta zona, nunca por sobre la seguridad ni la calidad.</p>
          {(pendientes > 0 || sinRed) && (
            <div className={`aviso ${sinRed ? "mal" : "jefe"}`} role="status">
              {sinRed ? `Sin conexión: ${pendientes} cambio${pendientes === 1 ? "" : "s"} guardado${pendientes === 1 ? "" : "s"} en este teléfono. Se envían solos al volver la señal.` : `Guardando ${pendientes} cambio${pendientes === 1 ? "" : "s"}…`}
            </div>
          )}
          {(() => { const rt = ritmo(z, meta); return rt ? <p className="small mut" style={{ margin: "6px 0 0" }}>Ritmo: ~{rt.min} min por boulder aprobado{rt.fin ? ` · a este ritmo termina cerca de las ${rt.fin.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : " · meta cumplida"}.</p> : null; })()}
          <div className="meta">
            <div>
              <label className="l" htmlFor="ab">{abZ.length > 1 ? "Abridores responsables" : "Abridor responsable"}{asignadaJefe ? " · asignado por el jefe" : ""}</label>
              <div className="fila">
                {jefe
                  ? <ElegirPersonas id="ab" lista={plantel} elegidos={abZ} vacio="Sin abridor" onChange={cambiarAbridores} />
                  : <div id="ab" style={{ fontSize: 18, fontWeight: 600, paddingTop: 8, flex: 1 }}>{textoAbridores(abZ) || <span className="mut">Sin abridor</span>}</div>}
                {!jefe && !soyAbridor && !asignadaJefe && <button className="btn chico" onClick={() => set(["abridores"], [...abZ, yo])}>Me sumo a esta zona</button>}
              </div>
              {jefe && !plantel.length && <p className="small mut" style={{ margin: "4px 0 0" }}>Crea abridores en <Link href="/usuarios">Usuarios</Link> (rol Apertura) para elegirlos.</p>}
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
              <BoulderCard key={bid} bid={bid} b={b} yo={yo} jefe={jefe} abZ={abZ.length ? abZ : plantel} ap={id!} zona={n} votos={votosDe(votos, n, bid)} estrellas={estrellasDe(votos, n, bid)}
                presas={presas} zonaL={zinfo?.l || String(n)}
                gemelos={bs.filter(([k, x]) => k !== bid && x.presa && x.presa === b.presa).map(([, x]) => x)}
                avisar={setToast} recargar={cargar}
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
            <p className="small" style={{ margin: "10px 0 0" }}>¿Un error de apertura, una caída peligrosa o un accidente? <Link href={`/incidentes?id=${encodeURIComponent(ap?.id || id || "")}&z=${n}`}>Registrar incidente</Link></p>
          </section>

          <details className="sec" id="historial">
            <summary><b>Historial de la zona</b> <span className="mut small">· quién hizo qué y a qué hora</span></summary>
            <ol className="hist">
              {[...(z.historial || [])].reverse().slice(0, 150).map((e, i) => (
                <li key={i}><time>{new Date(e.at).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}</time> <b>{e.who}</b> {e.txt}</li>
              ))}
              {!z.historial?.length && <li className="mut">Sin cambios todavía.</li>}
            </ol>
          </details>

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
                    <Req ok={bs.length > 0 && bs.every(([, x]) => x.presa)} t="Color de presas en todos los boulders (para que los clientes los encuentren)" />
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

function BoulderCard({ bid, b, yo, jefe, abZ, set, del, ap, zona, votos, estrellas, gemelos, presas, zonaL, avisar, recargar }: {
  bid: string; b: Boulder; yo: string; jefe: boolean; gemelos: Boulder[]; presas: PresaDef[]; zonaL: string;
  abZ: string[]; set: (p: string[], v: unknown) => void; del: () => void;
  ap: string; zona: number; votos: { facil: number; justo: number; dificil: number }; estrellas: { n: number; prom: number };
  avisar: (t: string) => void; recargar: () => void;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const fotoUrl = b.foto ? `/api/foto?id=${encodeURIComponent(ap)}&n=${zona}&b=${bid}&v=${b.foto}` : "";
  const totalVotos = votos.facil + votos.justo + votos.dificil;
  const lectura = lecturaVotos(votos);
  async function subir(f?: File | null) {
    if (!f) return;
    setSubiendo(true);
    try {
      const data = await comprimir(f);
      await api(`/api/foto?id=${encodeURIComponent(ap)}&n=${zona}&b=${bid}`, { method: "POST", body: JSON.stringify({ data }) });
      recargar();
    } catch (e) { avisar((e as Error).message || "No se pudo subir la foto."); }
    setSubiendo(false);
  }
  const e = estadoBoulder(b);
  const h = alturaInfo(b);
  const c = colorDe(b.color);
  const pr = presaEn(presas, b.presa);
  const abridorOk = ABRIDOR_CHECKS.every((i) => b.abridorChecks?.[i.k]);
  const revMismo = b.revisor.trim() !== "" && mismo(b.revisor, b.abridor);
  const puedoRevisar = !mismo(yo, b.abridor);
  const [abierto, setAbierto] = useState(e !== "Aprobado");
  return (
    <details className="bl" id={`b-${bid}`} style={{ borderColor: c?.hex }} open={abierto}
      onToggle={(ev) => setAbierto((ev.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <b>Boulder {b.n}</b>
        <span className="mut small" title="Código para la chapa y los reportes">{codigo(zonaL, b.n)}</span>
        {c && <span className="pill" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(b.nivel)} · {b.nivel === "-" ? c.menos : b.nivel === "+" ? c.mas : c.v}</span>}
        {pr ? <span className="pill presa"><i style={{ background: fondoPresa(pr) }} />{textoPresa(pr)}</span> : <span className="pill rojo">Falta color de presas</span>}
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
          <h4 style={{ marginTop: 10 }}>Color de presas</h4>
          <div className="chips">
            {presas.map((x) => (
              <button key={x.id} className={`chip ${b.presa === x.id ? "on" : ""}`} style={estiloPresa(x, 3)}
                onClick={() => set(["presa"], b.presa === x.id ? "" : x.id)} aria-pressed={b.presa === x.id}>{x.nombre}</button>
            ))}
          </div>
          {!b.presa && <div className="aviso mal">Marca el color de presas: así los clientes encuentran este boulder en la app.</div>}
          {gemelos.length > 0 && <div className="aviso jefe">En esta zona también hay {gemelos.length === 1 ? "otro boulder" : `${gemelos.length} boulders`} con {textoPresa(pr).toLowerCase()} ({gemelos.map((g) => `${g.color || "sin color"} ${signo(g.nivel)}`.trim()).join(", ")}). Los clientes los distinguirán por el color de chapa{gemelos.some((g) => g.color === b.color) ? ", pero aquí hasta la chapa coincide: conviene cambiar uno" : ""}.</div>}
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
          {jefe && abZ.length > 1
            ? <h4 className="fila" style={{ gap: 8 }}>Abridor:
                <select aria-label="Abridor del boulder" style={{ width: "auto", padding: "4px 8px" }} value={b.abridor} onChange={(ev) => set(["abridor"], ev.target.value)}>
                  {!abZ.some((x) => mismo(x, b.abridor)) && <option value={b.abridor}>{b.abridor || "—"}</option>}
                  {abZ.map((x) => <option key={x} value={x}>{x}</option>)}
                </select></h4>
            : <h4>Abridor: {b.abridor || "—"}</h4>}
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
          <div className="fila" style={{ minHeight: 44 }}>
            {b.revisor ? <span>Revisa <b>{b.revisor}</b></span> : <span className="mut">Sin revisor todavía</span>}
            {!b.revisor && puedoRevisar && abridorOk && <button className="btn chico pri" onClick={() => set(["revisor"], yo)}>Reviso yo</button>}
            {b.revisor && (mismo(b.revisor, yo) || jefe) && <button className="btn chico" onClick={() => set(["revisor"], "")}>Soltar revisión</button>}
          </div>
          {!b.revisor && !puedoRevisar && <p className="small mut" style={{ margin: "4px 0 0" }}>Lo revisa otro abridor desde su teléfono.</p>}
          {revMismo && <div className="aviso mal">El revisor tiene que ser otro abridor.</div>}
          {REVISION_CHECKS.map((i) => {
            const dis = !abridorOk || !b.revisor.trim() || revMismo || (!jefe && !mismo(b.revisor, yo));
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
      <div className="grid" style={{ marginTop: 12 }}>
        <div className="col">
          <h4>Foto</h4>
          {fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fotoUrl} alt={`Foto del boulder ${b.n}`} className="foto" loading="lazy" />
          ) : <p className="small mut" style={{ margin: "2px 0 6px" }}>Para el registro, el mantenimiento y redes.</p>}
          <div className="fila">
            <label className="btn chico" style={{ cursor: "pointer" }}>
              {subiendo ? "Subiendo…" : fotoUrl ? "Cambiar foto" : "Sacar foto"}
              <input type="file" accept="image/*" capture="environment" hidden disabled={subiendo} onChange={(e) => subir(e.target.files?.[0])} />
            </label>
            {fotoUrl && <button className="btn chico" onClick={async () => { try { await api(`/api/foto?id=${encodeURIComponent(ap)}&n=${zona}&b=${bid}`, { method: "DELETE" }); recargar(); } catch (e) { avisar((e as Error).message); } }}>Quitar</button>}
          </div>
        </div>
        <div className="col">
          <h4>Lo que dicen los escaladores</h4>
          {estrellas.n > 0 && <p style={{ margin: "2px 0 6px" }}><b>{fmtEstrellas(estrellas.prom)}</b> <span className="stars">{"★".repeat(Math.round(estrellas.prom))}{"☆".repeat(5 - Math.round(estrellas.prom))}</span> <span className="mut small">({estrellas.n} votos)</span></p>}
          {totalVotos || estrellas.n ? (
            <>
              <div className="votos">
                {([["facil", "Fácil", "#8BCB4C"], ["justo", "Justo", "#375B9A"], ["dificil", "Difícil", "#DD4236"]] as const).map(([k, t, c]) => (
                  <div key={k}><span>{t}</span><i style={{ width: `${(votos[k] / totalVotos) * 100}%`, background: c }} /><b>{votos[k]}</b></div>
                ))}
              </div>
              {lectura && <div className="aviso jefe">{lectura}. Revisa si corresponde cambiar el nivel o el color.</div>}
            </>
          ) : <p className="small mut" style={{ margin: "2px 0" }}>Aún sin votos. Los clientes califican desde el QR del gimnasio.</p>}
        </div>
      </div>
      <div className="fila" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button className="btn chico" onClick={del} aria-label={`Borrar boulder ${b.n}`}>Borrar boulder</button>
      </div>
    </details>
  );
}
