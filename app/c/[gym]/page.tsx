import Link from "next/link";
import { notFound } from "next/navigation";
import { aperturaEnMuro } from "@/lib/publico";
import { claro, presaEn } from "@/lib/gimnasio";

export const dynamic = "force-dynamic";

// Entrada pública desde el QR del gimnasio: primero la zona
export default async function Inicio({ params }: { params: Promise<{ gym: string }> }) {
  const { gym: gid } = await params;
  const { gym, ap, zonas } = await aperturaEnMuro(gid);
  if (!gym) notFound();
  const hay = zonas.some((x) => x.bs.length);
  return (
    <>
      <p className="cli-gym">{gym.nombre}</p>
      <h1>Califica los <b>boulders</b></h1>
      <p className="cli-lead">¿En qué zona estás?</p>
      {!hay && <p className="aviso jefe">Todavía no hay boulders cargados en esta apertura. ¡Vuelve pronto!</p>}
      <div className="cli-zonas">
        {zonas.map(({ z, bs }) => {
          const colores = Array.from(new Set(bs.map((x) => x.b.presa).filter(Boolean))) as string[];
          return bs.length ? (
            <Link key={z.n} href={`/c/${gym.id}/${z.n}`} className="cli-zona">
              <b>{z.l}</b>
              <span>{z.nombre}</span>
              <small>{bs.length} boulder{bs.length === 1 ? "" : "s"}</small>
              <div className="cli-pts">{colores.slice(0, 8).map((c) => { const p = presaEn(gym.presas, c); return <i key={c} style={{ background: p?.hex, boxShadow: p && claro(p.hex) ? "inset 0 0 0 1.5px #0004" : undefined }} />; })}</div>
            </Link>
          ) : (
            <div key={z.n} className="cli-zona off"><b>{z.l}</b><span>{z.nombre}</span><small>Sin boulders</small></div>
          );
        })}
      </div>
      <Link href={`/ranking?g=${gym.id}${ap ? `&id=${encodeURIComponent(ap.id)}` : ""}`} className="btn grande cli-rank">★ Ver los boulders favoritos</Link>
    </>
  );
}
