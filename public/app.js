(() => {
  "use strict";
  const apiBase = (window.ZC_SPONSOR_API || "").replace(/\/+$/, "");
  const endpoint = `${apiBase}/api/sponsors`;

  /* ── DOM refs ── */
  const goalLabel = document.getElementById("goal-label");
  const goalPercent = document.getElementById("goal-percent");
  const goalFill = document.getElementById("goal-fill");
  const goalProgressbar = document.getElementById("goal-progressbar");
  const sponsorCountLabel = document.getElementById("sponsor-count-label");
  const apiStatusLabel = document.getElementById("api-status-label");
  const sponsorsGrid = document.getElementById("sponsors-grid");
  const refreshBtn = document.getElementById("refresh-sponsors-btn");

  /* ── OS Download Tabs ── */
  const RELEASE_BASE = "https://github.com/ALL-FOR-ONE-TECH/ZC-Web/releases/latest/download";
  const RELEASES_PAGE = "https://github.com/ALL-FOR-ONE-TECH/ZC-Web/releases";

  const OS_DATA = {
    windows: {
      arch: "Windows 10/11 • x86_64 & ARM64",
      title: "Zero-Channel for Windows",
      desc: "The MSI is the recommended Windows download. Setup EXE and portable builds are available below. Supports ~2s Direct Self-Swap and native DXGI 60FPS screen capture.",
      btn: "⬇ Download MSI — Recommended",
      url: `${RELEASE_BASE}/ZeroChannel-v2.0.3.msi`,
      links: [
        { label: "Setup .exe alternative", url: `${RELEASE_BASE}/ZeroChannelSetup.exe` },
        { label: "Portable x64 .exe", url: `${RELEASE_BASE}/zero-channel-windows-x86_64.exe` },
        { label: "ARM64 .exe", url: `${RELEASE_BASE}/zero-channel-windows-arm64.exe` },
        { label: "ARM64 .zip", url: `${RELEASE_BASE}/zero-channel-windows-arm64.zip` },
        { label: "All Releases ↗", url: RELEASES_PAGE, external: true }
      ],
      code:
        "1. Check latest.json (Ed25519 + SHA-256)\n" +
        "2. Rename zero-channel.exe → .old\n" +
        "3. Move new zero-channel.exe into place\n" +
        "4. Launch new build & clean .old"
    },
    macos: {
      arch: "macOS • Apple Silicon (arm64) & Intel (x86_64)",
      title: "Zero-Channel for macOS",
      desc: "Native .app bundle with Metal-accelerated egui rendering and CoreAudio 48kHz Opus voice. Preserves bundle code-signing during ~2s Direct Self-Updates.",
      btn: "⬇ Download macOS (.app .zip)",
      url: `${RELEASE_BASE}/zero-channel-macos-universal.zip`,
      links: [
        { label: "Universal Binary", url: `${RELEASE_BASE}/zero-channel-macos-universal` },
        { label: "All Releases ↗", url: RELEASES_PAGE, external: true }
      ],
      code:
        "1. Verify Zero-Channel.app.new signature\n" +
        "2. Swap Zero-Channel.app → .old\n" +
        "3. Move .new → Zero-Channel.app\n" +
        "4. Run open -n Zero-Channel.app & exit"
    },
    linux: {
      arch: "Linux • x86_64 AppImage & Binary",
      title: "Zero-Channel for Linux",
      desc: "Lightweight native binary with Wayland/X11 egui rendering and ALSA/PipeWire audio. Atomic inode replacement updates the binary in place with zero downtime.",
      btn: "⬇ Download Linux (.tar.gz)",
      url: `${RELEASE_BASE}/zero-channel-linux-x86_64.tar.gz`,
      links: [
        { label: "Raw ELF Binary", url: `${RELEASE_BASE}/zero-channel-linux-x86_64` },
        { label: "All Releases ↗", url: RELEASES_PAGE, external: true }
      ],
      code:
        "1. Verify Ed25519 signature + SHA-256\n" +
        "2. chmod +x zero-channel.new\n" +
        "3. Atomic rename(new_bin, current_exe)\n" +
        "4. Spawn updated binary & exit"
    }
  };

  function renderHintLinks(dlHint, links) {
    if (!dlHint || !Array.isArray(links)) return;
    dlHint.replaceChildren(document.createTextNode("Also: "));
    links.forEach((item, idx) => {
      if (idx > 0) dlHint.appendChild(document.createTextNode(" · "));
      const a = document.createElement("a");
      a.href = item.url;
      a.textContent = item.label;
      if (item.external) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.setAttribute("download", "");
      }
      dlHint.appendChild(a);
    });
  }

  function setupOsTabs() {
    const tabs = document.querySelectorAll(".os-tab");
    const dlArch = document.getElementById("dl-arch");
    const dlTitle = document.getElementById("dl-title");
    const dlDesc = document.getElementById("dl-desc");
    const dlBtn = document.getElementById("dl-btn");
    const dlHint = document.getElementById("dl-hint");
    const dlCode = document.getElementById("dl-code");
    if (!tabs.length || !dlArch) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-os");
        const cfg = OS_DATA[key];
        if (!cfg) return;
        tabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle("active", isActive);
          t.setAttribute("aria-selected", isActive ? "true" : "false");
        });
        dlArch.textContent = cfg.arch;
        dlTitle.textContent = cfg.title;
        dlDesc.textContent = cfg.desc;
        dlBtn.textContent = cfg.btn;
        dlBtn.href = cfg.url;
        dlBtn.setAttribute("download", "");
        renderHintLinks(dlHint, cfg.links);
        dlCode.textContent = cfg.code;
      });
    });
  }

  /* ── Screenshot Gallery Tabs ── */
  const GALLERY_DATA = {
    mesh: {
      src: "./assets/app-preview.png",
      alt: "Zero-Channel Sovereign Mesh chat interface showing encrypted channels, Cloudflare tunnel status, and Memory Guard telemetry",
      caption: "Sovereign Mesh — #general E2EE, Cloudflare Tunnel & Utility Inspector"
    },
    voice: {
      src: "./assets/screenshot-voice.png",
      alt: "Zero-Channel Voice Stage with 48kHz Opus E2EE, cpal WASAPI, voice isolation, Share Screen, server members, and RAM 366.8 MB Memory Guard",
      caption: "Voice Lounge — 48kHz Opus E2EE, DXGI Share Screen, Voice Isolation, Memory Guard"
    },
    files: {
      src: "./assets/feature-file-vault.png",
      alt: "Zero-Channel File Drive and Sovereign Vault browser with local drives, filters, and encrypted vault",
      caption: "File Drive & Sovereign Vault — Local & Shared Drives, HTTP 206 Streaming"
    },
    cloud: {
      src: "./assets/feature-cloud-gateway.png",
      alt: "Zero-Channel Cloud Gateway with Google Drive 15 GB Sovereign Vault, AWS S3, and encrypted .zc_vault snapshots",
      caption: "Cloud Gateway — AES-256-GCM Client-Side Sharding for Google Drive & S3"
    },
    bot: {
      src: "./assets/feature-ipc-workspace.png",
      alt: "Zero-Channel IPC Developer Workspace showing IPC Host Port, Active Extensions, Two-Layer access model, Registered CLI Bots, and Visual Terminal",
      caption: "IPC Developer Workspace — JSON-RPC 2.0 Guard, Visual Terminal, Scoped Permissions"
    },
    friends: {
      src: "./assets/feature-friends-peers.png",
      alt: "Zero-Channel Friends and Peers Hub with E2EE Mesh, direct P2P calling, ping, and peer management",
      caption: "Friends & Peers Hub — Direct P2P Handshake Verified & Blind Rendezvous"
    },
    settings: {
      src: "./assets/feature-node-settings.png",
      alt: "Zero-Channel Node Settings with Audio DSP Mode, Protected Youth Shield, Network Traffic, DoS/DDoS Defense, and Updates",
      caption: "Node Settings — Protected Youth Shield, Live Traffic Telemetry & DoS Defense"
    }
  };

  function setupGalleryTabs() {
    const tabs = document.querySelectorAll(".gallery-tab");
    const img = document.getElementById("gallery-img");
    const caption = document.getElementById("gallery-caption");
    if (!tabs.length || !img || !caption) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-gallery");
        const cfg = GALLERY_DATA[key];
        if (!cfg) return;
        tabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle("active", isActive);
          t.setAttribute("aria-selected", isActive ? "true" : "false");
        });
        img.src = cfg.src;
        img.alt = cfg.alt;
        caption.textContent = cfg.caption;
      });
    });
  }

  /* ── Mobile Nav Toggle ── */
  function setupNavToggle() {
    const toggle = document.getElementById("nav-toggle");
    const nav = document.querySelector(".nav");
    if (!toggle || !nav) return;
    const setOpen = (isOpen) => {
      nav.classList.toggle("open", isOpen);
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    };
    toggle.addEventListener("click", () => {
      setOpen(!nav.classList.contains("open"));
    });
    // Close on nav link click
    nav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setOpen(false));
    });
  }

  /* ── Sponsor API ── */
  function formatUsd(cents) {
    const num = Number(cents) || 0;
    return `$${(num / 100).toFixed(num % 100 === 0 ? 0 : 2)}`;
  }

  function setStatus(text, tone) {
    if (!apiStatusLabel) return;
    apiStatusLabel.textContent = text;
    apiStatusLabel.className = `mono status-pill ${tone || ""}`.trim();
  }

  function renderSponsors(sponsors) {
    if (!sponsorsGrid) return;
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
        fallback.textContent = (s.display_name || "S").trim().charAt(0).toUpperCase() || "S";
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
    if (!goalLabel) return;
    setStatus("Syncing D1…", "");
    try {
      const res = await fetch(endpoint, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const goalCents = Number(data.monthly_goal_cents) || 500;
      const fundedCents = Number(data.monthly_funded_cents) || 0;
      const pct = Math.min(100, Math.round((fundedCents / goalCents) * 100));
      const count = Number(data.sponsor_count) || 0;

      goalLabel.textContent = `${formatUsd(fundedCents)} / ${formatUsd(goalCents)} monthly D1 goal`;
      goalPercent.textContent = `${pct}%`;
      goalFill.style.width = `${pct}%`;
      goalProgressbar.setAttribute("aria-valuenow", String(pct));
      sponsorCountLabel.textContent = `${count} active ${count === 1 ? "sponsor" : "sponsors"}`;
      setStatus("Live from Cloudflare D1", "ok");
      renderSponsors(data.sponsors || []);
    } catch (_err) {
      goalLabel.textContent = "$0 / $5 monthly Cloudflare D1 & Relay goal";
      goalPercent.textContent = "0%";
      goalFill.style.width = "0%";
      goalProgressbar.setAttribute("aria-valuenow", "0");
      sponsorCountLabel.textContent = "Free Tier Active (100k req/day)";
      setStatus("Community Funded", "ok");

      if (sponsorsGrid) {
        sponsorsGrid.replaceChildren();
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent =
          "Be the first verified sponsor — every contribution upgrades D1 relay capacity and funds mobile & multi-platform development.";
        sponsorsGrid.appendChild(empty);
      }
    }
  }

  /* ── Screenshot Lightbox ── */
  function setupLightbox() {
    const lightbox = document.getElementById("lightbox");
    const backdrop = document.getElementById("lightbox-backdrop");
    const closeBtn = document.getElementById("lightbox-close");
    const lbImg = document.getElementById("lightbox-img");
    const lbCaption = document.getElementById("lightbox-caption");
    if (!lightbox || !lbImg || !lbCaption) return;

    function open(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt || "Zero-Channel Screenshot";
      lbCaption.textContent = alt || "";
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    }

    function close() {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      lbImg.src = "";
    }

    document.querySelectorAll("[data-zoom-src]").forEach((el) => {
      el.addEventListener("click", () => {
        open(el.getAttribute("data-zoom-src"), el.getAttribute("data-zoom-alt"));
      });
    });

    if (backdrop) backdrop.addEventListener("click", close);
    if (closeBtn) closeBtn.addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) {
        close();
      }
    });
  }

  /* ── OS Auto-Detection ── */
  function detectOs() {
    const ua = (navigator.userAgent || "").toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (plat.includes("mac") || ua.includes("mac os")) return "macos";
    if (plat.includes("linux") || ua.includes("linux")) return "linux";
    return "windows";
  }

  function applyOsAutoDetect() {
    const os = detectOs();
    const labels = {
      windows: "⬇ Download Windows MSI — Recommended",
      macos: "⬇ Download Free for macOS (Apple Silicon / Intel)",
      linux: "⬇ Download Free for Linux (x86_64)"
    };
    const directUrl = (OS_DATA[os] && OS_DATA[os].url) || OS_DATA.windows.url;
    const heroBtn = document.getElementById("hero-dl-btn");
    const closingBtn = document.getElementById("closing-dl-btn");
    if (heroBtn) {
      heroBtn.textContent = labels[os];
      heroBtn.href = directUrl;
      heroBtn.setAttribute("download", "");
    }
    if (closingBtn) {
      closingBtn.textContent = labels[os];
      closingBtn.href = directUrl;
      closingBtn.setAttribute("download", "");
    }

    const matchingTab = document.querySelector(`.os-tab[data-os="${os}"]`);
    if (matchingTab) matchingTab.click();
  }

  /* ── Interactive Sovereign Proof Lab ── */
  function setupProofLab() {
    const aliasInput = document.getElementById("alias-input");
    const handleOutput = document.getElementById("handle-output");
    const pubkeyPreview = document.getElementById("pubkey-preview");

    async function deriveHandle() {
      if (!aliasInput || !handleOutput || !pubkeyPreview) return;
      const raw = (aliasInput.value || "node").trim().replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 18) || "node";
      try {
        const enc = new TextEncoder().encode(`zc-ed25519:${raw.toLowerCase()}`);
        const buf = await crypto.subtle.digest("SHA-256", enc);
        const bytes = Array.from(new Uint8Array(buf));
        const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
        handleOutput.textContent = `@${raw}#${hex.slice(0, 4)}`;
        pubkeyPreview.textContent = `ed25519: ${hex.slice(0, 12)}...${hex.slice(-6)} (local custody only)`;
      } catch (_err) {
        handleOutput.textContent = `@${raw}#bb24`;
      }
    }

    if (aliasInput) {
      aliasInput.addEventListener("input", deriveHandle);
      deriveHandle();
    }

    const wireBtns = document.querySelectorAll(".wire-btn");
    const wirePayload = document.getElementById("wire-payload");
    const meshPacket = document.getElementById("mesh-packet");
    const meshRelaySub = document.getElementById("mesh-relay-sub");

    const WIRE_MODES = {
      relay: {
        packet: "Noise_IKpsk2 + ChaCha20",
        relaySub: "Blind Beacon Only",
        payload: '{ "beacon": "hmac_sha256(9a4f...c812)", "cipher": "0x7e2b91... (unreadable)" }'
      },
      peer: {
        packet: "Decrypted Locally",
        relaySub: "Zero Plaintext Access",
        payload: '{ "from": "@mr.v2k#bb24", "voice": "48kHz Opus", "msg": "Ready for deploy." }'
      }
    };

    wireBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-wire");
        const cfg = WIRE_MODES[mode];
        if (!cfg || !wirePayload || !meshPacket || !meshRelaySub) return;
        wireBtns.forEach((b) => b.classList.toggle("active", b === btn));
        meshPacket.textContent = cfg.packet;
        meshRelaySub.textContent = cfg.relaySub;
        wirePayload.textContent = cfg.payload;
      });
    });
  }

  /* ── Command Palette (Ctrl+K / Cmd+K) ── */
  function setupCommandPalette() {
    const modal = document.getElementById("cmdk-modal");
    const trigger = document.getElementById("cmdk-trigger");
    const backdrop = document.getElementById("cmdk-backdrop");
    const closeBtn = document.getElementById("cmdk-close");
    const input = document.getElementById("cmdk-input");
    const list = document.getElementById("cmdk-list");
    if (!modal || !input || !list) return;

    const COMMANDS = [
      { label: "Sovereign Standard & Proof Lab", tag: "#sovereignty", href: "#sovereignty" },
      { label: "Features & Modules", tag: "#features", href: "#features" },
      { label: "Interactive Screenshot Showcase", tag: "#screenshots", href: "#screenshots" },
      { label: "Head-to-Head Matrix", tag: "#compare", href: "#compare" },
      { label: "Download Zero-Channel", tag: "#download", href: "#download" },
      { label: "Sponsor $5/mo Cloudflare D1", tag: "#sponsor", href: "#sponsor" },
      { label: "Privacy Policy", tag: "Legal", href: "./privacy.html" },
      { label: "Terms of Use", tag: "Legal", href: "./terms.html" },
      { label: "GitHub Releases", tag: "External", href: "https://github.com/ALL-FOR-ONE-TECH/ZC-Web/releases", external: true }
    ];

    function render(filter) {
      const q = (filter || "").toLowerCase().trim();
      list.replaceChildren();
      const matches = COMMANDS.filter((c) => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q));
      for (const item of matches) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cmdk-item";
        const lbl = document.createElement("span");
        lbl.textContent = item.label;
        const tag = document.createElement("span");
        tag.className = "cmdk-tag mono";
        tag.textContent = item.tag;
        btn.appendChild(lbl);
        btn.appendChild(tag);
        btn.addEventListener("click", () => {
          close();
          if (item.external) {
            window.open(item.href, "_blank", "noopener,noreferrer");
          } else {
            window.location.href = item.href;
          }
        });
        li.appendChild(btn);
        list.appendChild(li);
      }
    }

    function open() {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      input.value = "";
      render("");
      input.focus();
    }

    function close() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }

    if (trigger) trigger.addEventListener("click", open);
    if (backdrop) backdrop.addEventListener("click", close);
    if (closeBtn) closeBtn.addEventListener("click", close);
    input.addEventListener("input", () => render(input.value));
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        modal.classList.contains("open") ? close() : open();
      } else if (e.key === "Escape" && modal.classList.contains("open")) {
        close();
      }
    });
  }

  /* ── Init ── */
  setupOsTabs();
  applyOsAutoDetect();
  setupGalleryTabs();
  setupNavToggle();
  setupLightbox();
  setupProofLab();
  setupCommandPalette();
  if (refreshBtn) refreshBtn.addEventListener("click", loadSponsors);
  loadSponsors();
})();

// Reveal content only when motion and IntersectionObserver are available.
(() => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const elements = document.querySelectorAll('.section-head, .why-heading, .why-card, .feature-visual-card, .gallery-panel, .download-card, .sponsor-panel, .closing-box');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  elements.forEach((element) => {
    element.classList.add('reveal');
    observer.observe(element);
  });
  document.documentElement.classList.add('motion-ready');
})();
