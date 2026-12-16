"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { etiquetaRol, type Sesion } from "@/lib/types";
import { elegirGym } from "@/lib/gimnasio";
import { Logo } from "@/components/Logo";

const FRANJA = ["#8BCB4C", "#EDE837", "#375B9A", "#DD4236", "#8645A6", "#231F20", "#D84BAE"];

// Íconos simples de trazo para la barra del teléfono
const I: Record<string, string> = {
  zonas: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  chequeo: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
  incidentes: "M12 3 2 20h20L12 3zm0 6v5m0 3v.5",
  historial: "M4 19V9m5 10V5m5 14v-7m5 7V8",
  mas: "M5 12h.01M12 12h.01M19 12h.01",
  guia: "M5 4h10l4 4v12H5zM9 12h6M9 16h6",
  chapas: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z",
  equipo: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6M3 20c0-3 2.5-5 5-5s5 2 5 5m3-5c2.5 0 5 2 5 5",
  imprimir: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
  usuarios: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
  ajustes: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.4-1.4L17 5l-3-1-1 2h-2L10 4 7 5l.4 2L6 8.4 4 8 3 11l2 1v0l-2 1 1 3 2-.3 1.4 1.4L7 19l3 1 1-2h2l1 2 3-1-.4-2 1.4-1.4 2 .4 1-3z",
};
const Ico = ({ k }: { k: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={k === "mas" ? 3.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={I[k]} /></svg>
);

export function Barra({ s, id }: { s?: Sesion | null; id?: string | null }) {
  const p = usePathname();
  const [mas, setMas] = useState(false);
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => setOscuro(document.documentElement.dataset.tema === "oscuro"), []);
  const cambiarTema = () => {
    const v = !oscuro; setOscuro(v);
    if (v) document.documentElement.dataset.tema = "oscuro"; else delete document.documentElement.dataset.tema;
    try { localStorage.setItem("ga-tema", v ? "oscuro" : "claro"); } catch {}
  };
  useEffect(() => setMas(false), [p]);
  // Gimnasio elegido en este dispositivo (solo se muestra si hay más de uno)
  const [gyms, setGyms] = useState<{ id: string; nombre: string }[]>([]);
  const [gym, setGym] = useState("");
  useEffect(() => {
    if (!s) return;
    const cache = sessionStorage.getItem("ga-gyms");
    const usar = (l: { id: string; nombre: string }[]) => {
      setGyms(l);
      const c = decodeURIComponent(document.cookie.split("; ").find((x) => x.startsWith("ga_gym="))?.slice(7) || "");
      setGym(l.some((g) => g.id === c) ? c : l[0]?.id || "");
    };
    if (cache) usar(JSON.parse(cache));
    else fetch("/api/gimnasios").then((r) => r.json()).then((j) => {
      const l = (j.gimnasios || []).map((g: { id: string; nombre: string }) => ({ id: g.id, nombre: g.nombre }));
      sessionStorage.setItem("ga-gyms", JSON.stringify(l)); usar(l);
    }).catch(() => {});
  }, [s]);
  const cambiarGym = (id: string) => { elegirGym(id); location.href = s?.r === "recepcion" ? "/incidentes" : p.startsWith("/zona") ? "/" : location.pathname; };
  const q = id ? `?id=${encodeURIComponent(id)}` : "";
  const href = (h: string) => (h === "/" || h === "/chequeo" ? `${h}${q}` : h);
  const enZonas = p === "/" || p.startsWith("/zona");
  const todos: [string, string, string][] = [
    ["/", "Zonas", "zonas"],
    ["/chequeo", "Chequeo", "chequeo"],
    ["/guia", "Guía", "guia"],
    ["/chapas", "QR del gimnasio", "chapas"],
    ["/equipo", "Equipo", "equipo"],
    ["/historial", "Historial", "historial"],
    ["/incidentes", "Incidentes", "incidentes"],
    ["/imprimir", "Imprimir", "imprimir"],
    ["/usuarios", "Usuarios", "usuarios"],
    ["/ajustes", "Ajustes", "ajustes"],
  ];
  // Cada rol ve solo lo que puede usar
  // Abridor: lo mínimo (su zona, la guía e incidentes). Jefe y administradores: todo.
  const links = todos.filter(([h]) =>
    s?.r === "recepcion" ? h === "/incidentes" : s?.r === "abridor" ? ["/", "/guia", "/incidentes"].includes(h) : true);
  const ABAJO = s?.r === "abridor" ? ["zonas", "guia", "incidentes"] : ["zonas", "chequeo", "incidentes"];
  const abajo = links.filter(([, , k]) => ABAJO.includes(k));
  const resto = links.filter(([, , k]) => !ABAJO.includes(k));
  const marca = s?.r === "recepcion" ? "/incidentes" : `/${q}`;
  const activo = (h: string) => (h === "/" ? enZonas : p === h);
  return (
    <>
      <nav className="barra">
        <Link href={marca} className="marca" aria-label="Gravity, inicio"><Logo size={20} /></Link>
        <div className="links">
          {links.map(([h, t]) => <Link key={h} href={href(h)} className={activo(h) ? "on" : ""}>{h === "/chapas" ? "QR" : h === "/chequeo" ? "Chequeo" : t}</Link>)}
        </div>
        {gyms.length > 1 && (
          <select className="selgym" aria-label="Gimnasio" value={gym} onChange={(e) => cambiarGym(e.target.value)}>
            {gyms.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
          </select>
        )}
        {s && (
          <button className="quien" onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; }} title="Cerrar sesión">
            <span className="ini" aria-hidden>{s.name.trim().charAt(0).toUpperCase()}</span>
            {s.name} <span className="rol">· {etiquetaRol(s)}</span> <span aria-hidden>↩</span>
          </button>
        )}
        <button className="tema" onClick={cambiarTema} aria-pressed={oscuro} aria-label={oscuro ? "Usar modo claro" : "Usar modo oscuro"} title={oscuro ? "Modo claro" : "Modo oscuro"}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {oscuro
              ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
              : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
          </svg>
        </button>
      </nav>
      <div className="franja" aria-hidden>{FRANJA.map((c) => <i key={c} style={{ background: c }} />)}</div>

      {/* En el teléfono: pestañas abajo, al alcance del pulgar */}
      <nav className="tabs" aria-label="Navegación" style={{ gridTemplateColumns: `repeat(${abajo.length + (resto.length ? 1 : 0)},1fr)` }}>
        {abajo.map(([h, t, k]) => (
          <Link key={h} href={href(h)} className={activo(h) ? "on" : ""}><Ico k={k} /><span>{t}</span></Link>
        ))}
        {resto.length > 0 && <button className={mas || resto.some(([h]) => activo(h)) ? "on" : ""} onClick={() => setMas((v) => !v)} aria-expanded={mas}><Ico k="mas" /><span>Más</span></button>}
      </nav>
      {mas && (
        <div className="hoja-fondo" onClick={() => setMas(false)}>
          <div className="hoja" onClick={(e) => e.stopPropagation()}>
            {resto.map(([h, t, k]) => <Link key={h} href={href(h)} className={activo(h) ? "on" : ""}><Ico k={k} />{t}</Link>)}
          </div>
        </div>
      )}
    </>
  );
}
