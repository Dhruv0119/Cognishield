# 🛡️ PhishGuard AI

> A Chrome extension that acts as a real-time AI security analyst in your 
> browser — detecting phishing attacks before you become a victim, and 
> explaining exactly why a page is dangerous.

Built for the Google Hackathon under the **Digital Asset Protection** track.

---

## 🎯 Problem

Every day, millions of people fall victim to phishing attacks. Current 
solutions — browser blocklists, spam filters — are **reactive**. They only 
block threats they've already seen. A brand new phishing site created an 
hour ago? It walks right through.

> Phishing is the #1 entry point for 90% of all cyberattacks worldwide.

---

## 💡 Solution

PhishGuard AI combines **8 rule-based heuristics** with **Google Gemini AI** 
to detect phishing pages in real time — even ones never seen before — by 
understanding how a page behaves, not just what URL it has.

---

## ✨ Features

- 🔗 **URL Heuristics** — Detects suspicious keywords, IP addresses, 
  typosquatting (paypa1.com), and suspicious TLDs (.xyz, .tk)
- 📄 **DOM Content Scanning** — Detects urgency language, password fields 
  on suspicious pages, and forms submitting to external domains
- 🏷️ **Brand Impersonation Detection** — Catches pages pretending to be 
  PayPal, Google, Apple, and 12 other major brands
- 🤖 **Google Gemini AI** — Final intelligent verdict with plain-English 
  explanation powered by Gemini 2.0 Flash
- 🎨 **Material Design 3 UI** — Sleek dark-theme popup with animated risk 
  gauge, signal breakdown cards, and color-blind friendly palette
- 🚨 **Warning Banner** — Non-intrusive but unmissable animated banner 
  injected on dangerous pages with "Show Details" breakdown

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Extension | Chrome Manifest V3 |
| AI Engine | Google Gemini 2.0 Flash API |
| Heuristics | Vanilla JavaScript |
| UI | HTML + CSS (Material Design 3) |
| Storage | Chrome Storage API |

---

## 🔍 How It Works
User visits a webpage
↓
8 heuristic checks run instantly (URL + DOM + Brand)
↓
Findings sent to Google Gemini AI via background service worker
↓
Gemini analyzes like a security expert
↓
Returns AI risk score (0-100) + plain English explanation
↓
Warning banner appears on dangerous pages
Popup shows live gauge + signal breakdown
---

## 📊 Risk Scoring

| Score | Verdict | Action |
|---|---|---|
| 0 – 39 | 🟢 SAFE | Silent — no interruption |
| 40 – 69 | 🟡 SUSPICIOUS | Popup shows warning signals |
| 70 – 100 | 🔴 DANGEROUS | Red banner injected on page |

---