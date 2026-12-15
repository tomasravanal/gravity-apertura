// Gimnasios: cada uno con su nombre, sus zonas y sus colores de presas.
// Archivo compartido por servidor y navegador (sin acceso a la base).
import { GIMNASIO } from "./protocolo";

export type ZonaDef = { n: number; l: string; nombre: string }; // n: número interno, l: código corto (A, B…)
// nombre: texto que ve el cliente ("Presas {nombre}"); hex2: segundo color opcional para presas bicolor
export type PresaDef = { id: string; nombre: string; hex: string; hex2?: string };
// Modalidad de apertura: nombre, cuántos boulders en total y una regla corta opcional
export type ModalidadDef = { nombre: string; boulders: number; regla?: string };
export type Gimnasio = { id: string; nombre: string; zonas: ZonaDef[]; presas: PresaDef[]; modalidades?: ModalidadDef[]; createdAt?: string };

export const GYM_DEFECTO = "gravity";
export const MAX_ZONAS = 20;

export const ZONAS_BASE: ZonaDef[] = "ABCDEFGH".split("").map((l, i) => ({ n: i + 1, l, nombre: `Zona ${l}` }));
// El id es lo que queda guardado en cada boulder; el nombre se puede corregir sin perder datos
export const PRESAS_BASE: PresaDef[] = [
  { id: "Blanco", nombre: "blancas", hex: "#F5F4F0" },
  { id: "Negro", nombre: "negras", hex: "#1F1D20" },
  { id: "Gris", nombre: "grises", hex: "#8C8B8E" },
  { id: "Amarillo", nombre: "amarillas", hex: "#F5D21C" },
  { id: "Naranja", nombre: "naranjas", hex: "#F28A22" },
  { id: "Rojo", nombre: "rojas", hex: "#D8352B" },
  { id: "Rosado", nombre: "rosadas", hex: "#EE6FB1" },
  { id: "Morado", nombre: "moradas", hex: "#8646B2" },
  { id: "Azul", nombre: "azules", hex: "#2D5DB5" },
  { id: "Celeste", nombre: "celestes", hex: "#5CBDE8" },
  { id: "Verde", nombre: "verdes", hex: "#36A24A" },
  { id: "Lima", nombre: "color lima", hex: "#B6D633" },
  { id: "Café", nombre: "café", hex: "#87563A" },
  { id: "Madera", nombre: "de madera", hex: "#C9A36B" },
];
export const MODALIDADES_BASE: ModalidadDef[] = [
  { nombre: "Liga", boulders: 64, regla: "Cada boulder dentro de su zona" },
  { nombre: "Boulder Beats", boulders: 80, regla: "Se pueden cruzar líneas entre zonas" },
];
export const GYM_BASE: Gimnasio = { id: GYM_DEFECTO, nombre: GIMNASIO, zonas: ZONAS_BASE, presas: PRESAS_BASE, modalidades: MODALIDADES_BASE };
export const modalidadesDe = (g?: { modalidades?: ModalidadDef[] } | null) => (g?.modalidades?.length ? g.modalidades : MODALIDADES_BASE);
// Meta y regla de la modalidad de una apertura (aperturas antiguas: Liga 64 / Boulder Beats 80)
export const metaDe = (ap?: { modalidad?: string; meta?: number } | null) =>
  ap?.meta || MODALIDADES_BASE.find((m) => m.nombre === ap?.modalidad)?.boulders || 64;
export const reglaDe = (ap?: { modalidad?: string; modalidadRegla?: string; meta?: number } | null) =>
  ap?.modalidadRegla ?? (ap?.meta ? "" : MODALIDADES_BASE.find((m) => m.nombre === (ap?.modalidad || "Liga"))?.regla || "");

// Texto legible sobre un color: negro o blanco según el brillo del fondo
export function tinta(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#2a272b";
  const v = parseInt(m[1], 16);
  const lin = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((v >> 16) & 255) + 0.7152 * lin((v >> 8) & 255) + 0.0722 * lin(v & 255);
  return L > 0.4 ? "#1f1d20" : "#ffffff";
}
// Bordes visibles para colores muy claros (blanco) sobre tarjetas blancas
export const claro = (hex: string) => tinta(hex) !== "#ffffff";

// Muestra de color sin texto (puntos, círculos): bicolor en diagonal
export function fondoPresa(p?: { hex: string; hex2?: string } | null) {
  if (!p) return "var(--line)";
  return p.hex2 ? `linear-gradient(135deg, ${p.hex} 50%, ${p.hex2} 50%)` : p.hex;
}
// Chip con texto: fondo del color principal (texto siempre legible) y un anillo interior del segundo color
export function estiloPresa(p?: { hex: string; hex2?: string } | null, anillo = 4) {
  if (!p) return {};
  const sombras: string[] = [];
  if (p.hex2) sombras.push(`inset 0 0 0 ${anillo}px ${p.hex2}`);
  if (claro(p.hex) || (p.hex2 && claro(p.hex2))) sombras.push(`inset 0 0 0 ${p.hex2 ? anillo + 1.5 : 1.5}px #0003`);
  return { background: p.hex, color: tinta(p.hex), boxShadow: sombras.join(", ") || undefined };
}
// Sombra de borde para muestras sin texto
export const bordePresa = (p?: { hex: string; hex2?: string } | null) =>
  p && (claro(p.hex) || (p.hex2 && claro(p.hex2))) ? "inset 0 0 0 1.5px #0004" : undefined;

export const presaEn = (presas: PresaDef[] | undefined, id?: string) =>
  (presas?.length ? presas : PRESAS_BASE).find((p) => p.id === id) || PRESAS_BASE.find((p) => p.id === id);
export const textoPresa = (p?: PresaDef) => (p ? `Presas ${p.nombre}` : "");

// Zonas de una apertura: las que tenía su gimnasio al crearla (aperturas antiguas: A a H)
export const zonasDe = (ap?: { zonasDef?: ZonaDef[] } | null) => (ap?.zonasDef?.length ? ap.zonasDef : ZONAS_BASE);
export const zonaN = (zonas: ZonaDef[], n: number | string) => zonas.find((z) => String(z.n) === String(n));
export const gymDe = (ap?: { gym?: string } | null) => ap?.gym || GYM_DEFECTO;

export const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "gimnasio";

// Guarda en este dispositivo el gimnasio elegido y recarga (solo navegador)
export function elegirGym(id: string) {
  document.cookie = `ga_gym=${encodeURIComponent(id)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
