import type { Metadata } from "next";
import { K, get, hgetall, mget } from "@/lib/store";
import { gymDe, zonasDe } from "@/lib/gimnasio";
import { gymPorId, listarGyms } from "@/lib/gimnasios";
import { MIN_ESTRELLAS } from "@/lib/estado";
import { ListaRanking, armarRanking } from "@/components/Ranking";
import type { Apertura, Zona } from "@/lib/types";
import { COLORES } from "@/lib/protocolo";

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
    <main style={{ minHeight: "100vh", background: "var(--dark)", color: "#fff" }}>
      <div className="band">
        <div className="in" style={{ maxWidth: 760 }}>
          <div className="anillo" style={{ maxWidth: 260 }}>{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
          <div style={{ letterSpacing: 4, fontWeight: 600, fontSize: 14, marginTop: 10 }}>GRAVITY</div>
          <h1 style={{ marginTop: 8 }}>Los boulders <b>favoritos</b></h1>
          <p style={{ opacity: 0.8, margin: "8px 0 0" }}>
            {gyms.length > 1 ? `${gym.nombre}. ` : ""}{ap ? `Apertura del ${fecha}. ` : ""}Según las estrellas que dejan los escaladores desde el QR del gimnasio. Entra al ranking con {MIN_ESTRELLAS} votos o más.
          </p>
          <a href={`/c/${gym.id}`} className="btn grande" style={{ marginTop: 16, background: "#fff", color: "#2a272b", borderColor: "#fff" }}>Calificar un boulder</a>
          <div style={{ color: "var(--ink)" }}>
            {filas.length ? <ListaRanking filas={filas} max={20} /> : <p className="sec">Todavía no hay boulders con {MIN_ESTRELLAS} votos. ¡Escanea el QR del gimnasio y califica tus favoritos!</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
