import Link from "next/link";
import { redirect } from "next/navigation";
import { listarGyms } from "@/lib/gimnasios";

export const dynamic = "force-dynamic";

// Dirección general (el cartel antiguo apunta aquí): con un gimnasio va directo, con varios se elige
export default async function Escalar() {
  const gyms = await listarGyms();
  if (gyms.length === 1) redirect(`/c/${gyms[0].id}`);
  return (
    <>
      <h1>¿En qué <b>gimnasio</b> estás?</h1>
      <div className="cli-bs" style={{ marginTop: 16 }}>
        {gyms.map((g) => <Link key={g.id} href={`/c/${g.id}`} className="cli-b"><span className="cli-txt"><b>{g.nombre}</b><small>{g.zonas.length} zonas</small></span><span className="flecha-cli">›</span></Link>)}
      </div>
    </>
  );
}
