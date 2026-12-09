import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { Role } from "@/generated/prisma/client";
import { programSelection, studentEntryPath } from "@/lib/student-entry";

const STUDENT_ONLY = ["/my-applications", "/student-home", "/apply", "/shortlist-add"];
const PARTNER_ONLY = [
  "/home",
  "/advertisements",
  "/users",
  "/search",
  "/application",
  "/partner-commissions",
  "/transaction",
  "/reports",
  "/visitor-form",
];

const matches = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

function cspForNonce(nonce: string, secureRequest: boolean) {
  const isDev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}' 'unsafe-inline'`,
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(secureRequest ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

// §7b — route guard: a student typing a partner URL is redirected, never shown the page.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const secureRequest = request.nextUrl.protocol === "https:" || forwardedProtocol === "https";
  const contentSecurityPolicy = cspForNonce(nonce, secureRequest);
  const continueRequest = () => {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", contentSecurityPolicy);
    return response;
  };
  const redirectWithCsp = (destination: URL) => {
    const response = NextResponse.redirect(destination);
    response.headers.set("Content-Security-Policy", contentSecurityPolicy);
    return response;
  };

  // Cookie prefix must match how the auth handler derives it from the request
  // protocol (https -> __Secure-authjs.session-token), otherwise every protected
  // page redirect-loops between "/" and the target.
  const secureCookie = request.nextUrl.protocol === "https:";
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET, secureCookie });
  const role = token?.role as Role | undefined;
  const authed = Boolean(token?.id && role && token.credentialVersion);
  if (authed && role === "PLATFORM_STAFF") {
    if (["/staff-workspace", "/support", "/partner/login", "/forgot-password", "/reset-password"].includes(pathname) || pathname.startsWith("/invite/")) {
      return continueRequest();
    }
    return redirectWithCsp(new URL("/staff-workspace", request.url));
  }

  // Invite links are bearer credentials; the page validates token, expiry, and revocation.
  if (pathname.startsWith("/invite/")) return continueRequest();

  // Auth pages & landing — bounce already-logged-in users to their home.
  if (
    pathname === "/" ||
    pathname.startsWith("/student/login") ||
    pathname.startsWith("/student/signup") ||
    pathname.startsWith("/partner/login") ||
    pathname.startsWith("/partner/signup") ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
  ) {
    if (authed) {
      if (role === "SUPER_ADMIN" && !token?.mfaVerified) {
        return redirectWithCsp(new URL("/two-factor/setup", request.url));
      }
      if (role === "STUDENT" && pathname === "/student/signup") {
        const shortlistIds = request.nextUrl.searchParams.getAll("shortlist");
        const shortlistId = programSelection(shortlistIds.length === 1 ? shortlistIds[0] : undefined);
        if (shortlistId) return redirectWithCsp(new URL(`/shortlist-add?programId=${encodeURIComponent(shortlistId)}`, request.url));
        const ids = request.nextUrl.searchParams.getAll("programId");
        const programId = programSelection(ids.length === 1 ? ids[0] : undefined);
        if (programId) return redirectWithCsp(new URL(studentEntryPath(programId), request.url));
      }
      return redirectWithCsp(
        new URL(role === "STUDENT" ? "/student-home" : "/home", request.url)
      );
    }
    return continueRequest();
  }

  if (!authed) {
    const courseConfirmation = /^\/short-courses\/[^/]+\/enroll\/confirmation$/.test(pathname);
    if (courseConfirmation || pathname === "/short-courses/reviews") {
      const login = new URL(courseConfirmation ? "/student/login" : "/partner/login", request.url);
      login.searchParams.set("next", pathname + request.nextUrl.search);
      return redirectWithCsp(login);
    }
    if (pathname === "/support") {
      const login = new URL(request.nextUrl.searchParams.get("audience") === "student" ? "/student/login" : "/partner/login", request.url);
      const ticket = request.nextUrl.searchParams.get("ticket");
      const next = new URL("/support", request.url);
      if (ticket && ticket.length <= 64) next.searchParams.set("ticket", ticket);
      login.searchParams.set("next", next.pathname + next.search);
      return redirectWithCsp(login);
    }
    return redirectWithCsp(new URL("/", request.url));
  }

  if (token?.mustChangePassword && pathname !== "/settings") {
    return redirectWithCsp(new URL("/settings?passwordChange=required", request.url));
  }

  if (role === "SUPER_ADMIN" && !token?.mfaVerified && pathname !== "/two-factor/setup") {
    return redirectWithCsp(new URL("/two-factor/setup", request.url));
  }

  if (pathname === "/staff-management" && role !== "SUPER_ADMIN") {
    return redirectWithCsp(new URL(role === "STUDENT" ? "/student-home" : "/home", request.url));
  }

  if (role === "STUDENT") {
    if (matches(pathname, PARTNER_ONLY)) {
      return redirectWithCsp(new URL("/student-home", request.url));
    }
  } else {
    if (matches(pathname, STUDENT_ONLY)) {
      return redirectWithCsp(new URL("/home", request.url));
    }
  }

  return continueRequest();
}

export const config = {
  matcher: [
    "/",
    "/student/login/:path*",
    "/student/signup/:path*",
    "/partner/login/:path*",
    "/partner/signup/:path*",
    "/forgot-password/:path*",
    "/reset-password/:path*",
    "/two-factor/setup/:path*",
    "/blog/:path*",
    "/invite/:path*",
    "/home/:path*",
    "/advertisements/:path*",
    "/users/:path*",
    "/scholarships/:path*",
    "/programs/:path*",
    "/short-courses/:path*",
    "/search/:path*",
    "/application/:path*",
    "/partner-commissions/:path*",
    "/transaction/:path*",
    "/documents/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/visitor-form/:path*",
    "/my-shortlist/:path*",
    "/my-applications/:path*",
    "/student-home/:path*",
    "/apply/:path*",
    "/messages/:path*",
    "/support",
    "/payments/:path*",
    "/profile/:path*",
    "/staff-workspace",
    "/staff-management/:path*",
  ],
};
