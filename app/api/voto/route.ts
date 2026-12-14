import { K, get, hincr, incr } from "@/lib/store";
import { json } from "@/lib/servidor";
import { ZONAS } from "@/lib/protocolo";
import type { Zona } from "@/lib/types";

export const dynamic = "force-dynamic";
const OPCIONES = ["facil", "justo", "dificil"];

// Voto público desde el QR de la chapa: dificultad y estrellas (1 a 5), uno de cada uno por boulder y conexión cada 12 h
export async function POST(req: Request) {
  const { id, n, b, v, estrellas } = (await req.json().catch(() => ({}))) as { id?: string; n?: string; b?: string; v?: string; estrellas?: number };
  const est = Math.round(Number(estrellas));
  const esEstrellas = estrellas !== undefined;
  if (!id || !/^[\w-]{1,30}$/.test(id) || !ZONAS.some((z) => String(z.n) === String(n)) || !b || !/^[a-z0-9]{1,20}$/i.test(b))
    return json({ error: "Voto inválido." }, 400);
  if (esEstrellas ? !(est >= 1 && est <= 5) : !OPCIONES.includes(String(v))) return json({ error: "Voto inválido." }, 400);
  const z = await get<Zona>(K.zona(id, String(n)));
  if (!z?.boulders?.[b]) return json({ error: "Boulder inexistente." }, 404);
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 60);
  const veces = await incr(`ga:rlv:${ip}:${id}:${n}:${b}:${esEstrellas ? "e" : "d"}`, 12 * 3600);
  if (veces > 1) return json({ ok: true, repetido: true });
  if (esEstrellas) {
    await hincr(K.votos(id), `${n}:${b}:estrellas`, est);
    await hincr(K.votos(id), `${n}:${b}:nest`);
  } else await hincr(K.votos(id), `${n}:${b}:${v}`);
  return json({ ok: true });
}
