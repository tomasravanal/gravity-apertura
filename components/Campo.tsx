"use client";
import { useEffect, useRef, useState } from "react";

// Campo de texto que no se pisa con las actualizaciones en vivo: guarda al salir del campo
// o tras una pausa al escribir.
export function Campo({
  value, onSave, placeholder, id, inputMode, multiline, disabled,
}: {
  value: string; onSave: (v: string) => void; placeholder?: string; id?: string;
  inputMode?: "decimal" | "text"; multiline?: boolean; disabled?: boolean;
}) {
  const [v, setV] = useState(value);
  const foco = useRef(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { if (!foco.current) setV(value); }, [value]);
  const commit = (x: string) => { if (t.current) clearTimeout(t.current); if (x !== value) onSave(x); };
  const props = {
    id, value: v, placeholder, disabled,
    onFocus: () => { foco.current = true; },
    onBlur: () => { foco.current = false; commit(v); },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const x = e.target.value;
      setV(x);
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(() => { if (x !== value) onSave(x); }, 900);
    },
  };
  return multiline ? <textarea rows={2} {...props} /> : <input inputMode={inputMode} {...props} />;
}
