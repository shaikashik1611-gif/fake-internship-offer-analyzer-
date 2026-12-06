import { useCallback, useEffect, useState } from 'react';
import { AuditDashboard } from './components/AuditDashboard';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InputWorkspace } from './components/InputWorkspace';
import { TopBar } from './components/TopBar';
import { DEMO_PRESETS } from './data/presets';
import {
  analyzeOffer,
  askFollowUpQuestion,
  fetchEngineStatus,
} from './services/auditService';
import type {
  AuditMode,
  AuditResult,
  DemoPreset,
  EngineMode,
  InputTab,
  OfferInput,
  QAExchange,
  SavedScan,
} from './types/audit';
import {
  loadPreferredEngineMode,
  loadSavedScans,
  persistPreferredEngineMode,
  persistSavedScans,
} from './utils/storage';

const EMPTY_INPUT: OfferInput = {
  companyName: '',
  senderEmail: '',
  roleStipend: '',
  websiteUrl: '',
  offerBody: '',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<InputTab>('offer');
  const [input, setInput] = useState<OfferInput>(EMPTY_INPUT);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [aiAvailable, setAiAvailable] = useState(false);
  const [engineMode, setEngineMode] = useState<EngineMode>(() =>
    loadPreferredEngineMode()
  );

  const [result, setResult] = useState<AuditResult | null>(null);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [qaHistory, setQaHistory] = useState<QAExchange[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnsweringQA, setIsAnsweringQA] = useState(false);

  const [savedScans, setSavedScans] = useState<SavedScan[]>(() => loadSavedScans());
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchEngineStatus().then(({ aiConfigured }) => {
      if (active) {
        setAiAvailable(aiConfigured);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isHistoryOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsHistoryOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHistoryOpen]);

  const handleEngineModeChange = (mode: EngineMode) => {
    setEngineMode(mode);
    persistPreferredEngineMode(mode);
  };

  const handleInputChange = (next: OfferInput) => {
    setInput(next);
    setActivePresetId(null);
  };

  const runAudit = useCallback(
    async (mode: AuditMode, overrideInput?: OfferInput) => {
      const targetInput = overrideInput ?? input;
      setIsAnalyzing(true);
      setQaHistory([]);

      try {
        const audit = await analyzeOffer(targetInput, mode, engineMode, aiAvailable);
        setResult(audit);
        setActiveScanId(audit.id);

        const newScan: SavedScan = {
          id: audit.id,
          savedAt: audit.analyzedAt,
          input: { ...targetInput },
          result: audit,
          qaHistory: [],
        };

        setSavedScans((prev) => {
          const updated = [newScan, ...prev.filter((s) => s.id !== newScan.id)].slice(0, 30);
          persistSavedScans(updated);
          return updated;
        });
      } finally {
        setIsAnalyzing(false);
      }
    },
    [aiAvailable, engineMode, input]
  );

  const handleSelectPreset = (preset: DemoPreset) => {
    setActiveTab('offer');
    setInput({ ...preset.input });
    setActivePresetId(preset.id);
    void runAudit('offer', preset.input);
  };

  const handleReset = () => {
    setInput(EMPTY_INPUT);
    setActivePresetId(null);
    setResult(null);
    setActiveScanId(null);
    setQaHistory([]);
  };

  const handleToggleChecklistItem = (itemId: string) => {
    if (!result) return;
    const nextChecklist = result.checklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    const updatedResult: AuditResult = { ...result, checklist: nextChecklist };
    setResult(updatedResult);

    if (activeScanId) {
      setSavedScans((prev) => {
        const updated = prev.map((scan) =>
          scan.id === activeScanId ? { ...scan, result: updatedResult } : scan
        );
        persistSavedScans(updated);
        return updated;
      });
    }
  };

  const handleAskQuestion = async (question: string) => {
    if (!result) return;
    setIsAnsweringQA(true);
    try {
      const { answer, source } = await askFollowUpQuestion(
        question,
        input,
        result,
        engineMode,
        aiAvailable
      );
      const exchange: QAExchange = {
        id: `qa-${Date.now()}`,
        question,
        answer,
        source,
        createdAt: new Date().toISOString(),
      };
      setQaHistory((prev) => {
        const next = [...prev, exchange];
        if (activeScanId) {
          setSavedScans((scans) => {
            const updated = scans.map((s) =>
              s.id === activeScanId ? { ...s, qaHistory: next } : s
            );
            persistSavedScans(updated);
            return updated;
          });
        }
        return next;
      });
    } finally {
      setIsAnsweringQA(false);
    }
  };

  const handleRestoreScan = (scan: SavedScan) => {
    setInput({ ...scan.input });
    setResult(scan.result);
    setActiveScanId(scan.id);
    setQaHistory(scan.qaHistory ?? []);
    setActivePresetId(null);
    setActiveTab(scan.result.mode === 'domain' ? 'domain' : 'offer');
  };

  const handleDeleteScan = (scanId: string) => {
    setSavedScans((prev) => {
      const updated = prev.filter((s) => s.id !== scanId);
      persistSavedScans(updated);
      return updated;
    });
    if (activeScanId === scanId) {
      setActiveScanId(null);
    }
  };

  const handleClearAllScans = () => {
    setSavedScans([]);
    persistSavedScans([]);
    setActiveScanId(null);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F172A]">
      <TopBar
        engineMode={engineMode}
        aiAvailable={aiAvailable}
        onEngineModeChange={handleEngineModeChange}
        savedCount={savedScans.length}
        onOpenHistory={() => setIsHistoryOpen(true)}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <InputWorkspace
              activeTab={activeTab}
              onTabChange={setActiveTab}
              input={input}
              onInputChange={handleInputChange}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
              onAnalyze={runAudit}
              onReset={handleReset}
              isAnalyzing={isAnalyzing}
            />
          </div>

          <div className="lg:col-span-7">
            <AuditDashboard
              input={input}
              result={result}
              isAnalyzing={isAnalyzing}
              onToggleChecklistItem={handleToggleChecklistItem}
              qaHistory={qaHistory}
              onAskQuestion={handleAskQuestion}
              isAnsweringQA={isAnsweringQA}
              onRunDefaultDemo={() => handleSelectPreset(DEMO_PRESETS[0])}
            />
          </div>
        </div>
      </main>

      <HistoryDrawer
        isOpen={isHistoryOpen}
        scans={savedScans}
        activeScanId={activeScanId}
        onClose={() => setIsHistoryOpen(false)}
        onRestoreScan={handleRestoreScan}
        onDeleteScan={handleDeleteScan}
        onClearAll={handleClearAllScans}
      />
    </div>
  );
}
