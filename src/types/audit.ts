export type InputTab = 'offer' | 'upload' | 'domain';

export type AuditMode = 'offer' | 'domain';

export type EngineMode = 'local' | 'hybrid';

export type Verdict =
  | 'Likely Legitimate'
  | 'Needs Verification'
  | 'Suspicious'
  | 'High Risk Scam';

export type DimensionKey =
  | 'financial'
  | 'domain'
  | 'urgency'
  | 'hiring'
  | 'stipend'
  | 'channel';

export interface OfferInput {
  companyName: string;
  senderEmail: string;
  roleStipend: string;
  websiteUrl: string;
  offerBody: string;
  sourceFileName?: string;
}

export interface RiskDimension {
  key: DimensionKey;
  label: string;
  score: number;
  finding: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  quote: string;
  reason: string;
  severity?: 'high' | 'medium';
  dimension?: DimensionKey;
}

export interface FlaggedPhrase {
  phrase: string;
  dimension: DimensionKey;
  reason: string;
  severity: 'high' | 'medium';
}

export interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
  completed: boolean;
}

export interface VerificationEmail {
  subject: string;
  body: string;
}

export interface AuditResult {
  id: string;
  analyzedAt: string;
  mode: AuditMode;
  engineUsed: 'Local Rule Engine' | 'Hybrid AI Mode';
  fallbackNotice?: string;
  overallScore: number;
  verdict: Verdict;
  summary: string;
  dimensions: RiskDimension[];
  redFlags: EvidenceItem[];
  legitimateSignals: EvidenceItem[];
  flaggedPhrases: FlaggedPhrase[];
  verificationEmail: VerificationEmail;
  checklist: ChecklistItem[];
}

export interface QAExchange {
  id: string;
  question: string;
  answer: string;
  source: 'ai' | 'local';
  createdAt: string;
}

export interface SavedScan {
  id: string;
  savedAt: string;
  input: OfferInput;
  result: AuditResult;
  qaHistory: QAExchange[];
}

export interface DemoPreset {
  id: string;
  name: string;
  tag: string;
  expectedRisk: 'high' | 'low';
  input: OfferInput;
}
