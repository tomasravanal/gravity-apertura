"use client";
import { useState } from "react";
import { COLORES } from "@/lib/protocolo";

export function LoginForm() {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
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
        <div className="anillo">{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
        <div style={{ letterSpacing: 4, fontWeight: 600, fontSize: 14 }}>GRAVITY</div>
        <h1 style={{ fontSize: 36 }}>Apertura <b>por zona</b></h1>
        <p className="mut" style={{ margin: 0 }}>Entra con tu usuario y contraseña. Si no tienes, pídeselo a un administrador.</p>
        <div>
          <label className="l" htmlFor="usuario">Usuario</label>
          <input id="usuario" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
        </div>
        <div>
          <label className="l" htmlFor="clave">Contraseña</label>
          <input id="clave" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
        </div>
        {err && <div className="err">{err}</div>}
        <button className="btn pri" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
