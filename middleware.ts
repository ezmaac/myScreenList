import { NextResponse, type NextRequest } from "next/server";

// Friend share links: /s/<token>/title/5 shows /title/5 read-only. The token is checked by viewer() in lib/auth.ts.
export function middleware(req: NextRequest) {
  const m = req.nextUrl.pathname.match(/^\/s\/([\w-]+)(\/.*)?$/);
  if (!m) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = m[2] || "/";
  const headers = new Headers(req.headers);
  headers.set("x-share-token", m[1]);
  return NextResponse.rewrite(url, { request: { headers } });
}
export const config = { matcher: "/s/:path*" };
