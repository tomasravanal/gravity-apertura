import { json, sesion } from "@/lib/servidor";
import { MIN_CLAVE, ROLES, USUARIO_OK, guardar, hashear, limpiarUsuario, listar, olvidarCache, publico, type Rol, type Usuario } from "@/lib/usuarios";

export const dynamic = "force-dynamic";
const nombreOk = (x: unknown) => String(x ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
const soloAdmin = async () => { const s = await sesion(); return s?.r === "jefe" ? s : null; };

export async function GET() {
  const s = await soloAdmin();
  if (!s) return json({ error: "Solo los administradores ven los usuarios." }, 403);
  return json({ sesion: s, usuarios: (await listar()).map(publico) });
}

// Crear usuario
export async function POST(req: Request) {
  const s = await soloAdmin();
  if (!s) return json({ error: "Solo los administradores crean usuarios." }, 403);
  const b = (await req.json().catch(() => ({}))) as { usuario?: string; nombre?: string; rol?: string; clave?: string };
  const usuario = limpiarUsuario(b.usuario);
  const nombre = nombreOk(b.nombre);
  const rol = b.rol as Rol;
  if (!USUARIO_OK.test(usuario)) return json({ error: "El usuario debe tener de 2 a 30 letras minúsculas o números, sin espacios ni tildes (puede llevar punto o guion)." }, 400);
  if (!nombre) return json({ error: "Escribe el nombre." }, 400);
  if (!ROLES.includes(rol)) return json({ error: "Elige el rol." }, 400);
  if (String(b.clave || "").length < MIN_CLAVE) return json({ error: `La contraseña debe tener al menos ${MIN_CLAVE} caracteres.` }, 400);
  let repetido = "";
  await guardar((l) => {
    if (l.some((u) => u.usuario === usuario)) { repetido = "Ese usuario ya existe."; return l; }
    if (l.some((u) => u.nombre.toLowerCase() === nombre.toLowerCase())) { repetido = "Ya hay un usuario con ese nombre. Agrega el apellido para distinguirlos."; return l; }
    const nuevo: Usuario = { usuario, nombre, rol, ...hashear(String(b.clave)), createdAt: new Date().toISOString(), por: s.name };
    return [...l, nuevo].sort((a, c) => a.nombre.localeCompare(c.nombre));
  });
  if (repetido) return json({ error: repetido }, 409);
  olvidarCache();
  return json({ ok: true });
}

// Editar nombre, rol o contraseña
export async function PATCH(req: Request) {
  const s = await soloAdmin();
  if (!s) return json({ error: "Solo los administradores editan usuarios." }, 403);
  const b = (await req.json().catch(() => ({}))) as { usuario?: string; nombre?: string; rol?: string; clave?: string };
  const usuario = limpiarUsuario(b.usuario);
  if (b.rol !== undefined && !ROLES.includes(b.rol as Rol)) return json({ error: "Rol inválido." }, 400);
  if (b.clave !== undefined && String(b.clave).length < MIN_CLAVE) return json({ error: `La contraseña debe tener al menos ${MIN_CLAVE} caracteres.` }, 400);
  if (b.nombre !== undefined && !nombreOk(b.nombre)) return json({ error: "Escribe el nombre." }, 400);
  let existe = false;
  await guardar((l) => l.map((u) => {
    if (u.usuario !== usuario) return u;
    existe = true;
    return {
      ...u,
      ...(b.nombre !== undefined ? { nombre: nombreOk(b.nombre) } : {}),
      ...(b.rol !== undefined ? { rol: b.rol as Rol } : {}),
      ...(b.clave !== undefined ? hashear(String(b.clave)) : {}),
    };
  }));
  if (!existe) return json({ error: "Ese usuario no existe." }, 404);
  olvidarCache();
  return json({ ok: true });
}

// Borrar usuario (su historial de boulders e incidentes se mantiene)
export async function DELETE(req: Request) {
  const s = await soloAdmin();
  if (!s) return json({ error: "Solo los administradores borran usuarios." }, 403);
  const usuario = limpiarUsuario(new URL(req.url).searchParams.get("usuario"));
  if (usuario === s.u) return json({ error: "No puedes borrar tu propio usuario." }, 400);
  await guardar((l) => l.filter((u) => u.usuario !== usuario));
  olvidarCache();
  return json({ ok: true });
}
