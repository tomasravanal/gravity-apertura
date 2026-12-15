import { K, del, get, hgetall, incr, mget, set, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { plantel as leerPlantel } from "@/lib/usuarios";
import { ZONAS } from "@/lib/protocolo";
import { zonaVacia, type Apertura, type Borrada, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

// GET: aperturas y, para la elegida, sus zonas, reparto y votos (todo en 2 lecturas)
export async function GET(req: Request) {
  const s = await sesion();
  const pid = new URL(req.url).searchParams.get("id");
  const [[lista0, pap0], plan0] = await Promise.all([mget([K.aperturas, K.papelera]), s?.r === "jefe" ? leerPlantel() : Promise.resolve([] as string[])]);
  const lista = (lista0 as Apertura[]) || [];
  const jefe = s?.r === "jefe";
  const papelera = jefe ? (pap0 as Borrada[]) || [] : [];
  const plantel = jefe ? (plan0 as string[]) || [] : [];
  const id = pid && lista.some((a) => a.id === pid) ? pid : lista[0]?.id;
  if (!id) return json({ sesion: s, aperturas: lista, papelera, plantel, id: null, zonas: {}, plan: null, votos: {}, v: 0 });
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
  return json({ sesion: s, aperturas: lista, papelera, plantel, id, zonas, plan: (p as Plan) || planBase(ap?.modalidad || "Liga"), votos, v: Number(v || 0) });
}

// POST: el jefe crea una apertura nueva
export async function POST(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores crea aperturas." }, 403);
  const { fecha, nombre, modalidad: mod, zonas, apoyo } = (await req.json().catch(() => ({}))) as { fecha?: string; nombre?: string; modalidad?: string; zonas?: unknown; apoyo?: unknown };
  const modalidad = mod === "Boulder Beats" ? "Boulder Beats" : "Liga";
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: "Fecha inválida." }, 400);
  const [l0, p0] = await mget([K.aperturas, K.papelera]);
  const lista = (l0 as Apertura[]) || [];
  const usados = [...lista, ...((p0 as Borrada[]) || [])];
  let id = fecha;
  let k = 2;
  while (usados.some((a) => a.id === id)) id = `${fecha}-${k++}`;
  const ap: Apertura = { id, fecha, nombre: String(nombre || "").slice(0, 60), modalidad, createdAt: new Date().toISOString(), ...limpiarEquipo(zonas, apoyo) };
  const nueva = ordenar([ap, ...lista]);
  // el giro rota el reparto en cada apertura nueva
  await set(K.plan(id), planBase(modalidad, undefined, lista.length));
  await set(K.aperturas, nueva);
  await asignar(id, {}, ap.zonas || {});
  await incr(K.versionLista);
  return json({ ok: true, apertura: ap });
}

// Equipo de la apertura: un nombre por zona y la lista de apoyo
function limpiarEquipo(zonas: unknown, apoyo: unknown) {
  const nom = (x: unknown) => String(x ?? "").trim().slice(0, 40);
  const z: Record<string, string> = {};
  if (zonas && typeof zonas === "object")
    for (const { n } of ZONAS) { const v = nom((zonas as Record<string, unknown>)[n]); if (v) z[n] = v; }
  const asignados = new Set(Object.values(z).map((x) => x.toLowerCase()));
  const a = Array.from(new Set((Array.isArray(apoyo) ? apoyo : []).map(nom).filter((x) => x && !asignados.has(x.toLowerCase())))).slice(0, 30);
  return { zonas: z, apoyo: a };
}

// Pone en cada zona el abridor que eligió el jefe (solo las que cambiaron)
async function asignar(id: string, antes: Record<string, string>, ahora: Record<string, string>) {
  let cambio = false;
  for (const { n } of ZONAS) {
    const a = antes[n] || "", b = ahora[n] || "";
    if (a === b) continue;
    cambio = true;
    await update<Zona>(K.zona(id, n), (cur) => ({ ...zonaVacia(), ...(cur || {}), abridor: b, updatedAt: new Date().toISOString() }));
  }
  if (cambio) await tocar(id);
}

