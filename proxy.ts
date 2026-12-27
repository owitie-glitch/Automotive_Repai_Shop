import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  if (
    process.env.NEXT_PUBLIC_INTAKE !== "next" ||
    process.env.NODE_ENV !== "production"
  ) {
    return NextResponse.next();
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const backend = url ? new URL(url).origin : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${backend}`,
    `connect-src 'self' ${backend}`,
    "frame-src https://www.google.com",
    "frame-ancestors 'none'",
    process.env.NEXT_PUBLIC_WORKSHOP_PREVIEW === "true"
      ? "form-action 'none'"
      : "form-action 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "private, no-store");
  if (
    process.env.NEXT_PUBLIC_WORKSHOP_PREVIEW === "true" ||
    request.nextUrl.pathname.startsWith("/admin")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}
export const config = {
  matcher: ["/((?!api/|_next/|images/|icon.svg|robots.txt|favicon.ico).*)"],
};
