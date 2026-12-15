"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { etiquetaRol, type Sesion } from "@/lib/types";

const FRANJA = ["#8BCB4C", "#EDE837", "#375B9A", "#DD4236", "#8645A6", "#231F20", "#D84BAE"];

// Íconos simples de trazo para la barra del teléfono
const I: Record<string, string> = {
  zonas: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  incidentes: "M12 3 2 20h20L12 3zm0 6v5m0 3v.5",
  historial: "M4 19V9m5 10V5m5 14v-7m5 7V8",
  mas: "M5 12h.01M12 12h.01M19 12h.01",
  guia: "M5 4h10l4 4v12H5zM9 12h6M9 16h6",
  chapas: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z",
  equipo: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6M3 20c0-3 2.5-5 5-5s5 2 5 5m3-5c2.5 0 5 2 5 5",
  imprimir: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
  usuarios: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
};
const Ico = ({ k }: { k: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={k === "mas" ? 3.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={I[k]} /></svg>
);

export function Barra({ s, id }: { s?: Sesion | null; id?: string | null }) {
  const p = usePathname();
  const [mas, setMas] = useState(false);
  useEffect(() => setMas(false), [p]);
  const q = id ? `?id=${encodeURIComponent(id)}` : "";
  const href = (h: string) => (h === "/" ? `${h}${q}` : h);
  const enZonas = p === "/" || p.startsWith("/zona");
  const todos: [string, string, string][] = [
    ["/", "Zonas", "zonas"],
    ["/guia", "Guía", "guia"],
    ["/chapas", "QR del gimnasio", "chapas"],
    ["/equipo", "Equipo", "equipo"],
    ["/historial", "Historial", "historial"],
    ["/incidentes", "Incidentes", "incidentes"],
    ["/imprimir", "Imprimir", "imprimir"],
    ["/usuarios", "Usuarios", "usuarios"],
  ];
  // Cada rol ve solo lo que puede usar
  const links = todos.filter(([h]) =>
    s?.r === "recepcion" ? h === "/incidentes" : h === "/usuarios" ? s?.r === "jefe" : true);
  const abajo = links.filter(([, , k]) => ["zonas", "incidentes", "historial"].includes(k));
  const resto = links.filter(([, , k]) => !["zonas", "incidentes", "historial"].includes(k));
  const marca = s?.r === "recepcion" ? "/incidentes" : `/${q}`;
  const activo = (h: string) => (h === "/" ? enZonas : p === h);
  return (
    <>
      <nav className="barra">
        <Link href={marca} className="marca">GRAVITY</Link>
        <div className="links">
          {links.map(([h, t]) => <Link key={h} href={href(h)} className={activo(h) ? "on" : ""}>{h === "/chapas" ? "QR" : t}</Link>)}
        </div>
        {s && (
          <button className="quien" onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; }} title="Cerrar sesión">
            <span className="ini" aria-hidden>{s.name.trim().charAt(0).toUpperCase()}</span>
            {s.name} <span className="rol">· {etiquetaRol(s)}</span> <span aria-hidden>↩</span>
          </button>
        )}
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
