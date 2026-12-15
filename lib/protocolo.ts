// Contenido del protocolo de apertura, adaptado a aperturas con el gimnasio cerrado
// y a un abridor responsable por zona. Edita aquí los textos: la app y las tarjetas
// imprimibles se actualizan solas.

export const GIMNASIO = "Gravity · Sala de boulder Mall Sport";


export type Modalidad = string; // nombre de la modalidad (cada gimnasio define las suyas)

// Total de boulders por apertura según la modalidad
export const META: Record<string, number> = { Liga: 64, "Boulder Beats": 80 };

// Mezcla propuesta por color y nivel (− y +). El jefe la ajusta en cada apertura.
export const MEZCLA_BASE: Record<string, Record<string, [number, number]>> = {
  Liga: { Verde: [4, 4], Amarillo: [5, 5], Azul: [6, 6], Rojo: [6, 6], Morado: [5, 5], Negro: [4, 4], Rosado: [2, 2] },
  "Boulder Beats": { Verde: [5, 5], Amarillo: [6, 6], Azul: [7, 7], Rojo: [8, 8], Morado: [6, 6], Negro: [5, 5], Rosado: [3, 3] },
};

export const NIVELES_NOTA =
  "Cada color tiene dos niveles: − es la parte fácil del rango y + la difícil. Así no todos los boulders de un color quedan iguales.";

export const REGLAS: [string, string][] = [
  ["Nadie debajo", "Con el gimnasio cerrado el riesgo son los otros abridores: nadie trabaja ni pasa bajo tu muro mientras instalas."],
  ["Nada se habilita sin revisión", "El jefe de abridores revisa la zona y cada boulder. La zona se abre al público solo con su aprobación."],
  ["Ante la duda, se detiene", "Si algo se ve mal, se para, se retira y se avisa al jefe de abridores."],
];

export type Item = { k: string; t: string };

