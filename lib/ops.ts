import type { Op, Sesion, Zona } from "./types";

// Aplica cambios puntuales a una zona. Solo el jefe puede tocar la aprobación de la zona,
// el OK de altura/exposición de un boulder y marcar reportes como resueltos.
const SOLO_JEFE = (p: string[]) =>
  p[0] === "jefe" || (p[0] === "boulders" && p[2] === "okJefe") || (p[0] === "reportes" && p[2] === "resuelto");

const PERMITIDO = new Set(["abridor", "modalidad", "prep", "boulders", "cierre", "reportes", "jefe"]);

export function aplicar(z: Zona, ops: Op[], s: Sesion): Zona {
  const out = structuredClone(z) as unknown as Record<string, unknown>;
  for (const o of ops) {
    const p = o.path;
    if (!Array.isArray(p) || !p.length || p.length > 5 || !PERMITIDO.has(p[0])) throw new Error("Cambio no permitido.");
    if (p.some((k) => typeof k !== "string" || k === "__proto__" || k === "constructor" || k === "prototype" || k.length > 60))
      throw new Error("Cambio no permitido.");
    if (SOLO_JEFE(p) && s.r !== "jefe") throw new Error("Esto lo aprueba el jefe de abridores.");
    let cur = out as Record<string, unknown>;
    for (let i = 0; i < p.length - 1; i++) {
      if (typeof cur[p[i]] !== "object" || cur[p[i]] === null) cur[p[i]] = {};
      cur = cur[p[i]] as Record<string, unknown>;
    }
    const last = p[p.length - 1];
    if (o.op === "del") delete cur[last];
    else {
      const v = o.value;
      if (typeof v === "string" && v.length > 2000) throw new Error("Texto demasiado largo.");
      cur[last] = v;
    }
  }
  // Si cambia el color, la altura o la exposición de un boulder ya revisado, la revisión se reinicia.
  const INVALIDA = new Set(["color", "nivel", "altura", "expuesto"]);
  const bs = out.boulders as Record<string, Record<string, unknown>> | undefined;
  for (const o of ops) {
    const p = o.path;
    if (p[0] === "boulders" && p.length === 3 && INVALIDA.has(p[2]) && bs?.[p[1]]) {
      bs[p[1]].revChecks = {};
      bs[p[1]].okJefe = false;
    }
  }
  // Si algo cambia en una zona ya aprobada (que no sea la aprobación misma), vuelve a revisión.
  const tocaOtra = ops.some((o) => o.path[0] !== "jefe" && o.path[0] !== "reportes");
  const jefe = out.jefe as Zona["jefe"];
  if (tocaOtra && jefe?.aprobado) out.jefe = { aprobado: false, por: "", at: "" };
  out.updatedAt = new Date().toISOString();
  return out as unknown as Zona;
}
