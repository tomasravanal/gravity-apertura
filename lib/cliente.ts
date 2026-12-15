"use client";
import type { Sesion } from "./types";

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json" }, cache: "no-store" });
  if (r.status === 401) { location.href = "/login"; throw new Error("Sesión vencida"); }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Error");
  return j as T;
}

export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Siempre día/mes/año, sin depender del idioma del navegador
export const fechaCorta = (f: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : f;
};
export const fechaHora = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(+d)) return iso;
  const p = (x: number) => String(x).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const fechaLarga = (f: string) => {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" });
};

export type { Sesion };
