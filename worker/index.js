const GOAL_DEFAULT_CENTS = 500;

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Hub-Signature-256, X-GitHub-Event",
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

function constantTimeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyGitHubSignature(secret, rawBody, signatureHeader) {
  if (!secret || !signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const expectedHex = signatureHeader.slice(7).trim().toLowerCase();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
  const actualHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return constantTimeEqualHex(actualHex, expectedHex);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return jsonResponse({ ok: true, service: "zc-web-sponsors" }, 200, env);
    }

    // Public: List verified sponsors & monthly D1 maintenance progress
    if (url.pathname === "/api/sponsors" && request.method === "GET") {
      try {
        const goalCents = parseInt(env.MONTHLY_GOAL_CENTS || `${GOAL_DEFAULT_CENTS}`, 10);
        const { results } = await env.DB.prepare(
          `SELECT github_login, display_name, avatar_url, tier_name, monthly_cents, is_one_time, status, note, updated_at
           FROM sponsors
           WHERE status = 'active'
           ORDER BY monthly_cents DESC, updated_at DESC
           LIMIT 100`
        ).all();

        const totalCents = (results || []).reduce(
          (sum, row) => sum + (Number(row.monthly_cents) || 0),
          0
        );

        return jsonResponse(
          {
            ok: true,
            monthly_goal_cents: goalCents,
            monthly_funded_cents: totalCents,
            sponsor_count: (results || []).length,
            sponsors: results || [],
          },
          200,
          env
        );
      } catch (err) {
        return jsonResponse({ ok: false, error: "Database query failed" }, 500, env);
      }
    }

    // GitHub Sponsors Webhook (verified via X-Hub-Signature-256)
    if (url.pathname === "/api/webhooks/github-sponsors" && request.method === "POST") {
      const secret = (env.GITHUB_SPONSORS_WEBHOOK_SECRET || "").trim();
      const rawBody = await request.text();
      const sigHeader = request.headers.get("X-Hub-Signature-256") || "";
      const ghEvent = request.headers.get("X-GitHub-Event") || "";

      const valid = await verifyGitHubSignature(secret, rawBody, sigHeader);
      if (!valid) {
        return jsonResponse({ ok: false, error: "Invalid webhook signature" }, 401, env);
      }

      if (ghEvent === "ping") {
        return jsonResponse({ ok: true, pong: true }, 200, env);
      }

      if (ghEvent !== "sponsorship") {
        return jsonResponse({ ok: true, ignored_event: ghEvent }, 200, env);
      }

      let payload;
      try {
        payload = JSON.parse(rawBody);
      } catch (_) {
        return jsonResponse({ ok: false, error: "Invalid JSON" }, 400, env);
      }

      const action = payload.action || "";
      const sp = payload.sponsorship || {};
      const sponsorEntity = sp.sponsor || {};
      const login = (sponsorEntity.login || "").trim();
      if (!login) {
        return jsonResponse({ ok: false, error: "Missing sponsor login" }, 400, env);
      }

      const privacy = (sp.privacy_level || "public").toLowerCase();
      const isPrivate = privacy === "private";
      const displayName = isPrivate ? "Anonymous Sponsor" : sponsorEntity.name || login;
      const avatarUrl = isPrivate ? "" : sponsorEntity.avatar_url || "";
      const tier = sp.tier || {};
      const tierName = tier.name || "Supporter";
      const monthlyCents = Number(tier.monthly_price_in_cents || 0);
      const isOneTime = tier.is_one_time ? 1 : 0;
      const now = new Date().toISOString();

      let status = "active";
      if (action === "cancelled") {
        status = "cancelled";
      }

      await env.DB.prepare(
        `INSERT INTO sponsors (github_login, display_name, avatar_url, tier_name, monthly_cents, is_one_time, status, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT(github_login) DO UPDATE SET
           display_name = excluded.display_name,
           avatar_url = excluded.avatar_url,
           tier_name = excluded.tier_name,
           monthly_cents = excluded.monthly_cents,
           is_one_time = excluded.is_one_time,
           status = excluded.status,
           updated_at = excluded.updated_at`
      )
        .bind(
          isPrivate ? `private_${login.slice(0, 4)}` : login,
          displayName,
          avatarUrl,
          tierName,
          monthlyCents,
          isOneTime,
          status,
          now
        )
        .run();

      return jsonResponse({ ok: true, action, status, tier: tierName }, 200, env);
    }

    return jsonResponse({ ok: false, error: "Not found" }, 404, env);
  },
};
