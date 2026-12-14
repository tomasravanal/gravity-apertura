import { get, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { aplicar } from "@/lib/ops";
import { ZONAS } from "@/lib/protocolo";
import { zonaVacia, type Apertura, type Op, type Zona } from "@/lib/types";
import { planBase, type Plan } from "@/lib/plan";

export const dynamic = "force-dynamic";

function params(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("id") || "";
  const n = Number(u.searchParams.get("n"));
  return { id, n };
}

async function valida(id: string, n: number) {
  if (!ZONAS.some((z) => z.n === n)) return "Zona inexistente.";
  const lista = (await get<Apertura[]>("ga:aperturas")) || [];
  if (!lista.some((a) => a.id === id)) return "Apertura inexistente.";
  return null;
}

export async function GET(req: Request) {
  const s = await sesion();
  const { id, n } = params(req);
  const err = await valida(id, n);
  if (err) return json({ error: err }, 404);
  const lista = (await get<Apertura[]>("ga:aperturas")) || [];
  const ap = lista.find((a) => a.id === id);
  const [z, p] = await Promise.all([get<Zona>(`ga:z:${id}:${n}`), get<Plan>(`ga:plan:${id}`)]);
  return json({ sesion: s, apertura: ap, plan: p || planBase(ap?.modalidad || "Liga"), zona: { ...zonaVacia(), ...(z || {}) } });
}

export async function PATCH(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const { id, n } = params(req);
  const err = await valida(id, n);
  if (err) return json({ error: err }, 404);
  const { ops } = (await req.json().catch(() => ({}))) as { ops?: Op[] };
  if (!Array.isArray(ops) || !ops.length || ops.length > 30) return json({ error: "Sin cambios." }, 400);
  try {
    const z = await update<Zona>(`ga:z:${id}:${n}`, (cur) => aplicar({ ...zonaVacia(), ...(cur || {}) }, ops, s));
    return json({ zona: z });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
