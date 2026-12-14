import { K, get, hincr, incr } from "@/lib/store";
import { json } from "@/lib/servidor";
import { ZONAS } from "@/lib/protocolo";
import type { Zona } from "@/lib/types";

export const dynamic = "force-dynamic";
const OPCIONES = ["facil", "justo", "dificil"];

// Voto público desde el QR de la chapa: un voto por boulder y por conexión cada 12 h
export async function POST(req: Request) {
  const { id, n, b, v } = (await req.json().catch(() => ({}))) as { id?: string; n?: string; b?: string; v?: string };
  if (!id || !/^[\w-]{1,30}$/.test(id) || !ZONAS.some((z) => String(z.n) === String(n)) || !b || !/^[a-z0-9]{1,20}$/i.test(b) || !OPCIONES.includes(String(v)))
    return json({ error: "Voto inválido." }, 400);
  const z = await get<Zona>(K.zona(id, String(n)));
  if (!z?.boulders?.[b]) return json({ error: "Boulder inexistente." }, 404);
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 60);
  const veces = await incr(`ga:rlv:${ip}:${id}:${n}:${b}`, 12 * 3600);
  if (veces > 1) return json({ ok: true, repetido: true });
  await hincr(K.votos(id), `${n}:${b}:${v}`);
  return json({ ok: true });
}
