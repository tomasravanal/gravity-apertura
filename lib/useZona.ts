"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./cliente";
import { useCambios } from "./sync";
import { PRESAS_BASE, ZONAS_BASE, zonaN, type PresaDef, type ZonaDef } from "./gimnasio";
import type { Plan } from "./plan";
import type { Apertura, Op, Sesion, Zona } from "./types";

// aplica cambios localmente (optimista) para que la pantalla responda al instante
function local(z: Zona, ops: Op[]): Zona {
  const out = structuredClone(z) as unknown as Record<string, unknown>;
  for (const o of ops) {
    let cur = out;
    for (let i = 0; i < o.path.length - 1; i++) {
      if (typeof cur[o.path[i]] !== "object" || cur[o.path[i]] === null) cur[o.path[i]] = {};
      cur = cur[o.path[i]] as Record<string, unknown>;
    }
    const k = o.path[o.path.length - 1];
    if (o.op === "del") delete cur[k]; else cur[k] = o.value;
  }
  return out as unknown as Zona;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

type Resp = { sesion: Sesion; apertura: Apertura; zonasDef: ZonaDef[]; presas: PresaDef[]; zona: Zona; plan: Plan; votos: Record<string, number>; plantel?: string[] };

// Datos de una zona con cambios en cola: sin señal quedan guardados en el teléfono y se reintentan solos.
export function useZona(id: string | null, n: number) {
  const [d, setD] = useState<Omit<Resp, "zona"> | null>(null);
  const [z, setZ] = useState<Zona | null>(null);
  const [pendientes, setPendientes] = useState(0);
  const [sinRed, setSinRed] = useState(false);
  const [toast, setToast] = useState("");
  const servidor = useRef<Zona | null>(null);
  const cola = useRef<Op[][]>([]);
  const enviando = useRef(false);
  const claveCola = id && n ? `ga-cola:${id}:${n}` : "";

  const pintar = () => setZ(servidor.current ? cola.current.reduce((acc, ops) => local(acc, ops), servidor.current) : null);
  const guardarCola = () => {
    setPendientes(cola.current.length);
    try { if (claveCola) localStorage.setItem(claveCola, JSON.stringify(cola.current)); } catch { /* sin almacenamiento */ }
  };

  const cargar = useCallback(async () => {
    if (!id || !n) return;
    try {
      const j = await api<Resp>(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`);
      const { zona, ...resto } = j;
      setD({ ...resto, presas: j.presas?.length ? j.presas : PRESAS_BASE });
      servidor.current = zona;
      pintar();
    } catch (e) { setToast((e as Error).message); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n]);

  useEffect(() => { servidor.current = null; setZ(null); }, [id, n]);
  useCambios(id, cargar);

  async function enviar() {
    if (enviando.current || !id) return;
    enviando.current = true;
    try {
      while (cola.current.length) {
        let r: Response;
        try {
          r = await fetch(`/api/zona?id=${encodeURIComponent(id)}&n=${n}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: cola.current[0] }),
          });
        } catch { setSinRed(true); break; }
        setSinRed(false);
        if (r.status === 401) { location.href = "/login"; return; }
        const j = await r.json().catch(() => ({}));
        cola.current.shift();
        guardarCola();
        if (r.ok && j.zona) servidor.current = j.zona;
        else setToast(j.error || "No se pudo guardar.");
        pintar();
      }
    } finally { enviando.current = false; }
  }

  useEffect(() => {
    if (!claveCola) return;
    try { cola.current = JSON.parse(localStorage.getItem(claveCola) || "[]"); } catch { cola.current = []; }
    setPendientes(cola.current.length);
    if (cola.current.length) enviar();
    const t = setInterval(() => { if (cola.current.length) enviar(); }, 5000);
    window.addEventListener("online", enviar);
    return () => { clearInterval(t); window.removeEventListener("online", enviar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveCola]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);

  function guardar(ops: Op[]) {
    if (!id || !servidor.current) return;
    cola.current.push(ops);
    guardarCola();
    pintar();
    enviar();
  }
  const set = (path: string[], value: unknown) => guardar([{ op: "set", path, value }]);
  const zdef = d?.zonasDef || null;
  const zinfo = zonaN(zdef || ZONAS_BASE, n);
  return { d, z, zdef, zinfo, set, guardar, cargar, pendientes, sinRed, toast, setToast };
}
