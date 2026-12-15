import { K, del, get, hgetall, incr, mget, set, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { plantel as leerPlantel } from "@/lib/usuarios";
import { gymDe, metaDe, modalidadesDe, zonasDe, type ZonaDef } from "@/lib/gimnasio";
import { gymActual, gymPorId, listarGyms } from "@/lib/gimnasios";
import { nombres, textoAbridores, zonaVacia, type Apertura, type Borrada, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

// GET: aperturas y, para la elegida, sus zonas, reparto y votos (todo en 2 lecturas)
export async function GET(req: Request) {
  const s = await sesion();
  const pid = new URL(req.url).searchParams.get("id");
  const [[lista0, pap0], plan0, gyms] = await Promise.all([mget([K.aperturas, K.papelera]), s?.r === "jefe" ? leerPlantel() : Promise.resolve([] as string[]), listarGyms()]);
  // Solo las aperturas del gimnasio elegido
  const gym = await gymActual(gyms);
  const lista = ((lista0 as Apertura[]) || []).filter((a) => gymDe(a) === gym.id);
  const gimnasios = gyms.map((g) => ({ id: g.id, nombre: g.nombre, zonas: g.zonas, modalidades: modalidadesDe(g) }));
  const jefe = s?.r === "jefe";
  const papelera = jefe ? ((pap0 as Borrada[]) || []).filter((a) => gymDe(a) === gym.id) : [];
  const plantel = jefe ? (plan0 as string[]) || [] : [];
  const id = pid && lista.some((a) => a.id === pid) ? pid : lista[0]?.id;
  const base = { sesion: s, gimnasios, gym: gym.id, presas: gym.presas, modalidades: modalidadesDe(gym), aperturas: lista, papelera, plantel };
  if (!id) return json({ ...base, id: null, zonasDef: gym.zonas, zonas: {}, plan: null, votos: {}, v: 0 });
  const ap = lista.find((a) => a.id === id);
  const zdef = zonasDe(ap);
  const [vals, votos] = await Promise.all([
    mget([K.plan(id), K.version(id), ...zdef.map((z) => K.zona(id, z.n))]),
    hgetall(K.votos(id)),
  ]);
  const [p, v, ...zs] = vals;
  const zonas = Object.fromEntries(
    zdef.map((z, i) => {
      const { historial: _h, ...resto } = { ...zonaVacia(), ...((zs[i] as Zona) || {}) };
      return [z.n, resto];
    })
  );
  return json({ ...base, id, zonasDef: zdef, zonas, plan: (p as Plan) || planBase(ap?.modalidad || "Liga", undefined, 0, zdef, metaDe(ap)), votos, v: Number(v || 0) });
}

// POST: el jefe crea una apertura nueva
export async function POST(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores crea aperturas." }, 403);
  const { fecha, nombre, modalidad: mod, zonas, apoyo, gym: gid } = (await req.json().catch(() => ({}))) as { fecha?: string; nombre?: string; modalidad?: string; zonas?: unknown; apoyo?: unknown; gym?: string };
  const gyms = await listarGyms();
  const gym = gid ? gymPorId(gyms, gid) : await gymActual(gyms);
  const mods = modalidadesDe(gym);
  const md = mods.find((m) => m.nombre === mod) || mods[0];
  const modalidad = md.nombre;
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: "Fecha inválida." }, 400);
  const [l0, p0] = await mget([K.aperturas, K.papelera]);
  const lista = (l0 as Apertura[]) || [];
  const usados = [...lista, ...((p0 as Borrada[]) || [])];
  let id = fecha;
  let k = 2;
  while (usados.some((a) => a.id === id)) id = `${fecha}-${k++}`;
  const ap: Apertura = { id, fecha, nombre: String(nombre || "").slice(0, 60), modalidad, gym: gym.id, zonasDef: gym.zonas, createdAt: new Date().toISOString(), meta: md.boulders, modalidadRegla: md.regla || "", ...limpiarEquipo(zonas, apoyo, gym.zonas, await leerPlantel()) };
  const nueva = ordenar([ap, ...lista]);
  // el giro rota el reparto en cada apertura nueva
  await set(K.plan(id), planBase(modalidad, undefined, lista.filter((a) => gymDe(a) === gym.id).length, gym.zonas, md.boulders));
  await set(K.aperturas, nueva);
  await asignar(id, {}, ap.zonas || {}, gym.zonas);
  await incr(K.versionLista);
  return json({ ok: true, apertura: ap });
}

// Equipo de la apertura: uno o más abridores por zona y la lista de apoyo.
// Solo personas de la lista de abridores (usuarios con rol Apertura), con su nombre tal como está guardado.
function limpiarEquipo(zonas: unknown, apoyo: unknown, zdef: ZonaDef[], plantel: string[]) {
  const valido = (x: unknown) => { const v = String(x ?? "").trim().toLowerCase(); return plantel.find((p) => p.toLowerCase() === v) || ""; };
  const unicos = (l: unknown) => Array.from(new Set(nombres(l).map(valido).filter(Boolean)));
  const z: Record<string, string[]> = {};
  if (zonas && typeof zonas === "object")
    for (const { n } of zdef) { const v = unicos((zonas as Record<string, unknown>)[n]).slice(0, 10); if (v.length) z[n] = v; }
  const asignados = new Set(Object.values(z).flat().map((x) => x.toLowerCase()));
  const a = unicos(Array.isArray(apoyo) ? apoyo : []).filter((x) => !asignados.has(x.toLowerCase())).slice(0, 30);
  return { zonas: z, apoyo: a };
}

