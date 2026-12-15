"use client";
import { useState } from "react";
import { Logo } from "@/components/Logo";

export function LoginForm() {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(false);
  return (
    <main className="login">
      <div className="cab">
        <Logo size={34} sub="Apertura de boulders" />
        <h1>Entra a tu cuenta</h1>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setErr("");
          const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario, clave }) });
          const j = await r.json().catch(() => ({}));
          setBusy(false);
          if (!r.ok) return setErr(j.error || "No se pudo entrar.");
          location.href = j.ir || "/";
        }}
      >
        <div>
          <label className="l" htmlFor="usuario">Usuario</label>
          <input id="usuario" placeholder="ej. camila" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
        </div>
        <div>
          <label className="l" htmlFor="clave">Contraseña</label>
          <div className="ojo">
            <input id="clave" type={ver ? "text" : "password"} autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
            <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={ver}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{ver && <path d="M4 4l16 16" />}</svg>
            </button>
          </div>
        </div>
        {err && <div className="err">{err}</div>}
        <button className="btn pri" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      <p className="pie">¿Problemas para entrar? Pídele acceso a un administrador.</p>
    </main>
  );
}
