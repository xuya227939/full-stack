import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { LOCALE_CODES } from "@/lib/locales";
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
      secureCookie: request.nextUrl.protocol === "https:",
    });
    if (token?.role !== "admin") {
      if (path.startsWith("/api/"))
        return NextResponse.json(
          { error: "Administrator access required" },
          { status: 403 },
        );
      const url = new URL("/en/signin", request.url);
      url.searchParams.set("callbackUrl", path);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }
  if (
    path.startsWith("/api/") ||
    path.startsWith("/_next/") ||
    /\.[^/]+$/.test(path)
  )
    return NextResponse.next();
  const locale = LOCALE_CODES.find(
    (l) => path === `/${l}` || path.startsWith(`/${l}/`),
  );
  const headers = new Headers(request.headers);
  headers.set("x-locale", locale || "en");
  if (locale) return NextResponse.next({ request: { headers } });
  const url = request.nextUrl.clone();
  url.pathname = `/en${path === "/" ? "" : path}`;
  return NextResponse.rewrite(url, { request: { headers } });
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
