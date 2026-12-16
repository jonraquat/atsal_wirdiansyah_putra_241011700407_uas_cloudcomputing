import { NextRequest, NextResponse } from "next/server";

function getAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
  return raw
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function resolveCorsOrigin(requestOrigin: string | null): string {
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes("*")) {
    return requestOrigin || "*";
  }
  if (requestOrigin) {
    const normalized = requestOrigin.trim().replace(/\/+$/, "");
    if (allowedOrigins.includes(normalized)) {
      return normalized;
    }
    if (
      process.env.ALLOW_VERCEL_PREVIEWS === "true" &&
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)
    ) {
      return normalized;
    }
  }
  return allowedOrigins[0] || "http://localhost:3000";
}

function applySecurityAndCorsHeaders(
  response: NextResponse,
  requestOrigin: string | null
): NextResponse {
  const originToSet = resolveCorsOrigin(requestOrigin);

  response.headers.set("Access-Control-Allow-Origin", originToSet);
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Vary", "Origin");

  // Helmet-like security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "cross-origin");

  return response;
}

export function middleware(request: NextRequest): NextResponse {
  const requestOrigin = request.headers.get("origin");

  if (request.method === "OPTIONS") {
    const preflight = new NextResponse(null, { status: 204 });
    return applySecurityAndCorsHeaders(preflight, requestOrigin);
  }

  const response = NextResponse.next();
  return applySecurityAndCorsHeaders(response, requestOrigin);
}

export const config = {
  matcher: ["/api/:path*"],
};
