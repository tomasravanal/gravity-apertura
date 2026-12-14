"use client";
import { useEffect, useState } from "react";

const OPC = [
  ["facil", "Fácil", "#8BCB4C", "#1d2a10"],
  ["justo", "Justo", "#375B9A", "#fff"],
  ["dificil", "Difícil", "#DD4236", "#fff"],
] as const;
const FRASE = ["", "No me gustó", "Regular", "Bueno", "Muy bueno", "¡Me encantó!"];

async function enviar(body: Record<string, unknown>) {
  const r = await fetch("/api/voto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return Boolean(r?.ok);
}
const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* nada */ } };

export function Estrellas({ id, n, b }: { id: string; n: string; b: string }) {
  const clave = `ga-estrellas:${id}:${n}:${b}`;
  const [hecho, setHecho] = useState<number>(0);
  const [hover, setHover] = useState(0);
  const [err, setErr] = useState("");
  useEffect(() => { setHecho(Number(leer(clave) || 0)); }, [clave]);
  const val = hover || hecho;
  return (
    <div>
      <div className="estrellas" role="radiogroup" aria-label="¿Te gustó?" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((x) => (
          <button key={x} role="radio" aria-checked={hecho === x} aria-label={`${x} estrella${x > 1 ? "s" : ""}`} disabled={Boolean(hecho)}
            className={x <= val ? "on" : ""} onMouseEnter={() => !hecho && setHover(x)}
            onClick={async () => {
              setErr("");
              if (!(await enviar({ id, n, b, estrellas: x }))) return setErr("No se pudo enviar. Intenta de nuevo.");
              guardar(clave, String(x)); setHecho(x);
            }}>★</button>
        ))}
      </div>
      <div className="mut" style={{ textAlign: "center", minHeight: 24 }}>{hecho ? `¡Gracias! ${FRASE[hecho]}` : FRASE[val] || "Toca una estrella"}</div>
      {err && <div className="aviso mal">{err}</div>}
    </div>
  );
}

export function Votar({ id, n, b }: { id: string; n: string; b: string }) {
  const clave = `ga-voto:${id}:${n}:${b}`;
  const [hecho, setHecho] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { setHecho(leer(clave)); }, [clave]);
  if (hecho) return <div className="aviso bien" style={{ fontSize: 17 }}>¡Gracias! Votaste «{OPC.find((o) => o[0] === hecho)?.[1]}».</div>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
      {OPC.map(([k, t, bg, ink]) => (
        <button key={k} className="btn" style={{ background: bg, color: ink, borderColor: bg, minHeight: 52, fontSize: 18, fontWeight: 700, padding: 0 }}
          onClick={async () => {
            setErr("");
            if (!(await enviar({ id, n, b, v: k }))) return setErr("No se pudo enviar el voto. Intenta de nuevo.");
            guardar(clave, k); setHecho(k);
          }}>{t}</button>
      ))}
      {err && <div className="aviso mal" style={{ gridColumn: "1/-1" }}>{err}</div>}
    </div>
  );
}
