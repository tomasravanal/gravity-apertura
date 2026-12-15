"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Barra } from "@/components/Barra";
import { api } from "@/lib/cliente";
import { MODALIDADES_BASE, PRESAS_BASE, modalidadesDe, bordePresa, estiloPresa, fondoPresa, type Gimnasio } from "@/lib/gimnasio";
import type { Sesion } from "@/lib/types";

type ZonaEd = { l: string; nombre: string };
type PresaEd = { id?: string; nombre: string; hex: string; hex2?: string };
type ModEd = { nombre: string; boulders: number | ""; regla?: string };
type Ed = { id?: string; nombre: string; zonas: ZonaEd[]; presas: PresaEd[]; modalidades: ModEd[] };

const LETRAS = "ABCDEFGHIJKLMNOPQRST";
const nuevo = (): Ed => ({
  nombre: "",
  zonas: LETRAS.slice(0, 8).split("").map((l) => ({ l, nombre: `Zona ${l}` })),
  presas: PRESAS_BASE.map(({ nombre, hex }) => ({ nombre, hex })),
  modalidades: MODALIDADES_BASE.map((m) => ({ ...m })),
});

// Distancia simple entre colores para avisar si dos presas se confunden
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a: string, b: string) => { const [x, y] = [rgb(a), rgb(b)]; return Math.sqrt(x.reduce((t, v, i) => t + (v - y[i]) ** 2, 0)); };

