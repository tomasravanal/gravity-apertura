import Link from "next/link";
import { notFound } from "next/navigation";
import { aperturaEnMuro } from "@/lib/publico";
import { colorDe } from "@/lib/estado";
import { fondoPresa, presaEn, textoPresa } from "@/lib/gimnasio";
import { signo } from "@/lib/plan";
import { YaCalificado } from "@/components/YaCalificado";

export const dynamic = "force-dynamic";

// Segundo paso: el boulder, que se reconoce por el color de sus presas
export default async function ZonaCli({ params }: { params: Promise<{ gym: string; n: string }> }) {
  const { gym: gid, n } = await params;
  const { gym, ap, zonas } = await aperturaEnMuro(gid);
  const zona = zonas.find((x) => String(x.z.n) === n);
  if (!gym || !zona) notFound();
  return (
    <>
      <Link href={`/c/${gym.id}`} className="cli-volver">‹ Zonas</Link>
      <h1><b>{zona.z.nombre}</b></h1>
      <p className="cli-lead">¿De qué color son las presas?</p>
      {!zona.bs.length && <p className="aviso jefe">Esta zona todavía no tiene boulders cargados.</p>}
      <div className="cli-bs">
        {zona.bs.map(({ bid, b }) => {
          const p = presaEn(gym.presas, b.presa);
          const c = colorDe(b.color);
          return (
            <Link key={bid} href={`/c/${gym.id}/${n}/${bid}`} className="cli-b">
              <span className="cli-presa" style={{ background: fondoPresa(p) }}>{!p && "?"}</span>
              <span className="cli-txt">
                <b>{p ? textoPresa(p) : "Presas sin indicar"}</b>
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
