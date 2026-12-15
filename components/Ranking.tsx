import { COLORES } from "@/lib/protocolo";
import { ZONAS_BASE, fondoPresa, presaEn, textoPresa, type PresaDef, type ZonaDef } from "@/lib/gimnasio";
import { MIN_ESTRELLAS, codigo, estrellasDe, fmtEstrellas, ordenBoulders } from "@/lib/estado";
import type { Zona } from "@/lib/types";

export type Fila = { key: string; cod: string; color: string; nivel: string; linea: string; presa: string; presaHex: string; zona: string; abridor: string; prom: number; n: number; foto: string };

// Arma el ranking: promedio de estrellas, con un mínimo de votos para que sea justo
export function armarRanking(id: string, zonas: Record<number | string, Zona | null | undefined>, votos: Record<string, number>, zdef: ZonaDef[] = ZONAS_BASE, presas?: PresaDef[]): Fila[] {
  const out: Fila[] = [];
  for (const z of zdef) {
    const zona = zonas[z.n];
    if (!zona) continue;
    for (const [bid, b] of ordenBoulders(zona)) {
      const e = estrellasDe(votos, z.n, bid);
      if (e.n < MIN_ESTRELLAS) continue;
      out.push({
        key: `${z.n}-${bid}`, cod: codigo(z.l, b.n), color: b.color, nivel: b.nivel, linea: b.linea, presa: textoPresa(presaEn(presas, b.presa)), presaHex: presaEn(presas, b.presa) ? fondoPresa(presaEn(presas, b.presa)) : "", zona: z.nombre, abridor: b.abridor, prom: e.prom, n: e.n,
        foto: b.foto ? `/api/foto?id=${encodeURIComponent(id)}&n=${z.n}&b=${bid}&v=${b.foto}` : "",
      });
    }
  }
  return out.sort((a, b) => b.prom - a.prom || b.n - a.n);
}

export const pintaEstrellas = (x: number) => "★".repeat(Math.round(x)) + "☆".repeat(5 - Math.round(x));

export function ListaRanking({ filas, max = 10, conAbridor = true }: { filas: Fila[]; max?: number; conAbridor?: boolean }) {
  return (
    <div className="rank">
      {filas.slice(0, max).map((f, i) => {
        const c = COLORES.find((x) => x.c === f.color);
        return (
          <div className={`rk${i < 3 ? ` top${i + 1}` : ""}`} key={f.key}>
            <span className="pos" aria-label={`Puesto ${i + 1}`}>{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
            {f.foto
              // eslint-disable-next-line @next/next/no-img-element
              ? <img className="mini" src={f.foto} alt="" loading="lazy" />
              : <span className="sw2 rk-presa" style={{ background: f.presaHex || c?.hex || "var(--line)" }} />}
            <div>
              <b>{f.presa ? `${f.zona} · ${f.presa.toLowerCase()}` : f.cod}</b>{" "}
              {c && <span className="chipt" style={{ background: c.hex, color: c.ink }}>{c.c} {f.nivel === "+" ? "+" : f.nivel === "-" ? "−" : ""}</span>}
              <div className="small mut">{[f.linea, conAbridor && f.abridor ? `abrió ${f.abridor}` : ""].filter(Boolean).join(" · ")}</div>
            </div>
            <div className="nota"><b>{fmtEstrellas(f.prom)}</b><span className="stars small">{pintaEstrellas(f.prom)}</span><div className="small mut">{f.n} votos</div></div>
          </div>
        );
      })}
    </div>
  );
}
