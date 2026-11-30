(() => {
  const apiBase = (window.ZC_SPONSOR_API || "").replace(/\/+$/, "");
  const endpoint = `${apiBase}/api/sponsors`;

  const goalLabel = document.getElementById("goal-label");
  const goalPercent = document.getElementById("goal-percent");
  const goalFill = document.getElementById("goal-fill");
  const goalProgressbar = document.getElementById("goal-progressbar");
  const sponsorCountLabel = document.getElementById("sponsor-count-label");
  const apiStatusLabel = document.getElementById("api-status-label");
  const sponsorsGrid = document.getElementById("sponsors-grid");
  const refreshBtn = document.getElementById("refresh-sponsors-btn");

  function formatUsd(cents) {
    const num = Number(cents) || 0;
    return `$${(num / 100).toFixed(num % 100 === 0 ? 0 : 2)}`;
  }

  function setStatus(text, tone) {
    apiStatusLabel.textContent = text;
    apiStatusLabel.className = `mono status-pill ${tone || ""}`.trim();
  }

  function renderSponsors(sponsors) {
    sponsorsGrid.replaceChildren();

    if (!Array.isArray(sponsors) || sponsors.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent =
        "No sponsors recorded yet — be the first to sponsor Zero-Channel's $5/mo Cloudflare D1 relay!";
      sponsorsGrid.appendChild(empty);
      return;
    }

    for (const s of sponsors) {
      const card = document.createElement("div");
      card.className = "sponsor-card";

      if (s.avatar_url) {
        const img = document.createElement("img");
        img.className = "sponsor-avatar";
        img.src = s.avatar_url;
        img.alt = s.display_name || "Sponsor";
        img.loading = "lazy";
        card.appendChild(img);
      } else {
        const fallback = document.createElement("div");
        fallback.className = "sponsor-avatar";
        const initial = (s.display_name || "S").trim().charAt(0).toUpperCase();
        fallback.textContent = initial || "S";
        card.appendChild(fallback);
      }

      const info = document.createElement("div");
      info.className = "sponsor-info";

      const nameEl = document.createElement("div");
      nameEl.className = "sponsor-name";
      nameEl.textContent = s.display_name || s.github_login || "Sponsor";

      const tierEl = document.createElement("div");
      tierEl.className = "sponsor-tier";
      const cadence = s.is_one_time ? "One-time" : "/mo";
      const amountText = s.monthly_cents ? `${formatUsd(s.monthly_cents)}${cadence}` : "Active";
      const tierName = s.tier_name ? `${s.tier_name} • ` : "";
      tierEl.textContent = `${tierName}${amountText}`;

      info.appendChild(nameEl);
      info.appendChild(tierEl);
      card.appendChild(info);
      sponsorsGrid.appendChild(card);
    }
  }

  async function loadSponsors() {
    setStatus("Syncing D1…", "");
    try {
      const res = await fetch(endpoint, { headers: { Accept: "application/json" } });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const goalCents = Number(data.monthly_goal_cents) || 500;
      const fundedCents = Number(data.monthly_funded_cents) || 0;
      const pct = Math.min(100, Math.round((fundedCents / goalCents) * 100));
      const count = Number(data.sponsor_count) || 0;

      goalLabel.textContent = `${formatUsd(fundedCents)} / ${formatUsd(goalCents)} monthly Cloudflare D1 goal`;
      goalPercent.textContent = `${pct}%`;
      goalFill.style.width = `${pct}%`;
      goalProgressbar.setAttribute("aria-valuenow", String(pct));
      sponsorCountLabel.textContent = `${count} active ${count === 1 ? "sponsor" : "sponsors"}`;
      setStatus("Live from Cloudflare D1", "ok");
      renderSponsors(data.sponsors || []);
    } catch (err) {
      goalLabel.textContent = "$0 / $5 monthly Cloudflare D1 goal";
      goalPercent.textContent = "0%";
      goalFill.style.width = "0%";
      goalProgressbar.setAttribute("aria-valuenow", "0");
      sponsorCountLabel.textContent = "Worker not connected yet";
      setStatus("Awaiting Worker deploy", "warn");

      sponsorsGrid.replaceChildren();
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent =
        "Deploy the Cloudflare Worker + D1 (see README.md) to show live verified GitHub Sponsors here.";
      sponsorsGrid.appendChild(empty);
    }
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadSponsors);
  }

  loadSponsors();
})();
