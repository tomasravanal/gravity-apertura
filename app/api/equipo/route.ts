import { K, get, hgetall, mget, set } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { plantel } from "@/lib/usuarios";
import { zonasDe } from "@/lib/gimnasio";
import type { Apertura, Zona } from "@/lib/types";

export const dynamic = "force-dynamic";

type Fila = { nombre: string; boulders: number; porColor: Record<string, number>; aprobados: number; revisados: number; votos: { facil: number; justo: number; dificil: number }; estrellas: number; nest: number };

// GET: lista del equipo y lo que abrió cada abridor en todas las aperturas
export async function GET() {
  const s = await sesion();
  const lista = await plantel();
  const aps = (await get<Apertura[]>(K.aperturas)) || [];
  const filas: Record<string, Fila> = {};
  const fila = (n: string) => (filas[n.toLowerCase()] ||= { nombre: n, boulders: 0, porColor: {}, aprobados: 0, revisados: 0, votos: { facil: 0, justo: 0, dificil: 0 }, estrellas: 0, nest: 0 });
  for (const ap of aps.slice(0, 24)) {
    const zdef = zonasDe(ap);
    const [zs, votos] = await Promise.all([mget(zdef.map((z) => K.zona(ap.id, z.n))), hgetall(K.votos(ap.id))]);
    zs.forEach((z0, i) => {
      const z = z0 as Zona | null;
      for (const [bid, b] of Object.entries(z?.boulders || {})) {
        if (b.abridor) {
          const f = fila(b.abridor);
          f.boulders++;
          const k = `${b.color || "Sin color"} ${b.nivel === "+" ? "+" : b.nivel === "-" ? "−" : ""}`.trim();
          f.porColor[k] = (f.porColor[k] || 0) + 1;
          if (b.t?.aprobado) f.aprobados++;
          for (const v of ["facil", "justo", "dificil"] as const) f.votos[v] += votos[`${zdef[i].n}:${bid}:${v}`] || 0;
          f.estrellas += votos[`${zdef[i].n}:${bid}:estrellas`] || 0;
          f.nest += votos[`${zdef[i].n}:${bid}:nest`] || 0;
        }
        if (b.revisor) fila(b.revisor).revisados++;
      }
    });
  }
  for (const n of lista) fila(n);
  return json({ sesion: s, lista, aperturas: aps.length, filas: Object.values(filas).sort((a, b) => b.boulders - a.boulders) });
}

// PUT: el jefe guarda la lista de abridores
export async function PUT(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe edita el equipo." }, 403);
  const { lista } = (await req.json().catch(() => ({}))) as { lista?: string[] };
  const limpia = Array.from(new Set((lista || []).map((x) => String(x).trim().slice(0, 40)).filter(Boolean))).slice(0, 60);
  await set(K.abridores, limpia);
  return json({ lista: limpia });
}
