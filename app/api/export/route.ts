import { K, get, hgetall, mget } from "@/lib/store";
import { sesion } from "@/lib/servidor";
import { COLORES } from "@/lib/protocolo";
import { gymDe, presaEn, zonasDe } from "@/lib/gimnasio";
import { gymPorId, listarGyms } from "@/lib/gimnasios";
import { alturaInfo, codigo, estadoBoulder, ordenBoulders } from "@/lib/estado";
import type { Apertura, Zona } from "@/lib/types";

export const dynamic = "force-dynamic";

const celda = (v: unknown) => {
  const s = String(v ?? "");
  const t = /^[=+\-@]/.test(s) ? `'${s}` : s; // evita fórmulas al abrir en Excel
  return /[";\n,]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
// Siempre día/mes/año hora:minuto, en hora de Chile
const FMT = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const hora = (t?: string) => {
  if (!t) return "";
  const p = FMT.formatToParts(new Date(t)), g = (k: string) => p.find((x) => x.type === k)?.value || "";
  return `${g("day")}/${g("month")}/${g("year")} ${g("hour")}:${g("minute")}`;
};
const dma = (f: string) => f.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");

// Registro de la apertura en CSV (se abre en Excel o Google Sheets)
export async function GET(req: Request) {
  const s = await sesion();
  if (!s) return new Response("Sesión vencida", { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const ap = ((await get<Apertura[]>(K.aperturas)) || []).find((a) => a.id === id);
  if (!ap) return new Response("Apertura inexistente", { status: 404 });
  const zdef = zonasDe(ap);
  const [zs, votos, gyms] = await Promise.all([mget(zdef.map((z) => K.zona(id, z.n))), hgetall(K.votos(id)), listarGyms()]);
  const gym = gymPorId(gyms, gymDe(ap));
  const cab = ["Gimnasio", "Apertura", "Modalidad", "Zona", "Código", "Presas", "Color", "Nivel", "Grado", "Altura (m)", "Expuesta >3 m", "OK jefe", "Ubicación", "Abridor", "Revisor", "Estado", "Terminado", "Revisado", "Aprobado", "Votos fácil", "Votos justo", "Votos difícil", "Estrellas (promedio)", "Votos estrellas", "Observaciones", "Aprobación zona"];
  const filas: string[][] = [cab];
  zs.forEach((z0, i) => {
    const z = z0 as Zona | null;
    const n = zdef[i].n;
    for (const [bid, b] of ordenBoulders(z || ({ boulders: {} } as Zona))) {
      const c = COLORES.find((x) => x.c === b.color);
      const g = (k: string) => votos[`${n}:${bid}:${k}`] || 0;
      filas.push([
        gym.nombre, dma(ap.fecha), ap.modalidad || "Liga", zdef[i].nombre, codigo(zdef[i].l, b.n), presaEn(gym.presas, b.presa)?.nombre || b.presa || "", b.color, b.nivel === "+" ? "+" : b.nivel === "-" ? "−" : "",
        c ? (b.nivel === "+" ? c.mas : b.nivel === "-" ? c.menos : c.v) : "", b.altura, b.expuesto ? "Sí" : "", b.okJefe ? "Sí" : alturaInfo(b).jefe ? "Pendiente" : "",
        b.linea, b.abridor, b.revisor, estadoBoulder(b), hora(b.t?.terminado), hora(b.t?.revisado), hora(b.t?.aprobado),
        String(g("facil")), String(g("justo")), String(g("dificil")), g("nest") ? (g("estrellas") / g("nest")).toFixed(1).replace(".", ",") : "", String(g("nest")), b.obs, z?.jefe?.aprobado ? `${z.jefe.por} ${hora(z.jefe.at)}` : "",
      ]);
    }
  });
  const csv = "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registro-apertura-${ap.id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
