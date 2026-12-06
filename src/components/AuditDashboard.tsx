import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Printer,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type { AuditResult, OfferInput, QAExchange, Verdict } from '../types/audit';
import { downloadAuditReportTxt } from '../utils/reportExport';
import { ForensicTextViewer } from './ForensicTextViewer';

interface AuditDashboardProps {
  input: OfferInput;
  result: AuditResult | null;
  isAnalyzing: boolean;
  onToggleChecklistItem: (itemId: string) => void;
  qaHistory: QAExchange[];
  onAskQuestion: (question: string) => Promise<void>;
  isAnsweringQA: boolean;
  onRunDefaultDemo: () => void;
}

function getVerdictTheme(verdict: Verdict) {
  switch (verdict) {
    case 'Likely Legitimate':
      return {
        text: 'text-[#15803D]',
        bg: 'bg-[#F0FDF4]',
        border: 'border-[#BBF7D0]',
        bar: 'bg-[#15803D]',
        Icon: CheckCircle2,
      };
    case 'Needs Verification':
      return {
        text: 'text-[#B45309]',
        bg: 'bg-[#FFFBEB]',
        border: 'border-[#FDE68A]',
        bar: 'bg-[#B45309]',
        Icon: AlertTriangle,
      };
    case 'Suspicious':
      return {
        text: 'text-[#B91C1C]',
        bg: 'bg-[#FEF2F2]',
        border: 'border-[#FECACA]',
        bar: 'bg-[#B91C1C]',
        Icon: ShieldAlert,
      };
    case 'High Risk Scam':
      return {
        text: 'text-[#B91C1C]',
        bg: 'bg-[#FEF2F2]',
        border: 'border-[#FECACA]',
        bar: 'bg-[#B91C1C]',
        Icon: AlertOctagon,
      };
  }
}

function getDimensionBarColor(score: number): string {
  if (score >= 60) return 'bg-[#B91C1C]';
  if (score >= 25) return 'bg-[#B45309]';
  return 'bg-[#15803D]';
}

function getDimensionScoreColor(score: number): string {
  if (score >= 60) return 'text-[#B91C1C]';
  if (score >= 25) return 'text-[#B45309]';
  return 'text-[#15803D]';
}

const SUGGESTED_QUESTIONS = [
  'Is this sender domain legitimate?',
  'Should I pay any deposit or training fee?',
  'Is it safe to share Aadhaar or PAN here?',
];

const AUDIT_DIMENSIONS_OVERVIEW = [
  {
    name: 'Financial & Fee Traps',
    detail: 'Flags security deposits, laptop courier insurance, UPI transfers, and paid training charges.',
  },
  {
    name: 'Domain & Sender Trust',
    detail: 'Cross-checks free webmail, hyphenated MNC lookalikes, suspicious TLDs, and URL mismatches.',
  },
  {
    name: 'Urgency Pressure',
    detail: 'Identifies compressed 12–24 hour payment ultimatums and slot-cancellation threats.',
  },
  {
    name: 'Hiring Process Realism',
    detail: 'Distinguishes direct resume selection scams from multi-round technical evaluations.',
  },
  {
    name: 'Stipend & Role Balance',
    detail: 'Catches unpaid pay-to-work schemes, guaranteed PPO claims, and vague role scope.',
  },
  {
    name: 'Channel Safety',
    detail: 'Detects WhatsApp/Telegram onboarding and early Aadhaar, PAN, or bank detail collection.',
  },
];

