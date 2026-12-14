import "server-only";
import { cookies } from "next/headers";
import { COOKIE, verificar } from "./auth";

export async function sesion() {
  const c = await cookies();
  return verificar(c.get(COOKIE)?.value);
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
