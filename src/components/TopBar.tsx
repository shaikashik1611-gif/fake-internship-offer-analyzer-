import { History } from 'lucide-react';
import type { EngineMode } from '../types/audit';

interface TopBarProps {
  engineMode: EngineMode;
  aiAvailable: boolean;
  onEngineModeChange: (mode: EngineMode) => void;
  savedCount: number;
  onOpenHistory: () => void;
}

export function TopBar({
  engineMode,
  aiAvailable,
  onEngineModeChange,
  savedCount,
  onOpenHistory,
}: TopBarProps) {
  const effectiveHybrid = engineMode === 'hybrid' && aiAvailable;

  return (
    <header className="print-hide sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#FFFFFF]">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <svg
            width="22"
            height="22"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M16 3L5 7.5V15.2C5 22.1 9.7 27.6 16 29.5C22.3 27.6 27 22.1 27 15.2V7.5L16 3Z"
              fill="#1D4ED8"
            />
            <path
              d="M12.2 16.4L14.8 19L20.2 13.4"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="truncate font-semibold tracking-tight text-[#0F172A] text-sm sm:text-base">
            Fake Internship Offer Analyzer
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <div
            className="flex items-center rounded-md border border-[#E2E8F0] bg-[#F8F9FB] p-0.5"
            role="group"
            aria-label="Analysis engine mode"
          >
            <button
              type="button"
              onClick={() => onEngineModeChange('local')}
              aria-pressed={!effectiveHybrid}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                !effectiveHybrid
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <span className="hidden sm:inline">Local Rule Engine</span>
              <span className="sm:hidden">Local</span>
            </button>
            <button
              type="button"
              onClick={() => onEngineModeChange('hybrid')}
              disabled={!aiAvailable}
              aria-pressed={effectiveHybrid}
              title={
                aiAvailable
                  ? 'Combine deterministic rules with Gemini 2.5 Flash audit'
                  : 'Server AI engine unavailable; using Local Rule Engine'
              }
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                effectiveHybrid
                  ? 'bg-[#1D4ED8] text-[#FFFFFF]'
                  : aiAvailable
                    ? 'text-[#475569] hover:text-[#0F172A]'
                    : 'cursor-not-allowed text-[#94A3B8]'
              }`}
            >
              <span className="hidden sm:inline">Hybrid AI Mode</span>
              <span className="sm:hidden">Hybrid AI</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            aria-label={`Open saved scan history, ${savedCount} saved`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] whitespace-nowrap transition-colors hover:bg-[#F8F9FB]"
          >
            <History className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>History</span>
            <span className="font-mono tabular-nums text-[#64748B]">({savedCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
