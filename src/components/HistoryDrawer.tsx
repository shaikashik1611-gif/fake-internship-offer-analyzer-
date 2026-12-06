import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { SavedScan, Verdict } from '../types/audit';

interface HistoryDrawerProps {
  isOpen: boolean;
  scans: SavedScan[];
  activeScanId: string | null;
  onClose: () => void;
  onRestoreScan: (scan: SavedScan) => void;
  onDeleteScan: (scanId: string) => void;
  onClearAll: () => void;
}

function verdictTextColor(verdict: Verdict): string {
  if (verdict === 'Likely Legitimate') return 'text-[#15803D]';
  if (verdict === 'Needs Verification') return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}

export function HistoryDrawer({
  isOpen,
  scans,
  activeScanId,
  onClose,
  onRestoreScan,
  onDeleteScan,
  onClearAll,
}: HistoryDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="print-hide fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F172A]/30"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved audit history"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-[#FFFFFF]"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Saved Scan History</h2>
            <p className="text-xs text-[#64748B]">
              Stored locally in this browser · <span className="font-mono tabular-nums">{scans.length}</span> saved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#475569] transition-colors hover:bg-[#F8F9FB] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {scans.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No saved scans yet</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Completed offer audits and domain checks appear here so you can reopen or compare them later.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {scans.map((scan) => {
                const isActive = scan.id === activeScanId;
                const title =
                  scan.input.companyName.trim() ||
                  scan.input.senderEmail.trim() ||
                  scan.input.websiteUrl.trim() ||
                  'Untitled Offer Audit';

                return (
                  <li
                    key={scan.id}
                    className={`flex items-start justify-between gap-3 px-5 py-3.5 transition-colors ${
                      isActive ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8F9FB]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreScan(scan);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-[#0F172A]">
                          {title}
                        </span>
                        <span
                          className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${verdictTextColor(
                            scan.result.verdict
                          )}`}
                        >
                          {scan.result.overallScore}/100
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-xs font-medium ${verdictTextColor(
                          scan.result.verdict
                        )}`}
                      >
                        {scan.result.verdict}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-[#64748B]">
                        {scan.result.mode === 'domain' ? 'Domain Check' : 'Offer Audit'}
                        {' · '}
                        {new Date(scan.savedAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteScan(scan.id)}
                      aria-label={`Delete saved scan for ${title}`}
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {scans.length > 0 && (
          <div className="border-t border-[#E2E8F0] px-5 py-3.5">
            {confirmClear ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#475569]">Clear all saved scans?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-md border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8F9FB]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="rounded-md bg-[#B91C1C] px-2.5 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#991B1B]"
                  >
                    Confirm Clear
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-[#B91C1C] hover:underline"
              >
                Clear All History
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
