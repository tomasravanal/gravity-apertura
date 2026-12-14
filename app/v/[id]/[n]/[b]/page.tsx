import type { Metadata } from "next";
import { K, get } from "@/lib/store";
import { COLORES, ZONAS } from "@/lib/protocolo";
import { codigo } from "@/lib/estado";
import type { Zona } from "@/lib/types";
import { Estrellas, Votar } from "./Votar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vota este boulder · Gravity", robots: { index: false } };

// Página pública del QR: muestra el boulder y deja votar su dificultad
export default async function Voto({ params }: { params: Promise<{ id: string; n: string; b: string }> }) {
  const { id, n, b } = await params;
  const ok = /^[\w-]{1,30}$/.test(id) && ZONAS.some((z) => String(z.n) === n) && /^[a-z0-9]{1,20}$/i.test(b);
  const z = ok ? await get<Zona>(K.zona(id, n)) : null;
  const bl = z?.boulders?.[b];
  const c = COLORES.find((x) => x.c === bl?.color);
  return (
    <main className="login" style={{ alignItems: "start" }}>
      <div className="votar">
        <div style={{ letterSpacing: 4, fontWeight: 600, fontSize: 14 }}>GRAVITY</div>
        {bl ? (
          <>
            <div className="vhead" style={{ background: c?.hex, color: c?.ink }}>
              <b>{codigo(n, bl.n)}</b>
              <span>{bl.color} {bl.nivel === "+" ? "+" : bl.nivel === "-" ? "−" : ""}{c ? ` · ${bl.nivel === "+" ? c.mas : bl.nivel === "-" ? c.menos : c.v}` : ""}</span>
            </div>
            {bl.foto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="foto" src={`/api/foto?id=${encodeURIComponent(id)}&n=${n}&b=${b}&v=${bl.foto}`} alt="Foto del boulder" />
            )}
            <h1 style={{ fontSize: 30 }}>¿Te <b>gustó?</b></h1>
            <Estrellas id={id} n={n} b={b} />
            <h2 style={{ fontSize: 20, margin: "6px 0 0" }}>¿Cómo lo sentiste para su color?</h2>
            <Votar id={id} n={n} b={b} />
            <p className="mut small" style={{ margin: 0 }}>Es anónimo y ayuda a los abridores a mejorar cada apertura. <a href="/ranking">Ver el ranking de boulders</a></p>
          </>
        ) : (
          <p>Este boulder ya no está en el muro. ¡Gracias por escalar en Gravity!</p>
        )}
      </div>
    </main>
  );
}
