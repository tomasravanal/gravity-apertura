import Link from "next/link";
import { aperturaEnMuro } from "@/lib/publico";
import { colorDe } from "@/lib/estado";
import { fondoPresa, presaEn, textoPresa } from "@/lib/gimnasio";
import { signo } from "@/lib/plan";
import { Calificar } from "@/components/Calificar";

export const dynamic = "force-dynamic";

// Tercer paso: estrellas y dificultad, con botón Enviar
export default async function BoulderCli({ params }: { params: Promise<{ gym: string; n: string; b: string }> }) {
  const { gym: gid, n, b: bid } = await params;
  const { gym, ap, zonas } = await aperturaEnMuro(gid);
  const zona = zonas.find((z) => String(z.z.n) === n);
  const x = zona?.bs.find((y) => y.bid === bid);
  if (!gym || !zona || !x || !ap) {
    return (<><Link href={gym ? `/c/${gym.id}` : "/escalar"} className="cli-volver">‹ Zonas</Link><p className="aviso jefe">Este boulder ya no está en el muro. ¡Gracias por escalar!</p></>);
  }
  const { b } = x;
  const p = presaEn(gym.presas, b.presa);
  const c = colorDe(b.color);
  return (
    <>
      <Link href={`/c/${gym.id}/${n}`} className="cli-volver">‹ {zona.z.nombre}</Link>
      <div className="cli-head">
        <span className="cli-presa grande" style={{ background: fondoPresa(p) }} />
        <div>
          <b>{p ? textoPresa(p) : "Boulder"}</b>
          <div className="fila" style={{ marginTop: 4 }}>
            <span className="chipt" style={{ background: c?.hex, color: c?.ink }}>{b.color} {signo(b.nivel)}{c ? ` · ${b.nivel === "-" ? c.menos : b.nivel === "+" ? c.mas : c.v}` : ""}</span>
            <span className="mut small">{zona.z.nombre}{b.abridor ? ` · abrió ${b.abridor}` : ""}</span>
          </div>
        </div>
      </div>
      {b.foto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="foto" src={`/api/foto?id=${encodeURIComponent(ap.id)}&n=${n}&b=${bid}&v=${b.foto}`} alt="Foto del boulder" />
      )}
      <Calificar id={ap.id} n={n} b={bid} volver={`/c/${gym.id}/${n}`} />
      <p className="mut small" style={{ textAlign: "center" }}>Es anónimo y ayuda a los abridores a mejorar cada apertura.</p>
    </>
  );
}
