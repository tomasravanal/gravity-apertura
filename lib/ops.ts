import { CIERRE, PREPARAR, REVISION_CHECKS, ZONA_CHECKS } from "./protocolo";
import { alturaInfo, estadoBoulder, mismo } from "./estado";
import { signo } from "./plan";
import { abridoresZona, nombres, textoAbridores, type Boulder, type Op, type Sesion, type Zona } from "./types";

// Aplica cambios puntuales a una zona, con permisos, historial y tiempos.
// El chequeo (de la zona y de cada boulder) lo hace solo el jefe de abridores o un administrador
const CHEQUEO_BOULDER = new Set(["okJefe", "revChecks", "revisor", "altura", "expuesto"]);
const SOLO_JEFE = (p: string[]) =>
  p[0] === "jefe" || p[0] === "chequeo" || (p[0] === "boulders" && CHEQUEO_BOULDER.has(p[2])) || (p[0] === "reportes" && p[2] === "resuelto");

const PERMITIDO = new Set(["abridor", "abridores", "prep", "boulders", "cierre", "chequeo", "reportes", "jefe"]);
const MAX_HIST = 400;
const txt = (items: { k: string; t: string }[], k: string) => items.find((i) => i.k === k)?.t.replace(/\.$/, "") || k;
const corto = (t: unknown) => { const x = String(t ?? ""); return x.length > 70 ? x.slice(0, 67) + "…" : x; };

function describir(o: Op, antes: Zona): string {
  const p = o.path;
  const v = o.op === "set" ? o.value : undefined;
  const b = p[0] === "boulders" ? antes.boulders?.[p[1]] : undefined;
  const bn = b ? `Boulder ${b.n}` : "Boulder";
  const marca = (x: unknown) => (x ? "marcó" : "desmarcó");
  switch (p[0]) {
    case "abridor": return v ? `Tomó la zona como abridor` : "Dejó la zona sin abridor";
    case "prep": return `${marca(v)} en preparación: ${corto(txt(PREPARAR, p[1]))}`;
    case "cierre": return `${marca(v)} en cierre: ${corto(txt(CIERRE, p[1]))}`;
    case "chequeo": return `Chequeo de zona: ${marca(v)} ${corto(txt(ZONA_CHECKS, p[1]))}`;
    case "jefe": return (v as Zona["jefe"])?.aprobado ? "Aprobó la zona para el público" : "Quitó la aprobación de la zona";
    case "reportes":
      if (p.length === 2) return o.op === "del" ? "Borró un reporte" : `Reportó: ${corto(String((v as { texto?: string })?.texto || ""))}`;
      return v ? "Marcó un reporte como resuelto" : "Reabrió un reporte";
    case "boulders": {
      if (p.length === 2) {
        if (o.op === "del") return `Borró el ${bn.toLowerCase()}`;
        const nb = v as Boulder;
        return `Agregó el boulder ${nb?.n}${nb?.color ? ` (${nb.color} ${signo(nb.nivel)})` : ""}`;
      }
      const f = p[2];
      if (f === "color") return `${bn}: color ${v || "sin color"}`;
      if (f === "presa") return `${bn}: presas ${v || "sin color"}`;
      if (f === "nivel") return `${bn}: nivel ${signo(String(v)) || "sin nivel"}`;
      if (f === "altura") return `${bn}: altura ${v || "—"} m`;
      if (f === "expuesto") return `${bn}: ${v ? "marcó" : "quitó"} posición expuesta`;
      if (f === "okJefe") return `${bn}: ${v ? "aprobado en el chequeo" : "quitó la aprobación"}`;
      if (f === "corregir") return v ? `${bn}: pidió corregir «${corto(String(v))}»` : `${bn}: corrección lista`;
      if (f === "revisor") return v ? `${bn}: tomó la revisión` : `${bn}: dejó la revisión`;
      if (f === "revChecks" && !p[3]) return `${bn}: actualizó el chequeo`;
      if (f === "revChecks") return `${bn}: chequeo ${marca(v)} ${corto(txt(REVISION_CHECKS, p[3]))}`;
      if (f === "linea") return `${bn}: ubicación «${corto(String(v || ""))}»`;
      if (f === "obs") return `${bn}: observaciones «${corto(String(v || ""))}»`;
      if (f === "foto") return `${bn}: ${v ? "subió una foto" : "quitó la foto"}`;
      return `${bn}: cambió ${f}`;
    }
  }
  return "Cambio";
}

