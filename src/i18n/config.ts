export const locales = ["en", "de"] as const;

export type Locale = (typeof locales)[number];
export type LocalizedRoute = "portfolio" | "cv" | "builder" | "legal";

export const defaultLocale: Locale = "en";

export const localeInfo: Record<Locale, {
  readonly htmlLang: string;
  readonly hreflang: string;
  readonly intlLocale: string;
  readonly ogLocale: string;
  readonly label: string;
}> = {
  en: {
    htmlLang: "en",
    hreflang: "en",
    intlLocale: "en-GB",
    ogLocale: "en_GB",
    label: "English",
  },
  de: {
    htmlLang: "de-AT",
    hreflang: "de-AT",
    intlLocale: "de-AT",
    ogLocale: "de_AT",
    label: "Deutsch",
  },
};

const routePaths: Record<Locale, Record<LocalizedRoute, string>> = {
  en: {
    portfolio: "/",
    cv: "/cv/",
    builder: "/cv-builder/",
    legal: "/impressum/",
  },
  de: {
    portfolio: "/de/",
    cv: "/de/cv/",
    builder: "/de/cv-builder/",
    legal: "/de/impressum/",
  },
};

export function pathFor(locale: Locale, route: LocalizedRoute): string {
  return routePaths[locale][route];
}

export function pdfPathFor(locale: Locale): string {
  return locale === "de" ? "/de/cv.pdf" : "/cv.pdf";
}

export function pdfDownloadNameFor(locale: Locale): string {
  return locale === "de" ? "Fabian-Rossmann-Lebenslauf.pdf" : "Fabian-Rossmann-CV.pdf";
}

export function alternateLocale(locale: Locale): Locale {
  return locale === "en" ? "de" : "en";
}

export function localeFromPathname(pathname: string): Locale {
  return pathname === "/de" || pathname.startsWith("/de/") ? "de" : "en";
}
