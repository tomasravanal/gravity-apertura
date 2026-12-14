// Pictogramas de caídas: muro a la izquierda, colchoneta abajo, trayectoria en rojo.
const R = "#DD4236";
const G = "currentColor";
const mat = (x1: number, x2: number) => `<rect x="${x1}" y="54" width="${x2 - x1}" height="6" rx="2" fill="${G}" opacity=".35"/>`;
const wall = `<rect x="2" y="2" width="5" height="58" fill="${G}" opacity=".25"/>`;
const p = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="5" fill="${G}"/>`;
const fall = (d: string) => `<path d="${d}" fill="none" stroke="${R}" stroke-width="2.6" stroke-dasharray="4 3" stroke-linecap="round"/>`;
const x = (cx: number, cy: number) => `<path d="M${cx - 5} ${cy - 5}l10 10M${cx + 5} ${cy - 5}l-10 10" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`;

const M: Record<string, string> = {
  lateral: wall + mat(8, 40) + p(16, 12) + fall("M20 14 Q48 10 56 50") + x(56, 56),
  volumen: wall + mat(8, 60) + `<path d="M7 18 L26 26 L7 36Z" fill="${G}" opacity=".55"/>` + p(40, 40) + fall("M38 34 Q34 18 24 22"),
  espalda: wall + mat(8, 60) + p(30, 18) + `<path d="M20 30 a12 12 0 1 0 6 -20" fill="none" stroke="${R}" stroke-width="2.6" stroke-linecap="round"/><path d="M26 6 l1 6 -6 0" fill="none" stroke="${R}" stroke-width="2.6"/>`,
  arista: wall + `<rect x="8" y="54" width="20" height="6" rx="2" fill="${G}" opacity=".35"/><rect x="36" y="54" width="24" height="6" rx="2" fill="${G}" opacity=".35"/>` + p(24, 12) + fall("M26 18 L32 50") + x(32, 56),
  fuera: wall + mat(8, 34) + p(22, 12) + fall("M24 18 Q40 28 50 50") + x(50, 56),
  choque: wall + mat(8, 60) + p(18, 24) + p(50, 24) + `<path d="M24 24h7M44 24h-7" stroke="${R}" stroke-width="2.6" stroke-linecap="round"/><path d="M34 15v18M28 18l12 12M40 18l-12 12" stroke="${R}" stroke-width="2" stroke-linecap="round"/>`,
  expuesto: wall + mat(8, 60) + `<path d="M8 26H60" stroke="${G}" stroke-width="1.5" stroke-dasharray="3 3" opacity=".7"/><text x="58" y="36" font-size="10" text-anchor="end" fill="${G}" font-family="sans-serif">3 m</text>` + p(20, 12) + `<path d="M28 8v10M28 21v2" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`,
  tecnica: wall + mat(8, 60) + p(24, 14) + fall("M24 22 L24 48") + `<text x="46" y="38" font-size="22" font-weight="700" text-anchor="middle" fill="${R}" font-family="sans-serif">?</text>`,
};

export function Icono({ k, size = 56 }: { k: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: M[k] || "" }} />
  );
}
