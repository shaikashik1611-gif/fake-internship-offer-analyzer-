import {
  answerFollowUpLocally,
  runHeuristicAnalysis,
  verdictFromScore,
} from '../engine/heuristicEngine';
import type {
  AuditMode,
  AuditResult,
  DimensionKey,
  EngineMode,
  EvidenceItem,
  FlaggedPhrase,
  OfferInput,
  RiskDimension,
  Verdict,
} from '../types/audit';

const VALID_VERDICTS: Verdict[] = [
  'Likely Legitimate',
  'Needs Verification',
  'Suspicious',
  'High Risk Scam',
];

const DIMENSION_LABELS: Record<DimensionKey, string> = {
  financial: 'Financial & Fee Traps',
  domain: 'Domain & Sender Trust',
  urgency: 'Urgency Pressure',
  hiring: 'Hiring Process Realism',
  stipend: 'Stipend & Role Balance',
  channel: 'Channel Safety',
};

const VALID_DIMENSION_KEYS: DimensionKey[] = [
  'financial',
  'domain',
  'urgency',
  'hiring',
  'stipend',
  'channel',
];

function clampScore(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isDimensionKey(value: unknown): value is DimensionKey {
  return typeof value === 'string' && VALID_DIMENSION_KEYS.includes(value as DimensionKey);
}

interface RawAiPayload {
  overallScore?: number;
  verdict?: string;
  summary?: string;
  dimensions?: Array<{ key?: string; score?: number; finding?: string }>;
  redFlags?: Array<{
    title?: string;
    quote?: string;
    reason?: string;
    severity?: string;
    dimension?: string;
  }>;
  legitimateSignals?: Array<{ title?: string; quote?: string; reason?: string }>;
  flaggedPhrases?: Array<{
    phrase?: string;
    dimension?: string;
    reason?: string;
    severity?: string;
  }>;
  verificationEmail?: { subject?: string; body?: string };
}

function mergeAiAudit(
  heuristic: AuditResult,
  aiData: RawAiPayload,
  offerBody: string
): AuditResult {
  const overallScore = clampScore(aiData.overallScore, heuristic.overallScore);
  const verdict = VALID_VERDICTS.includes(aiData.verdict as Verdict)
    ? (aiData.verdict as Verdict)
    : verdictFromScore(overallScore);

  const aiDimMap = new Map<DimensionKey, { score: number; finding: string }>();
  if (Array.isArray(aiData.dimensions)) {
    for (const item of aiData.dimensions) {
      if (isDimensionKey(item.key)) {
        const baseline = heuristic.dimensions.find((d) => d.key === item.key);
        aiDimMap.set(item.key, {
          score: clampScore(item.score, baseline?.score ?? 0),
          finding:
            typeof item.finding === 'string' && item.finding.trim()
              ? item.finding.trim()
              : baseline?.finding ?? '',
        });
      }
    }
  }

  const dimensions: RiskDimension[] = VALID_DIMENSION_KEYS.map((key) => {
    const baseline = heuristic.dimensions.find((d) => d.key === key)!;
    const override = aiDimMap.get(key);
    return {
      key,
      label: DIMENSION_LABELS[key],
      score: override ? override.score : baseline.score,
      finding: override ? override.finding : baseline.finding,
    };
  });

  const redFlags: EvidenceItem[] =
    Array.isArray(aiData.redFlags) && aiData.redFlags.length > 0
      ? aiData.redFlags
          .filter((item) => item.title && item.reason)
          .map((item, idx) => ({
            id: `ai-rf-${idx}`,
            title: String(item.title).trim(),
            quote: String(item.quote ?? '').trim() || 'Identified in submission',
            reason: String(item.reason).trim(),
            severity: item.severity === 'medium' ? 'medium' : 'high',
            dimension: isDimensionKey(item.dimension) ? item.dimension : 'financial',
          }))
      : heuristic.redFlags;

  const legitimateSignals: EvidenceItem[] =
    Array.isArray(aiData.legitimateSignals) && aiData.legitimateSignals.length > 0
      ? aiData.legitimateSignals
          .filter((item) => item.title && item.reason)
          .map((item, idx) => ({
            id: `ai-ls-${idx}`,
            title: String(item.title).trim(),
            quote: String(item.quote ?? '').trim() || 'Observed in submission',
            reason: String(item.reason).trim(),
          }))
      : heuristic.legitimateSignals;

  // Keep only verbatim phrases that actually exist inside offerBody so the forensic highlighter never drops or hallucinates spans
  const mergedPhrases: FlaggedPhrase[] = [...heuristic.flaggedPhrases];
  const seenPhraseKeys = new Set(mergedPhrases.map((p) => p.phrase.toLowerCase()));
  const bodyLower = offerBody.toLowerCase();

  if (Array.isArray(aiData.flaggedPhrases) && offerBody) {
    for (const item of aiData.flaggedPhrases) {
      const phrase = typeof item.phrase === 'string' ? item.phrase.trim() : '';
      if (
        phrase.length >= 4 &&
        bodyLower.includes(phrase.toLowerCase()) &&
        !seenPhraseKeys.has(phrase.toLowerCase())
      ) {
        seenPhraseKeys.add(phrase.toLowerCase());
        mergedPhrases.push({
          phrase,
          dimension: isDimensionKey(item.dimension) ? item.dimension : 'financial',
          reason: String(item.reason ?? 'Flagged as suspicious wording.').trim(),
          severity: item.severity === 'medium' ? 'medium' : 'high',
        });
      }
    }
  }

  const verificationEmail =
    aiData.verificationEmail?.subject && aiData.verificationEmail?.body
      ? {
          subject: aiData.verificationEmail.subject.trim(),
          body: aiData.verificationEmail.body.trim(),
        }
      : heuristic.verificationEmail;

  const summary =
    typeof aiData.summary === 'string' && aiData.summary.trim().length > 20
      ? aiData.summary.trim()
      : heuristic.summary;

  return {
    ...heuristic,
    engineUsed: 'Hybrid AI Mode',
    fallbackNotice: undefined,
    overallScore,
    verdict,
    summary,
    dimensions,
    redFlags,
    legitimateSignals,
    flaggedPhrases: mergedPhrases,
    verificationEmail,
  };
}

export async function fetchEngineStatus(): Promise<{ aiConfigured: boolean }> {
  try {
    const response = await fetch('/api/status');
    if (!response.ok) {
      return { aiConfigured: false };
    }
    const data = await response.json();
    return { aiConfigured: Boolean(data.aiConfigured) };
  } catch {
    return { aiConfigured: false };
  }
}

export async function analyzeOffer(
  input: OfferInput,
  mode: AuditMode,
  engineMode: EngineMode,
  aiAvailable: boolean
): Promise<AuditResult> {
  const heuristic = runHeuristicAnalysis(input, mode);

  if (engineMode !== 'hybrid' || !aiAvailable) {
    return heuristic;
  }

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        input,
        heuristicAudit: {
          overallScore: heuristic.overallScore,
          verdict: heuristic.verdict,
          dimensions: heuristic.dimensions,
          redFlags: heuristic.redFlags,
          legitimateSignals: heuristic.legitimateSignals,
        },
      }),
    });

    if (!response.ok) {
      return {
        ...heuristic,
        fallbackNotice: 'AI enrichment was unavailable for this request; showing deterministic rule engine results.',
      };
    }

    const payload = await response.json();
    if (!payload?.result) {
      return {
        ...heuristic,
        fallbackNotice: 'AI returned an empty payload; showing deterministic rule engine results.',
      };
    }

    return mergeAiAudit(heuristic, payload.result as RawAiPayload, input.offerBody);
  } catch {
    return {
      ...heuristic,
      fallbackNotice: 'Network interrupted during AI pass; showing deterministic rule engine results.',
    };
  }
}

export async function askFollowUpQuestion(
  question: string,
  input: OfferInput,
  audit: AuditResult,
  engineMode: EngineMode,
  aiAvailable: boolean
): Promise<{ answer: string; source: 'ai' | 'local' }> {
  if (engineMode === 'hybrid' && aiAvailable) {
    try {
      const response = await fetch('/api/qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, input, audit }),
      });

      if (response.ok) {
        const data = await response.json();
        if (typeof data.answer === 'string' && data.answer.trim()) {
          return { answer: data.answer.trim(), source: 'ai' };
        }
      }
    } catch {
      // Fall through cleanly to local investigator response
    }
  }

  return {
    answer: answerFollowUpLocally(question, input, audit),
    source: 'local',
  };
}
