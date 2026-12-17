import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, AT_COOKIE } from "@/lib/config";

/**
 * Browser → Next → API proxy. The browser never sees the access token: it lives in an httpOnly cookie
 * and is attached here. Only /v1 paths are forwarded, and writes must come from this site's own pages.
 */
async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  if (path[0] !== "v1" || path.some((p) => p === ".." || p.includes("\\"))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  }
  const headers = new Headers();
  const at = (await cookies()).get(AT_COOKIE)?.value;
  if (at) headers.set("Authorization", `Bearer ${at}`);
  const ct = req.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  const url = `${API_URL}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;
  const init: RequestInit & { duplex?: "half" } = { method: req.method, headers, cache: "no-store" };
  if (!["GET", "HEAD"].includes(req.method)) {
    init.body = req.body;
    init.duplex = "half";
  }
  const r = await fetch(url, init);
  const out = new Headers();
  for (const h of ["content-type", "content-disposition", "content-length", "cache-control"]) {
    const v = r.headers.get(h);
    if (v) out.set(h, v);
  }
  return new NextResponse(r.body, { status: r.status, headers: out });
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
