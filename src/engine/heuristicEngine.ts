import type {
  AuditMode,
  AuditResult,
  ChecklistItem,
  DimensionKey,
  EvidenceItem,
  FlaggedPhrase,
  OfferInput,
  RiskDimension,
  Verdict,
  VerificationEmail,
} from '../types/audit';

interface PatternRule {
  id: string;
  pattern: RegExp;
  dimension: DimensionKey;
  weight: number;
  severity: 'high' | 'medium';
  title: string;
  reason: string;
}

const KNOWN_COMPANY_DOMAINS: Record<string, string[]> = {
  accenture: ['accenture.com'],
  infosys: ['infosys.com'],
  tcs: ['tcs.com'],
  'tata consultancy': ['tcs.com'],
  wipro: ['wipro.com'],
  cognizant: ['cognizant.com'],
  capgemini: ['capgemini.com'],
  deloitte: ['deloitte.com'],
  razorpay: ['razorpay.com'],
  google: ['google.com'],
  microsoft: ['microsoft.com'],
  amazon: ['amazon.com', 'amazon.jobs'],
  meta: ['meta.com', 'fb.com'],
  flipkart: ['flipkart.com'],
  swiggy: ['swiggy.in', 'swiggy.com'],
  zomato: ['zomato.com'],
  zoho: ['zohocorp.com', 'zoho.com'],
  ibm: ['ibm.com'],
  oracle: ['oracle.com'],
  cisco: ['cisco.com'],
  adobe: ['adobe.com'],
  atlassian: ['atlassian.com'],
  stripe: ['stripe.com'],
  uber: ['uber.com'],
  phonepe: ['phonepe.com'],
  paytm: ['paytm.com'],
  cred: ['cred.club'],
  goldman: ['gs.com'],
  jpmorgan: ['jpmorgan.com', 'jpmchase.com'],
  hcl: ['hcltech.com', 'hcl.com'],
  techmahindra: ['techmahindra.com'],
};

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.in',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'icloud.com',
  'aol.com',
  'mail.com',
  'gmx.com',
  'yandex.com',
]);

const KNOWN_ATS_DOMAINS = new Set([
  'greenhouse.io',
  'lever.co',
  'myworkdayjobs.com',
  'ashbyhq.com',
  'smartrecruiters.com',
  'icims.com',
  'bamboohr.com',
  'jobvite.com',
  'workable.com',
  'darwinbox.in',
  'keka.com',
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'shorturl.at',
  'cutt.ly',
  'is.gd',
  'ow.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  '.xyz',
  '.top',
  '.click',
  '.buzz',
  '.online',
  '.site',
  '.work',
  '.icu',
  '.shop',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
]);

const SPOOF_TOKENS = [
  'career',
  'careers',
  'portal',
  'hr',
  'jobs',
  'job',
  'recruit',
  'recruiting',
  'hiring',
  'intern',
  'internship',
  'onboarding',
  'offer',
  'verify',
  'official',
  'india',
  'helpdesk',
];

