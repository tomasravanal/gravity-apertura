import { COOKIE, firmar, pines } from "@/lib/auth";
import { json } from "@/lib/servidor";

export async function POST(req: Request) {
  const { name, pin } = (await req.json().catch(() => ({}))) as { name?: string; pin?: string };
  const n = String(name || "").trim().slice(0, 40);
  if (!n) return json({ error: "Escribe tu nombre." }, 400);
  const p = pines();
  if (!p.abridor || !p.jefe) return json({ error: "Faltan los PIN en la configuración de Vercel (ABRIDOR_PIN y JEFE_PIN)." }, 500);
  const r = pin === p.jefe ? "jefe" : pin === p.abridor ? "abridor" : null;
  if (!r) return json({ error: "PIN incorrecto." }, 401);
  const dias = 30;
  const token = await firmar({ r, name: n, exp: Date.now() + dias * 864e5 });
  const res = json({ ok: true, r, name: n });
  res.headers.append(
    "Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${dias * 86400}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  );
  return res;
}
