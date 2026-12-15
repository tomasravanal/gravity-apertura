import { K, del, get, getRaw, setRaw, tocar, update } from "@/lib/store";
import { json, sesion } from "@/lib/servidor";
import { aplicar } from "@/lib/ops";
import { MAX_ZONAS } from "@/lib/gimnasio";
import { zonaVacia, participa, type Apertura, type Zona } from "@/lib/types";

export const dynamic = "force-dynamic";
const MAX = 400_000; // bytes en base64 (~300 KB de imagen)

function params(req: Request) {
  const u = new URL(req.url);
  return { id: u.searchParams.get("id") || "", n: u.searchParams.get("n") || "", b: u.searchParams.get("b") || "" };
}
const ok = (n: string, b: string) => /^\d{1,2}$/.test(n) && Number(n) >= 1 && Number(n) <= MAX_ZONAS && /^[a-z0-9]{1,20}$/i.test(b);

// GET: la foto (pública, la usa también la página del QR)
export async function GET(req: Request) {
  const { id, n, b } = params(req);
  if (!ok(n, b) || !/^[\w-]{1,30}$/.test(id)) return new Response("No encontrada", { status: 404 });
  const raw = await getRaw(K.foto(id, n, b));
  if (!raw) return new Response("No encontrada", { status: 404 });
  return new Response(Buffer.from(raw, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

async function marcar(id: string, n: string, b: string, valor: string, s: NonNullable<Awaited<ReturnType<typeof sesion>>>) {
  await update<Zona>(K.zona(id, n), (cur) => aplicar({ ...zonaVacia(), ...(cur || {}) }, [{ op: "set", path: ["boulders", b, "foto"], value: valor }], s));
  await tocar(id);
}

// POST: sube la foto (JPEG ya comprimido en el teléfono, en base64)
export async function POST(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const { id, n, b } = params(req);
  if (!ok(n, b)) return json({ error: "Boulder inválido." }, 400);
  const ap = ((await get<Apertura[]>(K.aperturas)) || []).find((a) => a.id === id);
  if (!ap) return json({ error: "Apertura inexistente." }, 404);
  if (s.r !== "jefe" && !participa(ap, s.name)) return json({ error: "No estás en el equipo de esta apertura." }, 403);
  const { data } = (await req.json().catch(() => ({}))) as { data?: string };
  const b64 = String(data || "").replace(/^data:image\/jpeg;base64,/, "");
  if (!b64 || b64.length > MAX || !/^[A-Za-z0-9+/=]+$/.test(b64)) return json({ error: "Foto inválida o muy pesada." }, 400);
  try {
    await setRaw(K.foto(id, n, b), b64);
    const ts = String(Date.now());
    await marcar(id, n, b, ts, s);
    return json({ ok: true, foto: ts });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}

export async function DELETE(req: Request) {
  const s = await sesion();
  if (!s) return json({ error: "Sesión vencida" }, 401);
  const { id, n, b } = params(req);
  if (!ok(n, b)) return json({ error: "Boulder inválido." }, 400);
  const ap = ((await get<Apertura[]>(K.aperturas)) || []).find((a) => a.id === id);
  if (s.r !== "jefe" && !participa(ap, s.name)) return json({ error: "No estás en el equipo de esta apertura." }, 403);
  try {
    await del(K.foto(id, n, b));
    await marcar(id, n, b, "", s);
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