const TEXT_RULES: PatternRule[] = [
  {
    id: 'fin-security-deposit',
    pattern: /(?:refundable\s+)?security\s+deposit(?:\s+of\s+(?:₹|rs\.?|inr|\$)\s?[\d,]+)?/gi,
    dimension: 'financial',
    weight: 48,
    severity: 'high',
    title: 'Upfront security deposit demanded',
    reason: 'Legitimate employers never require candidates to pay a security deposit—even one promised as refundable.',
  },
  {
    id: 'fin-laptop-courier',
    pattern: /(?:laptop|equipment|kit|asset|courier|shipping|delivery)\s+(?:insurance|deposit|fee|charges?|handling)/gi,
    dimension: 'financial',
    weight: 48,
    severity: 'high',
    title: 'Equipment or courier insurance fee',
    reason: 'Charging interns for laptop shipping or courier insurance is a classic advance-fee impersonation scam.',
  },
  {
    id: 'fin-registration-fee',
    pattern: /(?:registration|processing|onboarding|enrollment|portal|verification|document|id\s*card|badge)\s+(?:fee|charges?|amount|payment)/gi,
    dimension: 'financial',
    weight: 42,
    severity: 'high',
    title: 'Administrative or onboarding fee',
    reason: 'Genuine hiring teams absorb administrative, verification, and onboarding costs internally.',
  },
  {
    id: 'fin-training-certificate-fee',
    pattern: /(?:mandatory\s+)?(?:training|certification|certificate|course|mentor(?:ship)?|project)\s+(?:fee|charges?|cost|payment)/gi,
    dimension: 'financial',
    weight: 46,
    severity: 'high',
    title: 'Pay-to-work training or certificate fee',
    reason: 'Charging students for mandatory training or a completion certificate converts an internship into a paid sales funnel.',
  },
  {
    id: 'fin-upi-personal-pay',
    pattern: /(?:upi(?:\s+id)?|gpay|google\s*pay|phonepe|paytm|qr\s*code|bank\s*transfer|crypto|usdt|wire\s+transfer)\b[^.\n]{0,60}/gi,
    dimension: 'financial',
    weight: 34,
    severity: 'high',
    title: 'Informal payment rail requested',
    reason: 'Requests to transfer funds via UPI, mobile wallets, or QR codes bypass verifiable corporate invoicing.',
  },
  {
    id: 'fin-pay-currency-amount',
    pattern: /(?:pay|deposit|transfer|remit|fee\s+of|charge\s+of|cost\s+of)\s+(?:₹|rs\.?|inr|\$)\s?[\d,]+/gi,
    dimension: 'financial',
    weight: 38,
    severity: 'high',
    title: 'Explicit monetary payment requested from candidate',
    reason: 'Any direct instruction to remit money before starting work is a primary indicator of internship fraud.',
  },
  {
    id: 'urg-short-hours',
    pattern: /within\s+(?:[1-9]|1[0-9]|2[0-4])\s*(?:hours?|hrs?)/gi,
    dimension: 'urgency',
    weight: 42,
    severity: 'high',
    title: 'Compressed deadline under 24 hours',
    reason: 'Artificially tight deadlines prevent students from verifying the offer with the real company or campus placement cell.',
  },
  {
    id: 'urg-cancel-revoke',
    pattern: /(?:slot|offer|seat|selection|candidature)\s+will\s+be\s+(?:automatically\s+)?(?:cancelled|canceled|revoked|forfeited|given\s+to\s+the\s+next|reassigned)/gi,
    dimension: 'urgency',
    weight: 34,
    severity: 'high',
    title: 'Threat of immediate offer cancellation',
    reason: 'Coercive forfeiture threats are used to push candidates into paying or sharing documents without checking.',
  },
  {
    id: 'urg-today-immediate',
    pattern: /(?:before\s+\d{1,2}\s*(?:am|pm)\s+today|by\s+end\s+of\s+(?:day|today)|immediately\s+to\s+confirm|limited\s+seats?\s+(?:left|remaining)|first[- ]come[- ]first[- ]served|act\s+fast)/gi,
    dimension: 'urgency',
    weight: 28,
    severity: 'medium',
    title: 'High-pressure urgency phrasing',
    reason: 'Reputable internship programs allow several business days to review terms calmly.',
  },
  {
    id: 'hire-no-interview',
    pattern: /(?:direct\s+(?:selection|offer|joining)|no\s+interview\s+(?:required|needed)|selected\s+directly\s+(?:based\s+on|from)\s+(?:your\s+)?(?:resume|profile|cv)|skip\s+(?:the\s+)?(?:technical|interview)\s+round)/gi,
    dimension: 'hiring',
    weight: 46,
    severity: 'high',
    title: 'Selection offered without an interview',
    reason: 'Major companies and legitimate startups rarely issue internship offers without at least one live screening or technical evaluation.',
  },
  {
    id: 'hire-mass-shortlist',
    pattern: /(?:your\s+(?:resume|profile)\s+has\s+been\s+(?:randomly\s+)?selected|congratulations[!,\s]+you\s+(?:have\s+been|are)\s+selected\s+for\s+immediate\s+joining)/gi,
    dimension: 'hiring',
    weight: 30,
    severity: 'medium',
    title: 'Unsolicited mass-selection wording',
    reason: 'Generic congratulations with immediate joining language and no reference to prior rounds often indicates bulk scam outreach.',
  },
  {
    id: 'stipend-unpaid-fee',
    pattern: /unpaid\s+internship/gi,
    dimension: 'stipend',
    weight: 24,
    severity: 'medium',
    title: 'Unpaid internship structure',
    reason: 'Unpaid roles warrant closer scrutiny—especially when paired with training charges, certificate fees, or vague deliverables.',
  },
  {
    id: 'stipend-guaranteed-ppo',
    pattern: /(?:100%\s+(?:job|placement|ppo)\s+guarantee|guaranteed\s+(?:ppo|full[- ]time\s+job)|earn\s+(?:₹|rs\.?|\$)\s?[\d,]+\s*(?:daily|per\s+day|weekly|per\s+week))/gi,
    dimension: 'stipend',
    weight: 44,
    severity: 'high',
    title: 'Unrealistic guarantee or earnings claim',
    reason: 'Legitimate internships evaluate conversion based on performance and never promise guaranteed full-time offers or daily cash payouts.',
  },
  {
    id: 'chan-whatsapp-telegram',
    pattern: /(?:whatsapp|telegram)\s*(?:number|id|handle|group|channel|desk|hr|support|on\s+\+?\d[\d\s-]{7,})?/gi,
    dimension: 'channel',
    weight: 40,
    severity: 'high',
    title: 'Off-platform messaging app onboarding',
    reason: 'Conducting offer verification, fee collection, or document intake on WhatsApp or Telegram leaves no verifiable corporate audit trail.',
  },
  {
    id: 'chan-sensitive-kyc',
    pattern: /(?:aadhaar|aadhar|pan\s+card|passport\s+copy|bank\s+account\s+(?:number|details)|cvv|otp|upi\s+pin|selfie\s+with\s+(?:your\s+)?id)/gi,
    dimension: 'channel',
    weight: 36,
    severity: 'high',
    title: 'Sensitive identity or banking data requested early',
    reason: 'Government IDs and banking details should only be uploaded inside a verified corporate HR portal after verifying the offer.',
  },
  {
    id: 'chan-google-form',
    pattern: /(?:docs\.google\.com\/forms|forms\.gle|bit\.ly|tinyurl\.com)\/[^\s)]+/gi,
    dimension: 'channel',
    weight: 30,
    severity: 'medium',
    title: 'Unofficial form or shortened link',
    reason: 'Shortened URLs and generic consumer forms obscure the real destination and are frequently used for phishing or fee collection.',
  },
];