const ordenar = (l: Apertura[]) => [...l].sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.createdAt.localeCompare(a.createdAt)));
const DIAS_PAPELERA = 30;

// Borra para siempre todos los datos de una apertura (zonas, reparto, votos y fotos)
async function purgar(id: string) {
  const zs = (await mget(ZONAS.map((z) => K.zona(id, z.n)))) as (Zona | null)[];
  const claves = [K.plan(id), K.version(id), K.votos(id), K.nota(id), ...ZONAS.map((z) => K.zona(id, z.n))];
  zs.forEach((z, i) => Object.entries(z?.boulders || {}).forEach(([bid, b]) => b.foto && claves.push(K.foto(id, ZONAS[i].n, bid))));
  for (const c of claves) await del(c);
}

// Limpia la papelera de lo que lleva más de 30 días
async function vencidas(pap: Borrada[]) {
  const limite = Date.now() - DIAS_PAPELERA * 864e5;
  const viejas = pap.filter((a) => Date.parse(a.borradaAt) < limite);
  for (const a of viejas) await purgar(a.id);
  return pap.filter((a) => !viejas.includes(a));
}

// DELETE ?id=: el jefe manda la apertura a la papelera (se puede restaurar durante 30 días)
export async function DELETE(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores elimina aperturas." }, 403);
  const id = new URL(req.url).searchParams.get("id") || "";
  const [l0, p0] = await mget([K.aperturas, K.papelera]);
  const lista = (l0 as Apertura[]) || [];
  const ap = lista.find((a) => a.id === id);
  if (!ap) return json({ error: "Esa apertura no existe." }, 404);
  const zs = (await mget(ZONAS.map((z) => K.zona(id, z.n)))) as (Zona | null)[];
  const boulders = zs.reduce((t, z) => t + Object.keys(z?.boulders || {}).length, 0);
  const pap = await vencidas((p0 as Borrada[]) || []);
  await set(K.papelera, [{ ...ap, borradaAt: new Date().toISOString(), por: s.name, boulders }, ...pap]);
  await set(K.aperturas, lista.filter((a) => a.id !== id));
  await incr(K.versionLista);
  return json({ ok: true });
}

// PATCH: el jefe edita el nombre, restaura desde la papelera o borra para siempre
export async function PATCH(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores puede hacer esto." }, 403);
  const { accion, id, nombre, zonas, apoyo } = (await req.json().catch(() => ({}))) as { accion?: string; id?: string; nombre?: string; zonas?: unknown; apoyo?: unknown };
  const [l0, p0] = await mget([K.aperturas, K.papelera]);
  const lista = (l0 as Apertura[]) || [];
  const pap = (p0 as Borrada[]) || [];
  if (accion === "nombre") {
    if (!lista.some((a) => a.id === id)) return json({ error: "Esa apertura no existe." }, 404);
    await set(K.aperturas, lista.map((a) => (a.id === id ? { ...a, nombre: String(nombre || "").slice(0, 60) } : a)));
  } else if (accion === "equipo") {
    const ap = lista.find((a) => a.id === id);
    if (!ap) return json({ error: "Esa apertura no existe." }, 404);
    const eq = limpiarEquipo(zonas, apoyo);
    await set(K.aperturas, lista.map((a) => (a.id === id ? { ...a, ...eq } : a)));
    await asignar(ap.id, ap.zonas || {}, eq.zonas);
  } else if (accion === "restaurar") {
    const b = pap.find((a) => a.id === id);
    if (!b) return json({ error: "Esa apertura ya no está en la papelera." }, 404);
    const { borradaAt: _b, por: _p, boulders: _n, ...ap } = b;
    await set(K.aperturas, ordenar([ap, ...lista]));
    await set(K.papelera, pap.filter((a) => a.id !== id));
  } else if (accion === "purgar") {
    if (!pap.some((a) => a.id === id)) return json({ error: "Esa apertura ya no está en la papelera." }, 404);
    await purgar(id!);
    await set(K.papelera, pap.filter((a) => a.id !== id));
  } else return json({ error: "Acción inválida." }, 400);
  await incr(K.versionLista);
  return json({ ok: true });
}
