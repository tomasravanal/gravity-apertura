import { K, get, mget, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { plantel } from "@/lib/usuarios";
import { mismo } from "@/lib/estado";
import { TIPOS, type Gravedad, type Incidente } from "@/lib/incidentes";
import type { Apertura } from "@/lib/types";

export const dynamic = "force-dynamic";
const MAX = 3000;
const txt = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
const grav = (g: unknown): Gravedad => (g === "grave" || g === "media" ? g : "leve");

// GET: el jefe ve todos; un abridor ve los suyos y los que reportó
export async function GET() {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const [[todos, aperturas], equipo] = (await Promise.all([mget([K.incidentes, K.aperturas]), plantel()])) as [[Incidente[] | null, Apertura[] | null], string[]];
  const lista = (todos || []).filter((i) => s.r === "jefe" || mismo(i.abridor, s.name) || mismo(i.reporta, s.name));
  return json({ sesion: s, incidentes: lista, aperturas: aperturas || [], equipo: equipo || [] });
}

// POST: cualquier abridor registra un incidente
export async function POST(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const b = (await req.json().catch(() => ({}))) as Partial<Incidente>;
  const aps = (await get<Apertura[]>(K.aperturas)) || [];
  const ap = aps.find((a) => a.id === b.apertura);
  if (!ap) return json({ error: "Elige la apertura." }, 400);
  if (!TIPOS.some((t) => t.k === b.tipo)) return json({ error: "Elige el tipo de incidente." }, 400);
  const desc = txt(b.desc, 1000);
  if (!desc) return json({ error: "Describe qué pasó." }, 400);
  const zona = Number(b.zona);
  const inc: Incidente = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    apertura: ap.id,
    fecha: ap.fecha,
    zona: zona >= 1 && zona <= 8 ? zona : null,
    boulder: txt(b.boulder, 12),
    abridor: txt(b.abridor, 40),
    tipo: b.tipo!,
    gravedad: grav(b.gravedad),
    desc,
    reporta: s.name,
    estado: "abierto",
    accion: "",
  };
  await update<Incidente[]>(K.incidentes, (l) => [inc, ...(l || [])].slice(0, MAX));
  return json({ ok: true, incidente: inc });
}

// PATCH: el jefe cierra (con la acción acordada), reabre o corrige un incidente
export async function PATCH(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores cierra o edita incidentes." }, 403);
  const b = (await req.json().catch(() => ({}))) as Partial<Incidente> & { id?: string };
  let hallado = false;
  await update<Incidente[]>(K.incidentes, (l) =>
    (l || []).map((i) => {
      if (i.id !== b.id) return i;
      hallado = true;
      const n = { ...i };
      if (b.accion !== undefined) n.accion = txt(b.accion, 1000);
      if (b.abridor !== undefined) n.abridor = txt(b.abridor, 40);
      if (b.gravedad !== undefined) n.gravedad = grav(b.gravedad);
      if (b.tipo !== undefined && TIPOS.some((t) => t.k === b.tipo)) n.tipo = b.tipo;
      if (b.desc !== undefined && txt(b.desc, 1000)) n.desc = txt(b.desc, 1000);
      if (b.estado === "cerrado" && i.estado !== "cerrado") Object.assign(n, { estado: "cerrado", cerradoPor: s.name, cerradoAt: new Date().toISOString() });
      if (b.estado === "abierto") Object.assign(n, { estado: "abierto", cerradoPor: undefined, cerradoAt: undefined });
      return n;
    })
  );
  return hallado ? json({ ok: true }) : json({ error: "Ese incidente no existe." }, 404);
}

// DELETE ?id=: el jefe borra un incidente registrado por error
export async function DELETE(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe de abridores borra incidentes." }, 403);
  const id = new URL(req.url).searchParams.get("id");
  await update<Incidente[]>(K.incidentes, (l) => (l || []).filter((i) => i.id !== id));
  return json({ ok: true });
}
