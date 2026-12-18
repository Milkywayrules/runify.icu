import { type NextRequest, NextResponse } from "next/server";

/**
 * AD-12: the browser sees one origin. Targets are read per request so one image runs anywhere.
 * Only /notify/api is forwarded; the service's /internal routes stay private.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const target = pathname.startsWith("/notify/")
    ? (process.env.NOTIFICATIONS_INTERNAL_URL ?? "http://127.0.0.1:3102")
    : (process.env.SERVER_INTERNAL_URL ?? "http://127.0.0.1:3101");
  return NextResponse.rewrite(new URL(pathname + search, target));
}

export const config = { matcher: ["/api/:path*", "/notify/api/:path*"] };
