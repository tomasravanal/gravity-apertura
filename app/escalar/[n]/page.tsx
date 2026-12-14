import Link from "next/link";
import { notFound } from "next/navigation";
import { aperturaEnMuro } from "@/lib/publico";
import { colorDe } from "@/lib/estado";
import { nombrePresas, presaDe, ZONAS } from "@/lib/protocolo";
import { signo } from "@/lib/plan";
import { YaCalificado } from "@/components/YaCalificado";

export const dynamic = "force-dynamic";

// Segundo paso: el boulder, que se reconoce por el color de sus presas
export default async function ZonaCli({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const zinfo = ZONAS.find((z) => String(z.n) === n);
  if (!zinfo) notFound();
  const { ap, zonas } = await aperturaEnMuro();
  const bs = zonas.find((x) => String(x.z.n) === n)?.bs || [];
  return (
    <>
      <Link href="/escalar" className="cli-volver">‹ Zonas</Link>
      <h1><b>{zinfo.nombre}</b></h1>
      <p className="cli-lead">¿De qué color son las presas?</p>
      {!bs.length && <p className="aviso jefe">Esta zona todavía no tiene boulders cargados.</p>}
      <div className="cli-bs">
        {bs.map(({ bid, b }) => {
          const p = presaDe(b.presa);
          const c = colorDe(b.color);
          return (
            <Link key={bid} href={`/escalar/${n}/${bid}`} className="cli-b">
              <span className="cli-presa" style={{ background: p?.hex || "var(--line)" }}>{!p && "?"}</span>
              <span className="cli-txt">
                <b>{p ? nombrePresas(b.presa) : "Presas sin indicar"}</b>
                <span className="chipt" style={{ background: c?.hex, color: c?.ink }}>{b.color} {signo(b.nivel)}{c ? ` · ${b.nivel === "-" ? c.menos : b.nivel === "+" ? c.mas : c.v}` : ""}</span>
                {b.abridor && <small>Abrió {b.abridor}</small>}
              </span>
              <YaCalificado id={ap!.id} n={n} b={bid} />
            </Link>
          );
        })}
      </div>
    </>
  );
}
