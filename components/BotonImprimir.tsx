"use client";
export function BotonImprimir() {
  return <button className="btn pri" onClick={() => window.print()}>Imprimir o guardar PDF</button>;
}
