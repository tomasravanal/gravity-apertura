"use client";
import type { ZonaDef } from "@/lib/gimnasio";

export type Eq = { zonas: Record<string, string>; apoyo: string[] };

// Elige quién abre cada zona y quiénes apoyan, a partir del plantel de Equipo
export function EquipoApertura({ plantel, eq, onChange, zonas: ZONAS }: { plantel: string[]; eq: Eq; onChange: (e: Eq) => void; zonas: ZonaDef[] }) {
  const asignados = new Set(Object.values(eq.zonas).filter(Boolean).map((x) => x.toLowerCase()));
  const libres = plantel.filter((p) => !asignados.has(p.toLowerCase()));
  const setZona = (n: number, v: string) => {
    const zonas = { ...eq.zonas, [n]: v };
    onChange({ zonas, apoyo: eq.apoyo.filter((a) => a.toLowerCase() !== v.toLowerCase()) });
  };
  const toggle = (p: string) => onChange({ ...eq, apoyo: eq.apoyo.includes(p) ? eq.apoyo.filter((x) => x !== p) : [...eq.apoyo, p] });
  const total = asignados.size + eq.apoyo.length;
  return (
    <div className="eqap">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <b>Equipo de esta apertura</b>
        <span className="mut small">{total} persona{total === 1 ? "" : "s"} · {asignados.size}/{ZONAS.length} zonas asignadas</span>
      </div>
      {!plantel.length && <p className="aviso jefe">Carga el plantel en <a href="/equipo">Equipo</a> para elegir de una lista. Mientras tanto puedes escribir los nombres.</p>}
      <div className="eqzonas">
        {ZONAS.map((z) => {
          const v = eq.zonas[z.n] || "";
          const repetido = v && Object.entries(eq.zonas).some(([k, x]) => k !== String(z.n) && x.toLowerCase() === v.toLowerCase());
          return (
            <div key={z.n}>
              <label className="l" htmlFor={`eqz${z.n}`}>{z.nombre}</label>
              {plantel.length ? (
                <select id={`eqz${z.n}`} value={v} onChange={(e) => setZona(z.n, e.target.value)}>
                  <option value="">Sin asignar</option>
                  {v && !plantel.includes(v) && <option value={v}>{v}</option>}
                  {plantel.map((p) => <option key={p} value={p}>{p}{asignados.has(p.toLowerCase()) && p !== v ? " (ya tiene zona)" : ""}</option>)}
                </select>
              ) : (
                <input id={`eqz${z.n}`} value={v} placeholder="Nombre" onChange={(e) => setZona(z.n, e.target.value)} />
              )}
              {repetido && <span className="small" style={{ color: "var(--rojo)" }}>Tiene otra zona</span>}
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
      <p className="mut small" style={{ marginBottom: 0 }}>Solo estas personas pueden firmar en esta apertura. Si no eliges a nadie, puede firmar cualquiera del plantel.</p>
    </div>
  );
}

// Equipo inicial: el de la última apertura, con las personas que siguen en el plantel
export function equipoInicial(ultima: { zonas?: Record<string, string>; apoyo?: string[] } | undefined, plantel: string[]): Eq {
  const sigue = (x: string) => !plantel.length || plantel.some((p) => p.toLowerCase() === x.toLowerCase());
  const zonas: Record<string, string> = {};
  for (const [k, v] of Object.entries(ultima?.zonas || {})) if (v && sigue(v)) zonas[k] = v;
  return { zonas, apoyo: (ultima?.apoyo || []).filter(sigue) };
}
