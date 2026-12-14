import { Barra } from "@/components/Barra";
import { Escalera } from "@/components/Escalera";
import { Icono } from "@/components/Icono";
import { sesion } from "@/lib/servidor";
import { ALTURA_NOTA, CAIDAS, CHAPA, COLORES, MODALIDADES, NIVELES_NOTA, PARES, PARES_NOTA } from "@/lib/protocolo";

export const dynamic = "force-dynamic";

export default async function Guia() {
  const s = await sesion();
  return (
    <>
      <Barra s={s} />
      <header className="band">
        <div className="in">
          <h1>Guía de <b>criterios</b></h1>
          <p className="lead">Lo que se aprende una vez y se consulta cuando hay dudas: colores, alturas, caídas seguras, modalidades y chapas.</p>
        </div>
      </header>
      <section className="band white">
        <div className="in">
          <h2>Cada color tiene un techo</h2>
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
          <p className="lead" style={{ marginTop: 0 }}>Antes de pedir revisión, prueba o simula la secuencia y mira dónde termina el cuerpo si se cae desde los puntos más altos y exigentes. Los dinámicos sí, si son proporcionales al nivel y la caída es segura y predecible.</p>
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
