"use client";
import { useEffect, useState } from "react";

const OPC = [
  ["facil", "Fácil", "#8BCB4C", "#1d2a10"],
  ["justo", "Justo", "#375B9A", "#fff"],
  ["dificil", "Difícil", "#DD4236", "#fff"],
] as const;

export function Votar({ id, n, b }: { id: string; n: string; b: string }) {
  const clave = `ga-voto:${id}:${n}:${b}`;
  const [hecho, setHecho] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { try { setHecho(localStorage.getItem(clave)); } catch { /* sin almacenamiento */ } }, [clave]);
  if (hecho) return <div className="aviso bien" style={{ fontSize: 18 }}>¡Gracias! Votaste «{OPC.find((o) => o[0] === hecho)?.[1]}».</div>;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {OPC.map(([k, t, bg, ink]) => (
        <button key={k} className="btn" style={{ background: bg, color: ink, borderColor: bg, minHeight: 56, fontSize: 20, fontWeight: 700 }}
          onClick={async () => {
            setErr("");
            const r = await fetch("/api/voto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, n, b, v: k }) }).catch(() => null);
            if (!r?.ok) return setErr("No se pudo enviar el voto. Intenta de nuevo.");
            try { localStorage.setItem(clave, k); } catch { /* nada */ }
            setHecho(k);
          }}>{t}</button>
      ))}
      {err && <div className="aviso mal">{err}</div>}
    </div>
  );
}
