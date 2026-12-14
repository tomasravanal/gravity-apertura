"use client";
import { useState } from "react";
import { COLORES } from "@/lib/protocolo";

export function LoginForm({ nombres }: { nombres: string[] }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setErr("");
          const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, pin }) });
          const j = await r.json().catch(() => ({}));
          setBusy(false);
          if (!r.ok) return setErr(j.error || "No se pudo entrar.");
          location.href = "/";
        }}
      >
        <div className="anillo">{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
        <div style={{ letterSpacing: 4, fontWeight: 600, fontSize: 14 }}>GRAVITY</div>
        <h1 style={{ fontSize: 36 }}>Apertura <b>por zona</b></h1>
        <p className="mut" style={{ margin: 0 }}>Entra con tu nombre y el PIN de abridores.</p>
        <div>
          <label className="l" htmlFor="name">Tu nombre</label>
          <input id="name" autoComplete="name" list="nombres" value={name} onChange={(e) => setName(e.target.value)} required />
          <datalist id="nombres">{nombres.map((x) => <option key={x} value={x} />)}</datalist>
        </div>
        <div>
          <label className="l" htmlFor="pin">PIN</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} required />
        </div>
        {err && <div className="err">{err}</div>}
        <button className="btn pri" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