// Pone en cada zona los abridores que eligió el jefe (solo las que cambiaron)
async function asignar(id: string, antes: Apertura["zonas"], ahora: Apertura["zonas"], zdef: ZonaDef[]) {
  let cambio = false;
  for (const { n } of zdef) {
    const a = nombres(antes?.[n]), b = nombres(ahora?.[n]);
    if (a.join("|") === b.join("|")) continue;
    cambio = true;
    await update<Zona>(K.zona(id, n), (cur) => ({ ...zonaVacia(), ...(cur || {}), abridores: b, abridor: textoAbridores(b), updatedAt: new Date().toISOString() }));
  }
  if (cambio) await tocar(id);
}

const ordenar = (l: Apertura[]) => [...l].sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.createdAt.localeCompare(a.createdAt)));
const DIAS_PAPELERA = 30;

// Borra para siempre todos los datos de una apertura (zonas, reparto, votos y fotos)
async function purgar(ap: Apertura) {
  const id = ap.id, zdef = zonasDe(ap);
  const zs = (await mget(zdef.map((z) => K.zona(id, z.n)))) as (Zona | null)[];
  const claves = [K.plan(id), K.version(id), K.votos(id), K.nota(id), ...zdef.map((z) => K.zona(id, z.n))];
  zs.forEach((z, i) => Object.entries(z?.boulders || {}).forEach(([bid, b]) => b.foto && claves.push(K.foto(id, zdef[i].n, bid))));
  for (const c of claves) await del(c);
}

// Limpia la papelera de lo que lleva más de 30 días
async function vencidas(pap: Borrada[]) {
  const limite = Date.now() - DIAS_PAPELERA * 864e5;
  const viejas = pap.filter((a) => Date.parse(a.borradaAt) < limite);
  for (const a of viejas) await purgar(a);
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
  const zs = (await mget(zonasDe(ap).map((z) => K.zona(id, z.n)))) as (Zona | null)[];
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
  const { accion, id, nombre, zonas, apoyo, n, abridores } = (await req.json().catch(() => ({}))) as { accion?: string; id?: string; nombre?: string; zonas?: unknown; apoyo?: unknown; n?: unknown; abridores?: unknown };
  const [l0, p0] = await mget([K.aperturas, K.papelera]);
  const lista = (l0 as Apertura[]) || [];
  const pap = (p0 as Borrada[]) || [];
  if (accion === "nombre") {
    if (!lista.some((a) => a.id === id)) return json({ error: "Esa apertura no existe." }, 404);
    await set(K.aperturas, lista.map((a) => (a.id === id ? { ...a, nombre: String(nombre || "").slice(0, 60) } : a)));
  } else if (accion === "equipo") {
    const ap = lista.find((a) => a.id === id);
    if (!ap) return json({ error: "Esa apertura no existe." }, 404);
    const eq = limpiarEquipo(zonas, apoyo, zonasDe(ap), await leerPlantel());
    await set(K.aperturas, lista.map((a) => (a.id === id ? { ...a, ...eq } : a)));
    await asignar(ap.id, ap.zonas || {}, eq.zonas, zonasDe(ap));
  } else if (accion === "zona") {
    // el jefe cambia los abridores de una sola zona desde su tarjeta
    const ap = lista.find((a) => a.id === id);
    if (!ap) return json({ error: "Esa apertura no existe." }, 404);
    const nz = String(n ?? "");
    if (!zonasDe(ap).some((z) => String(z.n) === nz)) return json({ error: "Zona inexistente." }, 404);
    const eq = limpiarEquipo({ ...(ap.zonas || {}), [nz]: abridores }, ap.apoyo, zonasDe(ap), await leerPlantel());
    await set(K.aperturas, lista.map((a) => (a.id === id ? { ...a, ...eq } : a)));
    await asignar(ap.id, ap.zonas || {}, eq.zonas, zonasDe(ap));
  } else if (accion === "restaurar") {
    const b = pap.find((a) => a.id === id);
    if (!b) return json({ error: "Esa apertura ya no está en la papelera." }, 404);
    const { borradaAt: _b, por: _p, boulders: _n, ...ap } = b;
    await set(K.aperturas, ordenar([ap, ...lista]));
    await set(K.papelera, pap.filter((a) => a.id !== id));
  } else if (accion === "purgar") {
    const b = pap.find((a) => a.id === id);
    if (!b) return json({ error: "Esa apertura ya no está en la papelera." }, 404);
    await purgar(b);
    await set(K.papelera, pap.filter((a) => a.id !== id));
  } else return json({ error: "Acción inválida." }, 400);
  await incr(K.versionLista);
  return json({ ok: true });
}
