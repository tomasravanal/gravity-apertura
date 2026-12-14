import "server-only";
import { promises as fs } from "fs";
import path from "path";

// Guardado compartido.
// En Vercel: conecta una base Upstash Redis (Marketplace de Vercel) y la app usa
// KV_REST_API_URL / KV_REST_API_TOKEN o UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.
// En tu computador, sin esas variables, guarda en .data/db.json.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const usaRedis = Boolean(URL_ && TOKEN);

async function redis(cmd: (string | number)[]) {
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

const FILE = path.join(process.cwd(), ".data", "db.json");
let cola: Promise<unknown> = Promise.resolve();
async function leerArchivo(): Promise<Record<string, string>> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return {}; }
}

export async function get<T>(key: string): Promise<T | null> {
  if (usaRedis) {
    const v = await redis(["GET", key]);
    return v ? (JSON.parse(v) as T) : null;
  }
  if (process.env.VERCEL) throw new Error("Falta conectar la base de datos (Upstash Redis) en Vercel.");
  const db = await leerArchivo();
  return db[key] ? (JSON.parse(db[key]) as T) : null;
}

export async function set(key: string, value: unknown) {
  if (usaRedis) { await redis(["SET", key, JSON.stringify(value)]); return; }
  if (process.env.VERCEL) throw new Error("Falta conectar la base de datos (Upstash Redis) en Vercel.");
  const job = cola.then(async () => {
    const db = await leerArchivo();
    db[key] = JSON.stringify(value);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(db));
  });
  cola = job.catch(() => {});
  await job;
}

// Lectura y escritura con un candado simple por clave, para que dos personas
// que guardan a la vez en la misma zona no se pisen.
export async function update<T>(key: string, fn: (v: T | null) => T): Promise<T> {
  if (!usaRedis) {
    if (process.env.VERCEL) throw new Error("Falta conectar la base de datos (Upstash Redis) en Vercel.");
    let out!: T;
    const job = cola.then(async () => {
      const db = await leerArchivo();
      out = fn(db[key] ? JSON.parse(db[key]) : null);
      db[key] = JSON.stringify(out);
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(db));
    });
    cola = job.catch(() => {});
    await job;
    return out;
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
