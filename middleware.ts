import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE, verifySessionValue } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Rutas públicas
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/login") ||
    pathname.startsWith("/api/logout") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/fonts") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const protectedPage =
    pathname === "/" || pathname.startsWith("/b/");
  const protectedApi =
    pathname.startsWith("/api/scenes") || pathname.startsWith("/api/library");

  if (!protectedPage && !protectedApi) {
    return NextResponse.next();
  }

  const ok = await verifySessionValue(req.cookies.get(AUTH_COOKIE)?.value);

  if (ok) return NextResponse.next();

  if (protectedApi) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/", "/b/:path*", "/api/scenes/:path*", "/api/library/:path*"],
};
