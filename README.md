# 🛡️ Fake Internship Offer Analyzer

An AI-powered web application designed to protect students and job seekers from fraudulent internship offers, upfront fee scams, and recruiter impersonation. By combining an instant client-side rule engine with the **Google Gemini API**, the application evaluates offer letters, emails, and WhatsApp messages to generate a **0–100 Risk Score**, quote exact red flags, and provide an actionable verification checklist.

🔗 **Live Demo:** https://fake-internship-offer-analyzer-3p6b.vercel.app/  
📂 **GitHub Repository:** https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer

---

## 📌 Problem Statement & Objective
College students frequently receive unsolicited internship offers via email, LinkedIn, and WhatsApp that demand "registration fees," "refundable security deposits," or "laptop/training charges" under tight deadlines. The objective of this project is to provide an instant, accessible verification tool that detects both obvious financial traps and subtle social engineering cues before students share sensitive documents or transfer money.

---

## ✨ Key Features
- **0–100 Risk Score & Verdict Engine:** Classifies offers into **Likely Legitimate**, **Suspicious**, or **High Risk Scam** with a color-coded risk gauge.
- **Hybrid 2-Layer Detection:** Combines fast JavaScript regex heuristics with structured semantic analysis powered by **Gemini 2.5 Flash**.
- **Quoted Red Flag Evidence:** Extracts and displays the exact suspicious phrases from the submitted text alongside clear explanations.
- **Legitimate Signals Detection:** Highlights positive hiring indicators such as official corporate domains, structured interview rounds, and zero upfront fees.
- **Interactive Student Verification Checklist:** Guides users through essential checks (verifying company registration, checking recruiter LinkedIn profiles, and confirming official career portals).
- **One-Click Demo Presets:** Built-in **Load Scam Sample** and **Load Legit Sample** buttons for immediate testing.

---

## 🧠 Hybrid Detection Architecture

| Layer | Technology | What It Detects |
| :--- | :--- | :--- |
| **Layer 1: Rule-Based Heuristics** | Client-Side JavaScript (Regex) | Upfront payment keywords (`registration fee`, `security deposit`, `training charge`), free email domains (`@gmail.com`, `@yahoo.com`), artificial urgency (`pay within 12 hours`), and WhatsApp/Telegram redirects. |
| **Layer 2: Semantic AI Analysis** | Gemini API (`gemini-2.5-flash`) | Unrealistic stipends for entry-level roles, vague deliverables, brand impersonation, and social engineering tone—returned as structured JSON. |

---

## 🛠️ Tech Stack
- **Frontend:** React, Vite, Tailwind CSS
- **AI & Detection Engine:** Google Gemini API (`gemini-2.5-flash`), JavaScript Regex Heuristics
- **Version Control & Hosting:** Git, GitHub, Vercel

---

## 🚀 How to Run Locally

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer.git](https://github.com/shaikashik1611-gif/fake-internship-offer-analyzer.git)
   cd fake-internship-offer-analyzer