export function AuditDashboard({
  input,
  result,
  isAnalyzing,
  onToggleChecklistItem,
  qaHistory,
  onAskQuestion,
  isAnsweringQA,
  onRunDefaultDemo,
}: AuditDashboardProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [questionInput, setQuestionInput] = useState('');

  useEffect(() => {
    if (result) {
      setEmailDraft(
        `Subject: ${result.verificationEmail.subject}\n\n${result.verificationEmail.body}`
      );
      setCopiedEmail(false);
      setCopiedSummary(false);
    }
  }, [result?.id]);

  const handleCopyEmail = async () => {
    if (!emailDraft) return;
    try {
      await navigator.clipboard.writeText(emailDraft);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const summaryText = [
      `Offer Audit: ${input.companyName || 'Internship Offer'}`,
      `Risk Score: ${result.overallScore}/100 (${result.verdict})`,
      result.summary,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleQuestionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isAnsweringQA) return;
    setQuestionInput('');
    await onAskQuestion(trimmed);
  };

  if (isAnalyzing && !result) {
    return (
      <section
        aria-label="Analysis in progress"
        className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6"
      >
        <p className="text-sm font-medium text-[#0F172A]">Running fraud and domain audit...</p>
        <p className="mt-1 text-xs text-[#64748B]">
          Evaluating financial traps, domain authenticity, urgency cues, and hiring channel safety.
        </p>
        <div className="mt-6 space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <div className="h-3 w-40 rounded bg-[#E2E8F0]" />
              <div className="h-2 w-full rounded bg-[#F1F5F9]" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section
        aria-label="Audit overview"
        className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="border-b border-[#E2E8F0] px-6 py-5">
          <h2 className="text-base font-semibold text-[#0F172A]">Live Audit Breakdown</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Submit an offer letter, upload a <span className="font-mono text-xs">.eml</span>/<span className="font-mono text-xs">.txt</span> file, or select a sample scenario on the left to inspect all six fraud dimensions.
          </p>
          <button
            type="button"
            onClick={onRunDefaultDemo}
            className="mt-4 inline-flex h-9 items-center rounded-md border border-[#1D4ED8] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF]"
          >
            Run Sample Scam Audit
          </button>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {AUDIT_DIMENSIONS_OVERVIEW.map((dim, idx) => (
            <div
              key={dim.name}
              className="flex flex-col gap-0.5 px-6 py-3.5 sm:flex-row sm:items-baseline sm:gap-4"
            >
              <span className="w-52 shrink-0 text-xs font-semibold text-[#0F172A]">
                <span className="mr-2 font-mono text-[#64748B] tabular-nums">0{idx + 1}.</span>
                {dim.name}
              </span>
              <span className="text-xs leading-relaxed text-[#475569]">{dim.detail}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const theme = getVerdictTheme(result.verdict);
  const VerdictIcon = theme.Icon;
  const completedChecklistCount = result.checklist.filter((item) => item.completed).length;

  return (
    <article aria-label="Internship offer audit results" className="print-full space-y-6">
      {/* Verdict & Score Summary */}
      <section className="print-break-inside-avoid rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{result.mode === 'domain' ? 'Domain Quick-Check' : 'Full Offer Audit'}</span>
            <span aria-hidden="true">·</span>
            <span>{result.engineUsed}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={result.analyzedAt} className="font-mono tabular-nums">
              {new Date(result.analyzedAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
            {isAnalyzing && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1D4ED8]">Updating audit...</span>
              </>
            )}
          </div>
          {input.companyName && (
            <span className="font-medium text-[#334155]">{input.companyName}</span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Overall Risk Score</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-[#0F172A]">
                {result.overallScore}
              </span>
              <span className="font-mono text-sm tabular-nums text-[#64748B]">/ 100</span>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold ${theme.bg} ${theme.border} ${theme.text}`}
          >
            <VerdictIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{result.verdict}</span>
          </div>
        </div>

        <div
          className="mt-4 h-2 w-full overflow-hidden rounded-xs bg-[#E2E8F0]"
          role="progressbar"
          aria-valuenow={result.overallScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall fraud risk score"
        >
          <div
            className={`h-full transition-all duration-300 ${theme.bar}`}
            style={{ width: `${Math.max(result.overallScore, 2)}%` }}
          />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#334155]">{result.summary}</p>

        {result.fallbackNotice && (
          <p className="mt-2.5 text-xs text-[#64748B]">{result.fallbackNotice}</p>
        )}

        <div className="print-hide mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-4">
          <button
            type="button"
            onClick={() => downloadAuditReportTxt(input, result)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8F9FB]"
          >
            <Download className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Download .txt Report</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8F9FB]"
          >
            <Printer className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8F9FB]"
          >
            {copiedSummary ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            )}
            <span>{copiedSummary ? 'Copied Summary' : 'Copy Summary'}</span>
          </button>
        </div>
      </section>

      {/* 6-Dimension Risk Breakdown */}
      <section
        aria-label="Six-dimension risk breakdown"
        className="print-break-inside-avoid rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="flex items-baseline justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">6-Dimension Risk Breakdown</h3>
          <span className="text-xs text-[#64748B]">0 = Low Risk · 100 = High Risk</span>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {result.dimensions.map((dimension) => (
            <div key={dimension.key} className="px-5 py-3.5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-semibold text-[#0F172A]">{dimension.label}</span>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${getDimensionScoreColor(
                    dimension.score
                  )}`}
                >
                  {dimension.score} / 100
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-xs bg-[#F1F5F9]">
                <div
                  className={`h-full transition-all duration-300 ${getDimensionBarColor(
                    dimension.score
                  )}`}
                  style={{ width: `${Math.max(dimension.score, 2)}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{dimension.finding}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Forensic Text Viewer */}
      {input.offerBody.trim().length > 0 && (
        <ForensicTextViewer
          text={input.offerBody}
          flaggedPhrases={result.flaggedPhrases}
        />
      )}

      {/* Two-Panel Evidence Breakdown */}
      <section
        aria-label="Evidence breakdown"
        className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] md:grid-cols-2 md:divide-x md:divide-y-0"
      >
        <div className="p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">Red Flags</h3>
            <span className="font-mono text-xs tabular-nums text-[#B91C1C]">
              {result.redFlags.length} found
            </span>
          </div>

          {result.redFlags.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              No explicit scam markers were detected in the supplied text or domain metadata.
            </p>
          ) : (
            <ul className="mt-3.5 divide-y divide-[#F1F5F9]">
              {result.redFlags.map((flag) => (
                <li key={flag.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F172A]">{flag.title}</p>
                    <span
                      className={`shrink-0 font-mono text-[11px] ${
                        flag.severity === 'high' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      {flag.severity === 'high' ? 'High' : 'Medium'}
                    </span>
                  </div>
                  {flag.quote && (
                    <p className="mt-1.5 break-words rounded-xs bg-[#FEF2F2] px-2 py-1 font-mono text-[11px] text-[#991B1B]">
                      &ldquo;{flag.quote}&rdquo;
                    </p>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{flag.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">Legitimate Signals</h3>
            <span className="font-mono text-xs tabular-nums text-[#15803D]">
              {result.legitimateSignals.length} verified
            </span>
          </div>

          {result.legitimateSignals.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              No standard corporate trust indicators (official domain match, interview rounds, or zero-fee policy) were observed.
            </p>
          ) : (
            <ul className="mt-3.5 divide-y divide-[#F1F5F9]">
              {result.legitimateSignals.map((signal) => (
                <li key={signal.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold text-[#0F172A]">{signal.title}</p>
                  {signal.quote && (
                    <p className="mt-1.5 break-words rounded-xs bg-[#F0FDF4] px-2 py-1 font-mono text-[11px] text-[#166534]">
                      &ldquo;{signal.quote}&rdquo;
                    </p>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{signal.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Verification Reply Generator */}
      <section
        aria-label="Verification reply generator"
        className="print-break-inside-avoid rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">Verification Reply Draft</h3>
            <p className="text-xs text-[#64748B]">
              Polite email to verify the official job ID, corporate domain, and zero-fee policy before sharing documents.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="print-hide inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1E40AF]"
          >
            {copiedEmail ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedEmail ? 'Copied' : 'Copy Email'}</span>
          </button>
        </div>

        <div className="p-5">
          <textarea
            aria-label="Editable verification reply email"
            rows={10}
            value={emailDraft}
            onChange={(e) => setEmailDraft(e.target.value)}
            className="w-full resize-y rounded-md border border-[#E2E8F0] bg-[#F8F9FB] p-3.5 font-mono text-xs leading-relaxed text-[#1E293B] focus:border-[#1D4ED8] focus:bg-[#FFFFFF] focus:outline-none"
          />
        </div>
      </section>

      {/* Interactive 5-Item Student Due-Diligence Checklist */}
      <section
        aria-label="Student due-diligence checklist"
        className="print-break-inside-avoid rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Student Due-Diligence Checklist</h3>
          <span className="font-mono text-xs font-medium tabular-nums text-[#1D4ED8]">
            {completedChecklistCount} / {result.checklist.length} completed
          </span>
        </div>

        <ul className="divide-y divide-[#F1F5F9]">
          {result.checklist.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8F9FB]">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => onToggleChecklistItem(item.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] accent-[#1D4ED8]"
                />
                <span className="min-w-0">
                  <span
                    className={`block text-xs font-medium ${
                      item.completed ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#64748B]">
                    {item.detail}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Follow-Up Investigator Q&A */}
      <section
        aria-label="Follow-up investigator Q and A"
        className="print-hide rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Follow-Up Investigator Q&amp;A</h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Ask targeted questions about this specific offer, domain, or safe next steps.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={isAnsweringQA}
                onClick={() => onAskQuestion(suggestion)}
                className="rounded-md border border-[#E2E8F0] bg-[#F8F9FB] px-2.5 py-1.5 text-xs text-[#334155] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {qaHistory.length > 0 && (
            <div className="divide-y divide-[#F1F5F9] rounded-md border border-[#E2E8F0] bg-[#F8F9FB]">
              {qaHistory.map((item) => (
                <div key={item.id} className="space-y-1.5 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F172A]">{item.question}</p>
                    <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                      {item.source === 'ai' ? 'Hybrid AI' : 'Local Rule Engine'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#334155]">{item.answer}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleQuestionSubmit} className="flex gap-2">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Ask about a clause, domain, stipend, or document request..."
              aria-label="Follow-up question about this offer"
              className="h-10 min-w-0 flex-1 rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!questionInput.trim() || isAnsweringQA}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAnsweringQA ? 'Checking...' : 'Ask'}</span>
            </button>
          </form>
        </div>
      </section>
    </article>
  );
}
