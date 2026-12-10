// A company's real logo by domain, fetched server-side and cached, so the browser never
// tells a third party which companies a user is looking at. 404 when there is no logo,
// and the caller falls back to a monogram.

const DOMAIN = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const WEEK = 60 * 60 * 24 * 7;

export async function GET(req: Request) {
  const d = (new URL(req.url).searchParams.get("d") ?? "").toLowerCase().replace(/^www\./, "");
  if (!DOMAIN.test(d)) return new Response(null, { status: 400 });
  const sources = [
    `https://www.google.com/s2/favicons?domain=${d}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${d}.ico`,
  ];
  for (const url of sources) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: WEEK } });
      const type = r.headers.get("content-type") ?? "";
      if (!r.ok || !/^image\//.test(type)) continue;
      const body = await r.arrayBuffer();
      // Google answers unknown domains with its 16px grey globe; skip anything that tiny.
      if (body.byteLength < 200) continue;
      return new Response(body, { headers: { "Content-Type": type, "Cache-Control": `public, max-age=${WEEK}, s-maxage=${WEEK * 4}, immutable` } });
    } catch { /* try the next source */ }
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": `public, max-age=${WEEK}` } });
}
