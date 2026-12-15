import { Barra } from "@/components/Barra";
import { Escalera } from "@/components/Escalera";
import { Icono } from "@/components/Icono";
import { sesion } from "@/lib/servidor";
import { AL_TERMINAR_BOULDER, ALTURA_NOTA, CAIDAS, CHAPA, CIERRE, COLORES, DURANTE, MODALIDADES, NIVELES_NOTA, PARES, PARES_NOTA, PREPARAR, REGLAS, REVISION_CHECKS, ZONA_CHECKS } from "@/lib/protocolo";
import { BotonImprimir } from "@/components/BotonImprimir";

export const dynamic = "force-dynamic";

export default async function Guia() {
  const s = await sesion();
  return (
    <>
      <Barra s={s} />
      <header className="band">
        <div className="in">
          <div className="g-marca">GRAVITY · Guía para abridores</div>
          <h1>Cómo <b>abrimos</b></h1>
          <p className="lead">Todo lo que necesitas para trabajar tu zona: cómo prepararla, instalar con seguridad, qué ingresar en la app y qué revisa el jefe antes de abrirla al público. Más abajo, los criterios de colores, alturas, caídas y chapas.</p>
          <div className="fila noprint" style={{ marginTop: 14 }}>
            <a className="btn" href="/guia-abridores.pdf" download>Descargar PDF</a>
            <BotonImprimir />
          </div>
        </div>
      </header>
      <section className="band white">
        <div className="in">
          <h2>Tres reglas que no se negocian</h2>
          <div className="g-reglas">{REGLAS.map((r) => <div key={r[0]} className="box"><b>{r[0]}</b><p>{r[1]}</p></div>)}</div>
        </div>
      </section>
      <section className="band">
        <div className="in">
          <h2>Cómo trabajar tu zona</h2>
          <p className="lead" style={{ marginTop: 0 }}>En la app solo ingresas tus boulders: color de chapa, nivel − o + y color de presas. El resto es la forma de trabajar que esperamos de cada abridor.</p>
          <div className="g-pasos">
            <div className="g-paso"><span className="g-n" style={{ background: "#8BCB4C" }}>1</span><div><h3>Antes de instalar</h3><ul>{PREPARAR.map((i) => <li key={i.k}>{i.t}</li>)}</ul></div></div>
            <div className="g-paso"><span className="g-n" style={{ background: "#d8b81a" }}>2</span><div><h3>Mientras instalas</h3><ul>{DURANTE.map((t) => <li key={t}>{t}</li>)}</ul></div></div>
            <div className="g-paso"><span className="g-n" style={{ background: "#375B9A" }}>3</span><div><h3>Al terminar cada boulder</h3><ul>{AL_TERMINAR_BOULDER.map((t) => <li key={t}>{t}</li>)}</ul></div></div>
            <div className="g-paso"><span className="g-n" style={{ background: "#DD4236" }}>4</span><div><h3>Al terminar la zona</h3><ul>{CIERRE.map((i) => <li key={i.k}>{i.t}</li>)}</ul></div></div>
            <div className="g-paso"><span className="g-n" style={{ background: "#8645A6" }}>5</span><div>
              <h3>Qué revisa el jefe en el chequeo de zona</h3>
              <p className="mut" style={{ marginTop: 0 }}>Cuando ingresaste todos tus boulders, el jefe de abridores o un administrador revisa la zona. Si algo hay que corregir, te llega una nota en tu tarjeta de zona. La zona se abre al público solo cuando él la aprueba.</p>
              <div className="two" style={{ marginTop: 8 }}>
                <div className="box"><b>De la zona</b><ul>{ZONA_CHECKS.map((i) => <li key={i.k}>{i.t}.</li>)}</ul></div>
                <div className="box"><b>De cada boulder</b><ul>{REVISION_CHECKS.map((i) => <li key={i.k}>{i.t}.</li>)}<li>Altura medida y posiciones expuestas sobre 3 m.</li></ul></div>
              </div>
            </div></div>
          </div>
        </div>
      </section>
      <section className="band white">
        <div className="in">
          <h2 className="g-salto">Cada color tiene un techo</h2>
          <p className="lead" style={{ marginTop: 0 }}>Grado según la tabla de graduación de Gravity y altura máxima de la secuencia.</p>
          <Escalera />
          <p className="small mut">{ALTURA_NOTA} Si la altura o la caída no se pueden controlar, el boulder no se habilita, sea del color que sea.</p>
          <p className="small mut">{NIVELES_NOTA}</p>
          <div className="cards">
            {COLORES.map((c) => (
              <div className="cc" key={c.c}>
                <span className="c" style={{ background: c.hex, color: c.ink }}>{c.c} · {c.v}</span>
                <p><b>{c.nivel}.</b> {c.perfil}</p>
                <p><b>{c.c} −</b> ≈ {c.menos} · <b>{c.c} +</b> ≈ {c.mas}</p>
                <p className="mut">Evitar: {c.evitar}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="band">
        <div className="in">
          <h2>Diseña la caída, no solo la llegada</h2>
          <p className="lead" style={{ marginTop: 0 }}>Antes de dar por terminado un boulder, prueba o simula la secuencia y mira dónde termina el cuerpo si se cae desde los puntos más altos y exigentes. Los dinámicos sí, si son proporcionales al nivel y la caída es segura y predecible.</p>
          <div className="falls">
            {CAIDAS.map((f) => (
              <div className="fall" key={f[0]}><Icono k={f[0]} size={60} /><b>{f[1]}</b><span>{f[2]}</span></div>
            ))}
          </div>
        </div>
      </section>
      <section className="band white">
        <div className="in">
          <h2>Zonas, colores y chapas</h2>
          <div className="two">
            {MODALIDADES.map((m) => (
              <div className="box" key={m.n}><b style={{ fontSize: 20 }}>{m.n}</b><ul>{m.items.map((t) => <li key={t}>{t}</li>)}</ul></div>
            ))}
          </div>
          <div className="two">
            <div className="box">
              <b>Colores que no van cerca</b>
              {PARES.map((p) => (
                <div className="pair" key={p[0]}><span className="sw" style={{ background: p[1] }} />{p[0]}<span className="ne">≠</span><span className="sw" style={{ background: p[3] }} />{p[2]}</div>
              ))}
              <p className="small mut">{PARES_NOTA}</p>
            </div>
            <div className="box"><b>La chapa</b><ul>{CHAPA.map((t) => <li key={t}>{t}</li>)}</ul></div>
          </div>
        </div>
      </section>
    </>
  );
}
