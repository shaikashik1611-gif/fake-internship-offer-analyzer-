import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-2.5-flash';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clampString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

const AUDIT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.INTEGER,
      description: 'Overall fraud risk score from 0 (safe) to 100 (confirmed scam).',
    },
    verdict: {
      type: Type.STRING,
      description:
        'Must be exactly one of: "Likely Legitimate", "Needs Verification", "Suspicious", or "High Risk Scam".',
    },
    summary: {
      type: Type.STRING,
      description:
        'Concise, grounded 2-sentence assessment explaining the verdict without buzzwords.',
    },
    dimensions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: {
            type: Type.STRING,
            description:
              'One of: financial, domain, urgency, hiring, stipend, channel.',
          },
          score: {
            type: Type.INTEGER,
            description: 'Risk score from 0 to 100 for this dimension.',
          },
          finding: {
            type: Type.STRING,
            description: 'Direct single-sentence finding for this dimension.',
          },
        },
        required: ['key', 'score', 'finding'],
      },
    },
    redFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          quote: {
            type: Type.STRING,
            description: 'Exact substring quoted from the offer text or metadata.',
          },
          reason: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            description: 'Either "high" or "medium".',
          },
          dimension: {
            type: Type.STRING,
            description:
              'One of: financial, domain, urgency, hiring, stipend, channel.',
          },
        },
        required: ['title', 'quote', 'reason', 'severity', 'dimension'],
      },
    },
    legitimateSignals: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          quote: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['title', 'quote', 'reason'],
      },
    },
    flaggedPhrases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: {
            type: Type.STRING,
            description: 'Exact case-sensitive substring present verbatim in the offer body.',
          },
          dimension: { type: Type.STRING },
          reason: { type: Type.STRING },
          severity: { type: Type.STRING },
        },
        required: ['phrase', 'dimension', 'reason', 'severity'],
      },
    },
    verificationEmail: {
      type: Type.OBJECT,
      properties: {
        subject: { type: Type.STRING },
        body: { type: Type.STRING },
      },
      required: ['subject', 'body'],
    },
  },
  required: [
    'overallScore',
    'verdict',
    'summary',
    'dimensions',
    'redFlags',
    'legitimateSignals',
    'flaggedPhrases',
    'verificationEmail',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/status', (_req: Request, res: Response) => {
    const aiConfigured = getGeminiClient() !== null;
    res.json({ aiConfigured, model: MODEL_NAME });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI engine unavailable; using local rule engine.' });
      return;
    }

    const body = req.body ?? {};
    const mode = body.mode === 'domain' ? 'domain' : 'offer';
    const input = body.input ?? {};
    const heuristicAudit = body.heuristicAudit ?? null;

    const companyName = clampString(input.companyName, 160);
    const senderEmail = clampString(input.senderEmail, 200);
    const roleStipend = clampString(input.roleStipend, 200);
    const websiteUrl = clampString(input.websiteUrl, 300);
    const offerBody = clampString(input.offerBody, 12000);

    if (!companyName && !senderEmail && !websiteUrl && !offerBody) {
      res.status(400).json({ error: 'Provide offer text or domain details to analyze.' });
      return;
    }

    const prompt = [
      'You are an internship employment-fraud investigator auditing an offer or recruiter domain for a student.',
      'Be objective, factual, and direct. Avoid filler or hype.',
      `Audit Mode: ${mode === 'domain' ? 'Domain Quick-Check (no full offer letter provided)' : 'Full Offer Audit'}`,
      '',
      'Submitted Metadata:',
      `- Claimed Company: ${companyName || '(not provided)'}`,
      `- Sender Email: ${senderEmail || '(not provided)'}`,
      `- Role / Stipend: ${roleStipend || '(not provided)'}`,
      `- Website / Portal URL: ${websiteUrl || '(not provided)'}`,
      '',
      'Submitted Offer Text:',
      offerBody || '(none — evaluate strictly from metadata and domain trust signals)',
      '',
      'Layer 1 Deterministic Rule Engine Findings (use as baseline evidence and refine with contextual judgment):',
      JSON.stringify(heuristicAudit, null, 2),
      '',
      'Instructions:',
      '1. Return calibrated scores (0-100) for all 6 dimensions: financial, domain, urgency, hiring, stipend, channel.',
      '2. Set verdict strictly to one of: "Likely Legitimate" (0-24), "Needs Verification" (25-49), "Suspicious" (50-74), or "High Risk Scam" (75-100).',
      '3. Write a concise 2-sentence summary grounded in the actual evidence.',
      '4. Only quote text that actually appears in the submitted metadata or offer text.',
      '5. For flaggedPhrases, ONLY include exact verbatim substrings from the Submitted Offer Text.',
      '6. Draft a polite, practical verification email asking for the official job requisition ID, corporate-domain confirmation, and written confirmation of a zero-fee hiring policy.',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: AUDIT_RESPONSE_SCHEMA,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from AI model.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ result: parsed, model: MODEL_NAME });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/qa', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI engine unavailable.' });
      return;
    }

    const body = req.body ?? {};
    const question = clampString(body.question, 600);
    const input = body.input ?? {};
    const audit = body.audit ?? {};

    if (!question) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    const prompt = [
      'You are a careful student-safety advisor answering a follow-up question about an internship offer audit.',
      'Give a direct, actionable answer in 3-5 sentences. Do not invent facts outside the provided offer and audit report. Never tell a student to pay an upfront fee or send Aadhaar/PAN over WhatsApp/Telegram.',
      '',
      'Offer Metadata:',
      `- Company: ${clampString(input.companyName, 160) || '(not provided)'}`,
      `- Sender Email: ${clampString(input.senderEmail, 200) || '(not provided)'}`,
      `- Role / Stipend: ${clampString(input.roleStipend, 200) || '(not provided)'}`,
      `- Website URL: ${clampString(input.websiteUrl, 300) || '(not provided)'}`,
      '',
      'Offer Text Excerpt:',
      clampString(input.offerBody, 4000) || '(none)',
      '',
      'Audit Summary:',
      `- Overall Risk Score: ${audit.overallScore ?? 'N/A'}/100 (${audit.verdict ?? 'Unknown'})`,
      `- Summary: ${clampString(audit.summary, 600)}`,
      `- Red Flags: ${JSON.stringify((audit.redFlags ?? []).slice(0, 6))}`,
      `- Legitimate Signals: ${JSON.stringify((audit.legitimateSignals ?? []).slice(0, 5))}`,
      '',
      `Student Question: ${question}`,
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Empty response from AI model.' });
        return;
      }

      res.json({ answer, source: 'ai' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Follow-up Q&A failed.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0');
}

startServer();
