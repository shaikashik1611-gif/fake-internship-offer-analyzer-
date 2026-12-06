import type { AuditResult, OfferInput } from '../types/audit';

export function buildAuditReportText(input: OfferInput, result: AuditResult): string {
  const divider = '='.repeat(68);
  const subDivider = '-'.repeat(68);
  const completedCount = result.checklist.filter((c) => c.completed).length;

  const lines: string[] = [
    'FAKE INTERNSHIP OFFER ANALYZER — AUDIT REPORT',
    divider,
    `Generated: ${new Date(result.analyzedAt).toLocaleString()}`,
    `Audit Mode: ${result.mode === 'domain' ? 'Domain Quick-Check' : 'Full Offer Audit'}`,
    `Engine Used: ${result.engineUsed}`,
    '',
    `OVERALL RISK SCORE: ${result.overallScore} / 100`,
    `VERDICT: ${result.verdict.toUpperCase()}`,
    '',
    'ASSESSMENT',
    subDivider,
    result.summary,
    '',
    'SUBMITTED DETAILS',
    subDivider,
    `Claimed Company: ${input.companyName || '(not provided)'}`,
    `Sender Email:    ${input.senderEmail || '(not provided)'}`,
    `Role / Stipend:  ${input.roleStipend || '(not provided)'}`,
    `Website / URL:   ${input.websiteUrl || '(not provided)'}`,
    '',
    '6-DIMENSION RISK BREAKDOWN',
    subDivider,
    ...result.dimensions.map(
      (dim) => `- ${dim.label}: ${dim.score}/100\n  ${dim.finding}`
    ),
    '',
    `RED FLAGS (${result.redFlags.length})`,
    subDivider,
    ...(result.redFlags.length > 0
      ? result.redFlags.map(
          (flag, idx) =>
            `${idx + 1}. [${(flag.severity ?? 'high').toUpperCase()}] ${flag.title}\n   Quote: "${flag.quote}"\n   Reason: ${flag.reason}`
        )
      : ['No red flags identified.']),
    '',
    `LEGITIMATE SIGNALS (${result.legitimateSignals.length})`,
    subDivider,
    ...(result.legitimateSignals.length > 0
      ? result.legitimateSignals.map(
          (sig, idx) =>
            `${idx + 1}. ${sig.title}\n   Evidence: "${sig.quote}"\n   Detail: ${sig.reason}`
        )
      : ['No verified legitimate signals recorded.']),
    '',
    'DRAFT VERIFICATION REPLY',
    subDivider,
    `Subject: ${result.verificationEmail.subject}`,
    '',
    result.verificationEmail.body,
    '',
    `STUDENT DUE-DILIGENCE CHECKLIST (${completedCount}/${result.checklist.length} completed)`,
    subDivider,
    ...result.checklist.map(
      (item) => `[${item.completed ? 'x' : ' '}] ${item.label}\n    ${item.detail}`
    ),
    '',
    divider,
  ];

  return lines.join('\n');
}

export function downloadAuditReportTxt(input: OfferInput, result: AuditResult): void {
  const content = buildAuditReportText(input, result);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeCompany = (input.companyName || 'internship-offer')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const dateStamp = new Date(result.analyzedAt).toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `offer-audit-${safeCompany || 'report'}-${dateStamp}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
