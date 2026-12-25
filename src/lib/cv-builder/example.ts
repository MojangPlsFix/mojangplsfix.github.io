import type { Locale } from "@/i18n/config";
import {
  createBullet,
  createEducationEntry,
  createEmptyDraft,
  createExperienceEntry,
  createLanguageEntry,
  createSkillGroupEntry,
  type CvDraftV1,
} from "./schema";

const copy = {
  en: {
    name: "Alex Morgan",
    headline: "Logistics Coordinator",
    location: "Vienna, Austria",
    profile: "Logistics coordinator with experience in freight planning and warehouse operations. Plans daily routes and trains new team members.",
    jobs: [
      { role: "Logistics Coordinator", organization: "Example Freight GmbH", startDate: "2021-03", endDate: "", current: true, bullets: ["Plan daily routes for twelve delivery vans.", "Introduced a shared checklist for customs documents.", "Train new colleagues in the dispatch software."] },
      { role: "Warehouse Assistant", organization: "Example Storage AG", startDate: "2018-09", endDate: "2021-02", current: false, bullets: ["Checked incoming goods and reported damage.", "Counted stock every month with a team of four."] },
    ],
    school: { qualification: "Diploma in Business Administration", institution: "Example Business College", startDate: "2013-09", endDate: "2018-06" },
    skills: [["Software", "SAP, Excel, route planning tools"], ["Licences", "Forklift, driving licence B"]],
    languages: [["German", "Native"], ["English", "B2"]],
  },
  de: {
    name: "Alex Morgan",
    headline: "Logistikkoordination",
    location: "Wien, Österreich",
    profile: "Erfahrung in Frachtplanung und Lagerbetrieb. Plant tägliche Routen und schult neue Teammitglieder ein.",
    jobs: [
      { role: "Logistikkoordination", organization: "Beispiel Fracht GmbH", startDate: "2021-03", endDate: "", current: true, bullets: ["Tägliche Routenplanung für zwölf Lieferwagen.", "Einführung einer gemeinsamen Checkliste für Zolldokumente.", "Einschulung neuer Teammitglieder in die Dispositionssoftware."] },
      { role: "Lagermitarbeit", organization: "Beispiel Lager AG", startDate: "2018-09", endDate: "2021-02", current: false, bullets: ["Kontrolle eingehender Waren und Meldung von Schäden.", "Monatliche Inventur in einem Team von vier Personen."] },
    ],
    school: { qualification: "Reife- und Diplomprüfung", institution: "Beispiel-Handelsakademie", startDate: "2013-09", endDate: "2018-06" },
    skills: [["Software", "SAP, Excel, Routenplanung"], ["Berechtigungen", "Staplerschein, Führerschein B"]],
    languages: [["Deutsch", "Muttersprache"], ["Englisch", "B2"]],
  },
} as const;

/** A fictional CV that shows what a finished page looks like. */
export function createExampleDraft(locale: Locale): CvDraftV1 {
  const text = copy[locale];
  const draft = createEmptyDraft(locale);
  Object.assign(draft.identity, { name: text.name, headline: text.headline, email: "alex@example.com", phone: "+43 1 555 0100", location: text.location });
  draft.profile = text.profile;
  draft.experience = text.jobs.map(({ bullets, ...job }) => ({
    ...createExperienceEntry(),
    ...job,
    bullets: bullets.map((bullet) => ({ ...createBullet(), text: bullet })),
  }));
  draft.education = [{ ...createEducationEntry(), ...text.school }];
  draft.skillGroups = text.skills.map(([name, skills]) => ({ ...createSkillGroupEntry(), name, skills }));
  draft.languages = text.languages.map(([name, level]) => ({ ...createLanguageEntry(), name, level }));
  return draft;
}
