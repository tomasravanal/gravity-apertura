import { COOKIE, firmar, pines } from "@/lib/auth";
import { json } from "@/lib/servidor";
import { K, del, get, incr } from "@/lib/store";
import { mismo } from "@/lib/estado";

const MAX_INTENTOS = 5;
const BLOQUEO_SEG = 600;

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 60);
  const { name, pin } = (await req.json().catch(() => ({}))) as { name?: string; pin?: string };
  const n = String(name || "").trim().slice(0, 40);
  if (!n) return json({ error: "Escribe tu nombre." }, 400);
  const p = pines();
  if (!p.abridor || !p.jefe) return json({ error: "Faltan los PIN en la configuración de Vercel (ABRIDOR_PIN y JEFE_PIN)." }, 500);
  const fallos = Number((await get<number>(K.intentos(ip))) || 0);
  if (fallos >= MAX_INTENTOS) return json({ error: "Demasiados intentos. Espera 10 minutos." }, 429);
  const r = pin === p.jefe ? "jefe" : pin === p.abridor ? "abridor" : null;
  if (!r) {
    await incr(K.intentos(ip), BLOQUEO_SEG);
    return json({ error: (() => { const q = Math.max(0, MAX_INTENTOS - fallos - 1); return q ? `PIN incorrecto. Te queda${q === 1 ? "" : "n"} ${q} intento${q === 1 ? "" : "s"}.` : "PIN incorrecto. Espera 10 minutos para volver a intentar."; })() }, 401);
  }
  // Si el jefe cargó la lista del equipo, los abridores entran con un nombre de la lista
  let nombre = n;
  if (r === "abridor") {
    const lista = (await get<string[]>(K.abridores)) || [];
    if (lista.length) {
      const m = lista.find((x) => mismo(x, n));
      if (!m) return json({ error: "Tu nombre no está en la lista del equipo. Pídele al jefe que te agregue." }, 403);
      nombre = m;
    }
  }
  if (fallos) await del(K.intentos(ip));
  const dias = 30;
  const token = await firmar({ r, name: nombre, exp: Date.now() + dias * 864e5 });
  const res = json({ ok: true, r, name: nombre });
  res.headers.append(
    "Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${dias * 86400}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  );
  return res;
}
