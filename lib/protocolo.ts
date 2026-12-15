// Contenido del protocolo de apertura, adaptado a aperturas con el gimnasio cerrado
// y a un abridor responsable por zona. Edita aquí los textos: la app y las tarjetas
// imprimibles se actualizan solas.

export const GIMNASIO = "Gravity · Sala de boulder Mall Sport";

// Zonas identificadas con letras en el gimnasio (A a H). Internamente se guardan como 1 a 8.
export const ZONAS: { n: number; l: string; nombre: string }[] = "ABCDEFGH".split("").map((l, i) => ({ n: i + 1, l, nombre: `Zona ${l}` }));
export const letra = (n: number | string) => ZONAS.find((z) => String(z.n) === String(n))?.l || String(n);

export type Modalidad = "Liga" | "Boulder Beats";

// Total de boulders por apertura según la modalidad
export const META: Record<Modalidad, number> = { Liga: 64, "Boulder Beats": 80 };

// Mezcla propuesta por color y nivel (− y +). El jefe la ajusta en cada apertura.
export const MEZCLA_BASE: Record<Modalidad, Record<string, [number, number]>> = {
  Liga: { Verde: [4, 4], Amarillo: [5, 5], Azul: [6, 6], Rojo: [6, 6], Morado: [5, 5], Negro: [4, 4], Rosado: [2, 2] },
  "Boulder Beats": { Verde: [5, 5], Amarillo: [6, 6], Azul: [7, 7], Rojo: [8, 8], Morado: [6, 6], Negro: [5, 5], Rosado: [3, 3] },
};

export const NIVELES_NOTA =
  "Cada color tiene dos niveles: − es la parte fácil del rango y + la difícil. Así no todos los boulders de un color quedan iguales.";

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
  c: string; hex: string; ink: string; v: string; nivel: string; menos: string; mas: string;
  max: number; jefeSobre?: number; perfil: string; evitar: string;
};

export const COLORES: Color[] = [
  { c: "Verde", menos: "VB", mas: "V0", hex: "#8BCB4C", ink: "#1d2a10", v: "VB–V0", nivel: "Muy fácil", max: 3,
    perfil: "Para quien empieza. Movimientos simples, como una escalera. Presas grandes y fáciles de ver.",
    evitar: "Técnica avanzada, fuerza máxima, dinámicos exigentes." },
  { c: "Amarillo", menos: "V0", mas: "V1", hex: "#EDE837", ink: "#2b2a05", v: "V0–V1", nivel: "Fácil", max: 3.5,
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
  "Se pone apenas termina la apertura y antes de pedir revisión.",
  "Corresponde a la dificultad, se ve desde el inicio y está firme.",
  "No debe ser un obstáculo ni un riesgo de golpe.",
  "Si la dificultad cambia en la revisión, se cambia la chapa.",
];

// Colores de presas: con la zona, permiten a los clientes encontrar cada boulder sin QR por boulder
export type Presa = { c: string; pl: string; hex: string; ink: string };
export const PRESAS: Presa[] = [
  { c: "Blanco", pl: "blancas", hex: "#F5F4F0", ink: "#2a272b" },
  { c: "Negro", pl: "negras", hex: "#1F1D20", ink: "#ffffff" },
  { c: "Gris", pl: "grises", hex: "#8C8B8E", ink: "#ffffff" },
  { c: "Amarillo", pl: "amarillas", hex: "#F5D21C", ink: "#2b2a05" },
  { c: "Naranja", pl: "naranjas", hex: "#F28A22", ink: "#2b1600" },
  { c: "Rojo", pl: "rojas", hex: "#D8352B", ink: "#ffffff" },
  { c: "Rosado", pl: "rosadas", hex: "#EE6FB1", ink: "#2b0a1c" },
  { c: "Morado", pl: "moradas", hex: "#8646B2", ink: "#ffffff" },
  { c: "Azul", pl: "azules", hex: "#2D5DB5", ink: "#ffffff" },
  { c: "Celeste", pl: "celestes", hex: "#5CBDE8", ink: "#05222e" },
  { c: "Verde", pl: "verdes", hex: "#36A24A", ink: "#ffffff" },
  { c: "Lima", pl: "color lima", hex: "#B6D633", ink: "#1d2605" },
  { c: "Café", pl: "café", hex: "#87563A", ink: "#ffffff" },
  { c: "Madera", pl: "de madera", hex: "#C9A36B", ink: "#2a1c08" },
];
export const presaDe = (c?: string) => PRESAS.find((x) => x.c === c);
// "Presas rojas", "Presas de madera"
export const nombrePresas = (c?: string) => { const p = presaDe(c); return p ? `Presas ${p.pl}` : ""; };
