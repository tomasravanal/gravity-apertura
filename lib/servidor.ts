import "server-only";
import { cookies } from "next/headers";
import { COOKIE, verificar } from "./auth";
import { vigente } from "./usuarios";

// Sesión actual. Si el usuario fue borrado o le cambiaron el rol, la sesión deja de valer.
export async function sesion() {
  const c = await cookies();
  const s = await verificar(c.get(COOKIE)?.value);
  if (!s) return null;
  try { return (await vigente(s)) ? s : null; } catch { return s; }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
