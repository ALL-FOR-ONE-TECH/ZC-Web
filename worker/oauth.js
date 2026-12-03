function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function jsonResponse(data, status = 200, env = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(env),
    },
  });
}

function isAllowedLoopbackRedirect(uri) {
  try {
    const parsed = new URL(uri);
    const isLoopback =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    return (
      parsed.protocol === "http:" &&
      isLoopback &&
      parsed.pathname === "/api/cloud/gdrive/callback"
    );
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return jsonResponse(
        {
          ok: true,
          service: "zc-oauth-broker",
          configured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
        },
        200,
        env
      );
    }

    if (url.pathname === "/api/gdrive/token" && request.method === "POST") {
      if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
        return jsonResponse(
          { error: "oauth_not_configured", error_description: "Broker missing Google OAuth credentials" },
          503,
          env
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "invalid_request", error_description: "Invalid JSON body" }, 400, env);
      }

      const code = typeof body?.code === "string" ? body.code.trim() : "";
      const redirectUri =
        typeof body?.redirect_uri === "string"
          ? body.redirect_uri.trim()
          : "http://localhost:9090/api/cloud/gdrive/callback";
      const codeVerifier =
        typeof body?.code_verifier === "string" ? body.code_verifier.trim() : "";

      if (!code) {
        return jsonResponse({ error: "invalid_request", error_description: "Missing authorization code" }, 400, env);
      }
      if (!isAllowedLoopbackRedirect(redirectUri)) {
        return jsonResponse({ error: "invalid_request", error_description: "Disallowed redirect_uri" }, 400, env);
      }

      const form = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      });
      if (codeVerifier) {
        form.set("code_verifier", codeVerifier);
      }

      const googleResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const text = await googleResp.text();
      return new Response(text, {
        status: googleResp.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...corsHeaders(env),
        },
      });
    }

    if (url.pathname === "/api/gdrive/refresh" && request.method === "POST") {
      if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
        return jsonResponse(
          { error: "oauth_not_configured", error_description: "Broker missing Google OAuth credentials" },
          503,
          env
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "invalid_request", error_description: "Invalid JSON body" }, 400, env);
      }

      const refreshToken =
        typeof body?.refresh_token === "string" ? body.refresh_token.trim() : "";
      if (!refreshToken) {
        return jsonResponse({ error: "invalid_request", error_description: "Missing refresh_token" }, 400, env);
      }

      const form = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      });

      const googleResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const text = await googleResp.text();
      return new Response(text, {
        status: googleResp.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...corsHeaders(env),
        },
      });
    }

    return jsonResponse({ ok: false, error: "Not found" }, 404, env);
  },
};
