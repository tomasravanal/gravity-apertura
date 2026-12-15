// Registro de incidentes de apertura: errores de abridores, riesgos y accidentes.
// Se guardan entre aperturas para ver patrones y apoyar a quien lo necesite.

export type Gravedad = "leve" | "media" | "grave";

export type Incidente = {
  id: string;
  at: string;
  apertura: string; // id de la apertura
  gym?: string;
  fecha: string; // fecha de la apertura
  zona: number | null;
  boulder: string; // código, ej. A-02
  abridor: string; // persona involucrada (puede quedar vacío)
  tipo: string;
  gravedad: Gravedad;
  desc: string;
  reporta: string;
  estado: "abierto" | "cerrado";
  accion: string; // qué se hizo o qué se acordó para que no se repita
  cerradoPor?: string;
  cerradoAt?: string;
};

// Cada tipo trae el consejo que el jefe puede repasar con el abridor
export const TIPOS: { k: string; t: string; apoyo: string }[] = [
  { k: "presa", t: "Presa o volumen suelto o girado", apoyo: "Repasar apriete con llave y prueba de giro antes de soltar la presa." },
  { k: "caida", t: "Zona de caída insegura", apoyo: "Revisar juntos cómo leer la caída: cuerpo, salientes y colchoneta." },
  { k: "altura", t: "Sobre la altura máxima", apoyo: "Recordar la altura máxima por color y medir el último agarre." },
  { k: "grado", t: "Color o nivel mal graduado", apoyo: "Probar el boulder con otro abridor y comparar con la tabla de grados." },
  { k: "protocolo", t: "Checklist o revisión saltada", apoyo: "Recorrer la tarjeta de zona paso a paso en la próxima apertura." },
  { k: "equipo", t: "Herramienta o escalera mal usada", apoyo: "Repasar el uso seguro de taladro, escalera y andamio." },
  { k: "lesion", t: "Lesión o casi accidente", apoyo: "Conversar qué pasó y ajustar la regla de seguridad que falló." },
  { k: "dano", t: "Daño a muro, insertos o presas", apoyo: "Revisar torque y largo de tornillos para cada tipo de presa." },
  { k: "otro", t: "Otro", apoyo: "Conversar el caso y acordar una mejora concreta." },
];
export const tipoDe = (k: string) => TIPOS.find((x) => x.k === k) || TIPOS[TIPOS.length - 1];

export const GRAVEDADES: { k: Gravedad; t: string; peso: number }[] = [
  { k: "leve", t: "Leve", peso: 1 },
  { k: "media", t: "Media", peso: 2 },
  { k: "grave", t: "Grave", peso: 3 },
];

// Incidentes cada 100 boulders abiertos
export const tasa = (incidentes: number, boulders: number) => (boulders ? (incidentes / boulders) * 100 : 0);