const todos = (items: { k: string }[], f?: Record<string, boolean>) => items.every((i) => f?.[i.k]);

export function aplicar(z: Zona, ops: Op[], s: Sesion): Zona {
  const antes = z;
  const out = structuredClone(z) as Zona;
  const jefe = s.r === "jefe";
  const ahora = new Date().toISOString();
  const eventos: string[] = [];
  for (const o of ops) {
    const p = o.path;
    if (!Array.isArray(p) || !p.length || p.length > 5 || !PERMITIDO.has(p[0])) throw new Error("Cambio no permitido.");
    if (p.some((k) => typeof k !== "string" || k === "__proto__" || k === "constructor" || k === "prototype" || k.length > 60))
      throw new Error("Cambio no permitido.");
    if (SOLO_JEFE(p) && !jefe) throw new Error("Esto lo aprueba el jefe de abridores.");
    const v = o.op === "set" ? o.value : undefined;
    if (typeof v === "string" && v.length > 2000) throw new Error("Texto demasiado largo.");

    // Reglas de identidad: nadie firma por otro
    if (p[0] === "abridor" && !jefe && v && !mismo(String(v), s.name)) throw new Error("Solo puedes ponerte tú como abridor de la zona.");
    if (p[0] === "abridores") {
      if (p.length !== 1 || o.op !== "set") throw new Error("Cambio no permitido.");
      const nuevo = Array.from(new Set(nombres(v))).slice(0, 10);
      const antes0 = abridoresZona(out);
      // un abridor solo puede sumarse o salir él mismo
      const dif = [...nuevo.filter((x) => !antes0.some((y) => mismo(x, y))), ...antes0.filter((x) => !nuevo.some((y) => mismo(x, y)))];
      if (!jefe && dif.some((x) => !mismo(x, s.name))) throw new Error("Solo puedes sumarte o salir tú de la zona.");
      (o as { value: unknown }).value = nuevo;
      out.abridor = textoAbridores(nuevo);
    }
    if (p[0] === "boulders") {
      const b = out.boulders?.[p[1]];
      if (p.length === 2 && o.op === "del") {
        if (!b) continue;
        if (!jefe && !mismo(b.abridor, s.name) && !abridoresZona(out).some((x) => mismo(x, s.name)))
          throw new Error("Solo quien abrió el boulder, el abridor de la zona o el jefe pueden borrarlo.");
      }
      if (p.length === 2 && o.op === "set") {
        const nb = v as Boulder;
        if (!nb || typeof nb !== "object") throw new Error("Boulder inválido.");
        // un boulder nuevo nace sin revisión. Queda a nombre de quien lo crea, o de otro abridor
        // de la misma zona si lo eligieron (zonas compartidas). El jefe puede poner a cualquiera.
        const delEquipo = abridoresZona(out).find((x) => nb.abridor && mismo(x, String(nb.abridor)));
        (o as { value: unknown }).value = { ...nb, abridor: jefe && nb.abridor ? String(nb.abridor) : delEquipo || s.name, altura: jefe ? String(nb.altura || "") : "", expuesto: jefe ? Boolean(nb.expuesto) : false, abridorChecks: {}, revisor: "", revChecks: {}, okJefe: false, corregir: "", t: {} };
      }
      if (p.length >= 3 && !b) throw new Error("Ese boulder ya no existe.");
      // quién abrió el boulder: en una zona compartida, sus abridores pueden elegir a otro abridor de la zona
      if (b && p[2] === "abridor") {
        if (p.length !== 3 || o.op !== "set") throw new Error("Cambio no permitido.");
        if (!jefe) {
          const eq = abridoresZona(out);
          const elegido = eq.find((x) => mismo(x, String(v || "")));
          if (!eq.some((x) => mismo(x, s.name)) && !mismo(b.abridor, s.name)) throw new Error("Solo los abridores de la zona pueden cambiar quién abrió el boulder.");
          if (!elegido) throw new Error("Elige a un abridor de esta zona.");
          (o as { value: unknown }).value = elegido;
        } else (o as { value: unknown }).value = String(v || "").trim().slice(0, 60);
      }
      // el abridor solo puede dar por lista una corrección (borrar la nota), no escribirla
      if (b && p[2] === "corregir" && !jefe && v) throw new Error("La corrección la pide el jefe en el chequeo.");
      // al aprobar, queda a nombre de quien hizo el chequeo
      if (b && p[2] === "okJefe" && p.length === 3) { b.revisor = v ? s.name : ""; if (v) b.corregir = ""; }
    }

    let cur = out as unknown as Record<string, unknown>;
    for (let i = 0; i < p.length - 1; i++) {
      if (typeof cur[p[i]] !== "object" || cur[p[i]] === null) cur[p[i]] = {};
      cur = cur[p[i]] as Record<string, unknown>;
    }
    const last = p[p.length - 1];
    if (o.op === "del") delete cur[last];
    else cur[last] = o.value;
    eventos.push(describir(o, antes));
  }

  // Si el abridor cambia color, nivel o presas de un boulder ya chequeado, el chequeo se reinicia.
  // Si el jefe cambia la altura o la exposición de uno aprobado, se le quita la aprobación.
  const INVALIDA = new Set(["color", "nivel", "presa", "altura", "expuesto"]);
  for (const o of ops) {
    const p = o.path;
    const b = out.boulders?.[p[1]];
    if (p[0] !== "boulders" || p.length !== 3 || !INVALIDA.has(p[2]) || !b) continue;
    const previo = antes.boulders?.[p[1]] as Record<string, unknown> | undefined;
    if (previo && previo[p[2]] === (b as unknown as Record<string, unknown>)[p[2]]) continue;
    if (!jefe && (b.okJefe || Object.values(b.revChecks || {}).some(Boolean))) {
      b.revChecks = {}; b.okJefe = false; b.revisor = "";
      eventos.push(`Boulder ${b.n}: el chequeo se reinició por el cambio`);
    } else if (jefe && b.okJefe && (p[2] === "altura" || p[2] === "expuesto") && estadoBoulder({ ...b, okJefe: false }) === "Bloqueado") {
      b.okJefe = false; b.revisor = "";
    }
  }

  // Tiempos de cada boulder
  for (const b of Object.values(out.boulders || {})) {
    // no se aprueba sin altura medida y dentro del máximo del color
    if (b.okJefe && !alturaInfo(b).ok) { b.okJefe = false; b.revisor = ""; }
    b.t = b.t || {};
    const term = Boolean(b.color && b.nivel && b.presa);
    const rev = Boolean(b.revisor) && todos(REVISION_CHECKS, b.revChecks);
    const apr = estadoBoulder(b) === "Aprobado";
    if (term && !b.t.terminado) b.t.terminado = ahora; else if (!term) delete b.t.terminado;
    if (rev && !b.t.revisado) b.t.revisado = ahora; else if (!rev) delete b.t.revisado;
    if (apr && !b.t.aprobado) b.t.aprobado = ahora; else if (!apr) delete b.t.aprobado;
  }

  // Si algo cambia en una zona ya aprobada (que no sea la aprobación ni reportes), vuelve a revisión.
  const tocaOtra = ops.some((o) => o.path[0] !== "jefe" && o.path[0] !== "reportes");
  if (tocaOtra && out.jefe?.aprobado) {
    out.jefe = { aprobado: false, por: "", at: "" };
    eventos.push("La zona volvió a quedar pendiente de aprobación");
  }

  // Historial (lo más nuevo al final), sin repetir el mismo texto seguido por la misma persona en menos de 1 minuto
  const h = out.historial || [];
  for (const e of eventos) {
    const prev = h[h.length - 1];
    if (prev && prev.who === s.name && prev.txt === e && Date.parse(ahora) - Date.parse(prev.at) < 60000) continue;
    h.push({ at: ahora, who: s.name, txt: e });
  }
  out.historial = h.slice(-MAX_HIST);
  out.updatedAt = ahora;
  return out;
}