// ── Información de apoyo para abridores (se muestra en la Guía, no son checks) ──
export const PREPARAR: Item[] = [
  { k: "vecinos", t: "Coordina con las zonas vecinas: nadie trabaja ni pasa debajo de tu muro." },
  { k: "desmontar", t: "Desmonta los boulders anteriores y baja las presas fuera de las colchonetas." },
  { k: "muro", t: "Revisa a la vista el muro, los volúmenes y los insertos." },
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

// Antes de dar por terminado un boulder
export const AL_TERMINAR_BOULDER: string[] = [
  "Prueba o simula la secuencia completa.",
  "Evalúa las caídas desde los puntos más altos y exigentes.",
  "Pon la chapa del color: firme y visible desde el inicio.",
  "Ingresa el boulder en la app: color de chapa, nivel − o + y color de presas.",
];

// Antes de avisar que la zona está lista para el chequeo
export const CIERRE: Item[] = [
  { k: "presas", t: "Presas que sobraron ordenadas por color y tipo, en un lugar estable." },
  { k: "herramientas", t: "Herramientas y tornillos recogidos. Tornillos dañados marcados." },
  { k: "colchonetas", t: "Colchonetas sin objetos y zona limpia." },
  { k: "informe", t: "Faltantes, daños o riesgos avisados al jefe o registrados en Incidentes." },
];

// ── Chequeo de zona: lo marca el jefe de abridores o un administrador ──
// De la zona, cuando los abridores terminaron
export const ZONA_CHECKS: Item[] = [
  { k: "limpia", t: "Zona limpia: sin presas, tornillos ni herramientas en el piso ni en las colchonetas" },
  { k: "colchonetas", t: "Colchonetas unidas, sin huecos y cubriendo toda la caída" },
  { k: "muro", t: "Muro, volúmenes e insertos sin daños; tornillos dañados retirados y marcados" },
  { k: "presas", t: "Presas sobrantes ordenadas y fuera de la zona" },
  { k: "reparto", t: "Cantidad y colores de boulders según el reparto de la zona" },
  { k: "vecinos", t: "Sin cruces peligrosos ni caídas compartidas con zonas vecinas" },
];

// De cada boulder
export const REVISION_CHECKS: Item[] = [
  { k: "fijacion", t: "Presas y volúmenes firmes, refuerzos turbo puestos, sin tornillos dañados" },
  { k: "altura", t: "Altura dentro del límite del color" },
  { k: "caidas", t: "Caída limpia: sin aristas, esquinas, huecos ni obstáculos" },
  { k: "dificultad", t: "Dificultad coherente con el color" },
  { k: "chapa", t: "Chapa firme, visible y sin riesgo de golpe" },
  { k: "entorno", t: "Sin colores que se confundan cerca ni cruces con otro boulder" },
];
// Encabezados cortos para la tabla de chequeo
export const REVISION_CORTO: Record<string, string> = {
  fijacion: "Presas firmes", altura: "Altura ok", caidas: "Caída limpia", dificultad: "Dificultad del color", chapa: "Chapa visible", entorno: "Sin confusión",
};

export type Color = {
  c: string; hex: string; ink: string; v: string; nivel: string; menos: string; mas: string;
  max: number; jefeSobre?: number; perfil: string; evitar: string;
};

export const COLORES: Color[] = [
  { c: "Verde", menos: "VB", mas: "V0", hex: "#8BCB4C", ink: "#1d2a10", v: "VB–V0", nivel: "Muy fácil", max: 3,
    perfil: "Para quien empieza. Movimientos simples, como una escalera. Presas grandes y fáciles de ver.",
    evitar: "Técnica avanzada, fuerza máxima, dinámicos exigentes." },
  { c: "Amarillo", menos: "V0", mas: "V1", hex: "#EDE837", ink: "#2b2a05", v: "V0–V1", nivel: "Fácil", max: 3,
    perfil: "Técnica básica. Presas buenas y posiciones estables. Puede sumar presas intermedias o giros simples.",
    evitar: "Depender de fuerza elevada." },
  { c: "Azul", menos: "V2", mas: "V3", hex: "#375B9A", ink: "#ffffff", v: "V2–V3", nivel: "Mediano", max: 3.5,
    perfil: "Algunos meses de experiencia. Coordinación, equilibrio, cambios de ritmo y lectura.",
    evitar: "Depender de un único movimiento máximo." },
  { c: "Rojo", menos: "V4", mas: "V5", hex: "#DD4236", ink: "#ffffff", v: "V4–V5", nivel: "Difícil", max: 3.5,
    perfil: "Escaladores con experiencia. Dinámicos moderados y secuencias técnicas complejas.",
    evitar: "Dinámicos con trayectoria lateral peligrosa." },
  { c: "Morado", menos: "V6", mas: "V7", hex: "#8645A6", ink: "#ffffff", v: "V6–V7", nivel: "Muy difícil", max: 99, jefeSobre: 4,
    perfil: "Movimientos originales y creativos. Alta exigencia técnica, física y mental.",
    evitar: "Que la dificultad justifique una caída peligrosa." },
  { c: "Negro", menos: "V8", mas: "V9", hex: "#231F20", ink: "#ffffff", v: "V8–V9", nivel: "Extremadamente difícil", max: 99, jefeSobre: 4,
    perfil: "Estilo y dificultad según el objetivo de la apertura.",
    evitar: "Saltarse fijación, revisión o habilitación." },
  { c: "Rosado", menos: "V10", mas: "V11+", hex: "#D84BAE", ink: "#ffffff", v: "V10+", nivel: "Mutante", max: 99, jefeSobre: 4,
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
  "Se pone apenas termina la apertura, antes del chequeo de zona.",
  "Corresponde a la dificultad, se ve desde el inicio y está firme.",
  "No debe ser un obstáculo ni un riesgo de golpe.",
  "Si la dificultad cambia en el chequeo, se cambia la chapa y se corrige en la app.",
];

