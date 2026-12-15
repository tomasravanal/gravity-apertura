import Link from "next/link";
import { Barra } from "@/components/Barra";
import { BotonImprimir } from "@/components/BotonImprimir";
import { Icono } from "@/components/Icono";
import { sesion } from "@/lib/servidor";
import { gymActual } from "@/lib/gimnasios";
import { modalidadesDe, type ModalidadDef } from "@/lib/gimnasio";
import {
  ABRIDOR_CHECKS, ALTURA_NOTA, CAIDAS, CIERRE, COLORES, DURANTE, MODALIDADES, PARES, PREPARAR,
  REGLAS, REVISION_CHECKS, altLabel,
} from "@/lib/protocolo";
import "./print.css";

export const dynamic = "force-dynamic";

const PH = ["#8BCB4C", "#d8b81a", "#375B9A", "#DD4236", "#8645A6", "#231F20"];
const Box = () => <span className="pbox" />;

function Frente({ nombre, nz, gym, mods }: { nombre: string; nz: number; gym: string; mods: ModalidadDef[] }) {
  return (
    <section className="hoja">
      <div className="ptop">
        <h1>Tarjeta de <b>{nombre}</b></h1>
        <div className="pmeta"><div className="plogo">GRAVITY</div>{gym}</div>
      </div>
      <div className="pcampos">
        <span>Fecha:</span><span>Abridor:</span><span>Asignación:</span><span>Modalidad: {mods.map((m) => `☐ ${m.nombre}`).join(" ")}</span>
      </div>
      <div className="preglas">{REGLAS.map((r) => <div key={r[0]}><b>{r[0]}</b><span>{r[1]}</span></div>)}</div>
      <div className="pfila">
        <div className="pbloque">
          <h3><i style={{ background: PH[0] }}>1</i>Preparar la zona</h3>
          {PREPARAR.map((i) => <div className="pit" key={i.k}><Box />{i.t}</div>)}
        </div>
        <div className="pbloque">
          <h3><i style={{ background: PH[1] }}>2</i>Mientras instalas</h3>
          <ul>{DURANTE.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <div className="pbloque">
        <h3><i style={{ background: PH[2] }}>3</i>Boulders de la zona <small>{mods.map((m) => `${m.nombre} ~${Math.round(m.boulders / nz)}`).join(" · ")} por zona · revisor = otro abridor · OK jefe sobre 4 m o expuesto sobre 3 m</small></h3>
        <table className="ptabla">
          <thead>
            <tr>
              <th rowSpan={2}>N°</th><th rowSpan={2}>Color</th><th rowSpan={2}>− / +</th><th rowSpan={2}>Altura</th>
              <th colSpan={ABRIDOR_CHECKS.length}>Abridor</th>
              <th rowSpan={2}>Revisor</th>
              <th colSpan={REVISION_CHECKS.length}>Revisión cruzada</th>
              <th rowSpan={2}>OK jefe</th><th rowSpan={2} style={{ width: "26%" }}>Observaciones</th>
            </tr>
            <tr>
              {["Sec.", "Caíd.", "Chapa"].map((t) => <th key={t} className="v">{t}</th>)}
              {["Fij.", "Alt.", "Caíd.", "Dif.", "Chapa", "Entor."].map((t) => <th key={t} className="v">{t}</th>)}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 10 }, (_, i) => (
              <tr key={i}>
                <td className="c">{i + 1}</td><td /><td /><td />
                {ABRIDOR_CHECKS.map((x) => <td key={x.k} className="c"><Box /></td>)}
                <td />
                {REVISION_CHECKS.map((x) => <td key={x.k} className="c"><Box /></td>)}
                <td className="c"><Box /></td><td />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pnota">
          Abridor: secuencia probada, caídas evaluadas, chapa puesta. Revisor: fijaciones y refuerzos turbo, altura dentro del techo del color, caída limpia, dificultad coherente, chapa firme, sin colores que se confundan ni cruces.
        </p>
      </div>
      <div className="pfila">
        <div className="pbloque">
          <h3><i style={{ background: PH[3] }}>4</i>Cierre de la zona</h3>
          {CIERRE.map((i) => <div className="pit" key={i.k}><Box />{i.t}</div>)}
        </div>
        <div className="pbloque">
          <h3><i style={{ background: PH[4] }}>5</i>Reportes de daños</h3>
          <div className="plineas"><span /><span /><span /></div>
          <h3 style={{ marginTop: "3mm" }}><i style={{ background: PH[5] }}>6</i>Aprobación del jefe</h3>
          <div className="plineas"><span>Firma y hora:</span></div>
        </div>
      </div>
    </section>
  );
}

function Reverso({ mods }: { mods: ModalidadDef[] }) {
  return (
    <section className="hoja">
      <div className="ptop"><h1>Criterios <b>rápidos</b></h1><div className="pmeta"><div className="plogo">GRAVITY</div>Reverso de la tarjeta de zona</div></div>
      <h2>Color, grado y altura máxima</h2>
      <table className="pct">
        <thead><tr><th>Chapa</th><th>Grado</th><th>Nivel</th><th>Altura máx.</th><th>Evitar</th></tr></thead>
        <tbody>
          {COLORES.map((c) => (
            <tr key={c.c}>
              <td><span className="pchip" style={{ background: c.hex, color: c.ink }}>{c.c}</span></td>
              <td><b>{c.v}</b><div style={{ fontSize: "7.4pt" }}>− {c.menos} · + {c.mas}</div></td><td>{c.nivel}</td><td className="palt">{altLabel(c)}</td><td>{c.evitar}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pnota">{ALTURA_NOTA}</p>
      <h2 style={{ marginTop: "5mm" }}>Diseña la caída, no solo la llegada. Evitar:</h2>
      <div className="pcaidas">
        {CAIDAS.map((f) => <div key={f[0]}><Icono k={f[0]} size={40} /><b>{f[1]}</b><span>{f[2]}</span></div>)}
      </div>
      <div className="pfila" style={{ marginTop: "5mm" }}>
        <div>
          {mods.map((m) => {
            const items = MODALIDADES.find((x) => x.n === m.nombre)?.items.slice(0, 3) || (m.regla ? [m.regla] : []);
            return <div className="pmod" key={m.nombre}><b>{m.nombre} · {m.boulders}</b>{items.length > 0 && <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>}</div>;
          })}
        </div>
        <div>
          <h2>No juntar estos colores</h2>
          {PARES.map((p) => (
            <div className="ppar" key={p[0]}><span style={{ background: p[1] }} />{p[0]}<b>≠</b><span style={{ background: p[3] }} />{p[2]}</div>
          ))}
          <p className="pnota">Dinámicos sí, si son proporcionales al nivel y la caída es segura y predecible.</p>
        </div>
      </div>
    </section>
  );
}

export default async function Imprimir({ searchParams }: { searchParams: Promise<{ z?: string }> }) {
  const s = await sesion();
  const { z } = await searchParams;
  const gym = await gymActual();
  const ZONAS = gym.zonas;
  const zonas = z ? ZONAS.filter((x) => String(x.n) === z) : ZONAS;
  return (
    <>
      <Barra s={s} />
      <div className="band noprint">
        <div className="in">
          <h1>Tarjetas <b>imprimibles</b></h1>
          <p className="lead">Una tarjeta A4 doble faz por zona: al frente la checklist de la zona con la tabla de boulders, atrás los criterios rápidos. Sirve de respaldo en papel o para plastificar.</p>
          <div className="fila" style={{ marginTop: 14 }}>
            <BotonImprimir />
            <Link className={`btn chico ${!z ? "pri" : ""}`} href="/imprimir">Todas</Link>
            {ZONAS.map((x) => <Link key={x.n} className={`btn chico ${z === String(x.n) ? "pri" : ""}`} href={`/imprimir?z=${x.n}`}>{x.nombre}</Link>)}
          </div>
        </div>
      </div>
      <div className="hojas">
        {zonas.map((x) => (
          <div key={x.n}><Frente nombre={x.nombre} nz={ZONAS.length} gym={gym.nombre} mods={modalidadesDe(gym)} /><Reverso mods={modalidadesDe(gym)} /></div>
        ))}
      </div>
    </>
  );
}
