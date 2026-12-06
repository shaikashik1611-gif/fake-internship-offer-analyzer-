import type { OfferInput } from '../types/audit';

const ACCEPTED_EXTENSIONS = ['.txt', '.eml', '.md'];

export function isSupportedOfferFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function decodeBasicQuotedPrintable(raw: string): string {
  return raw
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-F]{2})/gi, (_match, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isNaN(code) ? '' : String.fromCharCode(code);
    });
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseUploadedOfferContent(
  rawText: string,
  fileName: string
): Partial<OfferInput> {
  const normalized = rawText.replace(/\r\n/g, '\n');
  let senderEmail = '';
  let companyName = '';
  let roleStipend = '';
  let websiteUrl = '';
  let offerBody = normalized.trim();

  const isEml =
    fileName.toLowerCase().endsWith('.eml') ||
    (/^(?:from|subject|date|to):/im.test(normalized.slice(0, 800)));

  if (isEml) {
    const splitIndex = normalized.indexOf('\n\n');
    const headerBlock = splitIndex !== -1 ? normalized.slice(0, splitIndex) : normalized;
    const rawBody = splitIndex !== -1 ? normalized.slice(splitIndex + 2) : '';

    const fromMatch = headerBlock.match(/^From:\s*(.+)$/im);
    if (fromMatch) {
      const fromValue = fromMatch[1].trim();
      const emailInAngles = fromValue.match(/<([^>\s]+@[^>\s]+)>/);
      const bareEmail = fromValue.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      senderEmail = emailInAngles?.[1] ?? bareEmail?.[0] ?? '';

      const displayName = fromValue
        .replace(/<[^>]+>/g, '')
        .replace(/["']/g, '')
        .trim();
      if (displayName && !displayName.includes('@')) {
        companyName = displayName;
      }
    }

    const subjectMatch = headerBlock.match(/^Subject:\s*(.+)$/im);
    if (subjectMatch) {
      roleStipend = subjectMatch[1].trim().slice(0, 120);
    }

    if (rawBody.trim()) {
      let cleanedBody = rawBody;
      // Extract plain-text MIME part if multipart email
      const boundaryMatch = headerBlock.match(/boundary=["']?([^"';\s]+)["']?/i);
      if (boundaryMatch) {
        const parts = rawBody.split(`--${boundaryMatch[1]}`);
        const textPlainPart = parts.find((part) => /Content-Type:\s*text\/plain/i.test(part));
        const htmlPart = parts.find((part) => /Content-Type:\s*text\/html/i.test(part));
        const chosen = textPlainPart ?? htmlPart;
        if (chosen) {
          const partBodyIdx = chosen.indexOf('\n\n');
          const extracted = partBodyIdx !== -1 ? chosen.slice(partBodyIdx + 2) : chosen;
          cleanedBody = htmlPart && !textPlainPart ? stripHtmlTags(extracted) : extracted;
        }
      } else if (/<html|<body|<div/i.test(rawBody)) {
        cleanedBody = stripHtmlTags(rawBody);
      }

      offerBody = decodeBasicQuotedPrintable(cleanedBody).trim();
    }
  } else {
    const emailMatch = normalized.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) {
      senderEmail = emailMatch[0];
    }
  }

  const urlMatch = offerBody.match(/https?:\/\/[^\s<>"')]+/i);
  if (urlMatch) {
    websiteUrl = urlMatch[0].replace(/[.,;)]+$/, '');
  }

  return {
    companyName,
    senderEmail,
    roleStipend,
    websiteUrl,
    offerBody,
    sourceFileName: fileName,
  };
}
