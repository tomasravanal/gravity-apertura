import { COLORES, altLabel } from "@/lib/protocolo";

// Barras de altura máxima por color, con la línea de 3 m.
export function Escalera() {
  const H = 4.6;
  return (
    <div className="escalera">
      <div className="bars">
        {COLORES.map((c) => {
          const a = c.jefeSobre ?? c.max;
          return (
            <div key={c.c} className="bar" style={{ height: `${(a / H) * 100}%`, background: c.hex, color: c.ink }}>
              <b>{altLabel(c)}</b>
              <span>{c.v}</span>
            </div>
          );
        })}
        <div className="l3" style={{ bottom: `${(3 / H) * 100}%` }}>
          <span>3 m: lo expuesto sobre esta línea lo aprueba el jefe</span>
        </div>
      </div>
      <div className="labs">
        {COLORES.map((c) => (
          <div key={c.c} className="lab">
            {c.c}
            <small>{c.nivel}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
