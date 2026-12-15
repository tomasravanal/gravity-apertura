import { K, get, hincr, incr } from "@/lib/store";
import { json } from "@/lib/servidor";
import { MAX_ZONAS } from "@/lib/gimnasio";
import type { Zona } from "@/lib/types";

export const dynamic = "force-dynamic";
const OPCIONES = ["facil", "justo", "dificil"];

// Calificación pública: estrellas (1 a 5) y/o dificultad, enviadas juntas con el botón Enviar.
// Una de cada una por boulder y conexión cada 12 h.
export async function POST(req: Request) {
  const { id, n, b, v, estrellas } = (await req.json().catch(() => ({}))) as { id?: string; n?: string; b?: string; v?: string; estrellas?: number };
  const conEst = estrellas !== undefined && estrellas !== null;
  const conDif = v !== undefined && v !== null && v !== "";
  const est = Math.round(Number(estrellas));
  if (!id || !/^[\w-]{1,30}$/.test(id) || !(/^\d{1,2}$/.test(String(n)) && Number(n) >= 1 && Number(n) <= MAX_ZONAS) || !b || !/^[a-z0-9]{1,20}$/i.test(b))
    return json({ error: "Voto inválido." }, 400);
  if (!conEst && !conDif) return json({ error: "Voto inválido." }, 400);
  if ((conEst && !(est >= 1 && est <= 5)) || (conDif && !OPCIONES.includes(String(v)))) return json({ error: "Voto inválido." }, 400);
  const z = await get<Zona>(K.zona(id, String(n)));
  if (!z?.boulders?.[b]) return json({ error: "Boulder inexistente." }, 404);
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 60);
  let repetido = false;
  if (conEst) {
    if ((await incr(`ga:rlv:${ip}:${id}:${n}:${b}:e`, 12 * 3600)) > 1) repetido = true;
    else { await hincr(K.votos(id), `${n}:${b}:estrellas`, est); await hincr(K.votos(id), `${n}:${b}:nest`); }
  }
  if (conDif) {
    if ((await incr(`ga:rlv:${ip}:${id}:${n}:${b}:d`, 12 * 3600)) > 1) repetido = true;
    else await hincr(K.votos(id), `${n}:${b}:${v}`);
  }
  return json({ ok: true, ...(repetido ? { repetido: true } : {}) });
}
