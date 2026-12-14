import { headers } from "next/headers";
import QRCode from "qrcode";
import { Barra } from "@/components/Barra";
import { BotonImprimir } from "@/components/BotonImprimir";
import { sesion } from "@/lib/servidor";
import { K, get, mget } from "@/lib/store";
import { COLORES, ZONAS } from "@/lib/protocolo";
import { codigo, ordenBoulders } from "@/lib/estado";
import type { Apertura, Zona } from "@/lib/types";
import "./chapas.css";

export const dynamic = "force-dynamic";

export default async function Chapas({ searchParams }: { searchParams: Promise<{ id?: string; z?: string }> }) {
  const s = await sesion();
  const { id: pid, z } = await searchParams;
  const lista = (await get<Apertura[]>(K.aperturas)) || [];
  const ap = lista.find((a) => a.id === pid) || lista[0];
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") || "https"}://${h.get("x-forwarded-host") || h.get("host")}`;
  const zonas = z ? ZONAS.filter((x) => String(x.n) === z) : ZONAS;
  const datos = ap ? ((await mget(zonas.map((x) => K.zona(ap.id, x.n)))) as (Zona | null)[]) : [];
  const etiquetas = await Promise.all(
    zonas.flatMap((x, i) =>
      ordenBoulders(datos[i] || ({ boulders: {} } as Zona)).map(async ([bid, b]) => {
        const url = `${base}/v/${encodeURIComponent(ap!.id)}/${x.n}/${bid}`;
        const svg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
        return { key: `${x.n}-${bid}`, cod: codigo(x.n, b.n), b, c: COLORES.find((c) => c.c === b.color), svg };
      })
    )
  );
  return (
    <>
      <Barra s={s} id={ap?.id} />
      <div className="band noprint">
        <div className="in">
          <h1>Chapas con <b>QR</b></h1>
          <p className="lead">Una etiqueta por boulder con su código y un QR. Al escanearlo, el escalador vota si el boulder le pareció fácil, justo o difícil para su color, sin cuenta ni app. Imprime en adhesivo y pégala junto a la chapa.</p>
          <div className="fila" style={{ marginTop: 14 }}>
            <BotonImprimir />
            <a className={`btn chico ${!z ? "pri" : ""}`} href={`/chapas?id=${encodeURIComponent(ap?.id || "")}`}>Todas</a>
            {ZONAS.map((x) => <a key={x.n} className={`btn chico ${z === String(x.n) ? "pri" : ""}`} href={`/chapas?id=${encodeURIComponent(ap?.id || "")}&z=${x.n}`}>{x.nombre}</a>)}
          </div>
          {!etiquetas.length && <p className="aviso jefe">Todavía no hay boulders en {z ? "esta zona" : "esta apertura"}.</p>}
        </div>
      </div>
      <div className="etiquetas">
        {etiquetas.map((e) => (
          <div className="etq" key={e.key} style={{ borderColor: e.c?.hex || "#999" }}>
            <div className="banda" style={{ background: e.c?.hex || "#ccc", color: e.c?.ink || "#000" }}>
              <b>{e.cod}</b><span>{e.b.color} {e.b.nivel === "+" ? "+" : e.b.nivel === "-" ? "−" : ""}</span>
            </div>
            <div className="qr" dangerouslySetInnerHTML={{ __html: e.svg }} />
            <div className="pie">¿Qué te pareció? Escanea y vota</div>
          </div>
        ))}
      </div>
    </>
  );
}
