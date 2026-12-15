import { ABRIDOR_CHECKS, CIERRE, COLORES, PREPARAR, REVISION_CHECKS } from "./protocolo";
import { zonaVacia as zonaVaciaLocal, type Boulder, type Zona } from "./types";

export const colorDe = (c: string) => COLORES.find((x) => x.c === c);
export const mismo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const all = (items: { k: string }[], f: Record<string, boolean>) => items.every((i) => f?.[i.k]);
export const num = (s: string) => {
  const v = parseFloat(String(s).replace(",", "."));
  return Number.isFinite(v) ? v : NaN;
};

export type EstadoBoulder = "Abriendo" | "Por revisar" | "Falta jefe" | "Bloqueado" | "Aprobado";

export function alturaInfo(b: Boulder) {
  const c = colorDe(b.color);
  const a = num(b.altura);
  if (!c || !Number.isFinite(a)) return { ok: false, excede: false, jefe: false, msg: "Falta color o altura" };
  if (a > c.max) return { ok: false, excede: true, jefe: false, msg: `Excede el máximo de ${c.max} m para ${c.c}` };
  const jefe = (c.jefeSobre !== undefined && a > c.jefeSobre) || (b.expuesto && a > 3);
  return { ok: true, excede: false, jefe, msg: jefe ? "Necesita aprobación del jefe de abridores" : "Dentro del límite" };
}

export function necesitaJefe(b: Boulder) {
  return alturaInfo(b).jefe || b.expuesto;
}

export function estadoBoulder(b: Boulder): EstadoBoulder {
  const h = alturaInfo(b);
  if (h.excede) return "Bloqueado";
  if (!b.color || !b.nivel || !h.ok || !all(ABRIDOR_CHECKS, b.abridorChecks)) return "Abriendo";
  if (!b.revisor.trim() || mismo(b.revisor, b.abridor) || !all(REVISION_CHECKS, b.revChecks)) return "Por revisar";
  if (necesitaJefe(b) && !b.okJefe) return "Falta jefe";
  return "Aprobado";
}

export const ordenBoulders = (z: Zona) =>
  Object.entries(z.boulders || {}).sort((a, b) => a[1].n - b[1].n);

export type EstadoZona = "Sin empezar" | "Preparando" | "Abriendo" | "En revisión" | "Cierre" | "Por aprobar" | "Lista";

export function resumenZona(z: Zona) {
  z = { ...zonaVaciaLocal(), ...(z || {}) } as Zona;
  const bs = ordenBoulders(z).map(([, b]) => b);
  const est = bs.map(estadoBoulder);
  const aprobados = est.filter((e) => e === "Aprobado").length;
  const prepOk = all(PREPARAR, z.prep);
  const cierreOk = all(CIERRE, z.cierre);
  const reportes = Object.values(z.reportes || {}).filter((r) => !r.resuelto).length;
  const todosOk = bs.length > 0 && aprobados === bs.length;
  let estado: EstadoZona;
  if (z.jefe?.aprobado) estado = "Lista";
  else if (!z.abridor && !bs.length && !Object.values(z.prep || {}).some(Boolean)) estado = "Sin empezar";
  else if (!prepOk) estado = "Preparando";
  else if (!bs.length || est.some((e) => e === "Abriendo" || e === "Bloqueado")) estado = "Abriendo";
  else if (!todosOk) estado = "En revisión";
  else if (!cierreOk) estado = "Cierre";
  else estado = "Por aprobar";
  // progreso: preparación 20 %, boulders 65 %, cierre 15 %
  const pPrep = PREPARAR.filter((i) => z.prep?.[i.k]).length / PREPARAR.length;
  const pB = bs.length ? bs.reduce((a, b) => {
    const e = estadoBoulder(b);
    return a + (e === "Aprobado" ? 1 : e === "Falta jefe" ? 0.9 : e === "Por revisar" ? 0.5 : 0.15);
  }, 0) / Math.max(bs.length, 1) : 0;
  const pC = CIERRE.filter((i) => z.cierre?.[i.k]).length / CIERRE.length;
  const progreso = z.jefe?.aprobado ? 1 : 0.2 * pPrep + 0.65 * pB + 0.15 * pC;
  const listaParaJefe = prepOk && todosOk && cierreOk && reportes === 0;
  return { estado, bs, est, aprobados, prepOk, cierreOk, reportes, progreso, listaParaJefe };
}

export const tonoEstado: Record<string, string> = {
  "Sin empezar": "gris", Preparando: "amarillo", Abriendo: "azul", "En revisión": "morado",
  Cierre: "azul", "Por aprobar": "rojo", Lista: "verde",
  "Por revisar": "morado", "Falta jefe": "rojo", Bloqueado: "rojo", Aprobado: "verde",
};

// Código del boulder: letra de la zona y número, ej. A-01
export const codigo = (l: string, n: number) => `${l}-${String(n).padStart(2, "0")}`;

// Ritmo de la zona: minutos promedio por boulder aprobado desde que terminó la preparación
export function ritmo(z: Zona, meta: number) {
  const ap = Object.values(z.boulders || {}).map((b) => b.t?.aprobado).filter(Boolean).map((t) => Date.parse(t!)).sort((a, b) => a - b);
  if (!z.prepAt || !ap.length) return null;
  const ini = Date.parse(z.prepAt);
  const min = (ap[ap.length - 1] - ini) / 60000 / ap.length;
  const faltan = Math.max(0, meta - ap.length);
  return { min: Math.max(1, Math.round(min)), fin: faltan ? new Date(Date.now() + faltan * min * 60000) : null };
}

export type Votos = { facil: number; justo: number; dificil: number };
export function votosDe(todos: Record<string, number> | undefined, zona: number | string, bid: string): Votos {
  const g = (k: string) => todos?.[`${zona}:${bid}:${k}`] || 0;
  return { facil: g("facil"), justo: g("justo"), dificil: g("dificil") };
}
export function lecturaVotos(v: Votos) {
  const t = v.facil + v.justo + v.dificil;
  if (t < 3) return null;
  if (v.facil / t > 0.5) return "Los escaladores lo sienten fácil para su nivel";
  if (v.dificil / t > 0.5) return "Los escaladores lo sienten difícil para su nivel";
  return null;
}

export function estrellasDe(todos: Record<string, number> | undefined, zona: number | string, bid: string) {
  const suma = todos?.[`${zona}:${bid}:estrellas`] || 0;
  const n = todos?.[`${zona}:${bid}:nest`] || 0;
  return { n, prom: n ? suma / n : 0 };
}
export const MIN_ESTRELLAS = 3; // votos mínimos para entrar al ranking
export const fmtEstrellas = (x: number) => x.toFixed(1).replace(".", ",");
