import type { Metadata } from "next";
import { COLORES } from "@/lib/protocolo";

export const metadata: Metadata = { title: "Califica los boulders · Gravity", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="cli">
      <div className="franja" aria-hidden>{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
      <div className="cli-in">
        <a href="/escalar" className="cli-marca">GRAVITY</a>
        {children}
      </div>
    </div>
  );
}
