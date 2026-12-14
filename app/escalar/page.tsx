import Link from "next/link";
import { aperturaEnMuro } from "@/lib/publico";
import { presaDe } from "@/lib/protocolo";

export const dynamic = "force-dynamic";

// Entrada pública desde el QR del gimnasio: primero la zona
export default async function Escalar() {
  const { ap, zonas } = await aperturaEnMuro();
  const hay = zonas.some((x) => x.bs.length);
  return (
    <>
      <h1>Califica los <b>boulders</b></h1>
      <p className="cli-lead">¿En qué zona estás?</p>
      {!hay && <p className="aviso jefe">Todavía no hay boulders cargados en esta apertura. ¡Vuelve pronto!</p>}
      <div className="cli-zonas">
        {zonas.map(({ z, bs }) => {
          const colores = Array.from(new Set(bs.map((x) => x.b.presa).filter(Boolean)));
          return bs.length ? (
            <Link key={z.n} href={`/escalar/${z.n}`} className="cli-zona">
              <b>{z.n}</b>
              <span>{z.nombre}</span>
              <small>{bs.length} boulder{bs.length === 1 ? "" : "s"}</small>
              <div className="cli-pts">{colores.slice(0, 8).map((c) => <i key={c} style={{ background: presaDe(c)?.hex }} />)}</div>
            </Link>
          ) : (
            <div key={z.n} className="cli-zona off"><b>{z.n}</b><span>{z.nombre}</span><small>Sin boulders</small></div>
          );
        })}
      </div>
      <Link href={`/ranking${ap ? `?id=${encodeURIComponent(ap.id)}` : ""}`} className="btn grande cli-rank">★ Ver los boulders favoritos</Link>
    </>
  );
}
