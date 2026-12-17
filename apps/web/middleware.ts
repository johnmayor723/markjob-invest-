import { NextResponse, type NextRequest } from "next/server";
import { API_URL, AT_COOKIE, RT_COOKIE } from "./lib/config";
import { cookieOpts } from "./lib/cookies";

function expSoon(token?: string) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000 < Date.now() + 30_000;
  } catch {
    return true;
  }
}


/** Keeps the session alive: refreshes the short-lived access token before pages and the proxy read it. */
export async function middleware(req: NextRequest) {
  const at = req.cookies.get(AT_COOKIE)?.value;
  const rt = req.cookies.get(RT_COOKIE)?.value;
  const protectedPath = /^\/(portal|admin|agent)(\/|$)/.test(req.nextUrl.pathname);

  if (expSoon(at) && rt) {
    const r = await fetch(`${API_URL}/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: rt }),
    }).catch(() => null);
    if (r?.ok) {
      const t = (await r.json()) as { accessToken: string; refreshToken: string; expiresIn: number };
      // Make the new token visible to this request's server components and route handlers
      req.cookies.set(AT_COOKIE, t.accessToken);
      req.cookies.set(RT_COOKIE, t.refreshToken);
      const res = NextResponse.next({ request: { headers: req.headers } });
      res.cookies.set(AT_COOKIE, t.accessToken, cookieOpts(t.expiresIn));
      res.cookies.set(RT_COOKIE, t.refreshToken, cookieOpts(30 * 864e2));
      return res;
    }
    if (r && r.status === 401) {
      const res = protectedPath ? NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url)) : NextResponse.next();
      res.cookies.delete(AT_COOKIE);
      res.cookies.delete(RT_COOKIE);
      return res;
    }
  }
  if (protectedPath && !rt) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|img/|tour/|favicon.ico|robots.txt|sitemap.xml).*)"] };
