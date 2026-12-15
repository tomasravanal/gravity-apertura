import "server-only";
import { cookies } from "next/headers";
import { K, get } from "./store";
import { GYM_BASE, type Gimnasio } from "./gimnasio";

export const COOKIE_GYM = "ga_gym";

// Gimnasios guardados; si aún no hay ninguno, el de por defecto (Gravity, zonas A a H)
export async function listarGyms(): Promise<Gimnasio[]> {
  const l = (await get<Gimnasio[]>(K.gimnasios)) || [];
  return l.length ? l : [GYM_BASE];
}

// Gimnasio elegido en este teléfono o computador (cookie), o el primero
export async function gymActual(gyms?: Gimnasio[]) {
  const l = gyms || (await listarGyms());
  const id = (await cookies()).get(COOKIE_GYM)?.value;
  return l.find((g) => g.id === id) || l[0];
}
export const gymPorId = (l: Gimnasio[], id?: string) => l.find((g) => g.id === id) || l.find((g) => g.id === GYM_BASE.id) || l[0] || GYM_BASE;
