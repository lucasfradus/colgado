import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_PRIMER_TOQUE,
  COOKIE_ULTIMO_TOQUE,
  DURACION_COOKIE_SEG,
  detectarToque,
  serializarToque,
} from "@/lib/atribucion";
import { COOKIE_ADMIN, tokenValido } from "@/lib/admin-sesion";

/**
 * 1. Panel admin: chequeo optimista de la cookie (cada server action vuelve a validar).
 * 2. Atribución: guarda primer y último toque cuando la visita trae UTM, click id o referente externo.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!(await tokenValido(request.cookies.get(COOKIE_ADMIN)?.value))) {
      const login = new URL("/admin/login", request.url);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  const response = NextResponse.next();
  const hostPropio = request.headers.get("x-forwarded-host") ?? request.nextUrl.hostname;
  const toque = detectarToque(request.nextUrl, request.headers.get("referer"), hostPropio);
  if (toque) {
    const opciones = { path: "/", maxAge: DURACION_COOKIE_SEG, sameSite: "lax" as const, secure: request.nextUrl.protocol === "https:" };
    const valor = serializarToque(toque);
    if (!request.cookies.has(COOKIE_PRIMER_TOQUE)) response.cookies.set(COOKIE_PRIMER_TOQUE, valor, opciones);
    response.cookies.set(COOKIE_ULTIMO_TOQUE, valor, opciones);
  }
  return response;
}

export const config = {
  // Solo páginas: nada de assets, API ni archivos con extensión.
  matcher: ["/((?!api|_next/static|_next/image|feed|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};
