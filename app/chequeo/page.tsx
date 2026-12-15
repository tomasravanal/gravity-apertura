"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { Campo } from "@/components/Campo";
import { api, fechaCorta } from "@/lib/cliente";
import { useCambios } from "@/lib/sync";
import { useZona } from "@/lib/useZona";
import { fondoPresa, presaEn, type ZonaDef } from "@/lib/gimnasio";
import { REVISION_CHECKS, REVISION_CORTO, ZONA_CHECKS, altLabel } from "@/lib/protocolo";
import { alturaInfo, codigo, colorDe, estadoBoulder, ordenBoulders, resumenZona, tonoEstado } from "@/lib/estado";
import { signo, totalZona, type Plan } from "@/lib/plan";
import { abridoresZona, textoAbridores, type Apertura, type Boulder, type Op, type Sesion, type Zona } from "@/lib/types";

type Lista = { sesion: Sesion | null; id: string | null; aperturas: Apertura[]; zonasDef?: ZonaDef[]; zonas: Record<string, Zona>; plan: Plan | null };

// Chequeo de zona: el jefe de abridores o un administrador revisa la zona y cada boulder, y aprueba.
export default function Chequeo() {
  const [id, setId] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const [lista, setLista] = useState<Lista | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setId(q.get("id")); setN(Number(q.get("n")) || 0);
  }, []);
  const cargarLista = useCallback(async () => {
    try {
      const j = await api<Lista>(`/api/aperturas${id ? `?id=${encodeURIComponent(id)}` : ""}`);
      setLista(j);
      if (!id && j.id) setId(j.id);
    } catch (e) { setErr((e as Error).message); }
  }, [id]);
  useCambios(id, cargarLista);
  // En computador abre de inmediato la zona que más necesita al jefe
  useEffect(() => {
    if (!lista || n || window.innerWidth <= 720) return;
    const zd = lista.zonasDef || [];
    const est = (k: number) => resumenZona(lista.zonas[k] as Zona, totalZona(lista.plan, k)).estado;
    const orden = ["Lista para chequeo", "En chequeo", "Corregir", "Abriendo"];
    for (const e of orden) { const f = zd.find((x) => est(x.n) === e); if (f) { setN(f.n); return; } }
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  const zona = useZona(id && n ? id : null, n);

  const elegir = (k: number) => {
    setN(k);
    history.replaceState(null, "", `/chequeo?id=${encodeURIComponent(id || "")}&n=${k}`);
  };

  const s = lista?.sesion;
  if (s && s.r !== "jefe") return (<><Barra s={s} id={id} /><main className="band"><div className="in aviso mal">El chequeo de zona lo hace el jefe de abridores o un administrador.</div></main></>);
  const ap = lista?.aperturas.find((a) => a.id === lista.id);
  const zdef = lista?.zonasDef || [];

  return (
    <>
      <Barra s={s} id={id} />
      <main className="band">
        <div className="in ch-lay">
          <aside className={`ch-zonas ${n ? "con-sel" : ""}`}>
            <div className="mut small">{ap ? `Apertura ${fechaCorta(ap.fecha)} · ${lista?.plan?.modalidad || ap.modalidad || "Liga"}` : err || "Cargando…"}</div>
            <h1 className="ch-h1">Chequeo de <b>zonas</b></h1>
            {zdef.map((zd) => {
              const zz = lista?.zonas[zd.n] as Zona | undefined;
              const meta = totalZona(lista?.plan, zd.n);
              const r = resumenZona(zz as Zona, meta);
              return (
                <button key={zd.n} className={`ch-zi ${n === zd.n ? "sel" : ""}`} onClick={() => elegir(zd.n)}>
                  <b className="ch-zl">{zd.l}</b>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: "block" }}>{zd.nombre}</b>
                    <span className="mut small">{textoAbridores(abridoresZona(zz)) || "Sin abridor"} · {r.completos}/{meta || r.completos} boulders</span>
                  </span>
                  <span className={`pill ${tonoEstado[r.estado]} ch-pill`}>{r.estado === "Abriendo" ? "Abridores trabajando" : r.estado}</span>
                </button>
              );
            })}
            <p className="mut small">Una zona pasa a «Lista para chequeo» cuando sus abridores ingresaron todos los boulders del reparto.</p>
          </aside>
          <section className="ch-det">
            {!n ? <div className="card mut">Elige una zona para revisarla.</div>
              : !zona.z || !zona.d ? <div className="card mut">Cargando la zona…</div>
              : <Detalle z={zona.z} d={zona.d} zl={zona.zinfo?.l || ""} nombre={zona.zinfo?.nombre || ""} n={n} id={id!} guardar={zona.guardar} set={zona.set} volver={() => elegir(0)} />}
          </section>
        </div>
      </main>
      {zona.toast && <div className="toast" role="status">{zona.toast}</div>}
    </>
  );
}

