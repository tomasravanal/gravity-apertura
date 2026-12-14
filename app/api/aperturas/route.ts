import { K, get, hgetall, incr, mget, set } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { ZONAS } from "@/lib/protocolo";
import { zonaVacia, type Apertura, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

// GET: aperturas y, para la elegida, sus zonas, reparto y votos (todo en 2 lecturas)
export async function GET(req: Request) {
  const s = await sesion();
  const pid = new URL(req.url).searchParams.get("id");
  const [lista0] = await mget([K.aperturas]);
  const lista = (lista0 as Apertura[]) || [];
  const id = pid && lista.some((a) => a.id === pid) ? pid : lista[0]?.id;
  if (!id) return json({ sesion: s, aperturas: lista, id: null, zonas: {}, plan: null, votos: {}, v: 0 });
  const [vals, votos] = await Promise.all([
    mget([K.plan(id), K.version(id), ...ZONAS.map((z) => K.zona(id, z.n))]),
    hgetall(K.votos(id)),
  ]);
  const [p, v, ...zs] = vals;
  const ap = lista.find((a) => a.id === id);
  const zonas = Object.fromEntries(
    ZONAS.map((z, i) => {
      const { historial: _h, ...resto } = { ...zonaVacia(), ...((zs[i] as Zona) || {}) };
      return [z.n, resto];
    })
  );
  return json({ sesion: s, aperturas: lista, id, zonas, plan: (p as Plan) || planBase(ap?.modalidad || "Liga"), votos, v: Number(v || 0) });
}

// POST: el jefe crea una apertura nueva
export async function POST(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores crea aperturas." }, 403);
  const { fecha, nombre, modalidad: mod } = (await req.json().catch(() => ({}))) as { fecha?: string; nombre?: string; modalidad?: string };
  const modalidad = mod === "Boulder Beats" ? "Boulder Beats" : "Liga";
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: "Fecha inválida." }, 400);
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  let id = fecha;
  let k = 2;
  while (lista.some((a) => a.id === id)) id = `${fecha}-${k++}`;
  const ap: Apertura = { id, fecha, nombre: String(nombre || "").slice(0, 60), modalidad, createdAt: new Date().toISOString() };
  const nueva = [ap, ...lista].sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.createdAt.localeCompare(a.createdAt)));
  // el giro rota el reparto en cada apertura nueva
  await set(K.plan(id), planBase(modalidad, undefined, lista.length));
  await set(K.aperturas, nueva);
  await incr(K.versionLista);
  return json({ ok: true, apertura: ap });
}
