import { COOKIE, firmar, pines } from "@/lib/auth";
import { json } from "@/lib/servidor";
import { K, del, get, incr } from "@/lib/store";
import { mismo } from "@/lib/estado";
import { claveOk, limpiarUsuario, listar, rolSesion } from "@/lib/usuarios";
import type { Sesion } from "@/lib/types";

const MAX_INTENTOS = 5;
const BLOQUEO_SEG = 600;

// Entrar con usuario y contraseña.
// 1) Usuarios creados en la plataforma. 2) Superadministrador: cualquier nombre + JEFE_PIN.
// 3) Mientras no existan usuarios de apertura, sigue valiendo el PIN compartido ABRIDOR_PIN.
export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim().slice(0, 60);
  const { usuario, clave } = (await req.json().catch(() => ({}))) as { usuario?: string; clave?: string };
  const escrito = String(usuario || "").trim().slice(0, 40);
  const pw = String(clave || "");
  if (!escrito || !pw) return json({ error: "Escribe tu usuario y contraseña." }, 400);
  const p = pines();
  const fallos = Number((await get<number>(K.intentos(ip))) || 0);
  if (fallos >= MAX_INTENTOS) return json({ error: "Demasiados intentos. Espera 10 minutos." }, 429);

  const usuarios = await listar();
  const u = usuarios.find((x) => x.usuario === limpiarUsuario(escrito));
  let s: Omit<Sesion, "exp"> | null = null;
  if (u && claveOk(u, pw)) s = { r: rolSesion(u.rol), name: u.nombre, u: u.usuario };
  else if (p.jefe && pw === p.jefe) s = { r: "jefe", name: escrito, sa: true };
  else if (p.abridor && pw === p.abridor && !usuarios.some((x) => x.rol === "apertura")) {
    const lista = (await get<string[]>(K.abridores)) || [];
    const m = lista.length ? lista.find((x) => mismo(x, escrito)) : escrito;
    if (!m) return json({ error: "Tu nombre no está en el equipo. Pídele a un administrador que te cree un usuario." }, 403);
    s = { r: "abridor", name: m };
  }
  if (!s) {
    await incr(K.intentos(ip), BLOQUEO_SEG);
    const q = Math.max(0, MAX_INTENTOS - fallos - 1);
    return json({ error: q ? `Usuario o contraseña incorrectos. Te queda${q === 1 ? "" : "n"} ${q} intento${q === 1 ? "" : "s"}.` : "Usuario o contraseña incorrectos. Espera 10 minutos para volver a intentar." }, 401);
  }
  if (fallos) await del(K.intentos(ip));
  const dias = 30;
  const token = await firmar({ ...s, exp: Date.now() + dias * 864e5 });
  const res = json({ ok: true, r: s.r, name: s.name, ir: s.r === "recepcion" ? "/incidentes" : "/" });
  res.headers.append(
    "Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${dias * 86400}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  );
  return res;
}
