"use client";
import { useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { api } from "@/lib/cliente";
import type { Sesion } from "@/lib/types";

type Fila = { nombre: string; boulders: number; porColor: Record<string, number>; aprobados: number; revisados: number; votos: { facil: number; justo: number; dificil: number }; estrellas: number; nest: number };
type Datos = { sesion: Sesion; lista: string[]; aperturas: number; filas: Fila[] };

export default function Equipo() {
  const [d, setD] = useState<Datos | null>(null);
  const [txt, setTxt] = useState("");
  const [msg, setMsg] = useState("");
  const cargar = async () => {
    const j = await api<Datos>("/api/equipo");
    setD(j); setTxt(j.lista.join("\n"));
  };
  useEffect(() => { cargar().catch((e) => setMsg(e.message)); }, []);
  const jefe = d?.sesion?.r === "jefe";
  return (
    <>
      <Barra s={d?.sesion} />
      <header className="band">
        <div className="in">
          <h1>El <b>equipo</b></h1>
          <p className="lead">Lo que abrió y revisó cada abridor en las últimas {d?.aperturas ?? "…"} aperturas, y cómo lo sintieron los escaladores. Sirve para rotar niveles y dar retroalimentación.</p>
        </div>
      </header>
      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <div className="scroll">
            <table className="tabla">
              <thead><tr><th>Abridor</th><th>Boulders</th><th>Aprobados</th><th>Revisó</th><th>Colores y niveles</th><th>Votos fácil / justo / difícil</th><th>Estrellas</th></tr></thead>
              <tbody>
                {d?.filas.map((f) => (
                  <tr key={f.nombre}>
                    <td><b>{f.nombre}</b></td><td>{f.boulders}</td><td>{f.aprobados}</td><td>{f.revisados}</td>
                    <td className="small">{Object.entries(f.porColor).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join(" · ") || <span className="mut">—</span>}</td>
                    <td className="small">{f.votos.facil + f.votos.justo + f.votos.dificil ? `${f.votos.facil} / ${f.votos.justo} / ${f.votos.dificil}` : <span className="mut">—</span>}</td>
                    <td className="small">{f.nest ? <><b>{(f.estrellas / f.nest).toFixed(1).replace(".", ",")}</b> <span className="stars">★</span> <span className="mut">({f.nest})</span></> : <span className="mut">—</span>}</td>
                  </tr>
                ))}
                {d && !d.filas.length && <tr><td colSpan={7} className="mut">Aún no hay boulders registrados.</td></tr>}
              </tbody>
            </table>
          </div>
          {jefe && (
            <div className="sec">
              <h3>Plantel de abridores</h3>
              <p className="small mut">Todas las personas que pueden abrir en Gravity, una por línea. En cada apertura eliges quiénes participan y en qué zona (en Zonas, al crearla o con «Equipo, editar o eliminar»). Si alguien deja el equipo, sácalo de aquí: su historial se mantiene. Con el plantel cargado, solo se puede entrar con un nombre de esta lista.</p>
              <textarea rows={8} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={"Camila Rojas\nDiego Pérez"} aria-label="Lista de abridores" />
              <div className="fila" style={{ marginTop: 10 }}>
                <button className="btn pri" onClick={async () => {
                  try { await api("/api/equipo", { method: "PUT", body: JSON.stringify({ lista: txt.split("\n") }) }); setMsg("Plantel guardado."); cargar(); }
                  catch (e) { setMsg((e as Error).message); }
                }}>Guardar plantel</button>
                {msg && <span className="mut">{msg}</span>}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
