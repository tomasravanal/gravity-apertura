import { K, get, set } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { listarGyms } from "@/lib/gimnasios";
import { MAX_ZONAS, gymDe, slug, type Gimnasio, type PresaDef, type ZonaDef, type ModalidadDef } from "@/lib/gimnasio";
import type { Apertura, Borrada } from "@/lib/types";

export const dynamic = "force-dynamic";
const txt = (x: unknown, n: number) => String(x ?? "").trim().replace(/\s+/g, " ").slice(0, n);

// GET: gimnasios (todos los usuarios con sesión los necesitan para elegir el suyo)
export async function GET() {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  return json({ sesion: s, gimnasios: await listarGyms() });
}

// PUT: un administrador crea o edita un gimnasio
export async function PUT(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo los administradores configuran gimnasios." }, 403);
  const b = (await req.json().catch(() => ({}))) as { id?: string; nombre?: string; zonas?: { l?: string; nombre?: string }[]; presas?: { id?: string; nombre?: string; hex?: string; hex2?: string }[]; modalidades?: { nombre?: string; boulders?: unknown; regla?: string }[] };
  const nombre = txt(b.nombre, 60);
  if (!nombre) return json({ error: "Escribe el nombre del gimnasio." }, 400);
  const zonasIn = Array.isArray(b.zonas) ? b.zonas : [];
  if (!zonasIn.length || zonasIn.length > MAX_ZONAS) return json({ error: `El gimnasio debe tener entre 1 y ${MAX_ZONAS} zonas.` }, 400);
  const zonas: ZonaDef[] = zonasIn.map((z, i) => ({ n: i + 1, l: txt(z.l, 3).toUpperCase(), nombre: txt(z.nombre, 40) }));
  if (zonas.some((z) => !z.l || !z.nombre)) return json({ error: "Cada zona necesita código (ej.: A) y nombre (ej.: Zona A)." }, 400);
  if (new Set(zonas.map((z) => z.l)).size !== zonas.length) return json({ error: "Hay códigos de zona repetidos." }, 400);
  const presasIn = Array.isArray(b.presas) ? b.presas : [];
  if (!presasIn.length || presasIn.length > 40) return json({ error: "Agrega entre 1 y 40 colores de presas." }, 400);
  const usados = new Set<string>();
  const presas: PresaDef[] = [];
  for (const p of presasIn) {
    const nom = txt(p.nombre, 30);
    const hex = String(p.hex || "").toUpperCase();
    if (!nom || !/^#[0-9A-F]{6}$/.test(hex)) return json({ error: "Cada color de presa necesita un texto y un color." }, 400);
    const hex2 = String(p.hex2 || "").toUpperCase();
    if (hex2 && !/^#[0-9A-F]{6}$/.test(hex2)) return json({ error: `El segundo color de «${nom}» no es válido.` }, 400);
    let id = txt(p.id, 40) || nom.charAt(0).toUpperCase() + nom.slice(1);
    while (usados.has(id)) id = `${id}-${Math.random().toString(36).slice(2, 5)}`;
    usados.add(id);
    presas.push(hex2 && hex2 !== hex ? { id, nombre: nom, hex, hex2 } : { id, nombre: nom, hex });
  }
  if (new Set(presas.map((p) => p.nombre.toLowerCase())).size !== presas.length) return json({ error: "Hay textos de presas repetidos." }, 400);

  const modsIn = Array.isArray(b.modalidades) ? b.modalidades : [];
  if (!modsIn.length || modsIn.length > 30) return json({ error: "Agrega entre 1 y 30 modalidades." }, 400);
  const modalidades: ModalidadDef[] = [];
  for (const m of modsIn) {
    const nom = txt(m.nombre, 30), nb = Math.round(Number(m.boulders));
    if (!nom) return json({ error: "Cada modalidad necesita un nombre." }, 400);
    if (!(nb >= 1 && nb <= 500)) return json({ error: `La cantidad de boulders de «${nom}» debe estar entre 1 y 500.` }, 400);
    const regla = txt(m.regla, 80);
    modalidades.push(regla ? { nombre: nom, boulders: nb, regla } : { nombre: nom, boulders: nb });
  }
  if (new Set(modalidades.map((m) => m.nombre.toLowerCase())).size !== modalidades.length) return json({ error: "Hay modalidades con el mismo nombre." }, 400);

  const lista = await listarGyms();
  const existe = b.id ? lista.find((g) => g.id === b.id) : undefined;
  let id = existe?.id || slug(nombre);
  if (!existe) { const base = id; let k = 2; while (lista.some((g) => g.id === id)) id = `${base}-${k++}`; }
  const gym: Gimnasio = { id, nombre, zonas, presas, modalidades, createdAt: existe?.createdAt || new Date().toISOString() };
  await set(K.gimnasios, existe ? lista.map((g) => (g.id === id ? gym : g)) : [...lista, gym]);

  // Cambios de nombre o código de zonas: se aplican también a las aperturas de este gimnasio
  // que tienen la misma cantidad de zonas (las demás conservan las suyas)
  const [aps, pap] = await Promise.all([get<Apertura[]>(K.aperturas), get<Borrada[]>(K.papelera)]);
  const ajustar = <T extends Apertura>(l: T[]) => l.map((a) => (gymDe(a) === id && (a.zonasDef?.length || 8) === zonas.length ? { ...a, zonasDef: zonas } : a));
  if (aps?.length) await set(K.aperturas, ajustar(aps));
  if (pap?.length) await set(K.papelera, ajustar(pap));
  return json({ ok: true, gimnasio: gym });
}

// DELETE ?id=: solo si ninguna apertura lo usa
export async function DELETE(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo los administradores borran gimnasios." }, 403);
  const id = new URL(req.url).searchParams.get("id") || "";
  const lista = await listarGyms();
  if (lista.length <= 1) return json({ error: "Debe quedar al menos un gimnasio." }, 400);
  const [aps, pap] = await Promise.all([get<Apertura[]>(K.aperturas), get<Borrada[]>(K.papelera)]);
  const n = [...(aps || []), ...(pap || [])].filter((a) => gymDe(a) === id).length;
  if (n) return json({ error: `Este gimnasio tiene ${n} apertura${n === 1 ? "" : "s"}. Elimínalas primero.` }, 400);
  await set(K.gimnasios, lista.filter((g) => g.id !== id));
  return json({ ok: true });
}
