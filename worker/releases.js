const GITHUB_RELEASE_BASE = "https://github.com/ALL-FOR-ONE-TECH/ZC-Web/releases/download";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (url.pathname === "/" || url.pathname === "/health") {
      return new Response(JSON.stringify({ ok: true, service: "zc-releases" }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    // Expected path: /<tag>/<filename>, e.g. /v2.0.3/ZeroChannel-v2.0.3.msi
    const cleanPath = url.pathname.replace(/^\/+/, "");
    const parts = cleanPath.split("/");
    if (parts.length !== 2 || !parts[0] || !parts[1] || cleanPath.includes("..")) {
      return new Response("Not Found", { status: 404 });
    }

    const [tag, filename] = parts;
    const targetUrl = `${GITHUB_RELEASE_BASE}/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;

    const forwardHeaders = new Headers();
    const range = request.headers.get("Range");
    if (range) {
      forwardHeaders.set("Range", range);
    }
    forwardHeaders.set("User-Agent", "ZeroChannel-Release-CDN/1.0");

    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      redirect: "follow",
    });

    if (!upstream.ok) {
      return new Response(`Upstream error: ${upstream.status}`, { status: upstream.status });
    }

    const respHeaders = new Headers();
    for (const h of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "etag",
      "last-modified",
    ]) {
      const val = upstream.headers.get(h);
      if (val) respHeaders.set(h, val);
    }
    respHeaders.set("Content-Disposition", `attachment; filename="${filename}"`);
    respHeaders.set("Cache-Control", "public, max-age=86400");

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers: respHeaders,
    });
  },
};
