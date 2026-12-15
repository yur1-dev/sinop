import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";

const ADMIN_ROUTES = ["/api/accounts", "/api/debug", "/api/seed"];
const STAFF_ROUTES = ["/api/posts", "/api/daily-close"];
const PROTECTED_WRITES = ["/api/menu", "/api/orders"];
const WRITE_METHODS = ["POST", "PATCH", "PUT", "DELETE"];

// Attaches the verified session's tenantId/role/displayName onto the
// outgoing request as headers, so route handlers can read
// req.headers.get("x-tenant-id") instead of re-verifying the cookie
// themselves. Only call this once a session has actually been verified.
function withSessionHeaders(
  req: NextRequest,
  session: { role: string; tenantId: string; displayName: string },
) {
  const headers = new Headers(req.headers);
  for (const h of TRUSTED_HEADERS) headers.delete(h);
  headers.set("x-tenant-id", session.tenantId);
  headers.set("x-role", session.role);
  headers.set("x-display-name", session.displayName);
  return NextResponse.next({ request: { headers } });
}

// Security: these headers are only ever set by THIS middleware after verifying a
// session. Strip any copy a client sends, or anyone could pose as another business.
const TRUSTED_HEADERS = ["x-tenant-id", "x-role", "x-display-name"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const clean = new Headers(req.headers);
  for (const h of TRUSTED_HEADERS) clean.delete(h);
  const pass = () => NextResponse.next({ request: { headers: clean } });
  const method = req.method;

  if (pathname === "/api/accounts/login") return pass();
  if (pathname === "/api/auth/logout") return pass();
  if (pathname === "/api/shop-status" && method === "GET")
    return pass();
  if (pathname === "/api/menu" && method === "GET") return pass();
  if (pathname === "/api/orders" && method === "GET")
    return pass();
  if (pathname === "/api/orders" && method === "POST")
    return pass();
  if (pathname.match(/\/api\/orders\/[^/]+\/location/))
    return pass();
  if (pathname.match(/\/api\/orders\/[^/]+$/) && method === "GET")
    return pass();
  if (pathname.startsWith("/api/vouchers")) return pass();
  if (pathname.startsWith("/api/posts") && method === "GET")
    return pass();
  if (pathname.startsWith("/api/bulletin") && method === "GET")
    return pass();
  if (pathname.startsWith("/api/orders/stream")) return pass();

  const token = req.cookies.get("3s_session")?.value;
  const session = token ? await verifySession(token) : null;

  if (ADMIN_ROUTES.some((p) => pathname.startsWith(p))) {
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "admin")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return withSessionHeaders(req, session);
  }

  if (pathname === "/api/shop-status" && method === "POST") {
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "admin")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return withSessionHeaders(req, session);
  }

  if (STAFF_ROUTES.some((p) => pathname.startsWith(p))) {
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return withSessionHeaders(req, session);
  }

  if (
    PROTECTED_WRITES.some((p) => pathname.startsWith(p)) &&
    WRITE_METHODS.includes(method)
  ) {
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return withSessionHeaders(req, session);
  }

  // Not a route with an explicit auth requirement above, but if the
  // request happens to carry a valid session anyway, forward the
  // headers so the route can still use tenantId if it wants to.
  if (session) return withSessionHeaders(req, session);

  return pass();
}

export const config = {
  matcher: ["/api/:path*"],
};
