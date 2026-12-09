import { NextResponse, type NextRequest } from "next/server";

/** Cookie name is product-scoped so sibling subdomains never collide with core Rgeeb. */
export const VOICE_AUTH_COOKIE = "voice.auth.token";

const PUBLIC_PREFIXES = ["/login", "/forgot-password", "/check-email", "/auth/reset-password", "/pricing", "/a/"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/" || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get(VOICE_AUTH_COOKIE)?.value;
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