export default function Ajustes() {
  const [s, setS] = useState<Sesion | null>(null);
  const [gyms, setGyms] = useState<Gimnasio[]>([]);
  const [ed, setEd] = useState<Ed | null>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [qr, setQr] = useState<Record<string, string>>({});
  const [borrar, setBorrar] = useState("");

  const cargar = async () => {
    const j = await api<{ sesion: Sesion; gimnasios: Gimnasio[] }>("/api/gimnasios");
    setS(j.sesion); setGyms(j.gimnasios);
    const out: Record<string, string> = {};
    for (const g of j.gimnasios) out[g.id] = await QRCode.toString(`${location.origin}/c/${g.id}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
    setQr(out);
  };
  useEffect(() => { cargar().catch((e) => setErr(e.message)); }, []);

  async function guardar() {
    if (!ed) return;
    setErr(""); setOk("");
    try {
      await api("/api/gimnasios", { method: "PUT", body: JSON.stringify(ed) });
      sessionStorage.removeItem("ga-gyms");
      setOk(`«${ed.nombre}» guardado.`); setEd(null); await cargar();
    } catch (e) { setErr((e as Error).message); }
  }
  async function eliminar(id: string) {
    setErr("");
    try { await api(`/api/gimnasios?id=${encodeURIComponent(id)}`, { method: "DELETE" }); sessionStorage.removeItem("ga-gyms"); setBorrar(""); await cargar(); } catch (e) { setErr((e as Error).message); }
  }

  if (s && s.r !== "jefe") return (<><Barra s={s} /><main className="band"><div className="in aviso mal">Solo los administradores pueden ver los ajustes.</div></main></>);

  return (
    <>
      <Barra s={s} />
      <header className="band">
        <div className="in">
          <h1><b>Ajustes</b> de gimnasios</h1>
          <p className="lead">Cada gimnasio tiene su nombre, sus zonas, sus colores de presas, sus modalidades y su propio QR para clientes. Al crear una apertura eliges el gimnasio y todo se configura solo.</p>
          {!ed && <button className="btn pri" style={{ marginTop: 14 }} onClick={() => { setEd(nuevo()); setOk(""); }}>Agregar gimnasio</button>}
          {ok && <p className="aviso bien">{ok}</p>}
          {err && <p className="aviso mal">{err}</p>}
        </div>
      </header>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          {ed ? <Editor ed={ed} setEd={setEd} guardar={guardar} cancelar={() => { setEd(null); setErr(""); }} /> : (
            <div className="gyms">
              {gyms.map((g) => (
                <div key={g.id} className="sec gym">
                  <div className="gym-top">
                    <div>
                      <h3>{g.nombre}</h3>
                      <p className="mut small" style={{ margin: "2px 0 8px" }}>{g.zonas.length} zonas · {g.presas.length} colores de presas · {modalidadesDe(g).map((m) => `${m.nombre} ${m.boulders}`).join(" · ")}</p>
                      <div className="tipos">{g.zonas.map((z) => <span key={z.n} className="pill gris">{z.nombre}</span>)}</div>
                      <div className="presas-mini">{g.presas.map((p) => <span key={p.id} title={`Presas ${p.nombre}`} style={{ background: fondoPresa(p), boxShadow: bordePresa(p) }} />)}</div>
                    </div>
                    <div className="gym-qr">
                      <div dangerouslySetInnerHTML={{ __html: qr[g.id] || "" }} />
                      <a className="small" href={`/c/${g.id}`} target="_blank">/c/{g.id}</a>
                    </div>
                  </div>
                  <div className="fila" style={{ marginTop: 12 }}>
                    <button className="btn pri chico" onClick={() => { setEd({ id: g.id, nombre: g.nombre, zonas: g.zonas.map(({ l, nombre }) => ({ l, nombre })), presas: g.presas.map((p) => ({ ...p })), modalidades: modalidadesDe(g).map((m) => ({ ...m })) }); setOk(""); }}>Editar</button>
                    <a className="btn chico" href={`/chapas?g=${g.id}`}>Imprimir cartel QR</a>
                    {gyms.length > 1 && (borrar === g.id
                      ? <button className="btn peligro chico" onClick={() => eliminar(g.id)}>Confirmar: eliminar</button>
                      : <button className="btn chico" onClick={() => setBorrar(g.id)}>Eliminar</button>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Editor({ ed, setEd, guardar, cancelar }: { ed: Ed; setEd: (e: Ed) => void; guardar: () => void; cancelar: () => void }) {
  const zona = (i: number, k: keyof ZonaEd, v: string) => setEd({ ...ed, zonas: ed.zonas.map((z, j) => (j === i ? { ...z, [k]: v } : z)) });
  const presa = (i: number, k: keyof PresaEd, v: string | undefined) => setEd({ ...ed, presas: ed.presas.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });
  const parecidos = (i: number) => {
    const p = ed.presas[i];
    return ed.presas.filter((q, j) => j !== i && dist(q.hex, p.hex) < 60 && (!q.hex2 === !p.hex2) && (!p.hex2 || dist(q.hex2!, p.hex2) < 60)).map((q) => q.nombre);
  };
  const modal = (i: number, c: Partial<ModEd>) => setEd({ ...ed, modalidades: ed.modalidades.map((m, j) => (j === i ? { ...m, ...c } : m)) });
  const cantidad = (n: number) => {
    const zonas = Array.from({ length: n }, (_, i) => ed.zonas[i] || { l: LETRAS[i], nombre: `Zona ${LETRAS[i]}` });
    setEd({ ...ed, zonas });
  };
  return (
    <div className="sec">
      <h2 style={{ fontSize: 24 }}>{ed.id ? "Editar gimnasio" : "Nuevo gimnasio"}</h2>
      <label className="l" htmlFor="gn">Nombre del gimnasio</label>
      <input id="gn" value={ed.nombre} placeholder="Ej.: Gravity Mall Sport" onChange={(e) => setEd({ ...ed, nombre: e.target.value })} />

      <h3 style={{ marginTop: 22 }}>Zonas</h3>
      <div className="fila" style={{ margin: "6px 0 10px" }}>
        <label className="l" htmlFor="nz" style={{ margin: 0 }}>Cantidad</label>
        <select id="nz" style={{ width: "auto" }} value={ed.zonas.length} onChange={(e) => cantidad(Number(e.target.value))}>
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <span className="mut small">El código va en los boulders (ej.: A-01). El nombre es el que ven todos, igual al cartel del muro.</span>
      </div>
      <div className="zonas-ed">
        {ed.zonas.map((z, i) => (
          <div key={i} className="zed">
            <input aria-label={`Código zona ${i + 1}`} value={z.l} maxLength={3} onChange={(e) => zona(i, "l", e.target.value.toUpperCase())} />
            <input aria-label={`Nombre zona ${i + 1}`} value={z.nombre} onChange={(e) => zona(i, "nombre", e.target.value)} />
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 22 }}>Colores de presas</h3>
      <p className="mut small" style={{ margin: "4px 0 10px" }}>Elige el color y escribe el texto que verá el cliente después de «Presas» (ej.: rojas, verde limón, de madera). El texto se pone negro o blanco solo, para que siempre se lea. Si la presa es bicolor, toca «+ 2º color» y escribe ambos en el texto (ej.: rojas con blanco).</p>
      <div className="presas-ed">
        {ed.presas.map((p, i) => {
          const par = parecidos(i);
          return (
            <div key={i} className="ped">
              <input type="color" aria-label={`Color ${p.nombre}`} value={p.hex.toLowerCase()} onChange={(e) => presa(i, "hex", e.target.value.toUpperCase())} />
              <div className="pcol2">
                {p.hex2
                  ? <><input type="color" aria-label={`Segundo color ${p.nombre}`} value={p.hex2.toLowerCase()} onChange={(e) => presa(i, "hex2", e.target.value.toUpperCase())} />
                      <button type="button" className="x" aria-label="Quitar segundo color" title="Quitar segundo color" onClick={() => presa(i, "hex2", undefined)}>×</button></>
                  : <button type="button" className="mas2" title="Agregar segundo color (presas bicolor)" onClick={() => presa(i, "hex2", p.hex.toUpperCase() === "#F5F4F0" ? "#1F1D20" : "#F5F4F0")}>+ 2º color</button>}
              </div>
              <input aria-label="Texto de la presa" value={p.nombre} placeholder="rojas" onChange={(e) => presa(i, "nombre", e.target.value)} />
              <span className="prev" style={estiloPresa(p)}>Presas {p.nombre || "…"}</span>
              <button type="button" className="btn chico" aria-label={`Quitar ${p.nombre}`} onClick={() => setEd({ ...ed, presas: ed.presas.filter((_, j) => j !== i) })}>Quitar</button>
              {par.length > 0 && <span className="small" style={{ color: "var(--rojo)", gridColumn: "1/-1" }}>Se parece mucho a: {par.join(", ")}. Los clientes podrían confundirlos.</span>}
            </div>
          );
        })}
      </div>
      <button type="button" className="btn chico" style={{ marginTop: 10 }} onClick={() => setEd({ ...ed, presas: [...ed.presas, { nombre: "", hex: "#888888" }] })}>Agregar color</button>
      <h3 style={{ marginTop: 22 }}>Modalidades</h3>
      <p className="mut small" style={{ margin: "4px 0 10px" }}>Las que puedes elegir al crear una apertura en este gimnasio. La cantidad de boulders es la meta total y la app la reparte entre las zonas. La regla es opcional y se muestra en la tarjeta de zona.</p>
      <div className="mods-ed">
        {ed.modalidades.map((m, i) => (
          <div key={i} className="med">
            <input aria-label="Nombre de la modalidad" value={m.nombre} placeholder="Ej.: Liga" onChange={(e) => modal(i, { nombre: e.target.value })} />
            <label className="med-n"><input type="number" min={1} max={500} inputMode="numeric" aria-label="Cantidad de boulders" value={m.boulders} onChange={(e) => modal(i, { boulders: e.target.value === "" ? "" : Math.max(0, Math.round(Number(e.target.value))) })} /><span className="mut small">boulders</span></label>
            <input aria-label="Regla (opcional)" value={m.regla || ""} placeholder="Regla (opcional): ej. cada boulder dentro de su zona" onChange={(e) => modal(i, { regla: e.target.value })} />
            {ed.modalidades.length > 1 && <button type="button" className="btn chico" aria-label={`Quitar ${m.nombre}`} onClick={() => setEd({ ...ed, modalidades: ed.modalidades.filter((_, j) => j !== i) })}>Quitar</button>}
          </div>
        ))}
      </div>
      <button type="button" className="btn chico" style={{ marginTop: 10 }} onClick={() => setEd({ ...ed, modalidades: [...ed.modalidades, { nombre: "", boulders: "" }] })}>Agregar modalidad</button>
      {ed.id && <p className="aviso jefe" style={{ marginTop: 16 }}>Las aperturas ya creadas conservan su modalidad y su meta aunque cambies o borres modalidades aquí. Si cambias el nombre o el código de las zonas, también se actualiza en las aperturas de este gimnasio que tienen la misma cantidad de zonas. Si cambias la cantidad, solo aplica a las aperturas nuevas.</p>}
      <div className="fila" style={{ marginTop: 16 }}>
        <button className="btn pri" onClick={guardar}>Guardar gimnasio</button>
        <button className="btn" onClick={cancelar}>Cancelar</button>
      </div>
    </div>
  );
}
