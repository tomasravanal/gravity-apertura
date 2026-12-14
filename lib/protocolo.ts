// Contenido del protocolo de apertura, adaptado a aperturas con el gimnasio cerrado
// y a un abridor responsable por zona. Edita aquí los textos: la app y las tarjetas
// imprimibles se actualizan solas.

export const GIMNASIO = "Gravity · Sala de boulder Mall Sport";

export const ZONAS: { n: number; nombre: string }[] = [
  { n: 1, nombre: "Zona 1" },
  { n: 2, nombre: "Zona 2" },
  { n: 3, nombre: "Zona 3" },
  { n: 4, nombre: "Zona 4" },
  { n: 5, nombre: "Zona 5" },
  { n: 6, nombre: "Zona 6" },
  { n: 7, nombre: "Zona 7" },
  { n: 8, nombre: "Zona 8" },
];

export const META_BOULDERS = 8;

export const REGLAS: [string, string][] = [
  ["Nadie debajo", "Con el gimnasio cerrado el riesgo son los otros abridores: nadie trabaja ni pasa bajo tu muro mientras instalas."],
  ["Nada se habilita sin revisión", "Cada boulder lo revisa otro abridor. La zona se abre al público solo con el OK del jefe de abridores."],
  ["Ante la duda, se detiene", "Si algo se ve mal, se para, se retira y se avisa al jefe de abridores."],
];

export type Item = { k: string; t: string };

export const PREPARAR: Item[] = [
  { k: "vecinos", t: "Coordinar con las zonas vecinas: nadie trabaja ni pasa debajo de tu muro." },
  { k: "desmontar", t: "Boulders anteriores desmontados. Presas bajadas fuera de las colchonetas." },
  { k: "muro", t: "Muro, volúmenes e insertos revisados a la vista." },
  { k: "tornillos", t: "Tornillo cortado, deformado, oxidado o suelto: se saca y ese punto queda fuera de uso hasta reemplazarlo." },
  { k: "colchonetas", t: "Colchonetas unidas, sin huecos y cubriendo toda la caída." },
  { k: "herramientas", t: "Herramientas en buen estado y adecuadas al trabajo." },
];

export const DURANTE: string[] = [
  "Presa sin grietas ni desgaste y compatible con la fijación.",
  "Tornillo, arandela y torque del fabricante. Sin sobreapretar ni usar tornillos desconocidos.",
  "Tornillo turbo: con sus 2 tornillos de refuerzo cuando la presa lo indique. No reemplazan al principal.",
  "Cada presa probada a mano: no gira ni se mueve.",
  "Colchonetas libres de herramientas, presas y tornillos.",
  "Si alguien se pone debajo mientras instalas, se detiene el trabajo.",
];

// Lo que marca quien abrió el boulder antes de pedir revisión
export const ABRIDOR_CHECKS: Item[] = [
  { k: "secuencia", t: "Secuencia probada o simulada completa" },
  { k: "caidas", t: "Caídas evaluadas desde los puntos más altos" },
  { k: "chapa", t: "Chapa del color puesta, firme y visible desde el inicio" },
];

// Lo que marca el revisor (otro abridor)
export const REVISION_CHECKS: Item[] = [
  { k: "fijacion", t: "Presas y volúmenes firmes, refuerzos turbo puestos, sin tornillos dañados" },
  { k: "altura", t: "Altura dentro del límite del color" },
  { k: "caidas", t: "Caída limpia: sin aristas, esquinas, huecos ni obstáculos" },
  { k: "dificultad", t: "Dificultad coherente con el color" },
  { k: "chapa", t: "Chapa firme, visible y sin riesgo de golpe" },
  { k: "entorno", t: "Sin colores que se confundan cerca ni cruces con otro boulder" },
];

export const CIERRE: Item[] = [
  { k: "presas", t: "Presas bajadas ordenadas por color y tipo, en un lugar estable." },
  { k: "herramientas", t: "Herramientas y tornillos recogidos. Tornillos dañados marcados." },
  { k: "colchonetas", t: "Colchonetas sin objetos y zona limpia." },
  { k: "informe", t: "Faltantes, daños o riesgos anotados en los reportes de la zona." },
];

export type Color = {
  c: string; hex: string; ink: string; v: string; nivel: string;
  max: number; jefeSobre?: number; perfil: string; evitar: string;
};

