import { K, get, hgetall, mget, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { aplicar } from "@/lib/ops";
import { ZONAS } from "@/lib/protocolo";
import { zonaVacia, type Apertura, type Op, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

function params(req: Request) {
  const u = new URL(req.url);
  return { id: u.searchParams.get("id") || "", n: Number(u.searchParams.get("n")) };
}

export async function GET(req: Request) {
  const s = await sesion();
  const { id, n } = params(req);
  if (!ZONAS.some((z) => z.n === n)) return json({ error: "Zona inexistente." }, 404);
  const [[lista0, z, p, v], votos] = await Promise.all([mget([K.aperturas, K.zona(id, n), K.plan(id), K.version(id)]), hgetall(K.votos(id))]);
  const ap = ((lista0 as Apertura[]) || []).find((a) => a.id === id);
  if (!ap) return json({ error: "Apertura inexistente." }, 404);
  return json({
    sesion: s, apertura: ap, plan: (p as Plan) || planBase(ap.modalidad || "Liga"),
    zona: { ...zonaVacia(), ...((z as Zona) || {}) }, votos, v: Number(v || 0),
  });
}

export async function PATCH(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const { id, n } = params(req);
  if (!ZONAS.some((z) => z.n === n)) return json({ error: "Zona inexistente." }, 404);
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  if (!lista.some((a) => a.id === id)) return json({ error: "Apertura inexistente." }, 404);
  const { ops } = (await req.json().catch(() => ({}))) as { ops?: Op[] };
  if (!Array.isArray(ops) || !ops.length || ops.length > 30) return json({ error: "Sin cambios." }, 400);
  try {
    const z = await update<Zona>(K.zona(id, n), (cur) => aplicar({ ...zonaVacia(), ...(cur || {}) }, ops, s));
    const v = await tocar(id);
    return json({ zona: z, v });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
