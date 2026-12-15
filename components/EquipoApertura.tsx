"use client";
import type { ZonaDef } from "@/lib/gimnasio";
import { nombres } from "@/lib/types";

export type Eq = { zonas: Record<string, string[]>; apoyo: string[] };

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Elige varias personas de una lista cerrada (nunca se escriben nombres a mano)
export function ElegirPersonas({ id, lista, elegidos, onChange, ocupados, vacio = "Sin asignar" }: {
  id?: string; lista: string[]; elegidos: string[]; onChange: (l: string[]) => void; ocupados?: Set<string>; vacio?: string;
}) {
  const libres = lista.filter((p) => !elegidos.some((e) => igual(e, p)));
  return (
    <div className="personas">
      {elegidos.length === 0 && <span className="mut small">{vacio}</span>}
      {elegidos.map((p) => (
        <span key={p} className="persona">
          {p}
          <button type="button" aria-label={`Quitar a ${p}`} onClick={() => onChange(elegidos.filter((x) => x !== p))}>×</button>
        </span>
      ))}
      {libres.length > 0 && (
        <select id={id} aria-label="Agregar abridor" value="" onChange={(e) => e.target.value && onChange([...elegidos, e.target.value])}>
          <option value="">{elegidos.length ? "+ Agregar otro" : "+ Agregar abridor"}</option>
          {libres.map((p) => <option key={p} value={p}>{p}{ocupados?.has(p.toLowerCase()) ? " (ya tiene zona)" : ""}</option>)}
        </select>
      )}
    </div>
  );
}

// Elige quiénes abren cada zona (uno o más) y quiénes apoyan, desde la lista de abridores (usuarios con rol Apertura)
export function EquipoApertura({ plantel, eq, onChange, zonas: ZONAS }: { plantel: string[]; eq: Eq; onChange: (e: Eq) => void; zonas: ZonaDef[] }) {
  const asignados = new Set(Object.values(eq.zonas).flat().map((x) => x.toLowerCase()));
  const libres = plantel.filter((p) => !asignados.has(p.toLowerCase()));
  const setZona = (n: number, l: string[]) => {
    const zonas = { ...eq.zonas, [n]: l };
    onChange({ zonas, apoyo: eq.apoyo.filter((a) => !l.some((x) => igual(x, a))) });
  };
  const toggle = (p: string) => onChange({ ...eq, apoyo: eq.apoyo.includes(p) ? eq.apoyo.filter((x) => x !== p) : [...eq.apoyo, p] });
  const total = asignados.size + eq.apoyo.length;
  const conZona = ZONAS.filter((z) => (eq.zonas[z.n] || []).length).length;
  return (
    <div className="eqap">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <b>Equipo de esta apertura</b>
        <span className="mut small">{total} persona{total === 1 ? "" : "s"} · {conZona}/{ZONAS.length} zonas asignadas</span>
      </div>
      {!plantel.length && <p className="aviso jefe">Todavía no hay abridores. Créalos en <a href="/usuarios">Usuarios</a> con el rol Apertura y aparecerán aquí para elegirlos.</p>}
      <div className="eqzonas">
        {ZONAS.map((z) => {
          const l = eq.zonas[z.n] || [];
          const repetidos = l.filter((v) => Object.entries(eq.zonas).some(([k, x]) => k !== String(z.n) && x.some((y) => igual(y, v))));
          const otros = new Set(Object.entries(eq.zonas).filter(([k]) => k !== String(z.n)).flatMap(([, x]) => x.map((y) => y.toLowerCase())));
          return (
            <div key={z.n}>
              <label className="l" htmlFor={`eqz${z.n}`}>{z.nombre}</label>
              <ElegirPersonas id={`eqz${z.n}`} lista={plantel} elegidos={l} ocupados={otros} onChange={(v) => setZona(z.n, v)} />
              {repetidos.length > 0 && <span className="small" style={{ color: "var(--rojo)" }}>{repetidos.join(", ")} también tiene otra zona</span>}
            </div>
          );
        })}
      </div>
      {libres.length > 0 && (
        <>
          <label className="l" style={{ marginTop: 12 }}>Apoyo sin zona propia (revisan y ayudan)</label>
          <div className="tipos">
            {libres.map((p) => <button type="button" key={p} className={`btn chico ${eq.apoyo.includes(p) ? "pri" : ""}`} onClick={() => toggle(p)}>{p}</button>)}
          </div>
        </>
      )}
      <p className="mut small" style={{ marginBottom: 0 }}>Una zona puede tener más de un abridor. Solo estas personas pueden firmar en esta apertura. Si no eliges a nadie, puede firmar cualquiera de la lista.</p>
    </div>
  );
}

// Normaliza el equipo guardado (antes: un nombre por zona) dejando solo a quienes siguen en la lista
export function equipoDe(ap: { zonas?: Record<string, string | string[]>; apoyo?: string[] } | undefined | null, plantel: string[]): Eq {
  const sigue = (x: string) => plantel.find((p) => igual(p, x));
  const zonas: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(ap?.zonas || {})) { const l = nombres(v).map(sigue).filter(Boolean) as string[]; if (l.length) zonas[k] = l; }
  return { zonas, apoyo: (ap?.apoyo || []).map(sigue).filter(Boolean) as string[] };
}
// Equipo inicial de una apertura nueva: el de la última
export const equipoInicial = equipoDe;
