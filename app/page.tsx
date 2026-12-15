"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Barra } from "@/components/Barra";
import { api, fechaCorta, fechaLarga, hoy } from "@/lib/cliente";
import { Fecha } from "@/components/Fecha";
import { useCambios } from "@/lib/sync";
import { ListaRanking, armarRanking } from "@/components/Ranking";
import { EquipoApertura, equipoDe, equipoInicial, type Eq } from "@/components/EquipoApertura";
import { COLORES, type Modalidad } from "@/lib/protocolo";
import { MODALIDADES_BASE, ZONAS_BASE, elegirGym, metaDe, type ModalidadDef, type PresaDef, type ZonaDef } from "@/lib/gimnasio";
import { CLAVES, deClave, mezclaDe, mezclaPara, signo, totalMezcla, totalPlan, totalZona, type Mezcla, type Plan } from "@/lib/plan";
import { codigo, colorDe, estadoBoulder, lecturaVotos, necesitaJefe, ordenBoulders, resumenZona, ritmo, tonoEstado, votosDe } from "@/lib/estado";
import { nombres, participantes, zonaVacia, type Apertura, type Borrada, type Sesion, type Zona } from "@/lib/types";

type GymLite = { id: string; nombre: string; zonas: ZonaDef[]; modalidades?: ModalidadDef[] };
type Datos = { sesion: Sesion | null; gimnasios?: GymLite[]; gym?: string; presas?: PresaDef[]; modalidades?: ModalidadDef[]; zonasDef?: ZonaDef[]; aperturas: Apertura[]; papelera?: Borrada[]; plantel?: string[]; id: string | null; zonas: Record<number, Zona>; plan: Plan | null; votos: Record<string, number> };

