import { localeInfo, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { CvDraftV1 } from "./schema";
import { accentPresets, sanitizeProfessionalUrl } from "./validation";

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function nonEmpty(value: string): boolean {
  return value.trim().length > 0;
}

function formatMonth(value: string, locale: Locale): string {
  if (!/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(value)) return value;
  if (value.length === 4) return value;
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(localeInfo[locale].intlLocale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatBuilderDateRange(
  startDate: string,
  endDate: string,
  current: boolean,
  locale: Locale,
  presentLabel: string,
): string {
  const start = formatMonth(startDate.trim(), locale);
  const end = current ? presentLabel : formatMonth(endDate.trim(), locale);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end;
}

function appendHeading(section: HTMLElement, label: string, id: string): void {
  const heading = element("h2", "cvb-section-title", label);
  heading.id = `cvb-${id}-title`;
  section.setAttribute("aria-labelledby", heading.id);
  section.append(heading);
}

function createSection(id: string, label: string): HTMLElement {
  const section = element("section", "cvb-section");
  section.dataset.cvSection = id;
  appendHeading(section, label, id);
  return section;
}

function joinedTitle(primary: string, secondary: string): string {
  return [primary.trim(), secondary.trim()].filter(Boolean).join(" · ");
}

export function isDraftEmpty(draft: CvDraftV1): boolean {
  const { name, headline, email, phone, location, photo, links } = draft.identity;
  return ![name, headline, email, phone, location, draft.profile].some(nonEmpty)
    && !photo
    && [links, draft.experience, draft.education, draft.skillGroups, draft.languages, draft.qualifications, draft.interests]
      .every((entries) => entries.length === 0);
}

export function renderCvPreview(
  draft: CvDraftV1,
  root: HTMLElement,
  documentMessages: Messages["document"],
  emptyStatus: string,
): void {
  root.replaceChildren();
  root.dataset.density = root.dataset.density === "compact" ? "compact" : "standard";
  root.dataset.accent = draft.accent;
  root.style.setProperty("--cvb-accent", accentPresets[draft.accent].value);
  root.lang = localeInfo[draft.documentLanguage].htmlLang;

  if (isDraftEmpty(draft)) {
    const empty = element("p", "cvb-empty-preview", emptyStatus);
    empty.dataset.placeholder = "true";
    root.append(empty);
  }

  const header = element("header", "cvb-header");
  if (draft.identity.photo) {
    const image = element("img", "cvb-photo");
    image.src = draft.identity.photo.dataUrl;
    image.alt = "";
    image.width = draft.identity.photo.width;
    image.height = draft.identity.photo.height;
    header.append(image);
  }
  const identity = element("div", "cvb-identity");
  if (nonEmpty(draft.identity.name)) identity.append(element("h1", "cvb-name", draft.identity.name.trim()));
  if (nonEmpty(draft.identity.headline)) identity.append(element("p", "cvb-headline", draft.identity.headline.trim()));

  const contactValues: { label: string; href?: string }[] = [];
  if (nonEmpty(draft.identity.email)) contactValues.push({ label: draft.identity.email.trim(), href: `mailto:${draft.identity.email.trim()}` });
  if (nonEmpty(draft.identity.phone)) contactValues.push({ label: draft.identity.phone.trim(), href: `tel:${draft.identity.phone.replace(/[^+\d]/g, "")}` });
  if (nonEmpty(draft.identity.location)) contactValues.push({ label: draft.identity.location.trim() });
  for (const link of draft.identity.links) {
    const safeUrl = sanitizeProfessionalUrl(link.url);
    if (!safeUrl) continue;
    contactValues.push({ label: link.label.trim() || new URL(safeUrl).hostname.replace(/^www\./, ""), href: safeUrl });
  }
  if (contactValues.length > 0) {
    const list = element("ul", "cvb-contact-list");
    list.setAttribute("aria-label", documentMessages.contact);
    for (const contact of contactValues) {
      const item = element("li");
      if (contact.href) {
        const link = element("a", undefined, contact.label);
        link.href = contact.href;
        if (contact.href.startsWith("http")) link.rel = "noreferrer";
        item.append(link);
      } else item.textContent = contact.label;
      list.append(item);
    }
    identity.append(list);
  }
  if (identity.childElementCount > 0) header.append(identity);
  if (header.childElementCount > 0) root.append(header);

  if (nonEmpty(draft.profile)) {
    const section = createSection("profile", documentMessages.profile);
    section.append(element("p", "cvb-profile", draft.profile.trim()));
    root.append(section);
  }

  const experienceEntries = draft.experience.filter((entry) => [entry.role, entry.organization, entry.location, entry.startDate, entry.endDate, ...entry.bullets.map((bullet) => bullet.text)].some(nonEmpty));
  if (experienceEntries.length > 0) {
    const section = createSection("experience", documentMessages.experience);
    const list = element("div", "cvb-entry-list");
    for (const entry of experienceEntries) {
      const article = element("article", "cvb-entry");
      const heading = element("h3", "cvb-entry-title", joinedTitle(entry.role, entry.organization));
      article.append(heading);
      const metaParts = [
        formatBuilderDateRange(entry.startDate, entry.endDate, entry.current, draft.documentLanguage, documentMessages.present),
        entry.location.trim(),
      ].filter(Boolean);
      if (metaParts.length > 0) article.append(element("p", "cvb-entry-meta", metaParts.join(" · ")));
      const bullets = entry.bullets.map((bullet) => bullet.text.trim()).filter(Boolean);
      if (bullets.length > 0) {
        const bulletList = element("ul", "cvb-bullets");
        bullets.forEach((bullet) => bulletList.append(element("li", undefined, bullet)));
        article.append(bulletList);
      }
      list.append(article);
    }
    section.append(list);
    root.append(section);
  }

  const educationEntries = draft.education.filter((entry) => [entry.qualification, entry.institution, entry.location, entry.startDate, entry.endDate, entry.details].some(nonEmpty));
  if (educationEntries.length > 0) {
    const section = createSection("education", documentMessages.education);
    const list = element("div", "cvb-entry-list");
    for (const entry of educationEntries) {
      const article = element("article", "cvb-entry");
      article.append(element("h3", "cvb-entry-title", joinedTitle(entry.qualification, entry.institution)));
      const meta = [formatBuilderDateRange(entry.startDate, entry.endDate, false, draft.documentLanguage, documentMessages.present), entry.location.trim()].filter(Boolean);
      if (meta.length > 0) article.append(element("p", "cvb-entry-meta", meta.join(" · ")));
      if (nonEmpty(entry.details)) article.append(element("p", "cvb-entry-detail", entry.details.trim()));
      list.append(article);
    }
    section.append(list);
    root.append(section);
  }

  const skillGroups = draft.skillGroups.filter((group) => nonEmpty(group.name) || nonEmpty(group.skills));
  if (skillGroups.length > 0) {
    const section = createSection("skills", documentMessages.skills);
    const list = element("dl", "cvb-facts");
    for (const group of skillGroups) {
      const row = element("div");
      row.append(element("dt", undefined, group.name.trim()));
      row.append(element("dd", undefined, group.skills.split(",").map((skill) => skill.trim()).filter(Boolean).join(", ")));
      list.append(row);
    }
    section.append(list);
    root.append(section);
  }

  const languages = draft.languages.filter((language) => nonEmpty(language.name) || nonEmpty(language.level));
  if (languages.length > 0) {
    const section = createSection("languages", documentMessages.languages);
    const list = element("dl", "cvb-facts cvb-language-facts");
    for (const language of languages) {
      const row = element("div");
      row.append(element("dt", undefined, language.name.trim()));
      row.append(element("dd", undefined, language.level.trim()));
      list.append(row);
    }
    section.append(list);
    root.append(section);
  }

  for (const [id, label, entries] of [
    ["qualifications", documentMessages.qualifications, draft.qualifications],
    ["interests", documentMessages.interests, draft.interests],
  ] as const) {
    const values = entries.map((entry) => entry.text.trim()).filter(Boolean);
    if (values.length === 0) continue;
    const section = createSection(id, label);
    const list = element("ul", "cvb-simple-list");
    values.forEach((value) => list.append(element("li", undefined, value)));
    section.append(list);
    root.append(section);
  }
}
