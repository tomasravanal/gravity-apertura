import type { Metadata } from "next";
import { K, get, hgetall, mget } from "@/lib/store";
import { gymDe, zonasDe } from "@/lib/gimnasio";
import { gymPorId, listarGyms } from "@/lib/gimnasios";
import { MIN_ESTRELLAS } from "@/lib/estado";
import { ListaRanking, armarRanking } from "@/components/Ranking";
import type { Apertura, Zona } from "@/lib/types";
import { COLORES } from "@/lib/protocolo";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ranking de boulders · Gravity" };

// Ranking público de la apertura más reciente (o de ?id=)
export default async function Ranking({ searchParams }: { searchParams: Promise<{ id?: string; g?: string }> }) {
  const { id: pid, g } = await searchParams;
  const [todas, gyms] = await Promise.all([get<Apertura[]>(K.aperturas), listarGyms()]);
  const elegida = (todas || []).find((a) => a.id === pid);
  const gym = gymPorId(gyms, elegida ? gymDe(elegida) : g);
  const lista = (todas || []).filter((a) => gymDe(a) === gym.id);
  const ap = elegida || lista[0];
  let filas: ReturnType<typeof armarRanking> = [];
  if (ap) {
    const zdef = zonasDe(ap);
    const [zs, votos] = await Promise.all([mget(zdef.map((z) => K.zona(ap.id, z.n))), hgetall(K.votos(ap.id))]);
    filas = armarRanking(ap.id, Object.fromEntries(zdef.map((z, i) => [z.n, zs[i] as Zona | null])), votos, zdef, gym.presas);
  }
  const fecha = ap ? new Date(ap.fecha + "T12:00:00").toLocaleDateString("es-CL", { day: "numeric", month: "long" }) : "";
  return (
    <main className="cli">
      <header className="cli-top">
        <a href={`/c/${gym.id}`} aria-label="Gravity"><Logo size={19} /></a>
        <span className="cli-gymtag">{gym.nombre}</span>
      </header>
      <div className="franja" aria-hidden>{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
      <div className="cli-in" style={{ maxWidth: 760 }}>
        <h1 style={{ marginTop: 8 }}>Los mejores boulders</h1>
        <p className="cli-lead" style={{ margin: "6px 0 0" }}>
          {ap ? `Apertura del ${fecha}. ` : ""}Según las estrellas que dejan los escaladores desde el QR del gimnasio. Entra al ranking con {MIN_ESTRELLAS} votos o más.
        </p>
        <a href={`/c/${gym.id}`} className="btn pri grande" style={{ marginTop: 16, width: "100%", minHeight: 52, borderRadius: 99 }}>★ Calificar un boulder</a>
        {filas.length ? <ListaRanking filas={filas} max={20} /> : <p className="sec">Todavía no hay boulders con {MIN_ESTRELLAS} votos. ¡Escanea el QR del gimnasio y califica tus favoritos!</p>}
      </div>
      <p className="cli-pie">Es anónimo y ayuda a los abridores a mejorar.</p>
    </main>
  );
}
