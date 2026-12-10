# 🛡️ Fake Internship Offer Analyzer

> **Detect fraudulent internship offers, upfront fee scams, and recruiter impersonation in seconds—with a 0–100 Risk Score, quoted red flags, and a step-by-step verification checklist.**

Fake Internship Offer Analyzer is an AI-powered web application designed to protect college students and job seekers from predatory internship scams. By combining an instant client-side rule engine with the **Google Gemini API**, it evaluates offer letters, emails, and WhatsApp messages to deliver transparent, evidence-backed verdicts rather than generic advice.

🔗 **Live Demo:** https://fake-internship-offer-analyzer-3p6b.vercel.app/  
📂 **GitHub Repository:** https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer

---

## 📋 Table of Contents
- [Problem & Solution](#-problem--solution)
- [Core Principles](#-core-principles)
- [Features (MVP vs. Roadmap)](#-features-mvp-vs-roadmap)
- [Tech Stack](#-tech-stack)
- [Hybrid Detection Architecture](#-hybrid-detection-architecture)
- [Project Structure](#-project-structure)
- [Detection Schema & API](#-detection-schema--api)
- [Database Schema (Phase 2)](#-database-schema-phase-2)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Deployment Guide (Vercel)](#-deployment-guide-vercel)
- [Security & AI Limitations](#-security--ai-limitations)

---

## 🎯 Problem & Solution

### The Problem
College students frequently receive unsolicited internship offers via email, LinkedIn, and WhatsApp that demand "registration fees," "refundable security deposits," or "laptop/training charges" under artificially tight deadlines. Without an easy way to cross-check subtle social engineering tactics, many students risk losing money or sharing sensitive personal documents.

### The Solution
Fake Internship Offer Analyzer provides a single, distraction-free verification workspace where users paste any offer letter, email, or chat message. A **2-layer hybrid detection engine** runs instant client-side regex heuristics alongside structured semantic analysis powered by **Gemini 2.5 Flash**, returning:
- **0–100 Risk Score & Color-Coded Verdict** (*Likely Legitimate*, *Suspicious*, or *High Risk Scam*)
- **Quoted Red Flag Evidence** extracted directly from the submitted text with clear explanations
- **Legitimate Signals Detection** highlighting positive hiring indicators
- **Interactive Student Verification Checklist** for manual due diligence before replying or paying

---

## 💡 Core Principles
1. **Evidence Over Guesswork:** Every warning quotes exact suspicious phrases from the submitted offer so users understand *why* it was flagged.
2. **Speed Meets Depth:** Instant client-side regex rules catch obvious financial traps immediately, while Gemini 2.5 Flash uncovers nuanced social engineering and brand impersonation.
3. **Balanced Assessment:** Highlights legitimate hiring signals alongside red flags to prevent unnecessary false alarms.
4. **Actionable Empowerment:** Pairs AI analysis with an interactive checklist so students know the exact next steps to verify a recruiter or company.
5. **Privacy & Transparency:** Clearly frames outputs as decision-support guidance and avoids storing submitted personal offer letters in Phase 1.

---

## ✨ Features (MVP vs. Roadmap)

### Phase 1: MVP (Core Detection Flow)
- [x] **0–100 Risk Score & Verdict Engine:** Classifies offers into **Likely Legitimate**, **Suspicious**, or **High Risk Scam** with a color-coded risk gauge.
- [x] **Hybrid 2-Layer Detection:** Combines fast JavaScript regex heuristics with structured semantic analysis powered by **Gemini 2.5 Flash**.
- [x] **Quoted Red Flag Evidence:** Extracts and displays the exact suspicious phrases from the submitted text alongside clear explanations.
- [x] **Legitimate Signals Detection:** Highlights positive hiring indicators such as official corporate domains, structured interview rounds, and zero upfront fees.
- [x] **Interactive Student Verification Checklist:** Guides users through essential checks (verifying company registration, checking recruiter LinkedIn profiles, and confirming official career portals).
- [x] **One-Click Demo Presets:** Built-in **Load Scam Sample** and **Load Legit Sample** buttons for immediate testing.
- [x] **Responsive UI:** Clean, mobile-friendly Tailwind CSS layout with clear loading and error states.

### Phase 2 & Future Enhancements
- [ ] **Server-Side API Proxy:** Route Gemini requests through Vercel Serverless Functions to keep API keys strictly server-side.
- [ ] **PDF & Screenshot OCR Upload:** Upload offer letter PDFs or WhatsApp screenshots for automatic text extraction and analysis.
- [ ] **User Accounts & Scan History:** Optional authentication via Supabase to save, revisit, and delete past offer analyses.
- [ ] **Community Scam Watchlist:** Anonymized reporting of verified scam domains, phone numbers, and fake recruiter templates.
- [ ] **Exportable Verification Report:** Download a PDF summary to share with college placement cells or career counselors.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React + Vite | Fast, component-driven user interface with rapid local builds and HMR. |
| **Styling** | Tailwind CSS | Responsive, accessible layout with color-coded risk indicators and cards. |
| **Layer 1 Engine** | JavaScript (Regex Heuristics) | Instant client-side detection of fee demands, free email domains, urgency, and chat redirects. |
| **Layer 2 Engine** | Google Gemini API (`gemini-2.5-flash`) | Deep semantic analysis of tone, stipends, deliverables, and impersonation returned as structured JSON. |
| **Database & Auth** | Supabase (PostgreSQL + Auth) *(Phase 2)* | Optional user authentication and Row-Level Security (RLS) for saved scan history. |
| **Version Control & Hosting** | Git, GitHub, Vercel | Automated CI/CD deployment and environment variable management. |

---

## 🧠 Hybrid Detection Architecture

| Layer | Technology | What It Detects |
| :--- | :--- | :--- |
| **Layer 1: Rule-Based Heuristics** | Client-Side JavaScript (Regex) | Upfront payment keywords (`registration fee`, `security deposit`, `training charge`), free email domains (`@gmail.com`, `@yahoo.com`), artificial urgency (`pay within 12 hours`), and WhatsApp/Telegram redirects. |
| **Layer 2: Semantic AI Analysis** | Gemini API (`gemini-2.5-flash`) | Unrealistic stipends for entry-level roles, vague deliverables, brand impersonation, and social engineering tone—returned as structured JSON. |

### Data Flow

```text
[ Student's Browser ]
        │  Pastes Offer Letter / Email / WhatsApp Message
        ▼
[ Layer 1: Client-Side Regex Heuristics ]
        ├── Flags payment traps, free domains, artificial urgency & chat redirects
        └── Generates baseline heuristic signals & matched snippets
        │
        ▼
[ Layer 2: Gemini 2.5 Flash Semantic Engine ] *(Serverless Proxy recommended in Phase 2)*
        ├── Evaluates stipend realism, role clarity, tone & brand impersonation
        ├── Combines context with strict structured JSON output schema
        └── Returns Risk Score (0–100), Verdict, Quoted Red Flags & Legit Signals
        │
        ▼  Merged Structured Result
[ React UI Components ] ──► Renders Risk Gauge, Evidence Cards & Interactive Checklist
```

---

## 📁 Project Structure

```text
fake-internship-offer-analyzer/
├── public/                     # Static assets & favicon
├── src/
│   ├── components/
│   │   ├── OfferInput.jsx      # Offer text area & Load Scam / Legit Sample buttons
│   │   ├── RiskGauge.jsx       # Color-coded 0–100 risk score meter & verdict badge
│   │   ├── RedFlagsList.jsx    # Quoted suspicious phrases & explanation cards
│   │   ├── LegitSignals.jsx    # Positive hiring indicators summary
│   │   └── Checklist.jsx       # Interactive student verification checklist
│   ├── services/
│   │   ├── heuristics.js       # Layer 1: Regex rule engine & weighted scoring
│   │   └── geminiService.js    # Layer 2: Gemini 2.5 Flash API integration & JSON parser
│   ├── data/
│   │   └── sampleOffers.js     # Built-in scam and legitimate demo offer presets
│   ├── App.jsx                 # Main application layout & analysis state flow
│   ├── main.jsx                # React DOM entry point
│   └── index.css               # Tailwind CSS directives & custom styles
├── .env.example                # Template for environment variables
├── index.html                  # Vite HTML entry file
├── package.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

---

## 🔌 Detection Schema & API

### Structured Analysis Output (Hybrid Engine / Gemini JSON)
Both layers merge into a consistent JSON payload rendered by the UI:

```json
{
  "riskScore": 88,
  "verdict": "High Risk Scam",
  "summary": "This offer exhibits multiple hallmarks of an upfront-fee internship scam, including a mandatory registration payment and an unofficial Gmail sender.",
  "redFlags": [
    {
      "quote": "pay a refundable registration fee of ₹1,500 within 12 hours",
      "category": "Upfront Payment & Urgency",
      "explanation": "Legitimate companies never ask interns to pay registration, onboarding, or training deposits—especially under high-pressure deadlines."
    },
    {
      "quote": "hr.techcorp.internships@gmail.com",
      "category": "Unofficial Email Domain",
      "explanation": "Recruiters from established organizations use verified corporate domains rather than free webmail addresses."
    }
  ],
  "legitSignals": [],
  "recommendedActions": [
    "Do not transfer any money or share Aadhaar/PAN/bank details.",
    "Verify the company's official career portal independently via search.",
    "Report the message and sender email as phishing."
  ]
}
```

### Phase 2 Endpoints (Optional Serverless Backend & Saved History)
* `POST /api/analyze` — Validates offer text on the server and proxies the request to Gemini using a server-only API key.
* `GET /api/scans` — Fetch the authenticated user's saved analysis history.
* `POST /api/scans` — Save an analysis report to the user's account.
* `DELETE /api/scans/:id` — Delete a specific saved scan owned by the user.

---

## 🗄️ Database Schema (Phase 2)

If implementing user accounts, saved scan history, or community scam reporting with **Supabase**, configure the following PostgreSQL tables and enable **Row-Level Security (RLS)** so users can only access rows matching `auth.uid() = user_id`:

* **`offer_scans`**
  * `id` (`UUID`, Primary Key)
  * `user_id` (`UUID`, Foreign Key referencing `auth.users`)
  * `risk_score` (`INTEGER`, Not Null — `0` to `100`)
  * `verdict` (`TEXT`, Not Null — `'Likely Legitimate'`, `'Suspicious'`, or `'High Risk Scam'`)
  * `analysis_result` (`JSONB`, Not Null)
  * `created_at` (`TIMESTAMPTZ`, Default `now()`)
* **`scam_reports` *(Optional)***
  * `id` (`UUID`, Primary Key)
  * `user_id` (`UUID`, Nullable)
  * `sender_domain` (`TEXT`, Not Null)
  * `scam_category` (`TEXT`, Not Null)
  * `notes` (`TEXT`)
  * `created_at` (`TIMESTAMPTZ`, Default `now()`)

---

## 🚀 Getting Started

### Prerequisites
* Node.js 18.x or later
* npm, yarn, or pnpm
* A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer.git](https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer.git)
   cd fake-internship-offer-analyzer
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` (or `.env.local`) and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔐 Environment Variables

Create a `.env` file in the root directory. **Never commit this file to version control.**

```env
# Required: Google Gemini API Configuration
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_GEMINI_MODEL=gemini-2.5-flash

# Optional (Phase 2): Server-side Proxy & Supabase Configuration
# GEMINI_API_KEY=your_server_only_api_key_here
# VITE_SUPABASE_URL=your_supabase_project_url
# VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> **Security Note:** Variables prefixed with `VITE_` are exposed to the client bundle in Vite. For high-traffic production use, move Gemini API calls to a serverless function (e.g., Vercel `/api/analyze`) using a non-prefixed `GEMINI_API_KEY`.

---

## ☁️ Deployment Guide (Vercel)

1. Push your code to your GitHub repository.
2. Log in to [Vercel](https://vercel.com) and click **Add New → Project**.
3. Import `fake-internship-offer-analyzer` (Vercel will automatically detect the **Vite** framework preset).
4. Expand **Environment Variables** and add `VITE_GEMINI_API_KEY` (and `VITE_GEMINI_MODEL=gemini-2.5-flash`).
5. Click **Deploy** and test the live production URL using both the **Load Scam Sample** and **Load Legit Sample** presets on desktop and mobile viewports.

---

## 🛡️ Security & AI Limitations

### Security Practices
* **No Unnecessary PII Storage:** Submitted offer letters are analyzed on demand and are not persisted to any database in Phase 1.
* **Prompt Injection Mitigation:** Submitted offer text is isolated as untrusted user data within the Gemini prompt so malicious offer text cannot hijack the scoring instructions.
* **Safe Rendering (XSS Protection):** Quoted red flags and AI explanations are rendered as escaped React text nodes—never via `dangerouslySetInnerHTML`.
* **API Key Hygiene:** `.env` files are excluded via `.gitignore`; moving API calls to a serverless proxy is prioritized for Phase 2.

### Known AI Limitations
* AI models and regex heuristics can occasionally produce **false positives** (e.g., flagging legitimate early-stage startups that use informal communication) or **false negatives** (e.g., highly sophisticated impersonation scams without obvious fee keywords).
* This tool is designed as a **screening and awareness aid**, not a legal or official background-check service. Always verify suspicious offers independently through official company websites, verified HR contacts, or your college placement cell before sharing documents or making payments.
