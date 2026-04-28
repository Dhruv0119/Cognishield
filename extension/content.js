// PhishGuard AI - Content Script
// Full Pipeline: Heuristics → Gemini AI → Final Verdict + Warning Banner

// Guard: prevent running twice on same page
if (window.__phishguardLoaded) {
  console.log("PhishGuard: already loaded, skipping.");
} else {
  window.__phishguardLoaded = true;

  const currentURL = window.location.href;
  const currentDomain = window.location.hostname;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PHASE 2 — URL HEURISTICS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const suspiciousKeywords = [
    "secure", "login", "verify", "update", "account",
    "banking", "confirm", "password", "signin", "webscr",
    "token", "alert", "suspend", "validate", "credential"
  ];

  function checkSuspiciousKeywords(url) {
    const urlLower = url.toLowerCase();
    return suspiciousKeywords.filter(word => urlLower.includes(word));
  }

  function checkIPAddress(domain) {
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    return ipPattern.test(domain);
  }

  const knownBrands = [
    "paypal", "google", "amazon", "apple", "microsoft",
    "facebook", "instagram", "twitter", "netflix", "ebay",
    "bankofamerica", "chase", "wellsfargo", "linkedin", "dropbox"
  ];

  function levenshteinDistance(a, b) {
    const matrix = [];
    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }

  function checkTyposquatting(domain) {
    const cleanDomain = domain.replace("www.", "").split(".")[0];
    let matches = [];
    for (const brand of knownBrands) {
      const distance = levenshteinDistance(cleanDomain, brand);
      if (distance >= 1 && distance <= 2) {
        matches.push({ brand, distance });
      }
    }
    return matches;
  }

  const suspiciousTLDs = [
    ".tk", ".ml", ".ga", ".cf", ".gq",
    ".xyz", ".top", ".click", ".link",
    ".work", ".party", ".loan", ".win",
    ".download", ".stream", ".gdn"
  ];

  function checkSuspiciousTLD(domain) {
    return suspiciousTLDs.filter(tld => domain.endsWith(tld));
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PHASE 3 — DOM CONTENT SCANNING
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const urgencyPhrases = [
    "your account will be suspended",
    "verify your identity immediately",
    "unusual activity detected",
    "confirm your password",
    "your account has been compromised",
    "immediate action required",
    "your account will be closed",
    "unauthorized access detected",
    "confirm your details",
    "act now",
    "within 24 hours",
    "limited time",
    "your account is at risk",
    "validate your account",
    "click here immediately"
  ];

  function checkUrgencyLanguage() {
    const pageText = document.body.innerText.toLowerCase();
    return urgencyPhrases.filter(phrase => pageText.includes(phrase));
  }

  function checkPasswordFields() {
    return document.querySelectorAll('input[type="password"]').length;
  }

  function checkExternalFormAction() {
    const forms = document.querySelectorAll("form");
    let suspiciousForms = [];
    forms.forEach(form => {
      const action = form.getAttribute("action");
      if (action && action.startsWith("http") && !action.includes(currentDomain)) {
        suspiciousForms.push(action);
      }
    });
    return suspiciousForms;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PHASE 4 — BRAND IMPERSONATION
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const brandDomains = {
    "paypal":        ["paypal.com"],
    "google":        ["google.com", "google.co.in", "google.co.uk"],
    "amazon":        ["amazon.com", "amazon.co.uk", "amazon.in"],
    "apple":         ["apple.com"],
    "microsoft":     ["microsoft.com", "live.com", "outlook.com"],
    "facebook":      ["facebook.com", "fb.com"],
    "instagram":     ["instagram.com"],
    "twitter":       ["twitter.com", "x.com"],
    "netflix":       ["netflix.com"],
    "ebay":          ["ebay.com"],
    "bankofamerica": ["bankofamerica.com"],
    "chase":         ["chase.com"],
    "wellsfargo":    ["wellsfargo.com"],
    "linkedin":      ["linkedin.com"],
    "dropbox":       ["dropbox.com"]
  };

  function checkBrandImpersonation() {
    const pageTitle = document.title.toLowerCase();
    const pageText = document.body.innerText.toLowerCase().slice(0, 3000);
    const combined = pageTitle + " " + pageText;
    let impersonations = [];
    for (const [brand, officialDomains] of Object.entries(brandDomains)) {
      const brandMentioned = combined.includes(brand);
      if (brandMentioned) {
        const isOfficialDomain = officialDomains.some(od =>
          currentDomain === od || currentDomain.endsWith("." + od)
        );
        if (!isOfficialDomain) {
          impersonations.push(brand);
        }
      }
    }
    return impersonations;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // HEURISTIC SCORING
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  let riskScore = 0;
  let reasons = [];

  const foundKeywords = checkSuspiciousKeywords(currentURL);
  if (foundKeywords.length > 0) {
    riskScore += foundKeywords.length * 10;
    reasons.push("Suspicious keywords in URL: " + foundKeywords.join(", "));
  }

  if (checkIPAddress(currentDomain)) {
    riskScore += 40;
    reasons.push("IP address used instead of domain name");
  }

  const typoMatches = checkTyposquatting(currentDomain);
  if (typoMatches.length > 0) {
    riskScore += 50;
    const matchInfo = typoMatches.map(m => `"${m.brand}" (${m.distance} char away)`).join(", ");
    reasons.push("Domain looks like a known brand: " + matchInfo);
  }

  const foundTLDs = checkSuspiciousTLD(currentDomain);
  if (foundTLDs.length > 0) {
    riskScore += 30;
    reasons.push("Suspicious domain extension: " + foundTLDs.join(", "));
  }

  const urgencyFound = checkUrgencyLanguage();
  if (urgencyFound.length > 0) {
    riskScore += urgencyFound.length * 15;
    reasons.push("Urgency language detected: \"" + urgencyFound[0] + "\"");
  }

  const passwordCount = checkPasswordFields();
  if (passwordCount > 0 && riskScore > 0) {
    riskScore += 20;
    reasons.push("Password field found on already suspicious page");
  }

  const externalForms = checkExternalFormAction();
  if (externalForms.length > 0) {
    riskScore += 35;
    reasons.push("Form submits data to external domain: " + externalForms[0]);
  }

  const impersonatedBrands = checkBrandImpersonation();
  if (impersonatedBrands.length > 0) {
    riskScore += 60;
    reasons.push("Page impersonates brand: " + impersonatedBrands.join(", "));
  }

  riskScore = Math.min(riskScore, 100);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // GEMINI AI ANALYSIS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  async function analyzeWithGemini(url, domain, heuristicScore, reasons) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: "ANALYZE_WITH_GEMINI",
          url: url,
          domain: domain,
          heuristicScore: heuristicScore,
          reasons: reasons
        },
        (response) => {
          if (chrome.runtime.lastError) {
            console.warn("PhishGuard: Message error →", chrome.runtime.lastError.message);
          }
          if (response && response.success) {
            resolve(response.result);
          } else {
            resolve({
              ai_score: heuristicScore,
              explanation: "AI analysis unavailable. Showing rule-based score.",
              verdict: heuristicScore >= 70 ? "DANGEROUS" : heuristicScore >= 40 ? "SUSPICIOUS" : "SAFE"
            });
          }
        }
      );
    });
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PHASE 5 — WARNING BANNER UI
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  function showWarningBanner(verdict, aiScore, explanation, reasons) {
    // Don't show banner for safe pages
    if (verdict === "SAFE") return;

    // Remove existing banner if any
    const existing = document.getElementById("phishguard-banner");
    if (existing) existing.remove();

    const isDangerous = verdict === "DANGEROUS";
    const bgGradient  = isDangerous
      ? "linear-gradient(135deg, #7f0000 0%, #c0152a 100%)"
      : "linear-gradient(135deg, #7a3800 0%, #b45309 100%)";
    const emoji       = isDangerous ? "🚨" : "⚠️";
    const title       = isDangerous ? "DANGEROUS PAGE DETECTED" : "SUSPICIOUS PAGE DETECTED";
    const borderColor = isDangerous ? "#ff4444" : "#f59e0b";

    const reasonsHTML = reasons.map(r => `
      <div style="
        background: rgba(0,0,0,0.25);
        border-radius: 6px;
        padding: 7px 12px;
        margin: 5px 0;
        font-size: 12px;
        color: #ffe;
        border-left: 3px solid ${borderColor};
      ">→ ${r}</div>
    `).join("");

    const banner = document.createElement("div");
    banner.id = "phishguard-banner";

    // Inject keyframes
    const style = document.createElement("style");
    style.textContent = `
      @keyframes pg-slideDown {
        from { transform: translateY(-100%); opacity: 0; }
        to   { transform: translateY(0);    opacity: 1; }
      }
      @keyframes pg-pulse {
        0%, 100% { box-shadow: 0 0 0 0 ${borderColor}66; }
        50%       { box-shadow: 0 0 0 8px ${borderColor}00; }
      }
      #phishguard-banner {
        animation: pg-slideDown 0.4s cubic-bezier(0.4,0,0.2,1) forwards,
                   pg-pulse 2s ease-in-out 0.5s infinite;
      }
      #phishguard-close-btn:hover { background: rgba(0,0,0,0.4) !important; }
      #phishguard-details-btn:hover { background: rgba(255,255,255,0.3) !important; }
    `;
    document.head.appendChild(style);

    banner.innerHTML = `
      <div style="
        position: fixed;
        top: 0; left: 0; right: 0;
        background: ${bgGradient};
        color: white;
        z-index: 2147483647;
        font-family: 'Google Sans', 'Segoe UI', system-ui, sans-serif;
        box-shadow: 0 4px 24px rgba(0,0,0,0.5);
        border-bottom: 2px solid ${borderColor};
      ">
        <!-- Main Bar -->
        <div style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 13px 20px;
          gap: 12px;
        ">
          <!-- Left: Icon + Text -->
          <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
            <span style="font-size: 26px; flex-shrink: 0;">${emoji}</span>
            <div>
              <div style="
                font-weight: 700;
                font-size: 13px;
                letter-spacing: 0.8px;
                text-transform: uppercase;
                margin-bottom: 2px;
              ">
                PhishGuard AI · ${title}
              </div>
              <div style="font-size: 12px; opacity: 0.88; line-height: 1.4;">
                <strong>AI Risk Score: ${aiScore}/100</strong> · ${explanation}
              </div>
            </div>
          </div>

          <!-- Right: Buttons -->
          <div style="display: flex; gap: 8px; align-items: center; flex-shrink: 0;">
            <button id="phishguard-details-btn" style="
              background: rgba(255,255,255,0.2);
              border: 1px solid rgba(255,255,255,0.45);
              color: white;
              padding: 7px 16px;
              border-radius: 8px;
              cursor: pointer;
              font-size: 12px;
              font-weight: 600;
              transition: background 0.2s;
              white-space: nowrap;
            ">Show Details</button>

            <button id="phishguard-close-btn" style="
              background: rgba(0,0,0,0.25);
              border: 1px solid rgba(255,255,255,0.3);
              color: rgba(255,255,255,0.85);
              padding: 7px 16px;
              border-radius: 8px;
              cursor: pointer;
              font-size: 12px;
              transition: background 0.2s;
              white-space: nowrap;
            ">Proceed Anyway ✕</button>
          </div>
        </div>

        <!-- Details Panel -->
        <div id="phishguard-details-panel" style="
          display: none;
          padding: 0 20px 14px 20px;
          border-top: 1px solid rgba(255,255,255,0.15);
        ">
          <div style="
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin: 10px 0 6px;
            opacity: 0.7;
          ">🔍 Detection Signals</div>
          ${reasonsHTML}
        </div>
      </div>
    `;

    document.body.prepend(banner);

    // Event listeners
    document.getElementById("phishguard-details-btn").addEventListener("click", () => {
      const panel = document.getElementById("phishguard-details-panel");
      const btn   = document.getElementById("phishguard-details-btn");
      const isHidden = panel.style.display === "none";
      panel.style.display = isHidden ? "block" : "none";
      btn.textContent     = isHidden ? "Hide Details" : "Show Details";
    });

    document.getElementById("phishguard-close-btn").addEventListener("click", () => {
      banner.style.transition = "opacity 0.3s ease";
      banner.style.opacity    = "0";
      setTimeout(() => banner.remove(), 300);
    });
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // MAIN RUNNER
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  async function runPhishGuard() {
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🛡️ PhishGuard AI Analysis");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🌐 URL: " + currentURL);
    console.log("📊 Heuristic Score: " + riskScore + " / 100");

    if (reasons.length > 0) {
      console.warn("⚠️ Heuristic Warnings:");
      reasons.forEach(r => console.warn("  → " + r));
    }

    console.log("🤖 Sending to Gemini AI for analysis...");
    const aiResult = await analyzeWithGemini(currentURL, currentDomain, riskScore, reasons);

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🤖 Gemini AI Verdict: " + aiResult.verdict);
    console.log("📊 AI Risk Score: " + aiResult.ai_score + " / 100");
    console.log("💬 Explanation: " + aiResult.explanation);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    // Save result for popup
    chrome.storage.local.set({
      phishguard_result: {
        url: currentURL,
        heuristic_score: riskScore,
        ai_score: aiResult.ai_score,
        verdict: aiResult.verdict,
        explanation: aiResult.explanation,
        reasons: reasons
      }
    });

    // Show warning banner if needed
    showWarningBanner(aiResult.verdict, aiResult.ai_score, aiResult.explanation, reasons);
  }

  runPhishGuard();
}
