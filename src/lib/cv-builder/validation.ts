import type { Messages } from "@/i18n/messages";
import type { AccentId, CvDraftV1 } from "./schema";

export const accentPresets: Readonly<Record<AccentId, { readonly value: string }>> = {
  terracotta: { value: "#a3422f" },
  navy: { value: "#243f66" },
  forest: { value: "#28513d" },
  plum: { value: "#60364f" },
  graphite: { value: "#41464c" },
};

export interface ValidationIssue {
  readonly fieldId: string;
  readonly message: string;
}

const SIMPLE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PARTIAL_DATE = /^\d{4}(?:-(0[1-9]|1[0-2]))?$/;

export function sanitizeProfessionalUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function hasMeaningfulHistory(draft: CvDraftV1): boolean {
  return draft.experience.some((entry) => entry.role.trim() !== "" || entry.organization.trim() !== "")
    || draft.education.some((entry) => entry.qualification.trim() !== "" || entry.institution.trim() !== "");
}

export function validateDraft(draft: CvDraftV1, messages: Messages): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!draft.identity.name.trim()) issues.push({ fieldId: "identity-name", message: messages.builder.requiredName });
  if (!draft.identity.headline.trim()) issues.push({ fieldId: "identity-headline", message: messages.builder.requiredHeadline });
  if (![draft.identity.email, draft.identity.phone, draft.identity.location].some((value) => value.trim())) {
    issues.push({ fieldId: "identity-email", message: messages.builder.requiredContact });
  }
  if (draft.identity.email.trim() && !SIMPLE_EMAIL.test(draft.identity.email.trim())) {
    issues.push({ fieldId: "identity-email", message: messages.builder.invalidEmail });
  }
  if (!hasMeaningfulHistory(draft)) {
    issues.push({ fieldId: "add-experience", message: messages.builder.requiredHistory });
  }
  for (const link of draft.identity.links) {
    if (link.url.trim() && !sanitizeProfessionalUrl(link.url)) {
      issues.push({ fieldId: `link-url-${link.id}`, message: messages.builder.invalidUrl });
    }
  }
  for (const entry of [...draft.experience, ...draft.education]) {
    for (const [field, value] of [["startDate", entry.startDate], ["endDate", entry.endDate]] as const) {
      if (value && !PARTIAL_DATE.test(value)) {
        issues.push({ fieldId: `${entry.id}-${field}`, message: messages.builder.invalidDate });
      }
    }
    if (entry.startDate && entry.endDate && PARTIAL_DATE.test(entry.startDate) && PARTIAL_DATE.test(entry.endDate) && entry.endDate < entry.startDate) {
      issues.push({ fieldId: `${entry.id}-endDate`, message: messages.builder.endBeforeStart });
    }
  }
  return issues;
}

function channelToLinear(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(foreground: string, background: string): number {
  const parse = (hex: string) => {
    const normalized = hex.replace("#", "");
    if (!/^[\da-f]{6}$/i.test(normalized)) throw new Error(`Unsupported colour: ${hex}`);
    const channels = [0, 2, 4].map((offset) => channelToLinear(Number.parseInt(normalized.slice(offset, offset + 2), 16)));
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const first = parse(foreground);
  const second = parse(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function accentMeetsPrintContrast(accent: AccentId): boolean {
  return contrastRatio(accentPresets[accent].value, "#ffffff") >= 4.5;
}
