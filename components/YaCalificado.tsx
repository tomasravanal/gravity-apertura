"use client";
import { useEffect, useState } from "react";
import { leerVoto } from "./Calificar";

export function YaCalificado({ id, n, b }: { id: string; n: string | number; b: string }) {
  const [si, setSi] = useState(false);
  useEffect(() => { setSi(Boolean(leerVoto(id, n, b))); }, [id, n, b]);
  return si ? <span className="ya">✓ Calificado</span> : <span className="flecha-cli" aria-hidden>›</span>;
}