const LEGITIMATE_TEXT_PATTERNS = [
  {
    id: 'legit-zero-fee',
    pattern: /(?:does\s+not\s+charge|never\s+(?:charge|ask\s+for)|zero[- ]fee|no\s+(?:security\s+)?deposit|no\s+(?:registration|processing|training)\s+fee|free\s+of\s+cost|at\s+no\s+cost\s+to\s+(?:you|candidates))/i,
    title: 'Explicit zero-fee policy stated',
    reason: 'The message explicitly confirms that candidates are not required to pay any fee or deposit.',
  },
  {
    id: 'legit-interviews',
    pattern: /(?:coding\s+(?:test|assessment)|technical\s+(?:round|interview)s?|online\s+assessment|panel\s+interview|hiring\s+manager\s+round)/i,
    title: 'References specific evaluation rounds',
    reason: 'Mentions concrete prior assessment stages rather than offering immediate selection without interviews.',
  },
  {
    id: 'legit-review-window',
    pattern: /(?:(?:3|4|5|7|10)\s+(?:business\s+|working\s+)?days|one\s+week|take\s+(?:your\s+)?time\s+to\s+review)/i,
    title: 'Reasonable offer decision window',
    reason: 'Provides multiple days to review the offer letter instead of enforcing a same-day ultimatum.',
  },
  {
    id: 'legit-req-id',
    pattern: /(?:requisition\s*(?:id|#|no\.?)|job\s*(?:id|req)|offer\s*(?:id|ref|reference)\s*[:#-]?\s*[a-z0-9-]{4,})/i,
    title: 'Includes trackable job or offer reference ID',
    reason: 'A requisition or offer reference number can be independently verified through the company career portal.',
  },
  {
    id: 'legit-structured-onboarding',
    pattern: /(?:reporting\s+manager|assigned\s+mentor|workday|greenhouse|lever|darwinbox|official\s+(?:hr|careers?)\s+portal|company[- ]issued\s+laptop\s+(?:shipped|provided)\s+at\s+no\s+cost)/i,
    title: 'Structured corporate onboarding details',
    reason: 'References standard enterprise onboarding workflows, mentorship, or company-funded equipment.',
  },
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function extractDomainFromEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1 || atIndex === trimmed.length - 1) {
    return '';
  }
  return trimmed.slice(atIndex + 1).replace(/[>,;.\s]+$/g, '');
}

export function extractDomainFromUrl(url: string): string {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) {
    return '';
  }
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split('?')[0];
  }
}

