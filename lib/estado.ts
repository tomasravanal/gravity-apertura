import { COLORES, REVISION_CHECKS, ZONA_CHECKS } from "./protocolo";
import { zonaVacia as zonaVaciaLocal, type Boulder, type Zona } from "./types";

export const colorDe = (c: string) => COLORES.find((x) => x.c === c);
export const mismo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const all = (items: { k: string }[], f: Record<string, boolean>) => items.every((i) => f?.[i.k]);
export const num = (s: string) => {
  const v = parseFloat(String(s).replace(",", "."));
  return Number.isFinite(v) ? v : NaN;
};

export type EstadoBoulder = "Incompleto" | "Por revisar" | "Corregir" | "Bloqueado" | "Aprobado";

export function alturaInfo(b: Boulder) {
  const c = colorDe(b.color);
  const a = num(b.altura);
  if (!c || !Number.isFinite(a)) return { ok: false, excede: false, jefe: false, msg: "Falta medir la altura" };
  if (a > c.max) return { ok: false, excede: true, jefe: false, msg: `Excede el máximo de ${String(c.max).replace(".", ",")} m para ${c.c}` };
  const jefe = (c.jefeSobre !== undefined && a > c.jefeSobre) || (b.expuesto && a > 3);
  return { ok: true, excede: false, jefe, msg: jefe ? "Sobre 4 m o expuesto sobre 3 m: revisar con especial cuidado" : "Dentro del límite" };
}

export function necesitaJefe(b: Boulder) {
  return alturaInfo(b).jefe || b.expuesto;
}

// Aprobado: lo aprobó el jefe en el chequeo (o, en aperturas antiguas, pasó la revisión cruzada)
export const aprobado = (b: Boulder) => Boolean(b.okJefe) || (Boolean(b.revisor?.trim()) && all(REVISION_CHECKS, b.revChecks) && !alturaInfo(b).jefe && !b.expuesto);
export const completo = (b: Boulder) => Boolean(b.color && b.nivel && b.presa);

export function estadoBoulder(b: Boulder): EstadoBoulder {
  if (aprobado(b)) return "Aprobado";
  if (!completo(b)) return "Incompleto";
  if (alturaInfo(b).excede) return "Bloqueado";
  if (b.corregir?.trim()) return "Corregir";
  return "Por revisar";
}

export const ordenBoulders = (z: Zona) =>
  Object.entries(z.boulders || {}).sort((a, b) => a[1].n - b[1].n);

export type EstadoZona = "Sin empezar" | "Abriendo" | "Lista para chequeo" | "En chequeo" | "Corregir" | "Lista";

// meta: boulders que le tocan a la zona según el reparto
export function resumenZona(z: Zona, meta = 0) {
  z = { ...zonaVaciaLocal(), ...(z || {}) } as Zona;
  const bs = ordenBoulders(z).map(([, b]) => b);
  const est = bs.map(estadoBoulder);
  const aprobados = est.filter((e) => e === "Aprobado").length;
  const completos = est.filter((e) => e !== "Incompleto").length;
  const chequeoOk = all(ZONA_CHECKS, z.chequeo || {});
  const marcas = ZONA_CHECKS.filter((i) => z.chequeo?.[i.k]).length;
  const corregir = est.filter((e) => e === "Corregir" || e === "Bloqueado").length;
  const reportes = Object.values(z.reportes || {}).filter((r) => !r.resuelto).length;
  const todosOk = bs.length > 0 && aprobados === bs.length;
  const objetivo = Math.max(meta, bs.length, 1);
  let estado: EstadoZona;
  if (z.jefe?.aprobado) estado = "Lista";
  else if (!bs.length) estado = "Sin empezar";
  else if (corregir) estado = "Corregir";
  else if (completos < bs.length || completos < meta) estado = aprobados || marcas ? "En chequeo" : "Abriendo";
  else estado = aprobados || marcas ? "En chequeo" : "Lista para chequeo";
  // progreso: ingresar boulders 50 %, aprobarlos 40 %, chequeo de la zona 10 %
  const progreso = z.jefe?.aprobado ? 1 : 0.5 * Math.min(1, completos / objetivo) + 0.4 * (aprobados / objetivo) + 0.1 * (marcas / ZONA_CHECKS.length);
  const listaParaJefe = todosOk && chequeoOk;
  return { estado, bs, est, aprobados, completos, corregir, chequeoOk, marcas, reportes, progreso, listaParaJefe };
}

export const tonoEstado: Record<string, string> = {
  "Sin empezar": "gris", Abriendo: "azul", "Lista para chequeo": "morado", "En chequeo": "amarillo", Corregir: "rojo", Lista: "verde",
  Incompleto: "gris", "Por revisar": "morado", Bloqueado: "rojo", Aprobado: "verde",
};

// Código del boulder: letra de la zona y número, ej. A-01
export const codigo = (l: string, n: number) => `${l}-${String(n).padStart(2, "0")}`;

// Ritmo de la zona: minutos promedio entre boulders ingresados
export function ritmo(z: Zona, meta: number) {
  const ts = Object.values(z.boulders || {}).filter(completo).map((b) => Date.parse(b.createdAt)).filter(Number.isFinite).sort((a, b) => a - b);
  if (ts.length < 2) return null;
  const min = (ts[ts.length - 1] - ts[0]) / 60000 / (ts.length - 1);
  const faltan = Math.max(0, meta - ts.length);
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
