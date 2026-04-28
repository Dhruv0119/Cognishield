// PhishGuard AI - Popup Controller

function getSignalTag(reason) {
  const r = reason.toLowerCase();
  if (r.includes("keyword") || r.includes("ip address") ||
      r.includes("domain") || r.includes("extension") || r.includes("tld")) {
    return { tag: "URL", cls: "tag-url", icon: "🔗" };
  } else if (r.includes("urgency") || r.includes("password") || r.includes("form")) {
    return { tag: "Content", cls: "tag-content", icon: "📄" };
  } else {
    return { tag: "Brand", cls: "tag-brand", icon: "🏷️" };
  }
}

function updateUI(result) {
  const score   = result.ai_score || result.heuristic_score || 0;
  const verdict = result.verdict  || "SAFE";
  const reasons = result.reasons  || [];
  const explain = result.explanation || "No threats detected on this page.";

  const state = verdict === "DANGEROUS" ? "danger"
              : verdict === "SUSPICIOUS" ? "warning"
              : "safe";

  const stateEmoji = { safe: "✅", warning: "⚠️", danger: "🚨" };
  const stateLabel = { safe: "Page is Safe", warning: "Suspicious Page", danger: "Dangerous Page" };

  // Stop scanning animation
  document.getElementById("shieldWrap").classList.remove("scanning");
  document.getElementById("headerStatus").textContent = stateLabel[state];

  // Update status card
  document.getElementById("statusCard").className = `status-card ${state}`;

  // Animate gauge
  const color  = state === "danger"  ? "#C0152A"
               : state === "warning" ? "#B45309"
               : "#1B8A5A";
  const maxDash = 220;
  const offset  = maxDash - (score / 100) * maxDash;

  const gaugeFill  = document.getElementById("gaugeFill");
  const gaugeScore = document.getElementById("gaugeScore");
  gaugeFill.style.stroke           = color;
  gaugeFill.style.strokeDashoffset = offset;
  gaugeScore.textContent           = score;
  gaugeScore.style.fill            = color;

  // Verdict badge
  const badge = document.getElementById("verdictBadge");
  badge.className   = `verdict-badge ${state}`;
  badge.innerHTML   = `<span>${stateEmoji[state]}</span><span id="verdictText">${verdict}</span>`;

  // Explanation
  document.getElementById("explanation").textContent = explain;

  // Signal breakdown
  const wrap  = document.getElementById("signalsWrap");
  const noSig = document.getElementById("noSignals");

  if (reasons.length === 0) {
    if (noSig) noSig.textContent = "✅ No threats detected. This page looks clean.";
  } else {
    if (noSig) noSig.remove();
    reasons.forEach((reason, i) => {
      const { tag, cls, icon } = getSignalTag(reason);
      const row = document.createElement("div");
      row.className = "signal-row";
      row.style.animationDelay = `${i * 60}ms`;
      row.innerHTML = `
        <span class="signal-icon">${icon}</span>
        <div class="signal-text">
          <span class="signal-tag ${cls}">${tag}</span><br/>
          ${reason}
        </div>
      `;
      wrap.appendChild(row);
    });
  }

  // Footer
  document.getElementById("footerDot").style.background = color;
  document.getElementById("footerText").textContent =
    `AI Score: ${score}/100 · Gemini AI · PhishGuard`;
}

// Load result from Chrome storage
chrome.storage.local.get("phishguard_result", (data) => {
  if (data.phishguard_result) {
    updateUI(data.phishguard_result);
  } else {
    document.getElementById("shieldWrap").classList.remove("scanning");
    document.getElementById("headerStatus").textContent = "Ready to scan";
    document.getElementById("explanation").textContent =
      "Visit any webpage to start real-time analysis.";
    const noSig = document.getElementById("noSignals");
    if (noSig) noSig.textContent = "No scan data yet.";
  }
});

// Protection toggle
document.getElementById("protectionToggle").addEventListener("change", (e) => {
  chrome.storage.local.set({ phishguard_enabled: e.target.checked });
  document.getElementById("headerStatus").textContent =
    e.target.checked ? "Protection Active" : "Protection Disabled";
});
