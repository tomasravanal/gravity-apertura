import { K, get, set, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { CLAVES, planBase, type Mezcla, type Plan } from "@/lib/plan";
import { COLORES, type Modalidad } from "@/lib/protocolo";
import { gymDe, metaDe, modalidadesDe, zonaN, zonasDe } from "@/lib/gimnasio";
import { gymPorId, listarGyms } from "@/lib/gimnasios";
import type { Apertura } from "@/lib/types";

export const dynamic = "force-dynamic";

type Body =
  | { id: string; accion: "celda"; zona: string; clave: string; valor: number }
  | { id: string; accion: "repartir"; mezcla: Mezcla }
  | { id: string; accion: "modalidad"; modalidad: Modalidad };

const entero = (v: unknown) => Math.max(0, Math.min(250, Math.round(Number(v) || 0)));

// El jefe edita el reparto de boulders de una apertura
export async function PATCH(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores edita el reparto." }, 403);
  const b = (await req.json().catch(() => ({}))) as Body;
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  const ap = lista.find((a) => a.id === b.id);
  if (!ap) return json({ error: "Apertura inexistente." }, 404);
  const key = K.plan(ap.id);
  const delGym = lista.filter((a) => gymDe(a) === gymDe(ap));
  const giro = delGym.length - 1 - delGym.findIndex((a) => a.id === ap.id);
  const zdef = zonasDe(ap);
  try {
    if (b.accion === "modalidad") {
      const md = modalidadesDe(gymPorId(await listarGyms(), gymDe(ap))).find((m) => m.nombre === b.modalidad);
      if (!md) return json({ error: "Esa modalidad no existe en este gimnasio." }, 400);
      const plan = planBase(md.nombre, undefined, giro, zdef, md.boulders);
      await set(key, plan);
      await set(K.aperturas, lista.map((a) => (a.id === ap.id ? { ...a, modalidad: md.nombre, meta: md.boulders, modalidadRegla: md.regla || "" } : a)));
      await tocar(ap.id);
      return json({ plan });
    }
    if (b.accion === "repartir") {
      const m: Mezcla = {};
      for (const c of COLORES) m[c.c] = [entero(b.mezcla?.[c.c]?.[0]), entero(b.mezcla?.[c.c]?.[1])];
      const plan = await update<Plan>(key, (cur) => planBase(cur?.modalidad || ap.modalidad || "Liga", m, cur?.giro ?? giro, zdef));
      await tocar(ap.id);
      return json({ plan });
    }
    if (b.accion === "celda") {
      if (!zonaN(zdef, b.zona) || !CLAVES.includes(b.clave)) return json({ error: "Celda inválida." }, 400);
      const plan = await update<Plan>(key, (cur) => {
        const p = cur || planBase(ap.modalidad || "Liga", undefined, giro, zdef, metaDe(ap));
        p.zonas[String(b.zona)] = { ...(p.zonas[String(b.zona)] || {}), [b.clave]: entero(b.valor) };
        return p;
      });
      await tocar(ap.id);
      return json({ plan });
    }
    return json({ error: "Acción desconocida." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
