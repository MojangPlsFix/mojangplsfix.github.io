import { localeInfo, type Locale } from "@/i18n/config";

const PARTIAL_DATE_PATTERN = /^\d{4}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

export function isSupportedDate(dateIso: string): boolean {
  if (!PARTIAL_DATE_PATTERN.test(dateIso)) return false;

  const [year, month, day] = dateIso.split("-").map(Number);
  if (!day) return true;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseToFullDate(dateIso: string): string {
  if (!isSupportedDate(dateIso)) {
    throw new Error(`Unsupported date: ${dateIso}`);
  }

  const [year, month = "01", day = "01"] = dateIso.split("-");
  return `${year}-${month}-${day}`;
}

function toUtcDate(dateIso: string): Date {
  return new Date(`${parseToFullDate(dateIso)}T00:00:00Z`);
}

export function formatPartialDate(dateIso: string, locale: Locale = "en"): string {
  if (dateIso.length === 4) return dateIso;
  return new Intl.DateTimeFormat(localeInfo[locale].intlLocale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUtcDate(dateIso));
}

export function formatLongDate(dateIso: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(localeInfo[locale].intlLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUtcDate(dateIso));
}

export function formatDateRange(
  startIso: string,
  endIso?: string,
  locale: Locale = "en",
): string {
  const startLabel = formatPartialDate(startIso, locale);
  if (!endIso) return `${startLabel} – ${locale === "de" ? "Heute" : "Present"}`;

  const endLabel = formatPartialDate(endIso, locale);
  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
}

export function yearsSince(dateIso: string, asOf: Date = new Date()): number {
  const startDate = toUtcDate(dateIso);
  let years = asOf.getUTCFullYear() - startDate.getUTCFullYear();
  const hasNotReachedAnniversary =
    asOf.getUTCMonth() < startDate.getUTCMonth() ||
    (asOf.getUTCMonth() === startDate.getUTCMonth() &&
      asOf.getUTCDate() < startDate.getUTCDate());

  if (hasNotReachedAnniversary) years -= 1;
  return years;
}
