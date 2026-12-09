import { NextResponse, type NextRequest } from "next/server";

export const VOICE_AUTH_COOKIE = "voice.auth.token";
export const VOICE_ROLE_COOKIE = "voice.auth.role";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(VOICE_AUTH_COOKIE)?.value;
  const role = request.cookies.get(VOICE_ROLE_COOKIE)?.value;

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) {
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (pathname.startsWith("/admin") && role === "customer") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (pathname.startsWith("/dashboard") && role === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
