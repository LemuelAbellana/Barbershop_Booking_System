import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, isSession } from "@/lib/server/auth";

/** Sends people to the right page. Only a convenience: the API checks the login again on every call. */
export function proxy(request: NextRequest) {
  const isSignedIn = isSession(
    request.cookies.get(SESSION_COOKIE)?.value,
    new Date(),
  );
  const isLoginPage = request.nextUrl.pathname === "/login";
  if (isLoginPage && isSignedIn)
    return NextResponse.redirect(new URL("/admin", request.url));
  if (!isLoginPage && !isSignedIn)
    return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/login"] };