export const COLORES: Color[] = [
  { c: "Verde", hex: "#8BCB4C", ink: "#1d2a10", v: "VB–V0", nivel: "Muy fácil", max: 3,
    perfil: "Para quien empieza. Movimientos simples, como una escalera. Presas grandes y fáciles de ver.",
    evitar: "Técnica avanzada, fuerza máxima, dinámicos exigentes." },
  { c: "Amarillo", hex: "#EDE837", ink: "#2b2a05", v: "V0–V1", nivel: "Fácil", max: 3.5,
    perfil: "Técnica básica. Presas buenas y posiciones estables. Puede sumar presas intermedias o giros simples.",
    evitar: "Depender de fuerza elevada." },
  { c: "Azul", hex: "#375B9A", ink: "#ffffff", v: "V2–V3", nivel: "Mediano", max: 3.5,
    perfil: "Algunos meses de experiencia. Coordinación, equilibrio, cambios de ritmo y lectura.",
    evitar: "Depender de un único movimiento máximo." },
  { c: "Rojo", hex: "#DD4236", ink: "#ffffff", v: "V4–V5", nivel: "Difícil", max: 4,
    perfil: "Escaladores con experiencia. Dinámicos moderados y secuencias técnicas complejas.",
    evitar: "Dinámicos con trayectoria lateral peligrosa." },
  { c: "Morado", hex: "#8645A6", ink: "#ffffff", v: "V6–V7", nivel: "Muy difícil", max: 99, jefeSobre: 4,
    perfil: "Movimientos originales y creativos. Alta exigencia técnica, física y mental.",
    evitar: "Que la dificultad justifique una caída peligrosa." },
  { c: "Negro", hex: "#231F20", ink: "#ffffff", v: "V8–V9", nivel: "Extremadamente difícil", max: 99, jefeSobre: 4,
    perfil: "Estilo y dificultad según el objetivo de la apertura.",
    evitar: "Saltarse fijación, revisión o habilitación." },
  { c: "Rosado", hex: "#D84BAE", ink: "#ffffff", v: "V10+", nivel: "Mutante", max: 99, jefeSobre: 4,
    perfil: "Estilo y dificultad según el objetivo de la apertura.",
    evitar: "Saltarse fijación, revisión o habilitación." },
];

export const altLabel = (c: Color) => (c.jefeSobre ? `${c.jefeSobre} m*` : `${String(c.max).replace(".", ",")} m`);

export const ALTURA_NOTA =
  "Altura medida desde la colchoneta hasta el punto más alto que el escalador debe usar. *Sobre 4 m, solo con aprobación del jefe de abridores. Ningún color tiene altura ilimitada. Posiciones expuestas sobre 3 m: también con aprobación del jefe.";

export const CAIDAS: [string, string, string][] = [
  ["lateral", "Dinámicos laterales en altura", "Si la caída puede salir de la zona protegida."],
  ["volumen", "Saltos hacia volúmenes", "Cuando la caída queda descontrolada."],
  ["espalda", "Giros o posiciones invertidas", "Que dejen la espalda hacia una zona peligrosa."],
  ["arista", "Caer sobre aristas o huecos", "Esquinas, uniones de colchoneta, estructuras, volúmenes."],
  ["fuera", "Caída fuera de la colchoneta", "Ninguna secuencia puede obligar a caer fuera."],
  ["choque", "Choques", "Con otro boulder, con el muro o con otros escaladores."],
  ["expuesto", "Expuesto sobre 3 m", "Solo con aprobación del jefe de abridores."],
  ["tecnica", "Caídas que exigen técnica", "Que no sea razonable para el nivel del color."],
];

export const MODALIDADES: { n: string; items: string[] }[] = [
  { n: "Liga", items: ["Cada boulder dentro de su zona.", "No se cruzan las líneas de delimitación.", "Secuencia, presas y chapa fáciles de identificar.", "Si invade otra zona o puede chocar, se modifica o se reubica."] },
  { n: "Boulder Beats", items: ["Se pueden cruzar las líneas entre zonas.", "Separación suficiente entre secuencias, sin cruces peligrosos.", "Buena visibilidad para escaladores y supervisión.", "Dos boulders nunca comparten la misma zona de caída de forma peligrosa."] },
];

export const PARES: [string, string, string, string][] = [
  ["Naranjo oscuro", "#C2501A", "Rojo", "#DD4236"],
  ["Verde flúor", "#7CFF3A", "Verde oscuro", "#1F6B33"],
  ["Amarillo flúor", "#E8FF1F", "Amarillo", "#F2C82E"],
];

export const PARES_NOTA =
  "Si no hay contraste suficiente con la luz de la sala: cambiar la chapa, reubicar el boulder o usar una identificación extra aprobada por el jefe de abridores.";

export const CHAPA: string[] = [
  "Se pone apenas termina la apertura y antes de pedir revisión.",
  "Corresponde a la dificultad, se ve desde el inicio y está firme.",
  "No debe ser un obstáculo ni un riesgo de golpe.",
  "Si la dificultad cambia en la revisión, se cambia la chapa.",
];
