import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { FileText, Globe, RotateCcw, Search, Upload } from 'lucide-react';
import { DEMO_PRESETS } from '../data/presets';
import type { AuditMode, DemoPreset, InputTab, OfferInput } from '../types/audit';
import { isSupportedOfferFile, parseUploadedOfferContent } from '../utils/emlParser';

interface InputWorkspaceProps {
  activeTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  input: OfferInput;
  onInputChange: (next: OfferInput) => void;
  activePresetId: string | null;
  onSelectPreset: (preset: DemoPreset) => void;
  onAnalyze: (mode: AuditMode, overrideInput?: OfferInput) => void;
  onReset: () => void;
  isAnalyzing: boolean;
}

export function InputWorkspace({
  activeTab,
  onTabChange,
  input,
  onInputChange,
  activePresetId,
  onSelectPreset,
  onAnalyze,
  onReset,
  isAnalyzing,
}: InputWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const updateField = (field: keyof OfferInput, value: string) => {
    onInputChange({ ...input, [field]: value });
  };

  const canAnalyzeOffer =
    Boolean(input.offerBody.trim()) ||
    Boolean(input.senderEmail.trim()) ||
    Boolean(input.websiteUrl.trim());

  const canAnalyzeDomain =
    Boolean(input.companyName.trim()) ||
    Boolean(input.senderEmail.trim()) ||
    Boolean(input.websiteUrl.trim());

  const handleOfferSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canAnalyzeOffer || isAnalyzing) return;
    onAnalyze('offer');
  };

  const handleDomainSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canAnalyzeDomain || isAnalyzing) return;
    onAnalyze('domain');
  };

  const processFile = (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);

    if (!isSupportedOfferFile(file.name)) {
      setUploadError('Unsupported file format. Please upload a .txt, .eml, or .md offer file.');
      return;
    }

    if (file.size > 512 * 1024) {
      setUploadError('File exceeds 512 KB. Please upload a plain-text offer letter or email file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setUploadError('The uploaded file appears to be empty.');
        return;
      }

      const parsed = parseUploadedOfferContent(content, file.name);
      const nextInput: OfferInput = {
        companyName: parsed.companyName || input.companyName,
        senderEmail: parsed.senderEmail || input.senderEmail,
        roleStipend: parsed.roleStipend || input.roleStipend,
        websiteUrl: parsed.websiteUrl || input.websiteUrl,
        offerBody: parsed.offerBody || content.trim(),
        sourceFileName: file.name,
      };

      onInputChange(nextInput);
      setUploadSuccess(`Extracted text from ${file.name} (${nextInput.offerBody.length.toLocaleString()} chars).`);
      onTabChange('offer');
      onAnalyze('offer', nextInput);
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected file locally.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <section aria-label="Offer input workspace" className="print-hide space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
          Audit an Internship Offer
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Inspect offer letters, email files, or recruiter domains for advance-fee traps and impersonation signals.
        </p>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-xs font-medium text-[#475569]">Sample Scenarios</h2>
          <span className="text-xs text-[#64748B]">Click to load &amp; audit</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setUploadSuccess(null);
                  onSelectPreset(preset);
                }}
                className={`rounded-md border px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/60'
                    : 'border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">{preset.name}</span>
                  <span
                    className={`font-mono text-[11px] font-medium ${
                      preset.expectedRisk === 'high' ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {preset.expectedRisk === 'high' ? 'Scam Case' : 'Safe Case'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{preset.tag}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]">
        <div
          role="tablist"
          aria-label="Input method"
          className="flex border-b border-[#E2E8F0] bg-[#F8F9FB]"
        >
          <button
            type="button"
            role="tab"
            id="tab-offer"
            aria-selected={activeTab === 'offer'}
            aria-controls="panel-offer"
            onClick={() => onTabChange('offer')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'offer'
                ? 'border-[#1D4ED8] bg-[#FFFFFF] text-[#1D4ED8]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Offer Text</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-upload"
            aria-selected={activeTab === 'upload'}
            aria-controls="panel-upload"
            onClick={() => onTabChange('upload')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'upload'
                ? 'border-[#1D4ED8] bg-[#FFFFFF] text-[#1D4ED8]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Upload File</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-domain"
            aria-selected={activeTab === 'domain'}
            aria-controls="panel-domain"
            onClick={() => onTabChange('domain')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'domain'
                ? 'border-[#1D4ED8] bg-[#FFFFFF] text-[#1D4ED8]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Domain Quick-Check</span>
          </button>
        </div>

        {activeTab === 'offer' && (
          <form
            id="panel-offer"
            role="tabpanel"
            aria-labelledby="tab-offer"
            onSubmit={handleOfferSubmit}
            className="space-y-4 p-5"
          >
            {uploadSuccess && (
              <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D]">
                {uploadSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-company"
                  className="mb-1 block text-xs font-medium text-[#334155]"
                >
                  Company Name
                </label>
                <input
                  id="offer-company"
                  type="text"
                  value={input.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                  placeholder="e.g. Razorpay, Infosys"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-email"
                  className="mb-1 block text-xs font-medium text-[#334155]"
                >
                  Sender Email
                </label>
                <input
                  id="offer-email"
                  type="email"
                  value={input.senderEmail}
                  onChange={(e) => updateField('senderEmail', e.target.value)}
                  placeholder="recruiter@company.com"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 font-mono text-xs text-[#0F172A] placeholder:font-sans placeholder:text-sm placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-role"
                  className="mb-1 block text-xs font-medium text-[#334155]"
                >
                  Role &amp; Stipend
                </label>
                <input
                  id="offer-role"
                  type="text"
                  value={input.roleStipend}
                  onChange={(e) => updateField('roleStipend', e.target.value)}
                  placeholder="Software Intern · ₹30,000/mo"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-url"
                  className="mb-1 block text-xs font-medium text-[#334155]"
                >
                  Website / Portal URL
                </label>
                <input
                  id="offer-url"
                  type="text"
                  value={input.websiteUrl}
                  onChange={(e) => updateField('websiteUrl', e.target.value)}
                  placeholder="https://company.com/careers"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 font-mono text-xs text-[#0F172A] placeholder:font-sans placeholder:text-sm placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="offer-body" className="text-xs font-medium text-[#334155]">
                  Offer Letter or Recruiter Message
                </label>
                <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                  {input.offerBody.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="offer-body"
                rows={9}
                value={input.offerBody}
                onChange={(e) => updateField('offerBody', e.target.value)}
                placeholder="Paste the full offer email, WhatsApp/Telegram message, or letter text here..."
                className="w-full resize-y rounded-md border border-[#CBD5E1] bg-[#FFFFFF] p-3 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setUploadSuccess(null);
                  onReset();
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8F9FB] hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="submit"
                disabled={!canAnalyzeOffer || isAnalyzing}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1D4ED8] px-5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{isAnalyzing ? 'Analyzing Offer...' : 'Analyze Offer'}</span>
              </button>
            </div>
          </form>
        )}

        {activeTab === 'upload' && (
          <div
            id="panel-upload"
            role="tabpanel"
            aria-labelledby="tab-upload"
            className="space-y-4 p-5"
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
                isDragActive
                  ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                  : 'border-[#CBD5E1] bg-[#F8F9FB]'
              }`}
            >
              <Upload
                className="mx-auto h-7 w-7 text-[#475569]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-[#0F172A]">
                Drop an offer file here or browse from your device
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Supports <span className="font-mono">.txt</span>,{' '}
                <span className="font-mono">.eml</span>, and{' '}
                <span className="font-mono">.md</span> up to 512 KB. Processed locally in your browser.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.eml,.md,text/plain,message/rfc822,text/markdown"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload internship offer file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-[#1D4ED8] px-4 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1E40AF]"
              >
                <span>Choose File</span>
              </button>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
              >
                {uploadError}
              </div>
            )}

            <div className="border-t border-[#E2E8F0] pt-3.5 text-xs text-[#475569]">
              <p className="font-medium text-[#0F172A]">Automatic header extraction for .eml files</p>
              <p className="mt-1 leading-relaxed">
                When you upload a raw email downloaded from Gmail or Outlook (<span className="font-mono">.eml</span>),
                the analyzer extracts the <span className="font-mono">From</span> address, subject line, embedded portal URLs, and plain-text body automatically.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'domain' && (
          <form
            id="panel-domain"
            role="tabpanel"
            aria-labelledby="tab-domain"
            onSubmit={handleDomainSubmit}
            className="space-y-4 p-5"
          >
            <p className="text-xs leading-relaxed text-[#475569]">
              Test a recruiter&apos;s claimed company, email domain, and portal URL before replying or filling out any application form.
            </p>

            <div>
              <label
                htmlFor="domain-company"
                className="mb-1 block text-xs font-medium text-[#334155]"
              >
                Claimed Company Name
              </label>
              <input
                id="domain-company"
                type="text"
                value={input.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                placeholder="e.g. Infosys Limited, Accenture India"
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="domain-email"
                className="mb-1 block text-xs font-medium text-[#334155]"
              >
                Recruiter Email Address
              </label>
              <input
                id="domain-email"
                type="email"
                value={input.senderEmail}
                onChange={(e) => updateField('senderEmail', e.target.value)}
                placeholder="e.g. onboarding@infosys-careerportal.in"
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 font-mono text-xs text-[#0F172A] placeholder:font-sans placeholder:text-sm placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="domain-url"
                className="mb-1 block text-xs font-medium text-[#334155]"
              >
                Career Portal or Verification URL
              </label>
              <input
                id="domain-url"
                type="text"
                value={input.websiteUrl}
                onChange={(e) => updateField('websiteUrl', e.target.value)}
                placeholder="e.g. https://infosys-careerportal.in/intern-verify"
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#FFFFFF] px-3 font-mono text-xs text-[#0F172A] placeholder:font-sans placeholder:text-sm placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8F9FB] hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="submit"
                disabled={!canAnalyzeDomain || isAnalyzing}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1D4ED8] px-5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>{isAnalyzing ? 'Checking Domain...' : 'Run Domain Check'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
