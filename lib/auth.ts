import type { Sesion } from "./types";

// Sesión firmada con HMAC (funciona en middleware y en el servidor).
export const COOKIE = "ga_sesion";
const enc = new TextEncoder();

function secreto() {
  return (
    process.env.AUTH_SECRET ||
    `gravity:${process.env.ABRIDOR_PIN || "1234"}:${process.env.JEFE_PIN || "9999"}`
  );
}

const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64 = (s: string) => {
  const t = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
};

async function key() {
  return crypto.subtle.importKey("raw", enc.encode(secreto()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function firmar(s: Sesion) {
  const body = b64(enc.encode(JSON.stringify(s)));
  const sig = b64(await crypto.subtle.sign("HMAC", await key(), enc.encode(body)));
  return `${body}.${sig}`;
}

export async function verificar(token?: string | null): Promise<Sesion | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), unb64(sig), enc.encode(body));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(unb64(body))) as Sesion;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function pines() {
  const prod = process.env.NODE_ENV === "production";
  return {
    abridor: process.env.ABRIDOR_PIN || (prod ? "" : "1234"),
    jefe: process.env.JEFE_PIN || (prod ? "" : "9999"),
  };
}
