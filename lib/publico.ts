import "server-only";
import { K, get, mget } from "./store";
import { COLORES } from "./protocolo";
import { gymDe, zonasDe, type Gimnasio } from "./gimnasio";
import { listarGyms } from "./gimnasios";
import type { Apertura, Boulder, Zona } from "./types";

export type BPub = { bid: string; b: Boulder };
const orden = (b: Boulder) => COLORES.findIndex((c) => c.c === b.color) * 2 + (b.nivel === "+" ? 1 : 0);

// La apertura que está en el muro de un gimnasio: la más reciente que ya tiene boulders con color
export async function aperturaEnMuro(gymId: string): Promise<{ gym: Gimnasio | null; ap: Apertura | null; zonas: { z: Gimnasio["zonas"][number]; bs: BPub[] }[] }> {
  const [gyms, lista0] = await Promise.all([listarGyms(), get<Apertura[]>(K.aperturas)]);
  const gym = gyms.find((g) => g.id === gymId) || null;
  if (!gym) return { gym: null, ap: null, zonas: [] };
  const lista = (lista0 || []).filter((a) => gymDe(a) === gym.id);
  for (const ap of lista.slice(0, 4)) {
    const zdef = zonasDe(ap);
    const zs = (await mget(zdef.map((z) => K.zona(ap.id, z.n)))) as (Zona | null)[];
    const zonas = zdef.map((z, i) => ({
      z,
      bs: Object.entries(zs[i]?.boulders || {}).filter(([, b]) => b.color).map(([bid, b]) => ({ bid, b })).sort((x, y) => orden(x.b) - orden(y.b)),
    }));
    if (zonas.some((x) => x.bs.length)) return { gym, ap, zonas };
  }
  return { gym, ap: lista[0] || null, zonas: gym.zonas.map((z) => ({ z, bs: [] as BPub[] })) };
}
