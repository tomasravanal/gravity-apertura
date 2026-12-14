export type Flags = Record<string, boolean>;

export type Boulder = {
  n: number;
  color: string;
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
  t?: { terminado?: string; revisado?: string; aprobado?: string };
};

export type Evento = { at: string; who: string; txt: string };

export type Reporte = { texto: string; autor: string; at: string; resuelto: boolean };

export type Zona = {
  abridor: string;
  modalidad: "Liga" | "Boulder Beats";
  prep: Flags;
  boulders: Record<string, Boulder>;
  cierre: Flags;
  reportes: Record<string, Reporte>;
  jefe: { aprobado: boolean; por: string; at: string };
  historial?: Evento[];
  prepAt?: string;
  updatedAt: string;
};

export type Borrada = Apertura & { borradaAt: string; por: string; boulders: number };
export type Apertura = { id: string; fecha: string; nombre: string; modalidad?: "Liga" | "Boulder Beats"; createdAt: string };

export type Op =
  | { op: "set"; path: string[]; value: unknown }
  | { op: "del"; path: string[] };

export type Sesion = { r: "abridor" | "jefe"; name: string; exp: number };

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
