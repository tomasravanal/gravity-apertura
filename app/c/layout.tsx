import type { Metadata } from "next";
import { COLORES } from "@/lib/protocolo";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Califica los boulders · Gravity", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="cli">
      <header className="cli-top">
        <a href="/escalar" aria-label="Gravity, inicio"><Logo size={19} /></a>
        <span className="cli-gymtag">Califica los boulders</span>
      </header>
      <div className="franja" aria-hidden>{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
      <div className="cli-in">
        {children}
      </div>
      <p className="cli-pie">Es anónimo y ayuda a los abridores a mejorar.</p>
    </div>
  );
}
