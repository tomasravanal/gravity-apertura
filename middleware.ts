import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verificar } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const publico =
    pathname.startsWith("/login") || pathname.startsWith("/api/login") || pathname.startsWith("/v/") || pathname.startsWith("/ranking") || pathname.startsWith("/escalar") || pathname.startsWith("/c/") ||
    pathname.startsWith("/api/voto") || (pathname.startsWith("/api/foto") && req.method === "GET");
  if (publico) return NextResponse.next();
  const s = await verificar(req.cookies.get(COOKIE)?.value);
  if (s?.r === "recepcion") {
    // Recepción: solo registra incidentes
    const api = pathname.startsWith("/api/");
    const permitido =
      pathname.startsWith("/incidentes") || pathname.startsWith("/api/incidentes") || pathname.startsWith("/api/logout") || (pathname.startsWith("/api/gimnasios") && req.method === "GET") ||
      (pathname.startsWith("/api/zona") && req.method === "GET");
    if (permitido) return NextResponse.next();
    if (api) return NextResponse.json({ error: "Recepción solo puede registrar incidentes." }, { status: 403 });
    const url = req.nextUrl.clone();
    url.pathname = "/incidentes";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (s) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Sesión vencida" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/|favicon|icon).*)"] };
