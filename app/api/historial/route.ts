import { K, get, hgetall, mget, set } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { gymDe, metaDe, zonasDe } from "@/lib/gimnasio";
import { gymActual } from "@/lib/gimnasios";
import { codigo, estrellasDe, lecturaVotos, mismo, MIN_ESTRELLAS, votosDe } from "@/lib/estado";
import { totalPlan, planBase, type Plan } from "@/lib/plan";
import { tasa, tipoDe, type Incidente } from "@/lib/incidentes";
import type { Apertura, Zona } from "@/lib/types";

export const dynamic = "force-dynamic";
const MAX_AP = 36;

export type Nota = { bien: string; mejorar: string; por: string; at: string };

export type ResAp = {
  id: string; fecha: string; nombre: string; modalidad: string; meta: number;
  boulders: number; aprobados: number; zonasListas: number; zonasTotal: number; horas: number | null;
  estrellas: number; nest: number; facil: number; justo: number; dificil: number; malGraduados: number;
  incidentes: number; graves: number; abiertos: number;
  mejor: { codigo: string; color: string; nivel: string; abridor: string; prom: number; n: number } | null;
  nota: Nota | null;
};
export type Punto = { id: string; fecha: string; boulders: number; estrellas: number; nest: number; justo: number; votos: number; incidentes: number };
export type ResAbridor = {
  nombre: string; aperturas: number; boulders: number; revisados: number;
  estrellas: number; nest: number; facil: number; justo: number; dificil: number; malGraduados: number;
  incidentes: number; graves: number; tasa: number; tipos: Record<string, number>;
  apoyo: string[]; serie: Punto[];
};

const ms = (x?: string) => (x ? Date.parse(x) || 0 : 0);