function Detalle({ z, d, zl, nombre, n, id, guardar, set, volver }: {
  z: Zona; d: NonNullable<ReturnType<typeof useZona>["d"]>; zl: string; nombre: string; n: number; id: string;
  guardar: (ops: Op[]) => void; set: (p: string[], v: unknown) => void; volver: () => void;
}) {
  const yo = d.sesion.name;
  const meta = totalZona(d.plan, n);
  const r = resumenZona(z, meta);
  const bs = ordenBoulders(z);
  const porRevisar = r.est.filter((e) => e === "Por revisar").length;
  const incompletos = r.est.filter((e) => e === "Incompleto").length;
  const faltanZona = ZONA_CHECKS.length - r.marcas;
  const pendientes = [
    porRevisar && `${porRevisar} boulder${porRevisar === 1 ? "" : "s"} por revisar`,
    r.corregir && `${r.corregir} por corregir`,
    incompletos && `${incompletos} incompleto${incompletos === 1 ? "" : "s"}`,
    faltanZona && `${faltanZona} punto${faltanZona === 1 ? "" : "s"} del chequeo de la zona`,
    !bs.length && "la zona no tiene boulders",
  ].filter(Boolean);
  return (
    <div className="ch-det-in">
      <button className="lnk ch-volver" onClick={volver}>‹ Todas las zonas</button>
      <div className="ch-head">
        <div>
          <h1 className="ch-h1" style={{ fontSize: 40 }}>{nombre}</h1>
          <div className="mut">{abridoresZona(z).length ? `Abre${abridoresZona(z).length > 1 ? "n" : ""} ${textoAbridores(abridoresZona(z))} · ` : ""}{r.completos} de {Math.max(meta, r.completos)} boulders ingresados · aprobados {r.aprobados} de {bs.length}</div>
        </div>
        <span className={`pill ${tonoEstado[r.estado]}`} style={{ fontSize: 15, padding: "6px 14px" }}>{r.estado}</span>
      </div>

      <div className="card">
        <h2 className="ch-h2">1 · Chequeo de la zona</h2>
        <div className="ch-zchk">
          {ZONA_CHECKS.map((i) => (
            <label key={i.k} className={`it ${z.chequeo?.[i.k] ? "done" : ""}`}>
              <input type="checkbox" checked={!!z.chequeo?.[i.k]} onChange={(e) => set(["chequeo", i.k], e.target.checked)} />
              <span>{i.t}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="ch-tit"><h2 className="ch-h2" style={{ margin: 0 }}>2 · Chequeo de cada boulder</h2><span className="mut small">Mide la altura, toca «Todo OK» si está bien, o «Corregir» y deja una nota al abridor.</span></div>
        {!bs.length && <p className="mut">Los abridores aún no ingresan boulders en esta zona.</p>}
        {bs.length > 0 && (
          <div className="ch-tabla">
            <div className="ch-fila ch-th">
              <span>Cód.</span><span>Chapa y presas</span><span>Altura (m)</span>
              {REVISION_CHECKS.map((i) => <span key={i.k} className="c">{REVISION_CORTO[i.k]}</span>)}
              <span className="c">Expuesto &gt;3 m</span><span />
            </div>
            {bs.map(([bid, b]) => <FilaBoulder key={bid} bid={bid} b={b} zl={zl} presas={d.presas} guardar={guardar} set={set} fotoUrl={b.foto ? `/api/foto?id=${encodeURIComponent(id)}&n=${n}&b=${bid}&v=${b.foto}` : ""} />)}
          </div>
        )}
      </div>

      <div className="card ch-pie">
        <div>
          <b>3 · Aprobar la zona</b>
          <div className="mut small">
            {z.jefe?.aprobado ? `Aprobada por ${z.jefe.por}. Está abierta al público.` : r.listaParaJefe ? "Todo chequeado. Al aprobarla queda abierta al público." : `Se habilita cuando la zona y todos sus boulders están chequeados. Falta: ${pendientes.join(", ")}.`}
          </div>
        </div>
        {z.jefe?.aprobado
          ? <button className="btn" onClick={() => set(["jefe"], { aprobado: false, por: "", at: "" })}>Quitar aprobación</button>
          : <button className="btn pri" disabled={!r.listaParaJefe} onClick={() => set(["jefe"], { aprobado: true, por: yo, at: new Date().toISOString() })}>Aprobar zona y abrir al público</button>}
      </div>
    </div>
  );
}

function FilaBoulder({ bid, b, zl, presas, guardar, set, fotoUrl }: {
  bid: string; b: Boulder; zl: string; presas: NonNullable<ReturnType<typeof useZona>["d"]>["presas"];
  guardar: (ops: Op[]) => void; set: (p: string[], v: unknown) => void; fotoUrl: string;
}) {
  const [nota, setNota] = useState<string | null>(null);
  const c = colorDe(b.color), pr = presaEn(presas, b.presa), e = estadoBoulder(b), h = alturaInfo(b);
  const P = (k: string) => ["boulders", bid, k];
  const todoOk = () => guardar([
    ...REVISION_CHECKS.map((i) => ({ op: "set" as const, path: ["boulders", bid, "revChecks", i.k], value: true })),
    { op: "set", path: P("okJefe"), value: true },
  ]);
  const aprobadoB = e === "Aprobado";
  const puedeOk = e !== "Incompleto" && h.ok;
  return (
    <div className={`ch-fila ch-b ${aprobadoB ? "ok" : e === "Corregir" || e === "Bloqueado" ? "corr" : e === "Incompleto" ? "inc" : "pend"}`}>
      <span className="ch-cod"><b>{codigo(zl, b.n)}</b>{fotoUrl && <a href={fotoUrl} target="_blank" className="small" title="Ver foto"> 📷</a>}<span className="mut small ch-ab">{b.abridor}</span></span>
      <span className="ch-cp">
        {c ? <span className="chapa" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(b.nivel)}</span> : <span className="pill rojo">Sin color</span>}
        {pr ? <span className="ch-pr"><span className="punto-p" style={{ background: fondoPresa(pr) }} /> <span className="small">{pr.nombre}</span></span> : <span className="small" style={{ color: "var(--rojo)" }}>sin presas</span>}
      </span>
      <span className="ch-alt">
        <Campo inputMode="decimal" value={b.altura} placeholder={c ? `máx ${altLabel(c)}` : "m"} onSave={(v) => set(P("altura"), v.trim())} />
        {(b.altura || b.expuesto) && !h.ok && <span className="small" style={{ color: "var(--rojo)" }}>{h.msg}</span>}
        {h.jefe && <span className="small" style={{ color: "#a0640f" }}>Revisar con cuidado</span>}
      </span>
      {REVISION_CHECKS.map((i) => (
        <label key={i.k} className="c ch-ck" title={i.t}>
          <input type="checkbox" checked={!!b.revChecks?.[i.k]} onChange={(ev) => guardar([{ op: "set", path: ["boulders", bid, "revChecks", i.k], value: ev.target.checked }, ...(ev.target.checked ? [] : [{ op: "set" as const, path: P("okJefe"), value: false }])])} />
          <span className="ch-ck-t">{REVISION_CORTO[i.k]}</span>
        </label>
      ))}
      <label className="c ch-ck" title="Tiene una posición expuesta sobre 3 m">
        <input type="checkbox" checked={!!b.expuesto} onChange={(ev) => set(P("expuesto"), ev.target.checked)} />
        <span className="ch-ck-t">Expuesto &gt;3 m</span>
      </label>
      <span className="ch-acc">
        {aprobadoB
          ? <><span className="pill verde">✓ Aprobado</span><button className="lnk small" onClick={() => set(P("okJefe"), false)}>Quitar</button></>
          : <>
              <button className="btn chico pri" disabled={!puedeOk} title={!h.ok ? "Primero mide la altura" : ""} onClick={todoOk}>Todo OK</button>
              <button className="btn chico" onClick={() => setNota(b.corregir || "")}>Corregir</button>
            </>}
      </span>
      {(b.corregir || nota !== null) && (
        <div className="ch-nota">
          {nota === null
            ? <><span className="pill rojo">Nota para {b.abridor || "el abridor"}</span> {b.corregir} <button className="lnk small" onClick={() => set(P("corregir"), "")}>Quitar nota</button></>
            : <div className="fila" style={{ flexWrap: "nowrap", width: "100%" }}>
                <input autoFocus value={nota} placeholder="Qué hay que corregir (ej.: presa de salida girada)" onChange={(ev) => setNota(ev.target.value)} />
                <button className="btn chico pri" disabled={!nota.trim()} onClick={() => { guardar([{ op: "set", path: P("corregir"), value: nota.trim() }, { op: "set", path: P("okJefe"), value: false }]); setNota(null); }}>Enviar</button>
                <button className="btn chico" onClick={() => setNota(null)}>Cancelar</button>
              </div>}
        </div>
      )}
    </div>
  );
}
