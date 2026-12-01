import { NextRequest } from "next/server";
export const dynamic = "force-dynamic";
async function proxy(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (origin && new URL(origin).host !== host)
      return Response.json(
        { message: "허용되지 않은 요청입니다." },
        { status: 403 },
      );
  }
  const { path } = await params;
  const base = process.env.API_INTERNAL_URL;
  if (!base)
    return Response.json(
      { message: "API_INTERNAL_URL을 설정하세요." },
      { status: 503 },
    );
  const url = new URL(
    "/api/" + path.map(encodeURIComponent).join("/") + req.nextUrl.search,
    base,
  );
  const headers = new Headers();
  for (const key of ["content-type", "cookie", "origin"]) {
    const v = req.headers.get(key);
    if (v) headers.set(key, v);
  }
  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method)
        ? undefined
        : await req.arrayBuffer(),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    const output = new Headers();
    for (const key of ["content-type", "content-disposition"]) {
      const v = upstream.headers.get(key);
      if (v) output.set(key, v);
    }
    for (const cookie of upstream.headers.getSetCookie())
      output.append("set-cookie", cookie);
    output.set("cache-control", "no-store");
    return new Response(upstream.body, {
      status: upstream.status,
      headers: output,
    });
  } catch {
    return Response.json(
      { message: "백엔드에 연결할 수 없습니다. 잠시 후 다시 시도하세요." },
      { status: 502 },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
