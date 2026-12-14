import Link from "next/link";
import { aperturaEnMuro } from "@/lib/publico";
import { colorDe } from "@/lib/estado";
import { nombrePresas, presaDe, ZONAS } from "@/lib/protocolo";
import { signo } from "@/lib/plan";
import { Calificar } from "@/components/Calificar";

export const dynamic = "force-dynamic";

// Tercer paso: estrellas y dificultad, con botón Enviar
export default async function BoulderCli({ params }: { params: Promise<{ n: string; b: string }> }) {
  const { n, b: bid } = await params;
  const zinfo = ZONAS.find((z) => String(z.n) === n);
  const { ap, zonas } = await aperturaEnMuro();
  const x = zonas.find((z) => String(z.z.n) === n)?.bs.find((y) => y.bid === bid);
  if (!zinfo || !x || !ap) {
    return (<><Link href="/escalar" className="cli-volver">‹ Zonas</Link><p className="aviso jefe">Este boulder ya no está en el muro. ¡Gracias por escalar en Gravity!</p></>);
  }
  const { b } = x;
  const p = presaDe(b.presa);
  const c = colorDe(b.color);
  return (
    <>
      <Link href={`/escalar/${n}`} className="cli-volver">‹ {zinfo.nombre}</Link>
      <div className="cli-head">
        <span className="cli-presa grande" style={{ background: p?.hex || "var(--line)" }} />
        <div>
          <b>{p ? nombrePresas(b.presa) : "Boulder"}</b>
          <div className="fila" style={{ marginTop: 4 }}>
            <span className="chipt" style={{ background: c?.hex, color: c?.ink }}>{b.color} {signo(b.nivel)}{c ? ` · ${b.nivel === "-" ? c.menos : b.nivel === "+" ? c.mas : c.v}` : ""}</span>
            <span className="mut small">{zinfo.nombre}{b.abridor ? ` · abrió ${b.abridor}` : ""}</span>
          </div>
        </div>
      </div>
      {b.foto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="foto" src={`/api/foto?id=${encodeURIComponent(ap.id)}&n=${n}&b=${bid}&v=${b.foto}`} alt="Foto del boulder" />
      )}
      <Calificar id={ap.id} n={n} b={bid} volver={`/escalar/${n}`} />
      <p className="mut small" style={{ textAlign: "center" }}>Es anónimo y ayuda a los abridores a mejorar cada apertura.</p>
    </>
  );
}
