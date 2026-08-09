import type { Locale } from "@/i18n/config";

export const CV_DRAFT_VERSION = 1 as const;
export const accentIds = ["terracotta", "navy", "forest", "plum", "graphite"] as const;

export type AccentId = (typeof accentIds)[number];

export interface BuilderPhoto {
  readonly dataUrl: string;
  readonly mimeType: "image/jpeg" | "image/png" | "image/webp";
  readonly width: number;
  readonly height: number;
}

export interface ProfessionalLink {
  readonly id: string;
  label: string;
  url: string;
}

export interface ExperienceEntry {
  readonly id: string;
  role: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: { readonly id: string; text: string }[];
}

export interface EducationEntry {
  readonly id: string;
  qualification: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  details: string;
}

export interface SkillGroupEntry {
  readonly id: string;
  name: string;
  skills: string;
}

export interface LanguageEntry {
  readonly id: string;
  name: string;
  level: string;
}

export interface TextEntry {
  readonly id: string;
  text: string;
}

export interface CvDraftV1 {
  readonly version: typeof CV_DRAFT_VERSION;
  updatedAt: string;
  documentLanguage: Locale;
  accent: AccentId;
  identity: {
    name: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    photo?: BuilderPhoto;
    links: ProfessionalLink[];
  };
  profile: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skillGroups: SkillGroupEntry[];
  languages: LanguageEntry[];
  qualifications: TextEntry[];
  interests: TextEntry[];
}

function randomPart(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createEntryId(prefix: string): string {
  return `${prefix}-${randomPart()}`;
}

export function createEmptyDraft(documentLanguage: Locale = "en"): CvDraftV1 {
  return {
    version: CV_DRAFT_VERSION,
    updatedAt: new Date().toISOString(),
    documentLanguage,
    accent: "terracotta",
    identity: {
      name: "",
      headline: "",
      email: "",
      phone: "",
      location: "",
      links: [],
    },
    profile: "",
    experience: [],
    education: [],
    skillGroups: [],
    languages: [],
    qualifications: [],
    interests: [],
  };
}

export function createExperienceEntry(): ExperienceEntry {
  return {
    id: createEntryId("experience"),
    role: "",
    organization: "",
    location: "",
    startDate: "",
    endDate: "",
    current: false,
    bullets: [],
  };
}

export function createEducationEntry(): EducationEntry {
  return {
    id: createEntryId("education"),
    qualification: "",
    institution: "",
    location: "",
    startDate: "",
    endDate: "",
    details: "",
  };
}

export function createSkillGroupEntry(): SkillGroupEntry {
  return { id: createEntryId("skills"), name: "", skills: "" };
}

export function createLanguageEntry(): LanguageEntry {
  return { id: createEntryId("language"), name: "", level: "" };
}

export function createTextEntry(kind: "qualification" | "interest"): TextEntry {
  return { id: createEntryId(kind), text: "" };
}

export function createProfessionalLink(): ProfessionalLink {
  return { id: createEntryId("link"), label: "", url: "" };
}

export function createBullet(): { readonly id: string; text: string } {
  return { id: createEntryId("bullet"), text: "" };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function hasStringFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return isRecord(value) && fields.every((field) => isString(value[field]));
}

function isIdText(value: unknown): boolean {
  return hasStringFields(value, ["id", "text"]);
}

function isPhoto(value: unknown): value is BuilderPhoto {
  return isRecord(value)
    && isString(value.dataUrl)
    && value.dataUrl.startsWith("data:image/")
    && ["image/jpeg", "image/png", "image/webp"].includes(String(value.mimeType))
    && typeof value.width === "number"
    && Number.isFinite(value.width)
    && value.width > 0
    && typeof value.height === "number"
    && Number.isFinite(value.height)
    && value.height > 0;
}

export function isCvDraftV1(value: unknown): value is CvDraftV1 {
  if (!isRecord(value) || value.version !== CV_DRAFT_VERSION) return false;
  if (!isString(value.updatedAt) || !["en", "de"].includes(String(value.documentLanguage))) return false;
  if (!accentIds.includes(value.accent as AccentId) || !isRecord(value.identity)) return false;
  if (!hasStringFields(value.identity, ["name", "headline", "email", "phone", "location"])) return false;
  if (value.identity.photo !== undefined && !isPhoto(value.identity.photo)) return false;
  if (!Array.isArray(value.identity.links) || !value.identity.links.every((link) => hasStringFields(link, ["id", "label", "url"]))) return false;
  if (!isString(value.profile)) return false;
  if (!Array.isArray(value.experience) || !value.experience.every((entry) => {
    if (!hasStringFields(entry, ["id", "role", "organization", "location", "startDate", "endDate"])) return false;
    return typeof entry.current === "boolean"
      && Array.isArray(entry.bullets)
      && entry.bullets.every(isIdText);
  })) return false;
  if (!Array.isArray(value.education) || !value.education.every((entry) => hasStringFields(entry, ["id", "qualification", "institution", "location", "startDate", "endDate", "details"]))) return false;
  if (!Array.isArray(value.skillGroups) || !value.skillGroups.every((entry) => hasStringFields(entry, ["id", "name", "skills"]))) return false;
  if (!Array.isArray(value.languages) || !value.languages.every((entry) => hasStringFields(entry, ["id", "name", "level"]))) return false;
  if (!Array.isArray(value.qualifications) || !value.qualifications.every(isIdText)) return false;
  if (!Array.isArray(value.interests) || !value.interests.every(isIdText)) return false;
  return true;
}

interface LegacyDraftV0 {
  version: 0;
  language?: Locale;
  documentLanguage?: Locale;
  accent?: AccentId;
  identity?: Partial<CvDraftV1["identity"]>;
  profile?: string;
  experience?: ExperienceEntry[];
  education?: EducationEntry[];
  skillGroups?: SkillGroupEntry[];
  languages?: LanguageEntry[];
  qualifications?: TextEntry[];
  interests?: TextEntry[];
}

export function migrateDraft(value: unknown): CvDraftV1 | null {
  if (isCvDraftV1(value)) return value;
  if (!isRecord(value) || value.version !== 0) return null;

  const legacy = value as unknown as LegacyDraftV0;
  const locale = legacy.documentLanguage === "de" || legacy.language === "de" ? "de" : "en";
  const migrated = createEmptyDraft(locale);
  if (legacy.accent && accentIds.includes(legacy.accent)) migrated.accent = legacy.accent;
  if (legacy.identity && isRecord(legacy.identity)) {
    for (const key of ["name", "headline", "email", "phone", "location"] as const) {
      const field = legacy.identity[key];
      if (typeof field === "string") migrated.identity[key] = field;
    }
    if (Array.isArray(legacy.identity.links)) migrated.identity.links = legacy.identity.links;
    if (legacy.identity.photo && isPhoto(legacy.identity.photo)) migrated.identity.photo = legacy.identity.photo;
  }
  if (typeof legacy.profile === "string") migrated.profile = legacy.profile;
  if (Array.isArray(legacy.experience)) migrated.experience = legacy.experience;
  if (Array.isArray(legacy.education)) migrated.education = legacy.education;
  if (Array.isArray(legacy.skillGroups)) migrated.skillGroups = legacy.skillGroups;
  if (Array.isArray(legacy.languages)) migrated.languages = legacy.languages;
  if (Array.isArray(legacy.qualifications)) migrated.qualifications = legacy.qualifications;
  if (Array.isArray(legacy.interests)) migrated.interests = legacy.interests;
  return isCvDraftV1(migrated) ? migrated : null;
}
