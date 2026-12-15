"use client";
import { COLORES } from "@/lib/protocolo";
import { useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { api } from "@/lib/cliente";
import type { Sesion } from "@/lib/types";

type Fila = { nombre: string; boulders: number; porColor: Record<string, number>; aprobados: number; revisados: number; votos: { facil: number; justo: number; dificil: number }; estrellas: number; nest: number };
type Datos = { sesion: Sesion; lista: string[]; aperturas: number; filas: Fila[] };

export default function Equipo() {
  const [d, setD] = useState<Datos | null>(null);
  const [msg, setMsg] = useState("");
  const cargar = async () => {
    const j = await api<Datos>("/api/equipo");
    setD(j);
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
          {msg && <p className="aviso mal">{msg}</p>}
          <div className="scroll">
            <table className="tabla">
              <thead><tr><th>Abridor</th><th>Boulders</th><th>Aprobados</th><th>Revisó</th><th>Colores y niveles</th><th>Votos fácil / justo / difícil</th><th>Estrellas</th></tr></thead>
              <tbody>
                {d?.filas.map((f) => (
                  <tr key={f.nombre}>
                    <td><b>{f.nombre}</b></td><td>{f.boulders}</td><td>{f.aprobados}</td><td>{f.revisados}</td>
                    <td className="small">{Object.keys(f.porColor).length ? <BarraColores porColor={f.porColor} /> : <span className="mut">—</span>}</td>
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
              <p className="small mut">El plantel son los usuarios con rol de apertura o administrador. Para agregar o sacar a alguien, entra a <a href="/usuarios">Usuarios</a>. Si alguien deja el equipo, su historial se mantiene.</p>
              <p className="small">{d?.lista.length ? d.lista.join(" · ") : <span className="mut">Todavía no hay usuarios de apertura.</span>}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

// Barra apilada con los colores que abrió cada abridor (el detalle queda en el título)
function BarraColores({ porColor }: { porColor: Record<string, number> }) {
  const total = Object.values(porColor).reduce((a, b) => a + b, 0) || 1;
  const orden = COLORES.map((c) => c.c);
  const filas = Object.entries(porColor).sort((a, b) => orden.indexOf(a[0].split(" ")[0]) - orden.indexOf(b[0].split(" ")[0]) || a[0].localeCompare(b[0]));
  const texto = filas.map(([k, v]) => `${k}: ${v}`).join(" · ");
  return (
    <span className="bcol" title={texto} aria-label={texto}>
      {filas.map(([k, v]) => <i key={k} style={{ flex: v / total, background: COLORES.find((c) => c.c === k.split(" ")[0])?.hex || "var(--line)" }} />)}
    </span>
  );
}
