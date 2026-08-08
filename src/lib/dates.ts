const PARTIAL_DATE_PATTERN = /^\d{4}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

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

export function formatPartialDate(dateIso: string): string {
  const [year, month] = parseToFullDate(dateIso).split("-");
  if (dateIso.length === 4) return year;
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

export function formatLongDate(dateIso: string): string {
  const fullDate = parseToFullDate(dateIso);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${fullDate}T00:00:00Z`));
}

export function formatDateRange(startIso: string, endIso?: string): string {
  const startLabel = formatPartialDate(startIso);
  if (!endIso) return `${startLabel} – Present`;

  const endLabel = formatPartialDate(endIso);
  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
}

export function yearsSince(dateIso: string, asOf: Date = new Date()): number {
  const startDate = new Date(`${parseToFullDate(dateIso)}T00:00:00Z`);
  let years = asOf.getUTCFullYear() - startDate.getUTCFullYear();
  const hasNotReachedAnniversary =
    asOf.getUTCMonth() < startDate.getUTCMonth() ||
    (asOf.getUTCMonth() === startDate.getUTCMonth() &&
      asOf.getUTCDate() < startDate.getUTCDate());

  if (hasNotReachedAnniversary) years -= 1;
  return years;
}