export default function Panel() {
  const [d, setD] = useState<Datos | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [nueva, setNueva] = useState(false);
  const [fecha, setFecha] = useState(hoy());
  const [nombre, setNombre] = useState("");
  const [modNueva, setModNueva] = useState<Modalidad>("Liga");
  const [mezcla, setMezcla] = useState<Mezcla | null>(null);
  const [editar, setEditar] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [purgando, setPurgando] = useState<string | null>(null);
  const [eqNueva, setEqNueva] = useState<Eq>({ zonas: {}, apoyo: [] });
  const [eqEdit, setEqEdit] = useState<Eq>({ zonas: {}, apoyo: [] });
  const [gymNueva, setGymNueva] = useState("");

  useEffect(() => { setId(new URLSearchParams(location.search).get("id")); }, []);

  const cargar = useCallback(async () => {
    try {
      const j = await api<Datos>(`/api/aperturas${id ? `?id=${encodeURIComponent(id)}` : ""}`);
      setD(j); setErr("");
    } catch (e) { setErr((e as Error).message); }
  }, [id]);

  useCambios(id ?? d?.id ?? null, cargar);

  const ZONAS = d?.zonasDef?.length ? d.zonasDef : ZONAS_BASE;
  const gymAct = d?.gimnasios?.find((g) => g.id === d.gym);
  const zonasNueva = d?.gimnasios?.find((g) => g.id === (gymNueva || d?.gym))?.zonas || ZONAS;
  const modsNueva = d?.gimnasios?.find((g) => g.id === (gymNueva || d?.gym))?.modalidades || d?.modalidades || MODALIDADES_BASE;
  const modNuevaOk = modsNueva.some((m) => m.nombre === modNueva) ? modNueva : modsNueva[0]?.nombre || "";
  const res = useMemo(() => {
    if (!d?.id) return [];
    const ZONAS = d.zonasDef?.length ? d.zonasDef : ZONAS_BASE;
    return ZONAS.map((z) => {
      const zona = { ...zonaVacia(), ...(d.zonas?.[z.n] || {}) };
      return { z, zona, r: resumenZona(zona, totalZona(d.plan, z.n)) };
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
  const pendJefe: { z: ZonaDef; bid: string; b: Zona["boulders"][string] }[] = [];
  const reportes = res.flatMap(({ z, zona }) => Object.entries(zona.reportes || {}).filter(([, r]) => !r.resuelto).map(([rid, r]) => ({ z, rid, r })));
  // zonas que esperan el chequeo del jefe (los abridores ya ingresaron todo) o listas para aprobar
  const porAprobar = res.filter((x) => x.r.estado === "Lista para chequeo" || (x.r.listaParaJefe && x.r.estado !== "Lista"));

  async function plan(body: Record<string, unknown>) {
    if (!d?.id) return;
    try {
      const j = await api<{ plan: Plan }>("/api/plan", { method: "PATCH", body: JSON.stringify({ id: d.id, ...body }) });
      setD((cur) => (cur ? { ...cur, plan: j.plan } : cur));
    } catch (e) { setErr((e as Error).message); }
  }
  const mod: Modalidad = d?.plan?.modalidad || ap?.modalidad || "Liga";
  const meta = totalPlan(d?.plan);
  const mods = d?.modalidades || MODALIDADES_BASE;
  // meta de la modalidad: la guardada en la apertura o, si se cambió, la del gimnasio
  const metaMod = ap && ap.modalidad === mod ? metaDe(ap) : mods.find((m) => m.nombre === mod)?.boulders || metaDe(ap);
  const opcionesMod = mods.some((m) => m.nombre === mod) ? mods : [{ nombre: mod, boulders: metaMod }, ...mods];

  async function crear() {
    try {
      const j = await api<{ apertura: Apertura }>("/api/aperturas", { method: "POST", body: JSON.stringify({ fecha, nombre, modalidad: modNuevaOk, gym: gymNueva || d?.gym, ...eqNueva }) });
      setNueva(false); setNombre("");
      if (gymNueva && gymNueva !== d?.gym) elegirGym(gymNueva);
      history.replaceState(null, "", `/?id=${j.apertura.id}`);
      setId(j.apertura.id);
    } catch (e) { setErr((e as Error).message); }
  }

  async function gestionar(metodo: "DELETE" | "PATCH", body?: object) {
    try {
      const url = metodo === "DELETE" ? `/api/aperturas?id=${encodeURIComponent(d!.id!)}` : "/api/aperturas";
      await api(url, { method: metodo, body: body ? JSON.stringify(body) : undefined });
      setConfirmar(false); setPurgando(null);
      if (metodo === "DELETE") { setEditar(false); history.replaceState(null, "", "/"); setId(null); }
      await cargar();
    } catch (e) { setErr((e as Error).message); }
  }
  const nBoulders = res.reduce((t, x) => t + x.r.bs.length, 0);
  const papelera = d?.papelera || [];

  return (
    <>
      <Barra s={d?.sesion} id={d?.id} />
      <header className="band">
        <div className="in top">
          <div>
            <h1>{ap ? <>Apertura del <b>{fechaLarga(ap.fecha)}</b></> : <>Apertura <b>por zona</b></>}</h1>
            <p className="lead">
              {(d?.gimnasios?.length || 0) > 1 && gymAct ? <><b>{gymAct.nombre}</b> · </> : null}{ap ? <><b>{mod}</b> · {meta} boulders. </> : null}{ap?.nombre ? `${ap.nombre}. ` : ""}Cada abridor lleva su zona con la tarjeta. Una zona queda lista para el público cuando todos sus boulders pasan la revisión cruzada y el jefe de abridores la aprueba.
            </p>
          </div>
          <div className="selap">
            {d && d.aperturas.length > 0 && (
              <select aria-label="Apertura" value={d.id || ""} onChange={(e) => { history.replaceState(null, "", `/?id=${e.target.value}`); setId(e.target.value); }}>
                {d.aperturas.map((a) => <option key={a.id} value={a.id}>{fechaCorta(a.fecha)}{a.nombre ? ` · ${a.nombre}` : ""}</option>)}
              </select>
            )}
            {d?.id && <a className="btn" href={`/api/export?id=${encodeURIComponent(d.id)}`}>Descargar registro (CSV)</a>}
            {jefe && <button className="btn" onClick={() => { setNueva((v) => !v); setEditar(false); setGymNueva(d?.gym || ""); setEqNueva(equipoInicial(d?.aperturas[0], d?.plantel || [])); }}>Nueva apertura</button>}
            {jefe && d?.id && <button className="btn" onClick={() => { setEditar((v) => !v); setNueva(false); setConfirmar(false); setNuevoNombre(ap?.nombre || ""); setEqEdit(equipoDe(ap, d?.plantel || [])); }}>Equipo, editar o eliminar</button>}
          </div>
        </div>
        {jefe && nueva && (
          <div className="in sec fila" style={{ alignItems: "flex-end" }}>
            {(d?.gimnasios?.length || 0) > 1 && <div><label className="l" htmlFor="gn">Gimnasio</label><select id="gn" value={gymNueva || d?.gym} onChange={(e) => { setGymNueva(e.target.value); setEqNueva({ zonas: {}, apoyo: [] }); }}>{d?.gimnasios?.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}</select></div>}
            <div><label className="l" htmlFor="f">Fecha</label><Fecha id="f" value={fecha} onChange={setFecha} /></div>
            <div><label className="l" htmlFor="md">Modalidad</label><select id="md" value={modNuevaOk} onChange={(e) => setModNueva(e.target.value as Modalidad)}>{modsNueva.map((m) => <option key={m.nombre} value={m.nombre}>{m.nombre} · {m.boulders} boulders</option>)}</select></div>
            <div style={{ flex: 1, minWidth: 200 }}><label className="l" htmlFor="nm">Nombre (opcional)</label><input id="nm" value={nombre} placeholder="Ej.: Cambio de muro diciembre" onChange={(e) => setNombre(e.target.value)} /></div>
          </div>
        )}
        {jefe && nueva && (
          <div className="in sec" style={{ marginTop: 0 }}>
            <EquipoApertura plantel={d?.plantel || []} eq={eqNueva} onChange={setEqNueva} zonas={zonasNueva} />
            <button className="btn pri" style={{ marginTop: 12 }} onClick={crear}>Crear apertura</button>
          </div>
        )}
        {jefe && editar && ap && (
          <div className="in sec">
            <div className="fila" style={{ alignItems: "flex-end" }}>
              <div style={{ flex: 1, minWidth: 200 }}><label className="l" htmlFor="rn">Nombre de la apertura del {fechaLarga(ap.fecha)}</label><input id="rn" value={nuevoNombre} placeholder="Ej.: Cambio de muro diciembre" onChange={(e) => setNuevoNombre(e.target.value)} /></div>
              <button className="btn pri" onClick={() => gestionar("PATCH", { accion: "nombre", id: ap.id, nombre: nuevoNombre }).then(() => setEditar(false))}>Guardar nombre</button>
            </div>
            <div className="borrar">
              <EquipoApertura plantel={d?.plantel || []} eq={eqEdit} onChange={setEqEdit} zonas={ZONAS} />
              <button className="btn pri" style={{ marginTop: 10 }} onClick={() => gestionar("PATCH", { accion: "equipo", id: ap.id, ...eqEdit }).then(() => setEditar(false))}>Guardar equipo</button>
            </div>
            <div className="borrar">
              {!confirmar ? (
                <button className="btn peligro" onClick={() => setConfirmar(true)}>Eliminar esta apertura</button>
              ) : (
                <div className="aviso mal">
                  <p><b>¿Eliminar la apertura del {fechaLarga(ap.fecha)}?</b> {nBoulders ? `Tiene ${nBoulders} boulder${nBoulders === 1 ? "" : "s"} registrado${nBoulders === 1 ? "" : "s"}, con sus revisiones, fotos y votos.` : "No tiene boulders registrados."} Queda 30 días en la papelera por si fue un error.</p>
                  <div className="fila" style={{ marginTop: 8 }}>
                    <button className="btn peligro" onClick={() => gestionar("DELETE")}>Sí, eliminar</button>
                    <button className="btn" onClick={() => setConfirmar(false)}>Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {jefe && papelera.length > 0 && (
          <details className="in papelera">
            <summary>Papelera · {papelera.length} apertura{papelera.length === 1 ? "" : "s"} eliminada{papelera.length === 1 ? "" : "s"}</summary>
            <p className="mut">Se borran para siempre a los 30 días de eliminadas.</p>
            {papelera.map((a) => (
              <div key={a.id} className="fila pap">
                <span style={{ flex: 1, minWidth: 200 }}><b>{fechaLarga(a.fecha)}</b>{a.nombre ? ` · ${a.nombre}` : ""} <span className="mut">· {a.boulders} boulders · la eliminó {a.por} el {fechaLarga(a.borradaAt.slice(0, 10))}</span></span>
                <button className="btn" onClick={() => gestionar("PATCH", { accion: "restaurar", id: a.id })}>Restaurar</button>
                {purgando === a.id
                  ? <button className="btn peligro" onClick={() => gestionar("PATCH", { accion: "purgar", id: a.id })}>Confirmar: borrar para siempre</button>
                  : <button className="btn" onClick={() => setPurgando(a.id)}>Borrar para siempre</button>}
              </div>
            ))}
          </details>
        )}
        {err && <p className="in aviso mal">{err}</p>}
        {!jefe && ap && d?.sesion && <MiTurno ap={ap} yo={d.sesion.name} zonas={ZONAS} />}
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
            <div className="kpi"><b>{total}/{meta}</b><span className="mut">boulders abiertos · meta {mod}</span></div>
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
                  <div className="mut small">{zona.abridor ? `Abre ${zona.abridor}` : "Sin abridor asignado"} · {mod}</div>
                  <div className="prog"><i style={{ width: `${Math.round(r.progreso * 100)}%` }} /></div>
                  <div className="dots" aria-label="Boulders de la zona">
                    {r.bs.map((b, i) => {
                      const c = colorDe(b.color);
                      return <span key={i} title={`${b.n}. ${b.color || "sin color"} · ${r.est[i]}`} className={`dot ${r.est[i] === "Aprobado" ? "" : "hueco"}`} style={{ background: c?.hex || "var(--line)", borderColor: c?.hex || "var(--line)" }} />;
                    })}
                  </div>
                  <div className="small mut">{r.bs.length}/{totalZona(d.plan, z.n)} boulders · {r.aprobados} aprobados{r.reportes ? ` · ${r.reportes} reporte${r.reportes > 1 ? "s" : ""}` : ""}</div>
                  {(() => { const rt = ritmo(zona, totalZona(d.plan, z.n)); return rt ? <div className="small mut">~{rt.min} min por boulder{rt.fin ? ` · termina ~${rt.fin.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : ""}</div> : null; })()}
                </Link>
              ))}
            </div>
            <p className="small mut">Círculo lleno: boulder aprobado en el chequeo. Círculo con centro blanco: ingresado, falta chequearlo.</p>
          </div>
        </section>
      )}

      {d?.id && (pendJefe.length > 0 || reportes.length > 0 || porAprobar.length > 0) && (
        <section className="band white">
          <div className="in">
            <h2>Pendientes del jefe de abridores</h2>
            <div className="alertas">
              {porAprobar.map(({ z }) => (
                <div className="alerta" key={`z${z.n}`}><span><b>{z.nombre}</b> {res.find((x) => x.z.n === z.n)?.r.listaParaJefe ? "está chequeada y espera tu aprobación para abrir al público." : "terminó de ingresar sus boulders y espera el chequeo."}</span><Link className="btn chico pri" href={`/chequeo?id=${d.id}&n=${z.n}`}>Chequear zona</Link></div>
              ))}
              {pendJefe.map(({ z, bid, b }) => (
                <div className="alerta" key={bid}><span><b>{z.nombre} · boulder {b.n}</b> ({b.color}, {b.altura} m{b.expuesto ? ", expuesto" : ""}) necesita tu OK de altura o exposición.</span><Link className="btn chico" href={`/chequeo?id=${d.id}&n=${z.n}`}>Ver boulder</Link></div>
              ))}
              {reportes.map(({ z, rid, r }) => (
                <div className="alerta" key={rid}><span><b>{z.nombre}:</b> {r.texto} <span className="mut small">({r.autor})</span></span><button className="btn chico" onClick={() => fetch(`/api/zona?id=${encodeURIComponent(d.id!)}&n=${z.n}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ op: "set", path: ["reportes", rid, "resuelto"], value: true }] }) }).then(() => cargar())}>Marcar resuelto</button></div>
              ))}
            </div>
          </div>
        </section>
      )}

      {d?.id && d.plan && (
        <section className="band white" id="reparto">
          <div className="in">
            <h2>Reparto de boulders por zona</h2>
            <p className="lead" style={{ marginTop: 0 }}>
              Qué color y nivel le toca abrir a cada zona. Cada abridor ve su parte en su tarjeta. Un número en verde significa que ya hay un boulder abierto para ese cupo.
              {jefe ? " Cambia cualquier número para ajustar el reparto." : ""}
            </p>
            <div className="scroll">
              <table className="reparto">
                <thead>
                  <tr><th>Color y nivel</th>{ZONAS.map((z) => <th key={z.n}>{z.l}</th>)}<th>Total</th></tr>
                </thead>
                <tbody>
                  {CLAVES.map((k) => {
                    const sl = deClave(k);
                    const c = COLORES.find((x) => x.c === sl.color)!;
                    const fila = ZONAS.map((z) => d.plan!.zonas[String(z.n)]?.[k] || 0);
                    return (
                      <tr key={k} className={sl.nivel === "+" ? "mas" : ""}>
                        <td><span className="chipt" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(sl.nivel)}</span> <span className="mut small">{sl.nivel === "-" ? c.menos : c.mas}</span></td>
                        {ZONAS.map((z, i) => {
                          const v = fila[i];
                          const zona = res.find((x) => x.z.n === z.n)?.zona;
                          const hechos = zona ? Object.values(zona.boulders || {}).filter((b) => `${b.color}${b.nivel}` === k).length : 0;
                          const ok = v > 0 && hechos >= v;
                          return (
                            <td key={z.n} className={`c ${ok ? "ok" : ""}`}>
                              {jefe ? (
                                <select aria-label={`${z.nombre} ${c.c} ${signo(sl.nivel)}`} value={v} onChange={(e) => plan({ accion: "celda", zona: String(z.n), clave: k, valor: Number(e.target.value) })}>
                                  {Array.from({ length: Math.max(5, v + 1) }, (_, x) => <option key={x} value={x}>{x || "·"}</option>)}
                                </select>
                              ) : (v || "·")}
                            </td>
                          );
                        })}
                        <td className="c"><b>{fila.reduce((a, b) => a + b, 0)}</b></td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr><td><b>Total por zona</b></td>{ZONAS.map((z) => <td key={z.n} className="c"><b>{totalZona(d.plan, z.n)}</b></td>)}<td className="c"><b>{meta}</b></td></tr>
                </tfoot>
              </table>
            </div>
            {meta !== metaMod && <p className="aviso jefe">El reparto suma {meta} boulders y la meta de {mod} es {metaMod}.</p>}
            {jefe && (
              <details className="sec" onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open && !mezcla) setMezcla(mezclaDe(d.plan)); }}>
                <summary><b>Modalidad y reparto automático</b> <span className="mut small">Define cuántos de cada color y nivel quieres y la app los reparte entre las zonas, alternando − y +.</span></summary>
                <div className="fila" style={{ marginTop: 12 }}>
                  <label className="l" htmlFor="modap" style={{ margin: 0 }}>Modalidad de esta apertura</label>
                  <select id="modap" style={{ width: "auto" }} value={mod} onChange={(e) => {
                    const m = opcionesMod.find((x) => x.nombre === e.target.value);
                    if (m && window.confirm(`¿Cambiar a ${m.nombre}? El reparto vuelve a la mezcla base de ${m.boulders} boulders.`)) { plan({ accion: "modalidad", modalidad: m.nombre }); setMezcla(mezclaPara(m.boulders)); }
                  }}>
                    {opcionesMod.map((m) => <option key={m.nombre} value={m.nombre}>{m.nombre} · {m.boulders}</option>)}
                  </select>
                </div>
                {mezcla && (
                  <>
                    <div className="mezclaed">
                      {COLORES.map((c) => (
                        <div key={c.c} className="mzr">
                          <span className="chipt" style={{ background: c.hex, color: c.ink }}>{c.c}</span>
                          {[0, 1].map((i) => (
                            <label key={i} className="mzi">
                              <span>{i ? "+" : "−"} <small className="mut">{i ? c.mas : c.menos}</small></span>
                              <input type="number" min={0} max={250} inputMode="numeric" value={mezcla[c.c]?.[i] ?? 0}
                                onChange={(e) => setMezcla((m) => { const n = structuredClone(m!); n[c.c] = n[c.c] || [0, 0]; n[c.c][i] = Math.max(0, Number(e.target.value) || 0); return n; })} />
                            </label>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="fila" style={{ marginTop: 12 }}>
                      <b>Total: {totalMezcla(mezcla)}</b><span className="mut small">meta {mod}: {metaMod}</span>
                      <button className="btn chico" onClick={() => setMezcla(mezclaPara(metaMod))}>Volver a la mezcla base</button>
                      <button className="btn pri" onClick={() => { if (window.confirm("¿Repartir de nuevo? Se reemplaza la tabla actual.")) plan({ accion: "repartir", mezcla }); }}>Repartir entre las zonas</button>
                    </div>
                  </>
                )}
              </details>
            )}
          </div>
        </section>
      )}

      {d?.id && (() => {
        const rk = armarRanking(d.id, Object.fromEntries(res.map(({ z, zona }) => [z.n, zona])), d.votos, ZONAS, d.presas);
        return (
          <section className="band white">
            <div className="in">
              <div className="top">
                <div>
                  <h2>Ranking de boulders</h2>
                  <p className="lead" style={{ marginTop: 0 }}>Promedio de estrellas que dejan los escaladores desde el QR (mínimo 3 votos). La versión pública, sin login, está en <a href="/ranking" target="_blank">/ranking</a>: ideal para una pantalla en la recepción.</p>
                </div>
              </div>
              {rk.length ? <ListaRanking filas={rk} max={10} /> : <p className="mut">Todavía ningún boulder tiene 3 votos con estrellas.</p>}
            </div>
          </section>
        );
      })()}

      {d?.id && (() => {
        const filas = res.flatMap(({ z, zona }) => ordenBoulders(zona).map(([bid, b]) => ({ z, b, v: votosDe(d.votos, z.n, bid) })))
          .filter((x) => x.v.facil + x.v.justo + x.v.dificil > 0)
          .sort((a, b) => (b.v.facil + b.v.justo + b.v.dificil) - (a.v.facil + a.v.justo + a.v.dificil));
        if (!filas.length) return null;
        return (
          <section className="band">
            <div className="in">
              <h2>Lo que dicen los escaladores</h2>
              <p className="lead" style={{ marginTop: 0 }}>Votos desde el QR del gimnasio: ¿fácil, justo o difícil para su color? Con 3 votos o más se marca si conviene revisar el nivel.</p>
              <div className="scroll">
                <table className="tabla">
                  <thead><tr><th>Boulder</th><th>Color</th><th>Fácil</th><th>Justo</th><th>Difícil</th><th>Lectura</th></tr></thead>
                  <tbody>
                    {filas.slice(0, 40).map(({ z, b, v }) => {
                      const c = colorDe(b.color);
                      return (
                        <tr key={`${z.n}-${b.n}`}>
                          <td><b>{codigo(z.l, b.n)}</b> <span className="mut small">{b.abridor}</span></td>
                          <td>{c ? <span className="chipt" style={{ background: c.hex, color: c.ink }}>{c.c} {b.nivel === "+" ? "+" : b.nivel === "-" ? "−" : ""}</span> : "—"}</td>
                          <td>{v.facil}</td><td>{v.justo}</td><td>{v.dificil}</td>
                          <td className="small">{lecturaVotos(v) || <span className="mut">—</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        );
      })()}

      {d?.id && (
        <section className="band">
          <div className="in">
            <h2>Mezcla de colores en el gimnasio</h2>
            <p className="lead" style={{ marginTop: 0 }}>Boulders ya abiertos de cada color sumando todas las zonas.</p>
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

function MiTurno({ ap, yo, zonas: ZONAS }: { ap: Apertura; yo: string; zonas: ZonaDef[] }) {
  const mia = Object.entries(ap.zonas || {}).find(([, v]) => nombres(v).some((x) => x.toLowerCase() === yo.toLowerCase()));
  const z = mia ? ZONAS.find((x) => String(x.n) === mia[0]) : null;
  // El abridor entra directo a su zona (salvo que venga de «Todas las zonas»)
  useEffect(() => {
    if (z && !new URLSearchParams(location.search).get("id")) location.replace(`/zona/${z.n}?id=${encodeURIComponent(ap.id)}`);
  }, [z, ap.id]);
  if (!participantes(ap).length) return null;
  if (z) return <p className="in aviso bien">Hoy abres la <b>{z.nombre}</b>. <Link href={`/zona/${z.n}?id=${encodeURIComponent(ap.id)}`}>Ir a tu tarjeta</Link></p>;
  if ((ap.apoyo || []).some((v) => v.toLowerCase() === yo.toLowerCase())) return <p className="in aviso jefe">Hoy estás de <b>apoyo</b>: revisa boulders de otras zonas y ayuda donde haga falta.</p>;
  return <p className="in aviso mal">No estás en el equipo de esta apertura. Puedes mirar, pero no firmar. Si es un error, pídele al jefe que te agregue.</p>;
}
