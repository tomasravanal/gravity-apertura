import type { Metadata, Viewport } from "next";
import "@fontsource-variable/outfit";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apertura Gravity",
  description: "Protocolo de apertura de boulders por zona: tarjeta de zona, revisión cruzada y panel del jefe de abridores.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Aplica el modo oscuro antes de pintar, si la persona lo eligió */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('ga-tema')==='oscuro')document.documentElement.dataset.tema='oscuro'}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
