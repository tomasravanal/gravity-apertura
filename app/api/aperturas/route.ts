import { get, set } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { ZONAS } from "@/lib/protocolo";
import { zonaVacia, type Apertura, type Zona } from "@/lib/types";

export const dynamic = "force-dynamic";

// GET: lista de aperturas, y si se pide ?id=, el estado de sus zonas
export async function GET(req: Request) {
  const s = await sesion();
  const lista = (await get<Apertura[]>("ga:aperturas")) || [];
  const id = new URL(req.url).searchParams.get("id") || lista[0]?.id;
  let zonas: Record<number, Zona> = {};
  if (id) {
    const vals = await Promise.all(ZONAS.map((z) => get<Zona>(`ga:z:${id}:${z.n}`)));
    zonas = Object.fromEntries(ZONAS.map((z, i) => [z.n, { ...zonaVacia(), ...(vals[i] || {}) }]));
  }
  return json({ sesion: s, aperturas: lista, id: id || null, zonas });
}

// POST: el jefe crea una apertura nueva
export async function POST(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores crea aperturas." }, 403);
  const { fecha, nombre } = (await req.json().catch(() => ({}))) as { fecha?: string; nombre?: string };
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: "Fecha inválida." }, 400);
  const lista = (await get<Apertura[]>("ga:aperturas")) || [];
  let id = fecha;
  let k = 2;
  while (lista.some((a) => a.id === id)) id = `${fecha}-${k++}`;
  const ap: Apertura = { id, fecha, nombre: String(nombre || "").slice(0, 60), createdAt: new Date().toISOString() };
  const nueva = [ap, ...lista].sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.createdAt.localeCompare(a.createdAt)));
  await set("ga:aperturas", nueva);
  return json({ ok: true, apertura: ap });
}
