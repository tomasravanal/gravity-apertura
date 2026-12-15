import { K, get, hgetall, mget, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { aplicar } from "@/lib/ops";
import { gymDe, metaDe, zonaN, zonasDe, MAX_ZONAS } from "@/lib/gimnasio";
import { gymPorId, listarGyms } from "@/lib/gimnasios";
import { plantel } from "@/lib/usuarios";
import { abridoresAp, participa, zonaVacia, type Apertura, type Op, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

function params(req: Request) {
  const u = new URL(req.url);
  return { id: u.searchParams.get("id") || "", n: Number(u.searchParams.get("n")) };
}

export async function GET(req: Request) {
  const s = await sesion();
  const { id, n } = params(req);
  if (!(n >= 1 && n <= MAX_ZONAS)) return json({ error: "Zona inexistente." }, 404);
  const [[lista0, z, p, v], votos, gyms] = await Promise.all([mget([K.aperturas, K.zona(id, n), K.plan(id), K.version(id)]), hgetall(K.votos(id)), listarGyms()]);
  const equipo = s?.r === "jefe" ? await plantel() : [];
  const ap = ((lista0 as Apertura[]) || []).find((a) => a.id === id);
  if (!ap) return json({ error: "Apertura inexistente." }, 404);
  if (!zonaN(zonasDe(ap), n)) return json({ error: "Zona inexistente." }, 404);
  const gym = gymPorId(gyms, gymDe(ap));
  return json({
    sesion: s, apertura: ap, zonasDef: zonasDe(ap), presas: gym.presas, gymNombre: gym.nombre, plan: (p as Plan) || planBase(ap.modalidad || "Liga", undefined, 0, zonasDe(ap), metaDe(ap)),
    zona: { ...zonaVacia(), ...((z as Zona) || {}) }, votos, v: Number(v || 0), plantel: equipo,
  });
}

export async function PATCH(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const { id, n } = params(req);
  if (!(n >= 1 && n <= MAX_ZONAS)) return json({ error: "Zona inexistente." }, 404);
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  const ap = lista.find((a) => a.id === id);
  if (!ap) return json({ error: "Apertura inexistente." }, 404);
  if (!zonaN(zonasDe(ap), n)) return json({ error: "Zona inexistente." }, 404);
  if (s.r !== "jefe" && !participa(ap, s.name)) return json({ error: "No estás en el equipo de esta apertura. Pídele al jefe que te agregue." }, 403);
  const { ops } = (await req.json().catch(() => ({}))) as { ops?: Op[] };
  if (!Array.isArray(ops) || !ops.length || ops.length > 30) return json({ error: "Sin cambios." }, 400);
  if (s.r !== "jefe" && abridoresAp(ap, n).length && ops.some((o) => o.path[0] === "abridor" || o.path[0] === "abridores")) return json({ error: "El jefe ya asignó el abridor de esta zona." }, 403);
  try {
    const z = await update<Zona>(K.zona(id, n), (cur) => aplicar({ ...zonaVacia(), ...(cur || {}) }, ops, s));
    const v = await tocar(id);
    return json({ zona: z, v });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
