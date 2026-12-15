import { headers } from "next/headers";
import QRCode from "qrcode";
import { Barra } from "@/components/Barra";
import { BotonImprimir } from "@/components/BotonImprimir";
import { sesion } from "@/lib/servidor";
import { COLORES } from "@/lib/protocolo";
import { Logo } from "@/components/Logo";
import { gymActual, listarGyms } from "@/lib/gimnasios";
import "./chapas.css";

export const dynamic = "force-dynamic";

// Un solo QR para todo el gimnasio: lleva a la app de clientes (zona → color de presas → calificar)
export default async function QrGimnasio({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const s = await sesion();
  const { g } = await searchParams;
  const gyms = await listarGyms();
  const gym = gyms.find((x) => x.id === g) || (await gymActual(gyms));
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") || "https"}://${h.get("x-forwarded-host") || h.get("host")}`;
  const url = `${base}/c/${gym.id}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return (
    <>
      <Barra s={s} />
      <div className="band noprint">
        <div className="in">
          <h1>QR del <b>gimnasio</b></h1>
          {gyms.length > 1 && <div className="fila" style={{ marginTop: 10 }}>{gyms.map((x) => <a key={x.id} className={`btn chico ${x.id === gym.id ? "pri" : ""}`} href={`/chapas?g=${x.id}`}>{x.nombre}</a>)}</div>}
          <p className="lead">Un QR por gimnasio, siempre el mismo. El cliente lo escanea, elige la zona y luego el boulder por el color de sus presas, y lo califica con estrellas y dificultad. No hay que imprimir nada nuevo en cada apertura: el cartel sirve siempre.</p>
          <div className="fila" style={{ marginTop: 14 }}>
            <BotonImprimir />
            <a className="btn" href={`/c/${gym.id}`} target="_blank">Ver cómo lo ve el cliente</a>
          </div>
          <p className="small mut" style={{ marginTop: 10 }}>Dirección del QR: <b>{url}</b></p>
        </div>
      </div>
      <div className="cartel">
        <div className="franja-c">{COLORES.map((c) => <i key={c.c} style={{ background: c.hex }} />)}</div>
        <div className="c-marca"><Logo size={26} /></div>
        {gyms.length > 1 && <div className="c-gym">{gym.nombre}</div>}
        <h2>¿Qué te pareció<br />este boulder?</h2>
        <div className="c-qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <ol>
          <li><b>1</b>Escanea con la cámara</li>
          <li><b>2</b>Elige tu zona</li>
          <li><b>3</b>Toca el color de las presas</li>
          <li><b>4</b>Pon estrellas y envía</li>
        </ol>
        <p>Es anónimo y ayuda a los abridores a mejorar cada apertura.</p>
      </div>
    </>
  );
}
