import type { Metadata, Viewport } from "next";
import "@fontsource-variable/outfit";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apertura Gravity",
  description: "Protocolo de apertura de boulders por zona: tarjeta de zona, revisión cruzada y panel del jefe de abridores.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2a272b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
