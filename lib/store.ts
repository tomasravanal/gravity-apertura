import "server-only";
import { promises as fs } from "fs";
import path from "path";

// Guardado compartido.
// En Vercel: base Upstash Redis conectada al proyecto (KV_REST_API_URL / KV_REST_API_TOKEN
// o UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
// En tu computador, sin esas variables, guarda en .data/db.json.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const usaRedis = Boolean(URL_ && TOKEN);
const SIN_BASE = "Falta conectar la base de datos (Upstash Redis) en Vercel.";

type Cmd = (string | number)[];

async function redis(cmd: Cmd) {
  const r = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

// ---- modo archivo (solo local) ----
const FILE = path.join(process.cwd(), ".data", "db.json");
type DB = Record<string, string | Record<string, string>>;
let cola: Promise<unknown> = Promise.resolve();
async function leer(): Promise<DB> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return {}; }
}
async function enCola<T>(fn: (db: DB) => T | Promise<T>, escribe = true): Promise<T> {
  if (process.env.VERCEL) throw new Error(SIN_BASE);
  let out!: T;
  const job = cola.then(async () => {
    const db = await leer();
    out = await fn(db);
    if (escribe) {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(db));
    }
  });
  cola = job.catch(() => {});
  await job;
  return out;
}

export async function get<T>(key: string): Promise<T | null> {
  if (usaRedis) { const v = await redis(["GET", key]); return v ? (JSON.parse(v) as T) : null; }
  return enCola((db) => (typeof db[key] === "string" ? (JSON.parse(db[key] as string) as T) : null), false);
}

// Varias claves en una sola operación
export async function mget(keys: string[]): Promise<unknown[]> {
  if (!keys.length) return [];
  if (usaRedis) { const v = (await redis(["MGET", ...keys])) as (string | null)[]; return v.map((x) => (x ? JSON.parse(x) : null)); }
  return enCola((db) => keys.map((k) => (typeof db[k] === "string" ? JSON.parse(db[k] as string) : null)), false);
}

export async function set(key: string, value: unknown) {
  if (usaRedis) { await redis(["SET", key, JSON.stringify(value)]); return; }
  await enCola((db) => { db[key] = JSON.stringify(value); });
}

export async function getRaw(key: string): Promise<string | null> {
  if (usaRedis) return (await redis(["GET", key])) as string | null;
  return enCola((db) => (typeof db[key] === "string" ? (db[key] as string) : null), false);
}
export async function setRaw(key: string, value: string) {
  if (usaRedis) { await redis(["SET", key, value]); return; }
  await enCola((db) => { db[key] = value; });
}
export async function del(key: string) {
  if (usaRedis) { await redis(["DEL", key]); return; }
  await enCola((db) => { delete db[key]; });
}

export async function incr(key: string, ttlSeg?: number): Promise<number> {
  if (usaRedis) {
    const n = Number(await redis(["INCR", key]));
    if (ttlSeg && n === 1) await redis(["EXPIRE", key, ttlSeg]);
    return n;
  }
  return enCola((db) => { const n = Number(db[key] || 0) + 1; db[key] = String(n); return n; });
}

export async function hincr(key: string, field: string, by = 1) {
  if (usaRedis) { await redis(["HINCRBY", key, field, by]); return; }
  await enCola((db) => {
    const h = (typeof db[key] === "object" ? db[key] : {}) as Record<string, string>;
    h[field] = String(Number(h[field] || 0) + by);
    db[key] = h;
  });
}

export async function hgetall(key: string): Promise<Record<string, number>> {
  if (usaRedis) {
    const arr = ((await redis(["HGETALL", key])) || []) as string[];
    const o: Record<string, number> = {};
    for (let i = 0; i < arr.length; i += 2) o[arr[i]] = Number(arr[i + 1]);
    return o;
  }
  return enCola((db) => {
    const h = (typeof db[key] === "object" ? db[key] : {}) as Record<string, string>;
    return Object.fromEntries(Object.entries(h).map(([k, v]) => [k, Number(v)]));
  }, false);
}

// Lectura y escritura con candado por clave, para que dos personas
// que guardan a la vez en la misma zona no se pisen.
export async function update<T>(key: string, fn: (v: T | null) => T): Promise<T> {
  if (!usaRedis) {
    return enCola((db) => {
      const out = fn(typeof db[key] === "string" ? JSON.parse(db[key] as string) : null);
      db[key] = JSON.stringify(out);
      return out;
    });
  }
  const lock = `lock:${key}`;
  for (let i = 0; i < 40; i++) {
    const ok = await redis(["SET", lock, "1", "NX", "PX", 4000]);
    if (ok) {
      try {
        const cur = await get<T>(key);
        const next = fn(cur);
        await set(key, next);
        return next;
      } finally {
        await redis(["DEL", lock]);
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("La zona está ocupada guardando. Intenta de nuevo.");
}

// ---- claves ----
export const K = {
  aperturas: "ga:aperturas",
  papelera: "ga:papelera",
  incidentes: "ga:incidentes",
  usuarios: "ga:usuarios",
  gimnasios: "ga:gimnasios",
  nota: (id: string) => `ga:nota:${id}`,
  abridores: "ga:abridores",
  zona: (id: string, n: number | string) => `ga:z:${id}:${n}`,
  plan: (id: string) => `ga:plan:${id}`,
  version: (id: string) => `ga:v:${id}`,
  versionLista: "ga:v:lista",
  votos: (id: string) => `ga:votos:${id}`,
  foto: (id: string, n: number | string, b: string) => `ga:foto:${id}:${n}:${b}`,
  intentos: (ip: string) => `ga:rl:${ip}`,
};

// Cada cambio sube la versión: los teléfonos solo vuelven a leer todo si la versión cambió.
export const tocar = (id: string) => incr(K.version(id));
