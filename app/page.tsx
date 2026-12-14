"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Barra } from "@/components/Barra";
import { api, fechaLarga, hoy } from "@/lib/cliente";
import { COLORES, META_BOULDERS, ZONAS } from "@/lib/protocolo";
import { colorDe, estadoBoulder, necesitaJefe, ordenBoulders, resumenZona, tonoEstado } from "@/lib/estado";
import { zonaVacia, type Apertura, type Sesion, type Zona } from "@/lib/types";

type Datos = { sesion: Sesion | null; aperturas: Apertura[]; id: string | null; zonas: Record<number, Zona> };

export default function Panel() {
  const [d, setD] = useState<Datos | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [nueva, setNueva] = useState(false);
  const [fecha, setFecha] = useState(hoy());
  const [nombre, setNombre] = useState("");

  useEffect(() => { setId(new URLSearchParams(location.search).get("id")); }, []);

  const cargar = useCallback(async () => {
    try {
      const j = await api<Datos>(`/api/aperturas${id ? `?id=${encodeURIComponent(id)}` : ""}`);
      setD(j); setErr("");
    } catch (e) { setErr((e as Error).message); }
  }, [id]);

  useEffect(() => { cargar(); const t = setInterval(cargar, 10000); return () => clearInterval(t); }, [cargar]);

  const res = useMemo(() => {
    if (!d?.id) return [];
    return ZONAS.map((z) => {
      const zona = { ...zonaVacia(), ...(d.zonas?.[z.n] || {}) };
      return { z, zona, r: resumenZona(zona) };
    });
  }, [d]);
  const conteo = useMemo(() => {
    const c: Record<string, number> = {};
    res.forEach(({ r }) => r.bs.forEach((b) => { if (b.color) c[b.color] = (c[b.color] || 0) + 1; }));
    return c;
  }, [res]);

  const jefe = d?.sesion?.r === "jefe";
  const ap = d?.aperturas.find((a) => a.id === d.id);
  const total = res.reduce((a, x) => a + x.r.bs.length, 0);
  const aprob = res.reduce((a, x) => a + x.r.aprobados, 0);
  const listas = res.filter((x) => x.r.estado === "Lista").length;
  const pendJefe = res.flatMap(({ z, zona }) =>
    ordenBoulders(zona).filter(([, b]) => estadoBoulder(b) === "Falta jefe" && necesitaJefe(b)).map(([bid, b]) => ({ z, bid, b })));
  const reportes = res.flatMap(({ z, zona }) => Object.entries(zona.reportes || {}).filter(([, r]) => !r.resuelto).map(([rid, r]) => ({ z, rid, r })));
  const porAprobar = res.filter((x) => x.r.estado === "Por aprobar");

  async function crear() {
    try {
      const j = await api<{ apertura: Apertura }>("/api/aperturas", { method: "POST", body: JSON.stringify({ fecha, nombre }) });
      setNueva(false); setNombre("");
      history.replaceState(null, "", `/?id=${j.apertura.id}`);
      setId(j.apertura.id);
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <>
      <Barra s={d?.sesion} id={d?.id} />
      <header className="band">
        <div className="in top">
          <div>
            <h1>{ap ? <>Apertura del <b>{fechaLarga(ap.fecha)}</b></> : <>Apertura <b>por zona</b></>}</h1>
            <p className="lead">
              {ap?.nombre ? `${ap.nombre}. ` : ""}Cada abridor lleva su zona con la tarjeta. Una zona queda lista para el público cuando todos sus boulders pasan la revisión cruzada y el jefe de abridores la aprueba.
            </p>
          </div>
          <div className="selap">
            {d && d.aperturas.length > 0 && (
              <select aria-label="Apertura" value={d.id || ""} onChange={(e) => { history.replaceState(null, "", `/?id=${e.target.value}`); setId(e.target.value); }}>
                {d.aperturas.map((a) => <option key={a.id} value={a.id}>{a.fecha}{a.nombre ? ` · ${a.nombre}` : ""}</option>)}
              </select>
            )}
            {jefe && <button className="btn" onClick={() => setNueva((v) => !v)}>Nueva apertura</button>}
          </div>
        </div>
        {jefe && nueva && (
          <div className="in sec fila" style={{ alignItems: "flex-end" }}>
            <div><label className="l" htmlFor="f">Fecha</label><input id="f" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div>
            <div style={{ flex: 1, minWidth: 200 }}><label className="l" htmlFor="nm">Nombre (opcional)</label><input id="nm" value={nombre} placeholder="Ej.: Cambio de muro diciembre" onChange={(e) => setNombre(e.target.value)} /></div>
            <button className="btn pri" onClick={crear}>Crear</button>
          </div>
        )}
        {err && <p className="in aviso mal">{err}</p>}
        {d && !d.id && (
          <div className="in sec">
            <h3>Todavía no hay aperturas</h3>
            <p className="mut">{jefe ? "Crea la primera con «Nueva apertura»." : "El jefe de abridores debe crear la apertura del día."}</p>
          </div>
        )}
        {d?.id && (
          <div className="in kpis">
            <div className="kpi"><b>{listas}/{ZONAS.length}</b><span className="mut">zonas listas</span></div>
            <div className="kpi"><b>{aprob}/{total}</b><span className="mut">boulders aprobados</span></div>
            <div className="kpi"><b>{ZONAS.length * META_BOULDERS}</b><span className="mut">meta de boulders ({META_BOULDERS} por zona)</span></div>
            <div className="kpi"><b style={{ color: pendJefe.length + reportes.length + porAprobar.length ? "var(--rojo)" : undefined }}>{pendJefe.length + reportes.length + porAprobar.length}</b><span className="mut">pendientes del jefe</span></div>
          </div>
        )}
      </header>

      {d?.id && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="in">
            <h2>Zonas</h2>
            <div className="zonas">
              {res.map(({ z, zona, r }) => (
                <Link key={z.n} href={`/zona/${z.n}?id=${encodeURIComponent(d.id!)}`} className="zc">
                  <div className="h"><b>{z.nombre}</b><span className={`pill ${tonoEstado[r.estado]}`}>{r.estado}</span></div>
                  <div className="mut small">{zona.abridor ? `Abre ${zona.abridor}` : "Sin abridor asignado"} · {zona.modalidad}</div>
                  <div className="prog"><i style={{ width: `${Math.round(r.progreso * 100)}%` }} /></div>
                  <div className="dots" aria-label="Boulders de la zona">
                    {r.bs.map((b, i) => {
                      const c = colorDe(b.color);
                      return <span key={i} title={`${b.n}. ${b.color || "sin color"} · ${r.est[i]}`} className={`dot ${r.est[i] === "Aprobado" ? "" : "hueco"}`} style={{ background: c?.hex || "var(--line)", borderColor: c?.hex || "var(--line)" }} />;
                    })}
                  </div>
                  <div className="small mut">{r.aprobados}/{r.bs.length} aprobados{r.reportes ? ` · ${r.reportes} reporte${r.reportes > 1 ? "s" : ""}` : ""}</div>
                </Link>
              ))}
            </div>
            <p className="small mut">Círculo lleno: boulder aprobado. Círculo con centro blanco: aún en apertura o revisión.</p>
          </div>
        </section>
      )}

      {d?.id && (pendJefe.length > 0 || reportes.length > 0 || porAprobar.length > 0) && (
        <section className="band white">
          <div className="in">
            <h2>Pendientes del jefe de abridores</h2>
            <div className="alertas">
              {porAprobar.map(({ z }) => (
                <div className="alerta" key={`z${z.n}`}><span><b>{z.nombre}</b> terminó todo y espera tu aprobación para abrir al público.</span><Link className="btn chico pri" href={`/zona/${z.n}?id=${d.id}#aprobacion`}>Revisar zona</Link></div>
              ))}
              {pendJefe.map(({ z, bid, b }) => (
                <div className="alerta" key={bid}><span><b>{z.nombre} · boulder {b.n}</b> ({b.color}, {b.altura} m{b.expuesto ? ", expuesto" : ""}) necesita tu OK de altura o exposición.</span><Link className="btn chico" href={`/zona/${z.n}?id=${d.id}#b-${bid}`}>Ver boulder</Link></div>
              ))}
              {reportes.map(({ z, rid, r }) => (
                <div className="alerta" key={rid}><span><b>{z.nombre}:</b> {r.texto} <span className="mut small">({r.autor})</span></span><Link className="btn chico" href={`/zona/${z.n}?id=${d.id}#reportes`}>Ver reporte</Link></div>
              ))}
            </div>
          </div>
        </section>
      )}

      {d?.id && (
        <section className="band">
          <div className="in">
            <h2>Mezcla de colores en el gimnasio</h2>
            <p className="lead" style={{ marginTop: 0 }}>Cuántos boulders hay de cada color sumando todas las zonas, para equilibrar los niveles.</p>
            <div className="sec mezcla">
              {COLORES.map((c) => {
                const max = Math.max(1, ...COLORES.map((x) => conteo[x.c] || 0));
                return (
                  <div className="mz" key={c.c}>
                    <span>{c.c} <span className="mut small">{c.v}</span></span>
                    <i style={{ width: `${((conteo[c.c] || 0) / max) * 100}%`, background: c.hex, border: c.c === "Negro" ? "1px solid #555" : undefined }} />
                    <b>{conteo[c.c] || 0}</b>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
