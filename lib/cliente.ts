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

export const fechaLarga = (f: string) => {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" });
};

export type { Sesion };
