"use client";
import { useEffect, useState } from "react";
import { Barra } from "@/components/Barra";
import { api } from "@/lib/cliente";
import type { Sesion } from "@/lib/types";

type Rol = "admin" | "apertura" | "recepcion";
type U = { usuario: string; nombre: string; rol: Rol; createdAt: string; por: string };
const ROL: Record<Rol, { t: string; d: string; tono: string }> = {
  admin: { t: "Administrador", d: "Puede hacer todo: aperturas, equipo, reparto, aprobaciones, incidentes y usuarios.", tono: "morado" },
  apertura: { t: "Apertura", d: "Abre su zona: checklist, boulders, colores, niveles, presas, fotos y revisiones.", tono: "azul" },
  recepcion: { t: "Recepción", d: "Solo registra incidentes.", tono: "amarillo" },
};
const sugerirUsuario = (n: string) =>
  n.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ñ/g, "n").split(/\s+/).filter(Boolean).slice(0, 2).join(".").replace(/[^a-z0-9._-]/g, "").slice(0, 30);

export default function Usuarios() {
  const [d, setD] = useState<{ sesion: Sesion; usuarios: U[] } | null>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [nombre, setNombre] = useState("");
  const [usuario, setUsuario] = useState("");
  const [tocado, setTocado] = useState(false);
  const [rol, setRol] = useState<Rol>("apertura");
  const [clave, setClave] = useState("");
  const cargar = () => api<{ sesion: Sesion; usuarios: U[] }>("/api/usuarios").then(setD).catch((e) => setErr(e.message));
  useEffect(() => { cargar(); }, []);

  async function crear(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setOk("");
    try {
      await api("/api/usuarios", { method: "POST", body: JSON.stringify({ nombre, usuario, rol, clave }) });
      setOk(`Listo: ${nombre} entra con el usuario «${usuario}» y la contraseña que elegiste.`);
      setNombre(""); setUsuario(""); setClave(""); setTocado(false);
      cargar();
    } catch (e) { setErr((e as Error).message); }
  }

  const por = (r: Rol) => (d?.usuarios || []).filter((u) => u.rol === r);
  return (
    <>
      <Barra s={d?.sesion} />
      <header className="band">
        <div className="in">
          <h1><b>Usuarios</b></h1>
          <p className="lead">Cada persona entra con su propio usuario y contraseña. Así cada firma, revisión e incidente queda a nombre de quien lo hizo. Usa contraseñas simples de recordar, de al menos 4 caracteres.</p>
        </div>
      </header>
      <section className="band" style={{ paddingTop: 0 }}>
        <div className="in">
          <form className="sec" onSubmit={crear}>
            <h3 style={{ marginTop: 0 }}>Agregar usuario</h3>
            <div className="grid-inc">
              <div><label className="l" htmlFor="un">Nombre</label>
                <input id="un" value={nombre} placeholder="Ej.: Camila Rojas" onChange={(e) => { setNombre(e.target.value); if (!tocado) setUsuario(sugerirUsuario(e.target.value)); }} /></div>
              <div><label className="l" htmlFor="uu">Usuario</label>
                <input id="uu" value={usuario} autoCapitalize="none" spellCheck={false} placeholder="camila.rojas" onChange={(e) => { setUsuario(e.target.value.toLowerCase().replace(/\s/g, "")); setTocado(true); }} /></div>
              <div><label className="l" htmlFor="uc">Contraseña</label>
                <input id="uc" value={clave} autoComplete="new-password" placeholder="Mínimo 4 caracteres" onChange={(e) => setClave(e.target.value)} /></div>
            </div>
            <label className="l" style={{ marginTop: 12 }}>Rol</label>
            <div className="roles">
              {(Object.keys(ROL) as Rol[]).map((k) => (
                <button type="button" key={k} className={`rolbtn ${rol === k ? "on" : ""}`} onClick={() => setRol(k)} aria-pressed={rol === k}>
                  <b>{ROL[k].t}</b><span>{ROL[k].d}</span>
                </button>
              ))}
            </div>
            <button className="btn pri" style={{ marginTop: 12 }} disabled={!nombre.trim() || !usuario || clave.length < 4}>Crear usuario</button>
            {ok && <p className="aviso bien">{ok}</p>}
            {err && <p className="aviso mal">{err}</p>}
          </form>

          {(Object.keys(ROL) as Rol[]).map((r) => (
            <div key={r} style={{ marginTop: 22 }}>
              <h2 style={{ fontSize: 22 }}>{ROL[r].t} <span className="mut" style={{ fontWeight: 400 }}>· {por(r).length}</span></h2>
              {!por(r).length && <p className="mut small">Nadie todavía.</p>}
              <div className="usrs">
                {por(r).map((u) => <Fila key={u.usuario} u={u} yo={d?.sesion.u} recargar={cargar} />)}
              </div>
            </div>
          ))}
          <p className="mut small" style={{ marginTop: 22 }}>El superadministrador no aparece aquí: entra con la clave guardada en Vercel (JEFE_PIN) y cualquier nombre.</p>
        </div>
      </section>
    </>
  );
}

