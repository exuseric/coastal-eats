import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/shared/lib/auth/session";
import { AUTH_URL } from '@/shared/constants/auth.constants';

export async function proxy(request: NextRequest) {
    const session = await getSessionFromRequest(request);
    const { pathname } = request.nextUrl;

    // 1. If user IS authenticated and trying to access sign-in/up, redirect to home
    if (session && (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up"))) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    // 2. If user is NOT authenticated and trying to access protected routes
    const isProtectedRoute = 
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/admin") || 
      pathname.startsWith("/manager") || 
      pathname.startsWith("/staff") ||
      pathname === "/";

    if (!session && isProtectedRoute) {
      return NextResponse.redirect(new URL(AUTH_URL.signIn, request.url));
    }

    return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};