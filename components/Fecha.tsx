"use client";
import { fechaCorta } from "@/lib/cliente";

// Campo de fecha que siempre se ve como día/mes/año (el calendario lo pone el teléfono o el navegador)
export function Fecha({ id, value, onChange }: { id?: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="fecha-in">
      <input tabIndex={-1} aria-hidden readOnly value={value ? fechaCorta(value) : ""} placeholder="dd/mm/aaaa" />
      <input id={id} type="date" value={value} onChange={(e) => e.target.value && onChange(e.target.value)}
        onClick={(e) => { try { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); } catch { /* sin soporte */ } }} />
      <svg aria-hidden viewBox="0 0 24 24" width="18" height="18"><path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
    </div>
  );
}
