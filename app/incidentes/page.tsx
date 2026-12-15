"use client";
import { useEffect, useMemo, useState } from "react";
import { Barra } from "@/components/Barra";
import { api, fechaHora, fechaCorta, fechaLarga } from "@/lib/cliente";
import { elegirGym, zonaN, zonasDe } from "@/lib/gimnasio";
import { codigo, ordenBoulders } from "@/lib/estado";
import { GRAVEDADES, TIPOS, tipoDe, type Gravedad, type Incidente } from "@/lib/incidentes";
import { abridoresZona, type Apertura, type Sesion, type Zona } from "@/lib/types";

type Datos = { sesion: Sesion; gym: string; gimnasios: { id: string; nombre: string }[]; incidentes: Incidente[]; aperturas: Apertura[]; equipo: string[] };
const TONO: Record<Gravedad, string> = { leve: "gris", media: "amarillo", grave: "rojo" };

export default function Incidentes() {
  const [d, setD] = useState<Datos | null>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  // formulario
  const [apertura, setApertura] = useState("");
  const [zona, setZona] = useState("");
  const [boulders, setBoulders] = useState<{ cod: string; abridor: string; txt: string }[]>([]);
  const [boulder, setBoulder] = useState("");
  const [abridor, setAbridor] = useState("");
  const [tipo, setTipo] = useState("");
  const [gravedad, setGravedad] = useState<Gravedad>("leve");
  const [desc, setDesc] = useState("");
  // filtros
  const [fEstado, setFEstado] = useState<"abierto" | "todos">("todos");
  const [fAbridor, setFAbridor] = useState("");
  const [fTipo, setFTipo] = useState("");

  const cargar = async () => {
    const j = await api<Datos>("/api/incidentes");
    setD(j);
    return j;
  };
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    cargar().then((j) => {
      const id = q.get("id");
      setApertura(id && j.aperturas.some((a) => a.id === id) ? id : j.aperturas[0]?.id || "");
      if (q.get("z")) setZona(q.get("z")!);
      if (q.get("abridor")) setFAbridor(q.get("abridor")!);
    }).catch((e) => setErr(e.message));
  }, []);

  // Al elegir zona, trae sus boulders para poder marcar cuál y a quién
  useEffect(() => {
    setBoulders([]); setBoulder("");
    if (!apertura || !zona) return;
    api<{ zona: Zona }>(`/api/zona?id=${encodeURIComponent(apertura)}&n=${zona}`).then(({ zona: z }) => {
      const l = zonaN(zonasDe(d?.aperturas.find((a) => a.id === apertura)), zona)?.l || zona;
      setBoulders(ordenBoulders(z).map(([, b]) => ({ cod: codigo(l, b.n), abridor: b.abridor, txt: `${codigo(l, b.n)} · ${b.color || "sin color"}${b.nivel ? ` ${b.nivel === "+" ? "+" : "−"}` : ""}${b.abridor ? ` · ${b.abridor}` : ""}` })));
      const abz = abridoresZona(z);
      if (abz.length === 1 && !abridor) setAbridor(abz[0]);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apertura, zona]);

  const jefe = d?.sesion.r === "jefe";
  const nombres = useMemo(() => Array.from(new Set([...(d?.equipo || []), ...(d?.incidentes || []).map((i) => i.abridor).filter(Boolean)])).sort(), [d]);
  const lista = (d?.incidentes || []).filter((i) => (fEstado === "todos" || i.estado === "abierto") && (!fAbridor || i.abridor.toLowerCase() === fAbridor.toLowerCase()) && (!fTipo || i.tipo === fTipo));
  const abiertos = (d?.incidentes || []).filter((i) => i.estado === "abierto").length;
  const graves = (d?.incidentes || []).filter((i) => i.gravedad === "grave").length;

  async function registrar(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setOk("");
    try {
      await api("/api/incidentes", { method: "POST", body: JSON.stringify({ apertura, zona, boulder, abridor, tipo, gravedad, desc }) });
      setDesc(""); setTipo(""); setBoulder(""); setGravedad("leve");
      setOk("Incidente registrado. Gracias por avisar: así aprendemos todos.");
      await cargar();
    } catch (e) { setErr((e as Error).message); }
  }
  async function cambiar(body: object) {
    try { await api("/api/incidentes", { method: "PATCH", body: JSON.stringify(body) }); await cargar(); } catch (e) { setErr((e as Error).message); }
  }
  async function borrar(id: string) {
    try { await api(`/api/incidentes?id=${encodeURIComponent(id)}`, { method: "DELETE" }); await cargar(); } catch (e) { setErr((e as Error).message); }
  }

  return (
    <>
      <Barra s={d?.sesion} />
      <header className="band">
        <div className="in">
          <h1>Registro de <b>incidentes</b></h1>
          <p className="lead">Errores, riesgos y accidentes de cada apertura. No es para castigar: queda guardado para ver qué se repite, apoyar a quien lo necesite y que la próxima apertura salga mejor.</p>
          {jefe && d && (
            <div className="kpis">
              <div className="kpi"><b style={{ color: abiertos ? "var(--rojo)" : undefined }}>{abiertos}</b><span className="mut">abiertos</span></div>
              <div className="kpi"><b>{d.incidentes.length}</b><span className="mut">registrados en total</span></div>
              <div className="kpi"><b>{graves}</b><span className="mut">graves</span></div>
            </div>
          )}
        </div>
      </header>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <form className="sec" onSubmit={registrar}>
            <h3 style={{ marginTop: 0 }}>Registrar un incidente</h3>
            <div className="grid-inc">
              {(d?.gimnasios.length || 0) > 1 && <div><label className="l" htmlFor="ig">Gimnasio</label>
                <select id="ig" value={d?.gym} onChange={async (e) => { elegirGym(e.target.value); setZona(""); const j = await cargar(); setApertura(j.aperturas[0]?.id || ""); }}>
                  {d?.gimnasios.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
                </select></div>}
              <div><label className="l" htmlFor="ia">Apertura</label>
                <select id="ia" value={apertura} onChange={(e) => setApertura(e.target.value)}>
                  {d?.aperturas.map((a) => <option key={a.id} value={a.id}>{fechaCorta(a.fecha)}{a.nombre ? ` · ${a.nombre}` : ""}</option>)}
                </select></div>
              <div><label className="l" htmlFor="iz">Zona</label>
                <select id="iz" value={zona} onChange={(e) => setZona(e.target.value)}>
                  <option value="">Sin zona / general</option>
                  {zonasDe(d?.aperturas.find((a) => a.id === apertura)).map((z) => <option key={z.n} value={z.n}>{z.nombre}</option>)}
                </select></div>
              <div><label className="l" htmlFor="ib">Boulder (opcional)</label>
                <select id="ib" value={boulder} disabled={!boulders.length} onChange={(e) => { setBoulder(e.target.value); const b = boulders.find((x) => x.cod === e.target.value); if (b?.abridor) setAbridor(b.abridor); }}>
                  <option value="">{zona ? (boulders.length ? "Ninguno en particular" : "La zona no tiene boulders") : "Elige una zona primero"}</option>
                  {boulders.map((b) => <option key={b.cod} value={b.cod}>{b.txt}</option>)}
                </select></div>
              <div><label className="l" htmlFor="ip">Abridor involucrado</label>
                <select id="ip" value={abridor} onChange={(e) => setAbridor(e.target.value)}>
                  <option value="">Nadie en particular</option>
                  {abridor && !(d?.equipo || []).some((n) => n.toLowerCase() === abridor.toLowerCase()) && <option value={abridor}>{abridor}</option>}
                  {(d?.equipo || []).map((n) => <option key={n} value={n}>{n}</option>)}
                </select></div>
            </div>
            <label className="l" style={{ marginTop: 12 }}>Tipo</label>
            <div className="tipos">
              {TIPOS.map((t) => <button type="button" key={t.k} className={`btn chico ${tipo === t.k ? "pri" : ""}`} onClick={() => setTipo(t.k)}>{t.t}</button>)}
            </div>
            <label className="l" style={{ marginTop: 12 }}>Gravedad</label>
            <div className="fila">
              {GRAVEDADES.map((g) => <button type="button" key={g.k} className={`btn chico ${gravedad === g.k ? (g.k === "grave" ? "peligro" : "pri") : ""}`} onClick={() => setGravedad(g.k)}>{g.t}</button>)}
            </div>
            <label className="l" htmlFor="idesc" style={{ marginTop: 12 }}>Qué pasó</label>
            <textarea id="idesc" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ej.: la presa de salida del C-04 giró al cargarla en la revisión. No hubo caída." />
            <div className="fila" style={{ marginTop: 12 }}>
              <button className="btn pri" disabled={!tipo || !desc.trim() || !apertura}>Registrar</button>
              {!jefe && <span className="mut small">Lo ve el jefe de abridores y la persona involucrada.</span>}
            </div>
            {ok && <p className="aviso bien">{ok}</p>}
            {err && <p className="aviso mal">{err}</p>}
          </form>

          <div className="fila" style={{ marginTop: 24, alignItems: "center" }}>
            <h2 style={{ margin: 0, flex: 1 }}>{jefe ? "Incidentes" : "Tus incidentes"}</h2>
            <select aria-label="Estado" style={{ width: "auto" }} value={fEstado} onChange={(e) => setFEstado(e.target.value as "abierto" | "todos")}>
              <option value="todos">Todos</option><option value="abierto">Solo abiertos</option>
            </select>
            {jefe && <select aria-label="Abridor" style={{ width: "auto" }} value={fAbridor} onChange={(e) => setFAbridor(e.target.value)}>
              <option value="">Todo el equipo</option>{nombres.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>}
            <select aria-label="Tipo" style={{ width: "auto" }} value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
              <option value="">Todos los tipos</option>{TIPOS.map((t) => <option key={t.k} value={t.k}>{t.t}</option>)}
            </select>
          </div>
          {d && !lista.length && <p className="mut">No hay incidentes con estos filtros.</p>}
          {lista.map((i) => <Tarjeta key={i.id} i={i} jefe={jefe} cambiar={cambiar} borrar={borrar} zona={i.zona ? zonaN(zonasDe(d?.aperturas.find((a) => a.id === i.apertura)), i.zona)?.nombre || `Zona ${i.zona}` : ""} />)}
        </div>
      </section>
    </>
  );
}

function Tarjeta({ i, jefe, cambiar, borrar, zona }: { i: Incidente; zona: string; jefe: boolean; cambiar: (b: object) => Promise<void>; borrar: (id: string) => Promise<void> }) {
  const [accion, setAccion] = useState(i.accion);
  const [seguro, setSeguro] = useState(false);
  const t = tipoDe(i.tipo);
  return (
    <div className={`sec inc ${i.estado}`}>
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <div className="fila">
          <span className={`pill ${TONO[i.gravedad]}`}>{GRAVEDADES.find((g) => g.k === i.gravedad)?.t}</span>
          <b>{t.t}</b>
          {i.estado === "cerrado" ? <span className="pill verde">Cerrado</span> : <span className="pill morado">Abierto</span>}
        </div>
        <span className="mut small">Apertura {fechaLarga(i.fecha)}{zona ? ` · ${zona}` : ""}{i.boulder ? ` · ${i.boulder}` : ""}</span>
      </div>
      <p style={{ margin: "10px 0 6px" }}>{i.desc}</p>
      <p className="mut small" style={{ margin: 0 }}>
        {i.abridor ? <>Involucrado: <b>{i.abridor}</b> · </> : null}Lo registró {i.reporta} el {fechaHora(i.at)}
      </p>
      {i.estado === "cerrado" && i.accion && <p className="aviso bien"><b>Acción acordada:</b> {i.accion} <span className="mut">({i.cerradoPor})</span></p>}
      {i.estado === "abierto" && !jefe && <p className="aviso jefe">Sugerencia: {t.apoyo}</p>}
      {jefe && (
        <div style={{ marginTop: 10 }}>
          {i.estado === "abierto" ? (
            <>
              <label className="l" htmlFor={`ac-${i.id}`}>Acción para que no se repita</label>
              <textarea id={`ac-${i.id}`} rows={2} value={accion} onChange={(e) => setAccion(e.target.value)} placeholder={t.apoyo} />
              <div className="fila" style={{ marginTop: 8 }}>
                <button className="btn pri chico" onClick={() => cambiar({ id: i.id, estado: "cerrado", accion: accion.trim() || t.apoyo })}>Cerrar incidente</button>
                {seguro ? <button className="btn peligro chico" onClick={() => borrar(i.id)}>Confirmar: borrar</button> : <button className="btn chico" onClick={() => setSeguro(true)}>Borrar (registrado por error)</button>}
              </div>
            </>
          ) : (
            <button className="btn chico" onClick={() => cambiar({ id: i.id, estado: "abierto" })}>Reabrir</button>
          )}
        </div>
      )}
    </div>
  );
}
