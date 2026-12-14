"use client";
import { useEffect, useState } from "react";

const OPC = [
  ["facil", "Fácil", "#8BCB4C", "#1d2a10"],
  ["justo", "Justo", "#375B9A", "#fff"],
  ["dificil", "Difícil", "#DD4236", "#fff"],
] as const;
const FRASE = ["", "No me gustó", "Regular", "Bueno", "Muy bueno", "¡Me encantó!"];
type Hecho = { e: number; v: string };

export const claveVoto = (id: string, n: string | number, b: string) => `ga-calif:${id}:${n}:${b}`;
export function leerVoto(id: string, n: string | number, b: string): Hecho | null {
  try {
    const x = localStorage.getItem(claveVoto(id, n, b));
    if (x) return JSON.parse(x);
    // votos hechos con la versión anterior (QR por boulder)
    const e = Number(localStorage.getItem(`ga-estrellas:${id}:${n}:${b}`) || 0);
    const v = localStorage.getItem(`ga-voto:${id}:${n}:${b}`) || "";
    return e || v ? { e, v } : null;
  } catch { return null; }
}

// Elige estrellas y dificultad con calma, y recién al tocar Enviar se guarda
export function Calificar({ id, n, b, volver }: { id: string; n: string; b: string; volver?: string }) {
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [e, setE] = useState(0);
  const [v, setV] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setHecho(leerVoto(id, n, b)); }, [id, n, b]);

  if (hecho) {
    return (
      <div className="gracias">
        <div className="g-ico" aria-hidden>✓</div>
        <b>¡Gracias por calificar!</b>
        <p className="mut" style={{ margin: 0 }}>
          {hecho.e ? <>Le diste <span className="stars">{"★".repeat(hecho.e)}</span>{hecho.v ? " y " : "."}</> : null}
          {hecho.v ? <>lo sentiste <b>{OPC.find((o) => o[0] === hecho.v)?.[1].toLowerCase()}</b> para su color.</> : null}
        </p>
        {volver && <a className="btn pri grande" href={volver}>Calificar otro boulder</a>}
      </div>
    );
  }

  async function enviar() {
    setErr(""); setEnviando(true);
    try {
      const r = await fetch("/api/voto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, n, b, ...(e ? { estrellas: e } : {}), ...(v ? { v } : {}) }) });
      if (!r.ok) throw new Error();
      const h = { e, v };
      try { localStorage.setItem(claveVoto(id, n, b), JSON.stringify(h)); } catch { /* nada */ }
      setHecho(h);
    } catch { setErr("No se pudo enviar. Revisa tu conexión e intenta de nuevo."); }
    setEnviando(false);
  }

  return (
    <div className="calif">
      <h2>¿Te gustó?</h2>
      <div className="estrellas" role="radiogroup" aria-label="Estrellas">
        {[1, 2, 3, 4, 5].map((x) => (
          <button key={x} type="button" role="radio" aria-checked={e === x} aria-label={`${x} estrella${x > 1 ? "s" : ""}`} className={x <= e ? "on" : ""} onClick={() => setE(e === x ? 0 : x)}>★</button>
        ))}
      </div>
      <div className="mut" style={{ textAlign: "center", minHeight: 24 }}>{FRASE[e] || "Toca una estrella"}</div>

      <h2>¿Cómo lo sentiste para su color?</h2>
      <div className="dif" role="radiogroup" aria-label="Dificultad">
        {OPC.map(([k, t, bg, ink]) => (
          <button key={k} type="button" role="radio" aria-checked={v === k} className={v === k ? "on" : ""}
            style={v === k ? { background: bg, color: ink, borderColor: bg } : { borderColor: bg }} onClick={() => setV(v === k ? "" : k)}>{t}</button>
        ))}
      </div>

      <button className="btn pri grande" disabled={(!e && !v) || enviando} onClick={enviar}>{enviando ? "Enviando…" : "Enviar"}</button>
      <p className="mut small" style={{ margin: 0, textAlign: "center" }}>{!e && !v ? "Elige estrellas, dificultad o ambas." : "Revisa tu elección: después de enviar no se puede cambiar."}</p>
      {err && <div className="aviso mal">{err}</div>}
    </div>
  );
}
