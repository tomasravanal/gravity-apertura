import "server-only";
import { K, get, mget } from "./store";
import { COLORES, ZONAS } from "./protocolo";
import type { Apertura, Boulder, Zona } from "./types";

export type BPub = { bid: string; b: Boulder };
const orden = (b: Boulder) => COLORES.findIndex((c) => c.c === b.color) * 2 + (b.nivel === "+" ? 1 : 0);

// La apertura que está en el muro: la más reciente que ya tiene boulders con color
export async function aperturaEnMuro() {
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  for (const ap of lista.slice(0, 4)) {
    const zs = (await mget(ZONAS.map((z) => K.zona(ap.id, z.n)))) as (Zona | null)[];
    const zonas = ZONAS.map((z, i) => ({
      z,
      bs: Object.entries(zs[i]?.boulders || {}).filter(([, b]) => b.color).map(([bid, b]) => ({ bid, b })).sort((x, y) => orden(x.b) - orden(y.b)),
    }));
    if (zonas.some((x) => x.bs.length)) return { ap, zonas };
  }
  return { ap: lista[0] || null, zonas: ZONAS.map((z) => ({ z, bs: [] as BPub[] })) };
}
