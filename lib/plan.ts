import { COLORES, META, MEZCLA_BASE, type Modalidad } from "./protocolo";
import { ZONAS_BASE, type ZonaDef } from "./gimnasio";
import type { Boulder } from "./types";

export type Nivel = "-" | "+";
export type Slot = { color: string; nivel: Nivel };
export type Mezcla = Record<string, [number, number]>;
// Cantidad de boulders por zona y por color-nivel, con clave "Verde-" / "Verde+"
export type Conteo = Record<string, number>;
export type Plan = { modalidad: Modalidad; zonas: Record<string, Conteo>; giro?: number };

export const clave = (color: string, nivel: string) => `${color}${nivel}`;
export const CLAVES = COLORES.flatMap((c) => [clave(c.c, "-"), clave(c.c, "+")]);
export const deClave = (k: string): Slot => ({ color: k.slice(0, -1), nivel: k.slice(-1) as Nivel });

export const signo = (n: string) => (n === "+" ? "+" : n === "-" ? "−" : "");

export const totalMezcla = (m: Mezcla) => Object.values(m).reduce((a, [x, y]) => a + x + y, 0);

// Reparte los boulders de la mezcla entre las zonas: cada color se va dando zona por zona
// y alternando el nivel (zona 1 verde −, zona 2 verde +, …). Si una zona recibe dos del mismo
// color, le toca uno de cada nivel. Todas las zonas quedan con la misma cantidad (±1).
export function repartir(mezcla: Mezcla, giro = 0, zonasDef: ZonaDef[] = ZONAS_BASE): Record<string, Slot[]> {
  const nZonas = zonasDef.length;
  const zonas: Slot[][] = Array.from({ length: nZonas }, () => []);
  const balance = Array(nZonas).fill(0); // + suma, − resta: mantiene parejas las zonas
  let p = 0;
  COLORES.forEach((c, ci) => {
    let [neg, pos] = mezcla[c.c] || [0, 0];
    const k = neg + pos;
    if (!k) return;
    const cuantos = Array(nZonas).fill(0);
    for (let j = 0; j < k; j++) cuantos[(p + j) % nZonas]++;
    p += k;
    // zonas con dos o más del mismo color: uno de cada nivel
    const sueltos: number[] = [];
    cuantos.forEach((m, z) => {
      while (m >= 2 && neg > 0 && pos > 0) {
        zonas[z].push({ color: c.c, nivel: "-" }, { color: c.c, nivel: "+" });
        neg--; pos--; m -= 2;
      }
      for (; m > 0; m--) sueltos.push(z);
    });
    // el resto: el + va a las zonas que vienen más fáciles; si empatan, alterna zona a zona
    sueltos.sort((a, b) => balance[a] - balance[b] || ((a + ci) % 2) - ((b + ci) % 2) || a - b);
    sueltos.forEach((z) => {
      const nivel: Nivel = pos > 0 ? "+" : "-";
      if (nivel === "+") pos--; else neg--;
      zonas[z].push({ color: c.c, nivel });
      balance[z] += nivel === "+" ? 1 : -1;
    });
  });
  const orden = (s: Slot) => COLORES.findIndex((c) => c.c === s.color) * 2 + (s.nivel === "+" ? 1 : 0);
  // giro: cada apertura rota el reparto para que una zona no reciba siempre la misma mezcla
  const g = ((giro % nZonas) + nZonas) % nZonas;
  return Object.fromEntries(zonasDef.map((z, i) => [String(z.n), (zonas[(i + g) % nZonas] || []).sort((a, b) => orden(a) - orden(b))]));
}

export function aConteo(zonas: Record<string, Slot[]>): Record<string, Conteo> {
  const out: Record<string, Conteo> = {};
  for (const [z, slots] of Object.entries(zonas)) {
    out[z] = {};
    for (const s of slots) out[z][clave(s.color, s.nivel)] = (out[z][clave(s.color, s.nivel)] || 0) + 1;
  }
  return out;
}

// Mezcla base para cualquier total: usa las de 64 y 80 si coinciden, y si no, reparte el total
// con las mismas proporciones por color (mitad −, mitad +)
export function mezclaPara(total: number): Mezcla {
  const exacta = Object.values(MEZCLA_BASE).find((m) => totalMezcla(m as Mezcla) === total);
  if (exacta) return structuredClone(exacta) as Mezcla;
  const base = MEZCLA_BASE.Liga as Mezcla, t0 = totalMezcla(base);
  const cs = Object.entries(base).map(([c, [a, b]]) => { const x = ((a + b) * total) / t0; return { c, k: Math.floor(x), r: x - Math.floor(x) }; });
  let falta = total - cs.reduce((s, x) => s + x.k, 0);
  [...cs].sort((a, b) => b.r - a.r).forEach((x) => { if (falta > 0) { x.k++; falta--; } });
  const m: Mezcla = {};
  for (const { c, k } of cs) m[c] = [Math.floor(k / 2), k - Math.floor(k / 2)];
  return m;
}

export function planBase(modalidad: Modalidad, mezcla?: Mezcla, giro = 0, zonasDef: ZonaDef[] = ZONAS_BASE, total?: number): Plan {
  const t = total || META[modalidad] || 64;
  return { modalidad, giro, zonas: aConteo(repartir(mezcla || mezclaPara(t), giro, zonasDef)) };
}

// Lista de cupos de una zona, en orden de dificultad
export function slotsZona(plan: Plan | null | undefined, n: number | string): Slot[] {
  const c = plan?.zonas?.[String(n)] || {};
  return CLAVES.flatMap((k) => Array.from({ length: c[k] || 0 }, () => deClave(k)));
}

export const totalZona = (plan: Plan | null | undefined, n: number | string) =>
  Object.values(plan?.zonas?.[String(n)] || {}).reduce((a, b) => a + b, 0);

export const totalPlan = (plan: Plan | null | undefined) =>
  Object.keys(plan?.zonas || {}).reduce((a, z) => a + totalZona(plan, z), 0);

// Mezcla total del plan (suma de todas las zonas)
export function mezclaDe(plan: Plan | null | undefined): Mezcla {
  const m: Mezcla = {};
  for (const c of COLORES) m[c.c] = [0, 0];
  for (const cont of Object.values(plan?.zonas || {}))
    for (const [k, v] of Object.entries(cont)) {
      const s = deClave(k);
      if (m[s.color]) m[s.color][s.nivel === "-" ? 0 : 1] += v;
    }
  return m;
}

// Qué cupos de la asignación ya tienen un boulder con ese color y nivel
export function cobertura(slots: Slot[], boulders: Boulder[]) {
  const libres = boulders.filter((b) => b.color && b.nivel).map((b) => `${b.color}${b.nivel}`);
  return slots.map((s) => {
    const i = libres.indexOf(`${s.color}${s.nivel}`);
    if (i >= 0) { libres.splice(i, 1); return true; }
    return false;
  });
}

export const nombreSlot = (s: { color: string; nivel: string }) => `${s.color} ${signo(s.nivel)}`.trim();