// GET: resumen de cada apertura y la evolución de cada abridor.
// El jefe ve a todo el equipo; un abridor ve las aperturas y su propia fila.
export async function GET() {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const [aps0, inc0] = await mget([K.aperturas, K.incidentes]);
  // Solo el gimnasio elegido
  const gym = await gymActual();
  const aps = ((aps0 as Apertura[]) || []).filter((a) => gymDe(a) === gym.id).slice(0, MAX_AP);
  const ids = new Set(aps.map((a) => a.id));
  const incs = ((inc0 as Incidente[]) || []).filter((i) => ids.has(i.apertura));
  const inicio: number[] = [];
  const claves = aps.flatMap((a) => [K.plan(a.id), K.nota(a.id), ...zonasDe(a).map((z) => K.zona(a.id, z.n))]);
  aps.reduce((t, a, i) => { inicio[i] = t; return t + 2 + zonasDe(a).length; }, 0);
  const [vals, votosL] = await Promise.all([mget(claves), Promise.all(aps.map((a) => hgetall(K.votos(a.id))))]);

  const abr: Record<string, ResAbridor> = {};
  const fila = (n: string) =>
    (abr[n.toLowerCase()] ||= { nombre: n, aperturas: 0, boulders: 0, revisados: 0, estrellas: 0, nest: 0, facil: 0, justo: 0, dificil: 0, malGraduados: 0, incidentes: 0, graves: 0, tasa: 0, tipos: {}, apoyo: [], serie: [] });
  const punto = (f: ResAbridor, a: Apertura) => {
    let p = f.serie.find((x) => x.id === a.id);
    if (!p) { p = { id: a.id, fecha: a.fecha, boulders: 0, estrellas: 0, nest: 0, justo: 0, votos: 0, incidentes: 0 }; f.serie.push(p); f.aperturas++; }
    return p;
  };

  const aperturas: ResAp[] = aps.map((a, i) => {
    const zdef = zonasDe(a);
    const o = inicio[i];
    const plan = (vals[o] as Plan) || planBase(a.modalidad || "Liga", undefined, 0, zdef, metaDe(a));
    const nota = (vals[o + 1] as Nota) || null;
    const zs = vals.slice(o + 2, o + 2 + zdef.length) as (Zona | null)[];
    const votos = votosL[i];
    const r: ResAp = {
      id: a.id, fecha: a.fecha, nombre: a.nombre, modalidad: plan.modalidad || a.modalidad || "Liga", meta: totalPlan(plan),
      boulders: 0, aprobados: 0, zonasListas: 0, zonasTotal: zdef.length, horas: null, estrellas: 0, nest: 0, facil: 0, justo: 0, dificil: 0, malGraduados: 0,
      incidentes: 0, graves: 0, abiertos: 0, mejor: null, nota,
    };
    let ini = Infinity, fin = 0;
    zs.forEach((z, k) => {
      if (!z) return;
      const zn = zdef[k].n;
      if (z.jefe?.aprobado) { r.zonasListas++; fin = Math.max(fin, ms(z.jefe.at)); }
      if (z.prepAt) ini = Math.min(ini, ms(z.prepAt));
      for (const [bid, b] of Object.entries(z.boulders || {})) {
        r.boulders++;
        if (b.t?.aprobado) r.aprobados++;
        if (b.createdAt) ini = Math.min(ini, ms(b.createdAt));
        fin = Math.max(fin, ms(b.t?.aprobado), ms(b.t?.revisado));
        const v = votosDe(votos, zn, bid);
        const e = estrellasDe(votos, zn, bid);
        const mal = lecturaVotos(v) ? 1 : 0;
        r.facil += v.facil; r.justo += v.justo; r.dificil += v.dificil; r.malGraduados += mal;
        r.estrellas += e.prom * e.n; r.nest += e.n;
        if (e.n >= MIN_ESTRELLAS && (!r.mejor || e.prom > r.mejor.prom)) r.mejor = { codigo: codigo(zdef[k].l, b.n), color: b.color, nivel: b.nivel, abridor: b.abridor, prom: e.prom, n: e.n };
        if (b.abridor) {
          const f = fila(b.abridor);
          const p = punto(f, a);
          f.boulders++; p.boulders++;
          f.facil += v.facil; f.justo += v.justo; f.dificil += v.dificil; f.malGraduados += mal;
          f.estrellas += e.prom * e.n; f.nest += e.n;
          p.estrellas += e.prom * e.n; p.nest += e.n; p.justo += v.justo; p.votos += v.facil + v.justo + v.dificil;
        }
        if (b.revisor) fila(b.revisor).revisados++;
      }
    });
    if (ini < Infinity && fin > ini) r.horas = (fin - ini) / 36e5;
    return r;
  });

  // Incidentes: por apertura y por persona involucrada
  for (const inc of incs) {
    const r = aperturas.find((x) => x.id === inc.apertura);
    if (r) { r.incidentes++; if (inc.gravedad === "grave") r.graves++; if (inc.estado === "abierto") r.abiertos++; }
    if (!inc.abridor) continue;
    const f = fila(inc.abridor);
    f.incidentes++;
    if (inc.gravedad === "grave") f.graves++;
    f.tipos[inc.tipo] = (f.tipos[inc.tipo] || 0) + 1;
    const ap = aps.find((a) => a.id === inc.apertura);
    if (ap) punto(f, ap).incidentes++;
  }

  // Promedio del equipo y focos de apoyo
  const filas = Object.values(abr);
  const totB = filas.reduce((t, f) => t + f.boulders, 0);
  const totI = filas.reduce((t, f) => t + f.incidentes, 0);
  const media = tasa(totI, totB);
  for (const f of filas) {
    f.tasa = tasa(f.incidentes, f.boulders);
    f.serie.sort((a, b) => a.fecha.localeCompare(b.fecha));

    if (f.incidentes >= 2 && f.tasa >= media * 1.5) f.apoyo.push(`Tiene ${f.tasa.toFixed(1).replace(".", ",")} incidentes cada 100 boulders; el equipo promedia ${media.toFixed(1).replace(".", ",")}.`);
    Object.entries(f.tipos).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2)
      .forEach(([k, n]) => f.apoyo.push(`Se repite «${tipoDe(k).t}» (${n} veces). ${tipoDe(k).apoyo}`));
    if (f.graves) f.apoyo.push(`Tuvo ${f.graves} incidente${f.graves > 1 ? "s" : ""} grave${f.graves > 1 ? "s" : ""}: conversar en persona.`);
    const votosF = f.facil + f.justo + f.dificil;
    if (votosF >= 10 && f.justo / votosF < 0.4) f.apoyo.push(`Solo el ${Math.round((f.justo / votosF) * 100)}% de los votos dice «justo»: ${f.facil > f.dificil ? "sus boulders se sienten fáciles" : "sus boulders se sienten difíciles"} para su color.`);
  }

  const visibles = s.r === "jefe" ? filas : filas.filter((f) => mismo(f.nombre, s.name));
  visibles.sort((a, b) => b.boulders - a.boulders || b.incidentes - a.incidentes);

  // Tipos de incidente más frecuentes en todas las aperturas
  const tipos: Record<string, number> = {};
  incs.forEach((i) => (tipos[i.tipo] = (tipos[i.tipo] || 0) + 1));

  return json({ sesion: s, aperturas, abridores: visibles, media, tipos: s.r === "jefe" ? tipos : {} });
}

// PUT: el jefe guarda las lecciones de una apertura (qué salió bien y qué mejorar)
export async function PUT(req: Request) {
  const s = await sesion();
  if (s?.r !== "jefe") return json({ error: "Solo el jefe escribe las lecciones de la apertura." }, 403);
  const { id, bien, mejorar } = (await req.json().catch(() => ({}))) as { id?: string; bien?: string; mejorar?: string };
  const aps = (await get<Apertura[]>(K.aperturas)) || [];
  if (!aps.some((a) => a.id === id)) return json({ error: "Esa apertura no existe." }, 404);
  const nota: Nota = { bien: String(bien || "").slice(0, 2000), mejorar: String(mejorar || "").slice(0, 2000), por: s.name, at: new Date().toISOString() };
  await set(K.nota(id!), nota);
  return json({ ok: true, nota });
}
