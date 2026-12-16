"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { ElegirPersonas } from "@/components/EquipoApertura";
import { api, fechaCorta } from "@/lib/cliente";
import { comprimir } from "@/lib/sync";
import { useZona, uid } from "@/lib/useZona";
import { fondoPresa, presaEn, textoPresa, type PresaDef } from "@/lib/gimnasio";
import { COLORES } from "@/lib/protocolo";
import { codigo, colorDe, estadoBoulder, mismo, ordenBoulders, resumenZona, ritmo, tonoEstado } from "@/lib/estado";
import { cobertura, signo, slotsZona } from "@/lib/plan";
import { abridoresAp, abridoresZona, textoAbridores, type Boulder } from "@/lib/types";

// Tarjeta de zona del abridor: solo ingresa sus boulders (color de chapa, nivel y presas).
// El chequeo lo hace el jefe o un administrador en «Chequeo de zona».
export default function ZonaPage() {
  const { n: nStr } = useParams<{ n: string }>();
  const n = Number(nStr);
  const [id, setId] = useState<string | null>(null);
  useEffect(() => { setId(new URLSearchParams(location.search).get("id")); }, []);
  const { d, z, zdef, zinfo, set, guardar, cargar, pendientes, sinRed, toast, setToast } = useZona(id, n);
  const [editando, setEditando] = useState<string | null>(null); // id del boulder o "nuevo"

  if (zdef && !zinfo) return <main className="band"><p>Zona inexistente. <Link href="/">Volver</Link></p></main>;
  if (!z || !d) return (<><Barra s={d?.sesion} id={id} /><main className="band"><div className="in mut">Cargando la zona…</div></main></>);

  const s = d.sesion, ap = d.apertura, plan = d.plan, presas = d.presas;
  const jefe = s.r === "jefe";
  const yo = s.name;
  const bs = ordenBoulders(z);
  const slots = slotsZona(plan, n);
  const meta = slots.length;
  const r = resumenZona(z, meta);
  const cub = cobertura(slots, bs.map(([, b]) => b));
  const abZ = abridoresZona(z);
  const soyAbridor = abZ.some((x) => mismo(x, yo));
  const asignadaJefe = abridoresAp(ap, n).length > 0;
  const otros = abZ.filter((x) => !mismo(x, yo));
  const corregir = bs.filter(([, b]) => estadoBoulder(b) === "Corregir" || estadoBoulder(b) === "Bloqueado");
  const sig = bs.reduce((m, [, b]) => Math.max(m, b.n), 0) + 1;
  const libre = slots.find((_, i) => !cub[i]);
  const rt = ritmo(z, meta);

  const cambiarAbridores = async (l: string[]) => {
    try { await api("/api/aperturas", { method: "PATCH", body: JSON.stringify({ accion: "zona", id, n, abridores: l }) }); await cargar(); }
    catch (e) { setToast((e as Error).message); }
  };
  const editado = editando && editando !== "nuevo" ? z.boulders[editando] : null;

  if (editando) {
    return (
      <>
        <Barra s={s} id={id} />
        <main className="band">
          <div className="in ab-in">
            <Editor
              titulo={editado ? `Boulder ${codigo(zinfo!.l, editado.n)}` : `Boulder ${codigo(zinfo!.l, sig)}`}
              zona={zinfo!.nombre} presas={presas} inicial={editado || undefined}
              equipo={abZ} porDefecto={soyAbridor || !abZ.length ? yo : abZ[0]}
              sugerido={editado ? undefined : libre}
              apId={id!} n={n} bid={editando === "nuevo" ? null : editando} avisar={setToast} recargar={cargar}
              cancelar={() => setEditando(null)}
              borrar={editado ? () => { if (window.confirm(`¿Borrar el boulder ${codigo(zinfo!.l, editado.n)}?`)) { guardar([{ op: "del", path: ["boulders", editando] }]); setEditando(null); } } : undefined}
              guardar={(v) => {
                if (editado) {
                  const ops = (["color", "nivel", "presa", "abridor"] as const).filter((k) => editado[k] !== v[k]).map((k) => ({ op: "set" as const, path: ["boulders", editando, k], value: v[k] }));
                  if (editado.corregir) ops.push({ op: "set", path: ["boulders", editando, "corregir"], value: "" });
                  if (ops.length) guardar(ops);
                } else {
                  const b: Boulder = { n: sig, ...v, altura: "", linea: "", abridorChecks: {}, revisor: "", revChecks: {}, expuesto: false, okJefe: false, obs: "", createdAt: new Date().toISOString() };
                  guardar([{ op: "set", path: ["boulders", uid()], value: b }]);
                }
                setEditando(null);
              }}
            />
          </div>
        </main>
        {toast && <div className="toast" role="status">{toast}</div>}
      </>
    );
  }

  return (
    <>
      <Barra s={s} id={id} />
      <main className="band">
        <div className="in ab-in">
          <Link href={`/?id=${encodeURIComponent(id!)}`} className="small mut">← Todas las zonas</Link>
          <div className="mut small" style={{ marginTop: 8 }}>Apertura {fechaCorta(ap.fecha)} · {plan?.modalidad || ap.modalidad || "Liga"}</div>
          <h1 className="ab-h1">{soyAbridor ? <>Tu zona: <b>{zinfo?.nombre}</b></> : <><b>{zinfo?.nombre}</b></>}</h1>
          <div className="mut small">
            {soyAbridor ? (otros.length ? `Con ${textoAbridores(otros)}` : "") : abZ.length ? `Abre ${textoAbridores(abZ)}` : "Sin abridor asignado"}
          </div>
          {jefe && (
            <div className="fila" style={{ marginTop: 8 }}>
              <ElegirPersonas id="ab" lista={d.plantel || []} elegidos={abZ} vacio="Sin abridor" onChange={cambiarAbridores} />
            </div>
          )}
          {!jefe && !soyAbridor && !asignadaJefe && <button className="btn chico" style={{ marginTop: 8 }} onClick={() => set(["abridores"], [...abZ, yo])}>Me sumo a esta zona</button>}

          {(pendientes > 0 || sinRed) && (
            <div className={`aviso ${sinRed ? "mal" : "jefe"}`} role="status">
              {sinRed ? `Sin conexión: ${pendientes} cambio${pendientes === 1 ? "" : "s"} guardado${pendientes === 1 ? "" : "s"} en este teléfono. Se envían solos al volver la señal.` : `Guardando ${pendientes} cambio${pendientes === 1 ? "" : "s"}…`}
            </div>
          )}
          {z.jefe?.aprobado && <div className="aviso bien">Zona aprobada por {z.jefe.por}. Ya está abierta al público.</div>}

          {corregir.length > 0 && (
            <div className="ab-corr">
              <b>El jefe pidió corregir</b>
              {corregir.map(([bid, b]) => (
                <button key={bid} className="ab-corr-it" onClick={() => setEditando(bid)}>
                  <b>{codigo(zinfo!.l, b.n)}</b> {b.corregir || "La altura supera el máximo del color."} <span className="mut small">Toca para corregir</span>
                </button>
              ))}
            </div>
          )}

          <section className="card ab-card">
            <div className="ab-prog-h"><b>{r.completos} de {Math.max(meta, r.completos)} boulders</b><span className="mut">{meta > r.completos ? `faltan ${meta - r.completos}` : "meta cumplida"}</span></div>
            <div className="prog"><i style={{ width: `${Math.min(100, (r.completos / Math.max(meta, 1)) * 100)}%` }} /></div>
            {meta > 0 && (
              <>
                <div className="mut small" style={{ margin: "12px 0 6px" }}>{soyAbridor ? "Te toca abrir" : "Le toca a esta zona"}</div>
                <div className="cupos">
                  {slots.map((sl, i) => { const c = colorDe(sl.color)!; return <span key={i} className={`cupo ${cub[i] ? "hecho" : ""}`} style={{ background: c.hex, color: c.ink }}>{c.c} {signo(sl.nivel)}</span>; })}
                </div>
              </>
            )}
            {rt && <p className="small mut" style={{ margin: "10px 0 0" }}>Ritmo: ~{rt.min} min por boulder{rt.fin ? ` · a este ritmo terminas cerca de las ${rt.fin.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : ""}.</p>}
          </section>

          {bs.length > 0 && (
            <section className="card ab-lista">
              {bs.map(([bid, b]) => {
                const c = colorDe(b.color), pr = presaEn(presas, b.presa), e = estadoBoulder(b);
                return (
                  <button key={bid} className="ab-b" onClick={() => setEditando(bid)} aria-label={`Editar boulder ${codigo(zinfo!.l, b.n)}`}>
                    <span className="ab-cod">{codigo(zinfo!.l, b.n)}</span>
                    {c ? <span className="chapa" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(b.nivel)}</span> : <span className="pill rojo">Sin color</span>}
                    {pr ? <><span className="punto-p" style={{ background: fondoPresa(pr) }} /><span className="small">{pr.nombre}</span></> : <span className="small" style={{ color: "var(--rojo)" }}>sin presas</span>}
                    {abZ.length > 1 && b.abridor && <span className="small mut ab-quien-l">{b.abridor.split(" ")[0]}</span>}
                    <span className={`pill ${tonoEstado[e]} ab-est`}>{e === "Por revisar" ? "Ingresado" : e}</span>
                  </button>
                );
              })}
            </section>
          )}

          <button className="btn pri ab-grande" onClick={() => setEditando("nuevo")}>＋ Agregar boulder</button>
          <p className="mut small" style={{ textAlign: "center" }}>
            Cómo trabajar la zona, alturas y caídas: <Link href="/guia">Guía</Link>. El chequeo de cada boulder lo hace el jefe al revisar la zona.
          </p>
          {jefe && <Link className="btn" href={`/chequeo?id=${encodeURIComponent(id!)}&n=${n}`} style={{ display: "block", textAlign: "center" }}>Ir al chequeo de esta zona</Link>}
        </div>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

type Valores = { color: string; nivel: "" | "-" | "+"; presa: string; abridor: string };

function Editor({ titulo, zona, presas, inicial, sugerido, equipo, porDefecto, guardar, cancelar, borrar, apId, n, bid, avisar, recargar }: {
  titulo: string; zona: string; presas: PresaDef[]; inicial?: Boulder; sugerido?: { color: string; nivel: string };
  equipo: string[]; porDefecto: string;
  guardar: (v: Valores) => void; cancelar: () => void; borrar?: () => void;
  apId: string; n: number; bid: string | null; avisar: (t: string) => void; recargar: () => void;
}) {
  const [v, setV] = useState<Valores>({
    color: inicial?.color || sugerido?.color || "",
    nivel: (inicial?.nivel || (sugerido?.nivel as Valores["nivel"]) || "") as Valores["nivel"],
    presa: inicial?.presa || "",
    abridor: inicial?.abridor || porDefecto,
  });
  // En zonas compartidas se elige quién abrió el boulder (si no, queda a nombre de quien lo ingresa)
  const opciones = Array.from(new Set([...equipo, ...(inicial?.abridor && !equipo.some((x) => mismo(x, inicial.abridor)) ? [inicial.abridor] : [])]));
  const [subiendo, setSubiendo] = useState(false);
  const c = colorDe(v.color);
  const pr = presaEn(presas, v.presa);
  const listo = Boolean(v.color && v.nivel && v.presa);
  async function subir(f?: File | null) {
    if (!f || !bid) return;
    setSubiendo(true);
    try { await api(`/api/foto?id=${encodeURIComponent(apId)}&n=${n}&b=${bid}`, { method: "POST", body: JSON.stringify({ data: await comprimir(f) }) }); recargar(); avisar("Foto guardada."); }
    catch (e) { avisar((e as Error).message || "No se pudo subir la foto."); }
    setSubiendo(false);
  }
  return (
    <div className="ab-ed">
      <div className="ab-ed-top"><button className="lnk" onClick={cancelar}>‹ {zona}</button><b>{titulo}</b><button className="lnk" onClick={cancelar}>Cancelar</button></div>
      {inicial?.corregir && <div className="aviso mal"><b>Corregir:</b> {inicial.corregir}</div>}
      {sugerido && !inicial && <div className="aviso jefe">Sugerido por el reparto: <b>{sugerido.color} {signo(sugerido.nivel)}</b>. Puedes cambiarlo.</div>}

      {opciones.length > 1 && (
        <section className="card ab-paso">
          <div className="paso"><i>✎</i>¿Quién abrió este boulder?</div>
          <div className="ab-quien" role="radiogroup" aria-label="Quién abrió este boulder">
            {opciones.map((x) => (
              <button key={x} role="radio" aria-checked={mismo(v.abridor, x)} className={`ab-pr ${mismo(v.abridor, x) ? "on" : ""}`} onClick={() => setV({ ...v, abridor: x })}>
                <span className="ini-q" aria-hidden>{x.trim().charAt(0).toUpperCase()}</span>{x}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card ab-paso">
      <div className="paso"><i>1</i>Color de chapa{c && <span className="mut">{c.c}</span>}</div>
      <div className="ab-cols">
        {COLORES.map((x) => (
          <button key={x.c} className={`ab-col ${v.color === x.c ? "on" : ""}`} style={{ background: x.hex, color: x.ink }} aria-pressed={v.color === x.c} onClick={() => setV({ ...v, color: x.c })}>{x.c}</button>
        ))}
      </div>
      </section>

      <section className="card ab-paso">
      <div className="paso"><i>2</i>Nivel</div>
      <div className="ab-niv">
        {(["-", "+"] as const).map((nv) => (
          <button key={nv} className={v.nivel === nv ? "on" : ""} aria-pressed={v.nivel === nv} onClick={() => setV({ ...v, nivel: nv })}>
            <b>{signo(nv)}</b><span className="small">{c ? `${nv === "-" ? c.menos : c.mas} · ` : ""}{nv === "-" ? "parte fácil" : "parte difícil"}</span>
          </button>
        ))}
      </div>
      </section>

      <section className="card ab-paso">
      <div className="paso"><i>3</i>Color de presas{pr && <span className="mut">{pr.nombre}</span>}</div>
      <div className="ab-pres">
        {presas.map((x) => (
          <button key={x.id} className={`ab-pr ${v.presa === x.id ? "on" : ""}`} aria-pressed={v.presa === x.id} onClick={() => setV({ ...v, presa: x.id })}><span className="punto-p" style={{ background: fondoPresa(x) }} />{x.nombre}</button>
        ))}
      </div>
      </section>

      <section className="card ab-paso">
        <div className="ab-res">
          <span className="mut">Resumen</span>
          <span className="ab-res-v">
            {c ? <span className="chapa" style={{ background: c.hex, color: c.ink }}>{c.c} {signo(v.nivel)}</span> : <span className="mut">Elige el color</span>}
            {pr && <><span className="punto-p" style={{ background: fondoPresa(pr) }} /><span>{textoPresa(pr)}</span></>}
          </span>
        </div>
        {opciones.length > 1 && <div className="ab-res"><span className="mut">Abrió</span><b>{v.abridor}</b></div>}
        <button className="btn pri ab-grande" disabled={!listo} onClick={() => guardar(v)}>{inicial ? "Guardar cambios" : "Guardar boulder"}</button>
        {!listo && <p className="mut small" style={{ textAlign: "center", margin: 0 }}>Elige color de chapa, nivel y color de presas.</p>}
      </section>
      {inicial && (
        <div className="fila" style={{ justifyContent: "space-between", marginTop: 6 }}>
          <label className="btn chico" style={{ cursor: "pointer" }}>
            {subiendo ? "Subiendo…" : inicial.foto ? "Cambiar foto" : "Agregar foto (opcional)"}
            <input type="file" accept="image/*" capture="environment" hidden disabled={subiendo} onChange={(e) => subir(e.target.files?.[0])} />
          </label>
          {borrar && <button className="btn chico" onClick={borrar}>Borrar boulder</button>}
        </div>
      )}
    </div>
  );
}
