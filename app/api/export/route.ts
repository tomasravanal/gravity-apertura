import { K, get, hgetall, mget } from "@/lib/store";
import { sesion } from "@/lib/servidor";
import { COLORES, ZONAS } from "@/lib/protocolo";
import { alturaInfo, codigo, estadoBoulder, ordenBoulders } from "@/lib/estado";
import type { Apertura, Zona } from "@/lib/types";

export const dynamic = "force-dynamic";

const celda = (v: unknown) => {
  const s = String(v ?? "");
  const t = /^[=+\-@]/.test(s) ? `'${s}` : s; // evita fórmulas al abrir en Excel
  return /[";\n,]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const hora = (t?: string) => (t ? new Date(t).toLocaleString("es-CL", { timeZone: "America/Santiago" }) : "");

// Registro de la apertura en CSV (se abre en Excel o Google Sheets)
export async function GET(req: Request) {
  const s = await sesion();
  if (!s) return new Response("Sesión vencida", { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const ap = ((await get<Apertura[]>(K.aperturas)) || []).find((a) => a.id === id);
  if (!ap) return new Response("Apertura inexistente", { status: 404 });
  const [zs, votos] = await Promise.all([mget(ZONAS.map((z) => K.zona(id, z.n))), hgetall(K.votos(id))]);
  const cab = ["Apertura", "Modalidad", "Zona", "Código", "Color", "Nivel", "Grado", "Altura (m)", "Expuesta >3 m", "OK jefe", "Ubicación", "Abridor", "Revisor", "Estado", "Terminado", "Revisado", "Aprobado", "Votos fácil", "Votos justo", "Votos difícil", "Estrellas (promedio)", "Votos estrellas", "Observaciones", "Aprobación zona"];
  const filas: string[][] = [cab];
  zs.forEach((z0, i) => {
    const z = z0 as Zona | null;
    const n = ZONAS[i].n;
    for (const [bid, b] of ordenBoulders(z || ({ boulders: {} } as Zona))) {
      const c = COLORES.find((x) => x.c === b.color);
      const g = (k: string) => votos[`${n}:${bid}:${k}`] || 0;
      filas.push([
        ap.fecha, ap.modalidad || "Liga", ZONAS[i].nombre, codigo(n, b.n), b.color, b.nivel === "+" ? "+" : b.nivel === "-" ? "−" : "",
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
