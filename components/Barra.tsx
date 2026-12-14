"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Sesion } from "@/lib/types";

export function Barra({ s, id }: { s?: Sesion | null; id?: string | null }) {
  const p = usePathname();
  const q = id ? `?id=${encodeURIComponent(id)}` : "";
  const links = [
    ["/", "Zonas"],
    ["/guia", "Guía"],
    ["/chapas", "Chapas QR"],
    ["/equipo", "Equipo"],
    ["/historial", "Historial"],
    ["/incidentes", "Incidentes"],
    ["/imprimir", "Imprimir"],
  ];
  return (
    <nav className="barra">
      <Link href={`/${q}`} className="marca">GRAVITY</Link>
      <div className="links">
        {links.map(([h, t]) => (
          <Link key={h} href={h === "/" || h === "/chapas" ? `${h}${q}` : h} className={p === h ? "on" : ""}>{t}</Link>
        ))}
      </div>
      {s && (
        <button
          className="quien"
          onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; }}
          title="Cerrar sesión"
        >
          {s.name}{s.r === "jefe" ? " · jefe" : ""} <span aria-hidden>↩</span>
        </button>
      )}
    </nav>
  );
}
