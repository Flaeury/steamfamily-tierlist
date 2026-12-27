import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC_PAGES = new Set(["/login", "/register", "/esqueci"]);
const PUBLIC_API = new Set(["/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/auth/reset"]);

// Primeira barreira contra rajadas, antes de chegar no banco. Cada instância tem
// a sua contagem; os limites que valem para todas ficam em lib/http.ts.
const WINDOW = 60_000;
const MAX_PER_WINDOW = 600;
const hits = new Map<string, { n: number; reset: number }>();

function flooded(ip: string) {
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { n: 1, reset: now + WINDOW });
    return false;
  }
  return ++entry.n > MAX_PER_WINDOW;
}

function csp(nonce: string) {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.steamstatic.com https://*.supabase.co",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

  if (flooded(ip)) {
    return new NextResponse("Muitas requisições. Espere um minuto.", { status: 429, headers: { "Retry-After": "60" } });
  }

  // Bloqueia envios disparados por outros sites (CSRF).
  if (isApi && req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    let sameSite = false;
    try {
      sameSite = !!origin && new URL(origin).host === req.headers.get("host");
    } catch {}
    if (!sameSite) return NextResponse.json({ error: "Origem não permitida" }, { status: 403 });
  }

  if (!PUBLIC_PAGES.has(pathname) && !PUBLIC_API.has(pathname)) {
    let ok = false;
    const token = req.cookies.get("session")?.value;
    if (token) {
      try {
        await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET), { algorithms: ["HS256"] });
        ok = true;
      } catch {}
    }
    if (!ok) {
      if (isApi) return NextResponse.json({ error: "Entre na sua conta primeiro" }, { status: 401 });
      const url = new URL("/login", req.url);
      if (pathname !== "/") url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const policy = csp(nonce);
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", policy);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)"],
};
