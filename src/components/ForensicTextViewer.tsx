import { useMemo, useState } from 'react';
import type { DimensionKey, FlaggedPhrase } from '../types/audit';

interface ForensicTextViewerProps {
  text: string;
  flaggedPhrases: FlaggedPhrase[];
}

interface TextSegment {
  text: string;
  flag: FlaggedPhrase | null;
  start: number;
}

const DIMENSION_NAMES: Record<DimensionKey, string> = {
  financial: 'Financial & Fee Traps',
  domain: 'Domain & Sender Trust',
  urgency: 'Urgency Pressure',
  hiring: 'Hiring Process Realism',
  stipend: 'Stipend & Role Balance',
  channel: 'Channel Safety',
};

function buildHighlightedSegments(
  source: string,
  flaggedPhrases: FlaggedPhrase[]
): TextSegment[] {
  if (!source || flaggedPhrases.length === 0) {
    return [{ text: source, flag: null, start: 0 }];
  }

  const lowerSource = source.toLowerCase();
  const matches: Array<{ start: number; end: number; flag: FlaggedPhrase }> = [];

  // Longest phrases first so specific quotes win over shorter sub-matches
  const ordered = [...flaggedPhrases].sort((a, b) => b.phrase.length - a.phrase.length);

  for (const flag of ordered) {
    const needle = flag.phrase.trim().toLowerCase();
    if (needle.length < 3) continue;

    let searchFrom = 0;
    while (searchFrom < lowerSource.length) {
      const idx = lowerSource.indexOf(needle, searchFrom);
      if (idx === -1) break;
      const end = idx + needle.length;
      const overlaps = matches.some((m) => idx < m.end && end > m.start);
      if (!overlaps) {
        matches.push({ start: idx, end, flag });
      }
      searchFrom = end;
    }
  }

  if (matches.length === 0) {
    return [{ text: source, flag: null, start: 0 }];
  }

  matches.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const m of matches) {
    if (m.start > cursor) {
      segments.push({ text: source.slice(cursor, m.start), flag: null, start: cursor });
    }
    segments.push({ text: source.slice(m.start, m.end), flag: m.flag, start: m.start });
    cursor = m.end;
  }

  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), flag: null, start: cursor });
  }

  return segments;
}

export function ForensicTextViewer({ text, flaggedPhrases }: ForensicTextViewerProps) {
  const segments = useMemo(
    () => buildHighlightedSegments(text, flaggedPhrases),
    [text, flaggedPhrases]
  );

  const firstFlag = useMemo(
    () => segments.find((s) => s.flag !== null)?.flag ?? null,
    [segments]
  );

  const [selectedFlag, setSelectedFlag] = useState<FlaggedPhrase | null>(null);
  const activeFlag = selectedFlag ?? firstFlag;

  const matchCount = segments.filter((s) => s.flag !== null).length;

  return (
    <section
      aria-label="Forensic text viewer"
      className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
        <h3 className="text-sm font-semibold text-[#0F172A]">Forensic Text Viewer</h3>
        <span className="font-mono text-xs tabular-nums text-[#64748B]">
          {matchCount === 0
            ? 'No suspicious phrases highlighted'
            : `${matchCount} highlighted ${matchCount === 1 ? 'span' : 'spans'} · click any highlight to inspect`}
        </span>
      </div>

      <div className="max-h-72 overflow-y-auto px-5 py-4">
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1E293B]">
          {segments.map((segment) => {
            if (!segment.flag) {
              return <span key={segment.start}>{segment.text}</span>;
            }
            const isSelected = activeFlag?.phrase === segment.flag.phrase;
            const isHigh = segment.flag.severity === 'high';
            return (
              <mark
                key={segment.start}
                onClick={() => setSelectedFlag(segment.flag)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedFlag(segment.flag);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Flagged phrase: ${segment.text}. ${segment.flag.reason}`}
                className={`cursor-pointer rounded-xs px-0.5 transition-colors ${
                  isHigh
                    ? 'border-b border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B]'
                    : 'border-b border-[#B45309] bg-[#FFFBEB] text-[#92400E]'
                } ${isSelected ? 'ring-1 ring-[#1D4ED8]' : ''}`}
              >
                {segment.text}
              </mark>
            );
          })}
        </p>
      </div>

      {activeFlag && (
        <div className="border-t border-[#E2E8F0] bg-[#F8F9FB] px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#475569]">
            <span
              className={`font-semibold ${
                activeFlag.severity === 'high' ? 'text-[#B91C1C]' : 'text-[#B45309]'
              }`}
            >
              {activeFlag.severity === 'high' ? 'High Risk Phrase' : 'Caution Phrase'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{DIMENSION_NAMES[activeFlag.dimension]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#0F172A]">&ldquo;{activeFlag.phrase}&rdquo;</span>
          </div>
          <p className="mt-1 text-[#334155] leading-relaxed">{activeFlag.reason}</p>
        </div>
      )}
    </section>
  );
}
