"use client";
import { useEffect, useRef } from "react";

// Pregunta cada 10 s (solo con la pantalla a la vista) si hubo cambios; si los hubo, recarga todo.
// Así un teléfono olvidado o bloqueado no gasta la base de datos.
export function useCambios(id: string | null, recargar: () => void, cadaMs = 10000) {
  const ultima = useRef<string>("");
  const fn = useRef(recargar);
  fn.current = recargar;
  useEffect(() => {
    let vivo = true;
    ultima.current = "";
    const tick = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(`/api/version${id ? `?id=${encodeURIComponent(id)}` : ""}`, { cache: "no-store" });
        if (r.status === 401) { location.href = "/login"; return; }
        const j = (await r.json()) as { v: number; vl: number };
        const k = `${j.v}:${j.vl}`;
        if (vivo && k !== ultima.current) { ultima.current = k; fn.current(); }
      } catch { /* sin conexión: se reintenta en el próximo ciclo */ }
    };
    tick();
    const t = setInterval(tick, cadaMs);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { vivo = false; clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [id, cadaMs]);
}

// Comprime una foto en el teléfono antes de subirla (JPEG, lado mayor 1000 px)
export async function comprimir(file: File, lado = 1000, calidad = 0.62): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    let q = calidad, out = c.toDataURL("image/jpeg", q);
    while (out.length > 380_000 && q > 0.3) { q -= 0.1; out = c.toDataURL("image/jpeg", q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
