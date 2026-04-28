// PhishGuard AI - Background Service Worker
// Handles Gemini API calls (bypasses page CSP restrictions)

const GEMINI_API_KEY = "YOUR_API_KEY_HERE";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

chrome.runtime.onInstalled.addListener(() => {
  console.log("PhishGuard AI installed and active.");
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url && tab.url.startsWith("http")) {
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ["content.js"]
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "ANALYZE_WITH_GEMINI") {
    analyzeWithGemini(
      message.url,
      message.domain,
      message.heuristicScore,
      message.reasons
    )
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep message channel open for async response
  }
});

async function analyzeWithGemini(url, domain, heuristicScore, reasons) {
  const prompt = `
You are an expert cybersecurity analyst specializing in phishing detection.

Analyze this webpage and determine if it is a phishing site.

PAGE INFORMATION:
- URL: ${url}
- Domain: ${domain}

HEURISTIC SCAN RESULTS:
- Rule-based Risk Score: ${heuristicScore} / 100
- Warnings Found: ${reasons.length > 0 ? reasons.join(" | ") : "None"}

YOUR TASK:
Based on the above information, provide:
1. A final AI risk score from 0 to 100
2. A one sentence plain English explanation a non-technical user would understand
3. A verdict: SAFE, SUSPICIOUS, or DANGEROUS

RESPOND IN THIS EXACT JSON FORMAT AND NOTHING ELSE:
{
  "ai_score": <number>,
  "explanation": "<one sentence explanation>",
  "verdict": "<SAFE|SUSPICIOUS|DANGEROUS>"
}
`;

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }]
    })
  });

  const data = await response.json();
  const rawText = data.candidates[0].content.parts[0].text;
  const cleaned = rawText.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}