function getRegistrableRoot(host: string): string {
  const parts = host.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) {
    return parts.join('.');
  }
  const secondLevelCountryTlds = new Set(['co', 'ac', 'gov', 'org', 'net', 'edu', 'com']);
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (last.length === 2 && secondLevelCountryTlds.has(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function normalizeCompanyTokens(companyName: string): string[] {
  const stopWords = new Set([
    'pvt',
    'ltd',
    'limited',
    'inc',
    'llc',
    'corp',
    'corporation',
    'technologies',
    'technology',
    'solutions',
    'services',
    'india',
    'global',
    'labs',
    'software',
    'systems',
    'group',
    'private',
    'the',
    'and',
  ]);
  return companyName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !stopWords.has(token));
}

function findMatchedKnownCompany(companyName: string): { key: string; officialDomains: string[] } | null {
  const lower = companyName.toLowerCase();
  for (const [key, officialDomains] of Object.entries(KNOWN_COMPANY_DOMAINS)) {
    if (lower.includes(key)) {
      return { key, officialDomains };
    }
  }
  return null;
}

function isLookalikeDomain(domain: string, companyTokens: string[]): boolean {
  if (!domain) return false;
  const root = getRegistrableRoot(domain);
  const label = root.split('.')[0] ?? '';
  const hasSpoofToken = SPOOF_TOKENS.some(
    (token) =>
      label.includes(`-${token}`) ||
      label.includes(`${token}-`) ||
      (label.includes(token) && label !== token && label.length > token.length + 3)
  );
  const referencesCompany = companyTokens.some((token) => label.includes(token));
  return hasSpoofToken && (referencesCompany || label.includes('-'));
}

export function verdictFromScore(score: number): Verdict {
  if (score >= 75) return 'High Risk Scam';
  if (score >= 50) return 'Suspicious';
  if (score >= 25) return 'Needs Verification';
  return 'Likely Legitimate';
}

function buildVerificationEmail(
  input: OfferInput,
  redFlags: EvidenceItem[],
  verdict: Verdict
): VerificationEmail {
  const company = input.companyName.trim() || 'your organization';
  const role = input.roleStipend.trim()
    ? input.roleStipend.split(/[·|—–-]/)[0].trim()
    : 'the internship position';

  const hasFeeFlag = redFlags.some((flag) => flag.dimension === 'financial');
  const hasDomainFlag = redFlags.some((flag) => flag.dimension === 'domain');
  const hasChannelFlag = redFlags.some((flag) => flag.dimension === 'channel');

  const bulletPoints: string[] = [
    '1. The official Job Requisition ID or Offer Reference Number so I can verify it on your company careers portal.',
    '2. Confirmation of this offer sent directly from an official corporate email address along with the hiring manager or campus recruiter contact.',
  ];

  if (hasFeeFlag || verdict !== 'Likely Legitimate') {
    bulletPoints.push(
      '3. Written confirmation that this internship follows a zero-fee policy and requires no security deposit, equipment insurance, or training payment.'
    );
  } else {
    bulletPoints.push(
      '3. Written confirmation of the onboarding schedule and official HR portal link for document submission.'
    );
  }

  if (hasChannelFlag) {
    bulletPoints.push(
      '4. Confirmation that all document verification will be completed exclusively through your official HR portal rather than WhatsApp, Telegram, or external forms.'
    );
  } else if (hasDomainFlag) {
    bulletPoints.push(
      '4. Verification of the official company domain associated with this recruiting team.'
    );
  }

  const subject = `Verification Request: ${role} Offer — ${company}`;
  const body = [
    'Hello,',
    '',
    `Thank you for reaching out regarding ${role} at ${company}. Before proceeding with acceptance or sharing any personal documents, I follow a standard verification step with my university placement office.`,
    '',
    'Could you please confirm the following details in writing?',
    ...bulletPoints,
    '',
    'Once these details are confirmed through official channels, I will be glad to move forward with the next steps.',
    '',
    'Best regards,',
    '[Your Full Name]',
    '[Your College / University]',
  ].join('\n');

  return { subject, body };
}

function buildChecklist(input: OfferInput, redFlags: EvidenceItem[]): ChecklistItem[] {
  const company = input.companyName.trim() || 'the company';
  const hasFeeFlag = redFlags.some((f) => f.dimension === 'financial');
  const hasDomainFlag = redFlags.some((f) => f.dimension === 'domain');

  return [
    {
      id: 'chk-domain',
      label: `Verify the sender domain matches ${company}'s official website`,
      detail: hasDomainFlag
        ? 'Domain warning detected: type the company URL manually in your browser and compare the root domain character-by-character.'
        : 'Confirm the email header domain and Reply-To address match the official corporate domain.',
      completed: false,
    },
    {
      id: 'chk-zero-fee',
      label: 'Confirm zero upfront fees, deposits, or training charges',
      detail: hasFeeFlag
        ? 'Payment request flagged: never transfer money via UPI, bank transfer, or card for deposits, laptops, or certificates.'
        : 'Legitimate internships never ask candidates to pay refundable deposits or onboarding charges.',
      completed: false,
    },
    {
      id: 'chk-portal',
      label: 'Cross-check the job ID on the official careers portal or LinkedIn',
      detail: `Search ${company}'s verified careers page and check whether the recruiter works there on LinkedIn.`,
      completed: false,
    },
    {
      id: 'chk-kyc',
      label: 'Protect Aadhaar, PAN, and banking documents until verified',
      detail: 'Never send government ID scans or bank details over WhatsApp, Telegram, or personal email accounts.',
      completed: false,
    },
    {
      id: 'chk-reply',
      label: 'Send a verification reply or consult your campus placement cell',
      detail: 'Use the drafted verification email above and wait for an official corporate-domain response before signing.',
      completed: false,
    },
  ];
}

export function runHeuristicAnalysis(input: OfferInput, mode: AuditMode): AuditResult {
  const companyName = input.companyName.trim();
  const senderEmail = input.senderEmail.trim();
  const roleStipend = input.roleStipend.trim();
  const websiteUrl = input.websiteUrl.trim();
  const offerBody = input.offerBody.trim();

  const scores: Record<DimensionKey, number> = {
    financial: 6,
    domain: 10,
    urgency: 8,
    hiring: mode === 'domain' ? 12 : 16,
    stipend: mode === 'domain' ? 10 : 12,
    channel: 8,
  };

  const redFlags: EvidenceItem[] = [];
  const legitimateSignals: EvidenceItem[] = [];
  const flaggedPhrases: FlaggedPhrase[] = [];
  const seenFlagIds = new Set<string>();
  const seenPhrases = new Set<string>();

  const addRedFlag = (
    id: string,
    title: string,
    quote: string,
    reason: string,
    severity: 'high' | 'medium',
    dimension: DimensionKey
  ) => {
    if (seenFlagIds.has(id)) return;
    seenFlagIds.add(id);
    redFlags.push({ id, title, quote, reason, severity, dimension });
  };

  const addLegitSignal = (id: string, title: string, quote: string, reason: string) => {
    if (seenFlagIds.has(id)) return;
    seenFlagIds.add(id);
    legitimateSignals.push({ id, title, quote, reason });
  };

  const addFlaggedPhrase = (
    phrase: string,
    dimension: DimensionKey,
    reason: string,
    severity: 'high' | 'medium'
  ) => {
    const clean = phrase.trim();
    if (clean.length < 3) return;
    const key = clean.toLowerCase();
    if (seenPhrases.has(key)) return;
    seenPhrases.add(key);
    flaggedPhrases.push({ phrase: clean, dimension, reason, severity });
  };

  // --- Dimension 2: Domain & Sender Trust ---
  const emailDomain = extractDomainFromEmail(senderEmail);
  const urlDomain = extractDomainFromUrl(websiteUrl);
  const emailRoot = emailDomain ? getRegistrableRoot(emailDomain) : '';
  const urlRoot = urlDomain ? getRegistrableRoot(urlDomain) : '';
  const companyTokens = normalizeCompanyTokens(companyName);
  const knownCompany = findMatchedKnownCompany(companyName);

  if (emailDomain) {
    if (FREE_WEBMAIL_DOMAINS.has(emailDomain)) {
      scores.domain += knownCompany ? 76 : 58;
      addRedFlag(
        'dom-free-webmail',
        'Recruiter uses free webmail address',
        senderEmail,
        knownCompany
          ? `${companyName} communicates from official corporate domains (${knownCompany.officialDomains.join(', ')}), not ${emailDomain}.`
          : `Legitimate corporate recruiting teams rarely send official internship offers from free consumer email (${emailDomain}).`,
        'high',
        'domain'
      );
    } else if (knownCompany) {
      const isOfficial = knownCompany.officialDomains.includes(emailRoot);
      if (isOfficial) {
        scores.domain = Math.max(0, scores.domain - 8);
        addLegitSignal(
          'dom-official-email',
          'Verified corporate sender domain',
          senderEmail,
          `Sender domain (${emailRoot}) matches the official domain for ${companyName}.`
        );
      } else {
        scores.domain += 84;
        addRedFlag(
          'dom-mnc-spoof-email',
          'Sender domain spoofs a known company',
          senderEmail,
          `Official ${companyName} emails come from ${knownCompany.officialDomains.join(' or ')}, not ${emailDomain}.`,
          'high',
          'domain'
        );
      }
    } else if (isLookalikeDomain(emailDomain, companyTokens)) {
      scores.domain += 64;
      addRedFlag(
        'dom-lookalike-email',
        'Lookalike recruiter email domain',
        senderEmail,
        `The domain "${emailDomain}" appends recruiting buzzwords or hyphens commonly used in impersonation domains.`,
        'high',
        'domain'
      );
    } else if (companyTokens.some((t) => emailRoot.includes(t))) {
      scores.domain = Math.max(0, scores.domain - 5);
      addLegitSignal(
        'dom-brand-email-match',
        'Sender domain aligns with company name',
        senderEmail,
        `Email domain "${emailRoot}" corresponds cleanly to "${companyName}".`
      );
    }

    const emailTld = '.' + emailDomain.split('.').pop();
    if (SUSPICIOUS_TLDS.has(emailTld)) {
      scores.domain += 32;
      addRedFlag(
        'dom-suspicious-email-tld',
        'Low-trust top-level domain on email',
        senderEmail,
        `The "${emailTld}" TLD is frequently abused for disposable scam recruiting domains.`,
        'medium',
        'domain'
      );
    }
  } else {
    scores.domain += 22;
    addRedFlag(
      'dom-missing-email',
      'No recruiter email provided',
      'Sender email not supplied',
      'Without a sender email address, domain authenticity and SPF/DKIM alignment cannot be verified.',
      'medium',
      'domain'
    );
  }

  if (urlDomain) {
    if (URL_SHORTENERS.has(urlDomain)) {
      scores.domain += 45;
      scores.channel += 30;
      addRedFlag(
        'dom-url-shortener',
        'Shortened portal link obscures destination',
        websiteUrl,
        'Link shorteners hide the actual destination domain and are uncommon in official internship offers.',
        'high',
        'domain'
      );
    } else if (knownCompany) {
      const isOfficialUrl =
        knownCompany.officialDomains.includes(urlRoot) || KNOWN_ATS_DOMAINS.has(urlRoot);
      if (isOfficialUrl) {
        scores.domain = Math.max(0, scores.domain - 4);
        addLegitSignal(
          'dom-official-url',
          'Official website or verified ATS portal',
          websiteUrl,
          `Portal domain "${urlRoot}" matches ${companyName}'s verified domain or a standard hiring platform.`
        );
      } else {
        scores.domain += 78;
        addRedFlag(
          'dom-mnc-spoof-url',
          'Lookalike career portal URL detected',
          websiteUrl,
          `The URL domain "${urlDomain}" does not belong to ${companyName}'s official domain (${knownCompany.officialDomains.join(', ')}).`,
          'high',
          'domain'
        );
      }
    } else if (isLookalikeDomain(urlDomain, companyTokens)) {
      scores.domain += 58;
      addRedFlag(
        'dom-lookalike-url',
        'Suspicious career-portal lookalike domain',
        websiteUrl,
        `Domain "${urlDomain}" uses hyphenated career/portal suffixes often registered for fake offer sites.`,
        'high',
        'domain'
      );
    }

    const urlTld = '.' + urlDomain.split('.').pop();
    if (SUSPICIOUS_TLDS.has(urlTld)) {
      scores.domain += 28;
      addRedFlag(
        'dom-suspicious-url-tld',
        'Low-trust website TLD',
        websiteUrl,
        `Portal URL uses "${urlTld}", which carries a higher rate of temporary phishing sites.`,
        'medium',
        'domain'
      );
    }

    if (
      emailRoot &&
      urlRoot &&
      !FREE_WEBMAIL_DOMAINS.has(emailDomain) &&
      !KNOWN_ATS_DOMAINS.has(urlRoot) &&
      emailRoot !== urlRoot
    ) {
      scores.domain += 36;
      addRedFlag(
        'dom-email-url-mismatch',
        'Sender email and portal URL domains do not match',
        `${emailDomain} vs ${urlDomain}`,
        `The email domain (${emailRoot}) differs from the portal domain (${urlRoot}), indicating possible spoofing or third-party solicitation.`,
        'medium',
        'domain'
      );
    } else if (
      emailRoot &&
      urlRoot &&
      !FREE_WEBMAIL_DOMAINS.has(emailDomain) &&
      emailRoot === urlRoot &&
      !isLookalikeDomain(emailDomain, companyTokens) &&
      (!knownCompany || knownCompany.officialDomains.includes(emailRoot))
    ) {
      addLegitSignal(
        'dom-consistent-domains',
        'Consistent email and portal domain',
        `${emailRoot}`,
        'Sender email and career portal share the same root corporate domain.'
      );
    }
  }

  // --- Text-based Heuristic Scan ---
  const combinedSearchText = [roleStipend, offerBody].filter(Boolean).join('\n');

  const NEGATED_FEE_CONTEXT =
    /(?:does\s+not|do\s+not|never|no|not\s+required\s+to|zero[- ]fee|free\s+of|without\s+any|strictly\s+prohibit)\b[^.!?\n]{0,80}$/i;

  if (combinedSearchText) {
    for (const rule of TEXT_RULES) {
      const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
      const rawMatches = Array.from(combinedSearchText.matchAll(regex));
      const matches =
        rule.dimension === 'financial'
          ? rawMatches.filter((m) => {
              const startIdx = m.index ?? 0;
              const prefix = combinedSearchText.slice(Math.max(0, startIdx - 90), startIdx);
              return !NEGATED_FEE_CONTEXT.test(prefix);
            })
          : rawMatches;

      if (matches.length > 0) {
        const firstMatch = matches[0][0].trim();
        scores[rule.dimension] += rule.weight + Math.min(12, (matches.length - 1) * 6);
        addRedFlag(
          rule.id,
          rule.title,
          firstMatch,
          rule.reason,
          rule.severity,
          rule.dimension
        );

        for (const m of matches.slice(0, 3)) {
          const phraseText = m[0].trim();
          if (offerBody.toLowerCase().includes(phraseText.toLowerCase())) {
            addFlaggedPhrase(phraseText, rule.dimension, rule.reason, rule.severity);
          }
        }
      }
    }

    // Pay-to-work compound trap detection: unpaid + any fee signal boosts stipend & financial
    const mentionsUnpaid = /\bunpaid\b/i.test(combinedSearchText);
    const hasFinancialRisk = scores.financial >= 40;
    if (mentionsUnpaid && hasFinancialRisk) {
      scores.stipend += 54;
      scores.financial += 16;
      addRedFlag(
        'stipend-pay-to-work',
        'Pay-to-work unpaid internship model',
        'Unpaid role requiring candidate payment',
        'Asking an unpaid intern to pay for training, mentorship, or certificates reverses the employment relationship.',
        'high',
        'stipend'
      );
    }

    // Check legitimate positive markers
    for (const legit of LEGITIMATE_TEXT_PATTERNS) {
      const match = combinedSearchText.match(legit.pattern);
      if (match) {
        addLegitSignal(legit.id, legit.title, match[0].trim(), legit.reason);
        if (legit.id === 'legit-zero-fee' && scores.financial < 35) {
          scores.financial = Math.max(0, scores.financial - 6);
        }
        if (legit.id === 'legit-interviews') {
          scores.hiring = Math.max(2, scores.hiring - 12);
        }
        if (legit.id === 'legit-review-window') {
          scores.urgency = Math.max(2, scores.urgency - 6);
        }
        if (legit.id === 'legit-structured-onboarding') {
          scores.channel = Math.max(2, scores.channel - 5);
          scores.stipend = Math.max(2, scores.stipend - 5);
        }
      }
    }

    // Detect absence of interview context in a full offer letter that has other red flags
    const mentionsInterview =
      /(?:interview|assessment|coding\s+test|technical\s+round|screening\s+call|panel|assignment)/i.test(
        offerBody
      );
    if (mode === 'offer' && offerBody.length > 120 && !mentionsInterview && scores.hiring < 45) {
      scores.hiring += 32;
      addRedFlag(
        'hire-no-process-ref',
        'No interview or assessment stage referenced',
        'Offer body omits prior evaluation steps',
        'The letter does not mention any interview, coding test, or recruiter conversation prior to issuing an offer.',
        'medium',
        'hiring'
      );
    }

    // Realistic stipend disclosure check
    const hasRealisticStipend =
      /(?:₹|rs\.?|inr|\$)\s?[\d,]+\s*(?:\/|\s*per\s*)?\s*(?:month|mo|hr|hour)/i.test(
        combinedSearchText
      ) && !hasFinancialRisk;
    if (hasRealisticStipend) {
      scores.stipend = Math.max(2, scores.stipend - 6);
      const stipendMatch = combinedSearchText.match(
        /(?:₹|rs\.?|inr|\$)\s?[\d,]+\s*(?:\/|\s*per\s*)?\s*(?:month|mo|hr|hour)/i
      );
      if (stipendMatch) {
        addLegitSignal(
          'legit-clear-stipend',
          'Clear monthly stipend terms stated',
          stipendMatch[0].trim(),
          'Compensation is stated on a standard monthly or hourly schedule without upfront candidate charges.'
        );
      }
    }
  }

  // Flag suspicious domains/emails directly inside the offer text if present
  if (offerBody && (scores.domain >= 55 || knownCompany)) {
    const inlineUrls = offerBody.match(/(?:https?:\/\/|www\.)[^\s<>"')]+/gi) ?? [];
    for (const rawUrl of inlineUrls.slice(0, 3)) {
      const host = extractDomainFromUrl(rawUrl);
      const root = getRegistrableRoot(host);
      if (
        URL_SHORTENERS.has(host) ||
        isLookalikeDomain(host, companyTokens) ||
        (knownCompany && !knownCompany.officialDomains.includes(root) && !KNOWN_ATS_DOMAINS.has(root))
      ) {
        addFlaggedPhrase(
          rawUrl,
          'domain',
          'Unverified or lookalike URL inside the offer body.',
          'high'
        );
      }
    }
  }

  // Clamp all 6 dimensions
  const clamped: Record<DimensionKey, number> = {
    financial: clampScore(scores.financial),
    domain: clampScore(scores.domain),
    urgency: clampScore(scores.urgency),
    hiring: clampScore(scores.hiring),
    stipend: clampScore(scores.stipend),
    channel: clampScore(scores.channel),
  };

  // Compute weighted overall score (financial & domain carry strongest fraud signal)
  let weightedScore: number;
  if (mode === 'domain') {
    weightedScore = Math.round(
      clamped.domain * 0.72 + clamped.channel * 0.16 + clamped.financial * 0.12
    );
  } else {
    weightedScore = Math.round(
      clamped.financial * 0.28 +
        clamped.domain * 0.24 +
        clamped.channel * 0.15 +
        clamped.urgency * 0.13 +
        clamped.hiring * 0.11 +
        clamped.stipend * 0.09
    );
    // Floor elevation: confirmed upfront fee or severe domain spoofing should never look "safe"
    if (clamped.financial >= 80 && clamped.domain >= 70) {
      weightedScore = Math.max(weightedScore, 84);
    } else if (clamped.financial >= 80) {
      weightedScore = Math.max(weightedScore, 76);
    } else if (clamped.domain >= 80 && redFlags.length >= 2) {
      weightedScore = Math.max(weightedScore, 72);
    }
  }

  const overallScore = clampScore(weightedScore);
  const verdict = verdictFromScore(overallScore);

  const dimensions: RiskDimension[] = [
    {
      key: 'financial',
      label: 'Financial & Fee Traps',
      score: clamped.financial,
      finding:
        clamped.financial >= 60
          ? 'Detected candidate payment, deposit, insurance, or mandatory training fee demands.'
          : clamped.financial >= 25
            ? 'Ambiguous payment wording requires explicit written zero-fee confirmation.'
            : 'No advance fees, deposits, or paid certificate conditions detected.',
    },
    {
      key: 'domain',
      label: 'Domain & Sender Trust',
      score: clamped.domain,
      finding:
        clamped.domain >= 60
          ? 'Sender email or portal URL fails corporate domain verification (free webmail or lookalike spoof).'
          : clamped.domain >= 25
            ? 'Domain ownership could not be fully confirmed from the supplied sender details.'
            : 'Sender email and portal domain align with the stated organization.',
    },
    {
      key: 'urgency',
      label: 'Urgency Pressure',
      score: clamped.urgency,
      finding:
        clamped.urgency >= 60
          ? 'Applies artificial same-day deadlines or threatens immediate slot cancellation.'
          : clamped.urgency >= 25
            ? 'Contains mild time pressure; confirm the timeline before taking action.'
            : 'Provides a normal review timeline without coercive urgency cues.',
    },
    {
      key: 'hiring',
      label: 'Hiring Process Realism',
      score: clamped.hiring,
      finding:
        clamped.hiring >= 60
          ? 'Bypasses standard interviews or offers direct selection from a resume alone.'
          : clamped.hiring >= 25
            ? 'Limited reference to prior evaluation rounds or named hiring contacts.'
            : 'Reflects a realistic multi-stage assessment and recruiting workflow.',
    },
    {
      key: 'stipend',
      label: 'Stipend & Role Balance',
      score: clamped.stipend,
      finding:
        clamped.stipend >= 60
          ? 'Unbalanced terms detected (pay-to-work unpaid structure or unrealistic guarantees).'
          : clamped.stipend >= 25
            ? 'Compensation or scope details are sparse and should be clarified in writing.'
            : 'Stipend structure and role scope appear proportionate and clearly defined.',
    },
    {
      key: 'channel',
      label: 'Channel Safety',
      score: clamped.channel,
      finding:
        clamped.channel >= 60
          ? 'Routes sensitive KYC documents or onboarding through WhatsApp, Telegram, or unofficial links.'
          : clamped.channel >= 25
            ? 'Verify that document collection happens strictly on an official HR portal.'
            : 'Communication relies on standard corporate email without risky off-platform channels.',
    },
  ];

  // Order red flags with high severity first
  redFlags.sort((a, b) => {
    const scoreA = a.severity === 'high' ? 2 : 1;
    const scoreB = b.severity === 'high' ? 2 : 1;
    return scoreB - scoreA;
  });

  const summary = buildSummary(verdict, redFlags, legitimateSignals, companyName, mode);
  const verificationEmail = buildVerificationEmail(input, redFlags, verdict);
  const checklist = buildChecklist(input, redFlags);

  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    analyzedAt: new Date().toISOString(),
    mode,
    engineUsed: 'Local Rule Engine',
    overallScore,
    verdict,
    summary,
    dimensions,
    redFlags,
    legitimateSignals,
    flaggedPhrases,
    verificationEmail,
    checklist,
  };
}

function buildSummary(
  verdict: Verdict,
  redFlags: EvidenceItem[],
  legitimateSignals: EvidenceItem[],
  companyName: string,
  mode: AuditMode
): string {
  const target = companyName || 'this offer';
  const topReasons = redFlags
    .slice(0, 2)
    .map((f) => f.title.toLowerCase())
    .join(' and ');

  if (verdict === 'High Risk Scam') {
    return `This ${mode === 'domain' ? 'domain profile' : 'internship offer'} for ${target} exhibits strong fraud indicators, including ${topReasons || 'multiple high-risk signals'}. Do not transfer any money or submit Aadhaar, PAN, or banking documents unless independently verified through the company's official careers site.`;
  }
  if (verdict === 'Suspicious') {
    return `Several risk markers were flagged for ${target}, notably ${topReasons || 'unverified sender or process details'}. Pause before accepting and request written confirmation from an official corporate email address.`;
  }
  if (verdict === 'Needs Verification') {
    return `The submission for ${target} lacks enough verified corporate signals to clear automatically${topReasons ? `, with caution around ${topReasons}` : ''}. Cross-check the recruiter on LinkedIn and confirm the job requisition ID on the company's official website before sharing personal records.`;
  }
  const positiveCount = legitimateSignals.length;
  return `This ${mode === 'domain' ? 'domain check' : 'offer'} for ${target} aligns with standard hiring practices and triggered no major scam patterns${positiveCount > 0 ? ` (${positiveCount} positive verification signals found)` : ''}. Complete a quick final check of email headers and portal links before signing.`;
}

export function answerFollowUpLocally(
  question: string,
  input: OfferInput,
  audit: AuditResult
): string {
  const q = question.toLowerCase();
  const company = input.companyName.trim() || 'the company';
  const emailDomain = extractDomainFromEmail(input.senderEmail);
  const urlDomain = extractDomainFromUrl(input.websiteUrl);
  const financialDim = audit.dimensions.find((d) => d.key === 'financial');
  const domainDim = audit.dimensions.find((d) => d.key === 'domain');
  const channelDim = audit.dimensions.find((d) => d.key === 'channel');

  if (/(fee|pay|deposit|money|upi|refund|cost|charge|insurance|certificate)/i.test(q)) {
    if ((financialDim?.score ?? 0) >= 40) {
      return `Do not pay any amount for this offer. The audit scored Financial & Fee Traps at ${financialDim?.score}/100 because real employers never require security deposits, laptop courier insurance, or mandatory paid training certificates—even when labelled "refundable."`;
    }
    return `No upfront payment demands were detected in this text (Financial & Fee Traps: ${financialDim?.score ?? 0}/100). If anyone later asks for a registration, laptop, or training fee via UPI or bank transfer, treat the offer as fraudulent immediately.`;
  }

  if (/(domain|email|url|website|legit|real|spoof|gmail)/i.test(q)) {
    const domainSummary = [
      emailDomain ? `sender domain "${emailDomain}"` : 'no sender email',
      urlDomain ? `portal domain "${urlDomain}"` : null,
    ]
      .filter(Boolean)
      .join(' and ');

    if ((domainDim?.score ?? 0) >= 50) {
      return `The domain signals are high risk (${domainDim?.score}/100) based on ${domainSummary}. Do not trust hyphenated career lookalikes or free webmail accounts claiming to represent ${company}; navigate manually to ${company}'s official website to verify open roles.`;
    }
    return `Domain & Sender Trust scored ${domainDim?.score ?? 0}/100 across ${domainSummary}. Still check the raw email "Reply-To" and SPF/DKIM headers in your inbox to confirm the sender address was not spoofed.`;
  }

  if (/(aadhaar|aadhar|pan|document|id|passport|bank|whatsapp|telegram|share|send)/i.test(q)) {
    if ((channelDim?.score ?? 0) >= 40 || audit.overallScore >= 50) {
      return `Do not send your Aadhaar, PAN, passport, or bank details yet. Channel Safety scored ${channelDim?.score ?? 0}/100—identity documents should only be uploaded inside a verified corporate HR portal after confirming the offer from an official domain.`;
    }
    return `Before uploading government IDs or bank information for payroll, verify that the upload link lives on ${company}'s official domain or an established enterprise HR platform (such as Workday, Greenhouse, or Darwinbox).`;
  }

  if (/(reply|respond|email|say|next|do\b|accept|sign)/i.test(q)) {
    if (audit.overallScore >= 75) {
      return `Because this audit rated ${audit.overallScore}/100 (${audit.verdict}), do not send money, click unverified links, or share personal IDs. If you want to double-check, contact ${company}'s official careers desk directly rather than replying to an unverified recruiter.`;
    }
    return `Use the Verification Reply drafted in the report to request an official job requisition ID, confirmation from a corporate email domain, and written confirmation of a zero-fee policy before signing.`;
  }

  const topFlags = audit.redFlags.slice(0, 2).map((f) => f.title).join('; ');
  return `Based on the local audit (${audit.overallScore}/100 — ${audit.verdict}), ${
    topFlags
      ? `the main concerns are: ${topFlags}.`
      : `no major fraud triggers were found across the 6 scored dimensions.`
  } Verify the recruiter through ${company}'s official website before paying fees or uploading identity documents.`;
}
