import type { ZonaDef } from "./gimnasio";

export type Flags = Record<string, boolean>;

export type Boulder = {
  n: number;
  color: string;
  presa?: string; // color de las presas
  nivel: "" | "-" | "+";
  altura: string;
  linea: string;
  abridor: string;
  abridorChecks: Flags;
  revisor: string;
  revChecks: Flags;
  expuesto: boolean;
  okJefe: boolean;
  obs: string;
  createdAt: string;
  foto?: string; // marca de tiempo de la última foto
  corregir?: string; // nota del jefe: qué corregir antes de aprobar
  t?: { terminado?: string; revisado?: string; aprobado?: string };
};

export type Evento = { at: string; who: string; txt: string };

export type Reporte = { texto: string; autor: string; at: string; resuelto: boolean };

export type Zona = {
  abridor: string; // texto para mostrar (nombres separados por coma)
  abridores?: string[]; // quienes abren la zona (puede ser más de uno)
  modalidad: string;
  prep: Flags;
  boulders: Record<string, Boulder>;
  cierre: Flags;
  chequeo?: Flags; // chequeo de la zona que hace el jefe
  reportes: Record<string, Reporte>;
  jefe: { aprobado: boolean; por: string; at: string };
  historial?: Evento[];
  prepAt?: string;
  updatedAt: string;
};

export type Borrada = Apertura & { borradaAt: string; por: string; boulders: number };
export type Apertura = {
  id: string; fecha: string; nombre: string; modalidad?: string; createdAt: string;
  meta?: number; // boulders de la modalidad al crearla (aperturas antiguas: Liga 64, Boulder Beats 80)
  modalidadRegla?: string;
  gym?: string; // gimnasio (aperturas antiguas: el de por defecto)
  zonasDef?: ZonaDef[]; // zonas del gimnasio al crear la apertura
  zonas?: Record<string, string | string[]>; // quiénes abren cada zona (antes: un solo nombre)
  apoyo?: string[]; // quienes participan sin zona propia (revisan, ayudan)
};

// Lista de nombres, acepta el formato antiguo (un solo texto)
export const nombres = (v: unknown): string[] =>
  (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []).map((x) => String(x).trim()).filter(Boolean);
// Quiénes abren la zona n según la apertura
export const abridoresAp = (a: Apertura | null | undefined, n: number | string) => nombres(a?.zonas?.[String(n)]);
// Quiénes abren una zona según su tarjeta (zonas antiguas: un solo nombre)
export const abridoresZona = (z?: Zona | null) => (z?.abridores?.length ? z.abridores : nombres(z?.abridor));
export const textoAbridores = (l: string[]) => (l.length <= 1 ? l[0] || "" : `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}`);

// Personas que participan en la apertura. Vacío = apertura antigua, sin restricción.
export const participantes = (a?: Apertura | null) =>
  Array.from(new Set([...Object.values(a?.zonas || {}).flatMap(nombres), ...(a?.apoyo || [])].map((x) => x.trim()).filter(Boolean)));
export const participa = (a: Apertura | null | undefined, nombre: string) => {
  const p = participantes(a);
  return !p.length || p.some((x) => x.toLowerCase() === nombre.trim().toLowerCase());
};

export type Op =
  | { op: "set"; path: string[]; value: unknown }
  | { op: "del"; path: string[] };

// r: "jefe" = administrador (sa: superadministrador de la variable de entorno), "abridor" = apertura, "recepcion" = recepción
export type Sesion = { r: "abridor" | "jefe" | "recepcion"; name: string; exp: number; u?: string; sa?: boolean };
export const etiquetaRol = (s: Sesion) => (s.sa ? "superadmin" : s.r === "jefe" ? "admin" : s.r === "recepcion" ? "recepción" : "apertura");

export const zonaVacia = (): Zona => ({
  abridor: "",
  modalidad: "Liga",
  prep: {},
  boulders: {},
  cierre: {},
  reportes: {},
  jefe: { aprobado: false, por: "", at: "" },
  historial: [],
  updatedAt: "",
});
