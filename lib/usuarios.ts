import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { K, get, update } from "./store";
import type { Sesion } from "./types";

// Usuarios guardados en la base. El superadministrador no está aquí: entra con JEFE_PIN.
export type Rol = "admin" | "apertura" | "recepcion";
export type Usuario = { usuario: string; nombre: string; rol: Rol; hash: string; salt: string; createdAt: string; por: string };
export type UsuarioPublico = Omit<Usuario, "hash" | "salt">;

export const ROLES: Rol[] = ["admin", "apertura", "recepcion"];
export const rolSesion = (r: Rol): Sesion["r"] => (r === "admin" ? "jefe" : r === "apertura" ? "abridor" : "recepcion");
export const limpiarUsuario = (x: unknown) => String(x ?? "").trim().toLowerCase().slice(0, 30);
export const USUARIO_OK = /^[a-z0-9._-]{2,30}$/;
export const MIN_CLAVE = 4;

export function hashear(clave: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(clave, salt, 32).toString("hex") };
}
export function claveOk(u: Usuario, clave: string) {
  try { return timingSafeEqual(scryptSync(clave, u.salt, 32), Buffer.from(u.hash, "hex")); } catch { return false; }
}
export const publico = ({ hash: _h, salt: _s, ...u }: Usuario): UsuarioPublico => u;

export const listar = async () => (await get<Usuario[]>(K.usuarios)) || [];
export const guardar = (fn: (l: Usuario[]) => Usuario[]) => update<Usuario[]>(K.usuarios, (l) => fn(l || []));

// Caché corto para no leer la base en cada pedido al validar sesiones
let cache: { at: number; l: Usuario[] } | null = null;
export async function vigente(s: Sesion) {
  if (!s.u) return true;
  if (!cache || Date.now() - cache.at > 30000) cache = { at: Date.now(), l: await listar() };
  const u = cache.l.find((x) => x.usuario === s.u);
  return Boolean(u && rolSesion(u.rol) === s.r);
}
export const olvidarCache = () => { cache = null; };

// Plantel para armar el equipo de cada apertura: usuarios de apertura y administradores,
// más la lista antigua de Equipo (si existía antes de los usuarios)
export async function plantel(): Promise<string[]> {
  const [us, viejos] = await Promise.all([listar(), get<string[]>(K.abridores)]);
  const out: string[] = [];
  // Abridores = usuarios con rol Apertura. La lista antigua solo sirve mientras no haya usuarios de apertura.
  const ab = us.filter((u) => u.rol === "apertura").map((u) => u.nombre);
  for (const n of ab.length ? ab : viejos || [])
    if (!out.some((x) => x.toLowerCase() === n.toLowerCase())) out.push(n);
  return out.sort((a, b) => a.localeCompare(b));
}