function Fila({ u, yo, recargar }: { u: U; yo?: string; recargar: () => void }) {
  const [abierta, setAbierta] = useState(false);
  const [nombre, setNombre] = useState(u.nombre);
  const [rol, setRol] = useState<Rol>(u.rol);
  const [clave, setClave] = useState("");
  const [seguro, setSeguro] = useState(false);
  const [msg, setMsg] = useState("");
  const guardar = async () => {
    setMsg("");
    try {
      await api("/api/usuarios", { method: "PATCH", body: JSON.stringify({ usuario: u.usuario, ...(nombre !== u.nombre ? { nombre } : {}), ...(rol !== u.rol ? { rol } : {}), ...(clave ? { clave } : {}) }) });
      setClave(""); setAbierta(false); recargar();
    } catch (e) { setMsg((e as Error).message); }
  };
  const borrar = async () => {
    try { await api(`/api/usuarios?usuario=${encodeURIComponent(u.usuario)}`, { method: "DELETE" }); recargar(); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <div className="sec usr">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <div className="fila">
          <span className="ini-u">{u.nombre.charAt(0).toUpperCase()}</span>
          <div><b>{u.nombre}</b>{u.usuario === yo ? <span className="mut small"> (tú)</span> : null}<div className="mut small">usuario: {u.usuario}</div></div>
        </div>
        <button className="btn chico" onClick={() => setAbierta((v) => !v)}>{abierta ? "Cerrar" : "Editar"}</button>
      </div>
      {abierta && (
        <div style={{ marginTop: 12 }}>
          <div className="grid-inc">
            <div><label className="l">Nombre</label><input value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
            <div><label className="l">Rol</label>
              <select value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                {(Object.keys(ROL) as Rol[]).map((k) => <option key={k} value={k}>{ROL[k].t}</option>)}
              </select></div>
            <div><label className="l">Nueva contraseña</label><input value={clave} placeholder="Déjala vacía para no cambiarla" onChange={(e) => setClave(e.target.value)} /></div>
          </div>
          {nombre !== u.nombre && <p className="aviso jefe">Los boulders e incidentes anteriores siguen a nombre de «{u.nombre}».</p>}
          <div className="fila" style={{ marginTop: 10 }}>
            <button className="btn pri chico" onClick={guardar}>Guardar cambios</button>
            {u.usuario !== yo && (seguro
              ? <button className="btn peligro chico" onClick={borrar}>Confirmar: borrar a {u.nombre}</button>
              : <button className="btn chico" onClick={() => setSeguro(true)}>Borrar usuario</button>)}
          </div>
          {msg && <p className="aviso mal">{msg}</p>}
        </div>
      )}
    </div>
  );
}
