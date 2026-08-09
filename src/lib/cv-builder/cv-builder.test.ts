import { describe, expect, it } from "vitest";
import { messages } from "@/i18n/messages";
import { decideDensity, firstOverflowingSection } from "./fitting";
import {
  accentIds,
  createEducationEntry,
  createEmptyDraft,
  createExperienceEntry,
  isCvDraftV1,
  migrateDraft,
} from "./schema";
import { createDraftStore, MemoryDraftStore } from "./storage";
import {
  accentMeetsPrintContrast,
  accentPresets,
  contrastRatio,
  sanitizeProfessionalUrl,
  validateDraft,
} from "./validation";

describe("CvDraftV1 schema and migrations", () => {
  it("starts with a genuinely empty versioned draft", () => {
    const draft = createEmptyDraft("de");
    expect(draft.version).toBe(1);
    expect(draft.documentLanguage).toBe("de");
    expect(draft.identity.name).toBe("");
    expect(draft.experience).toEqual([]);
    expect(draft.education).toEqual([]);
    expect(isCvDraftV1(draft)).toBe(true);
  });

  it("migrates the legacy language field without inventing content", () => {
    const migrated = migrateDraft({
      version: 0,
      language: "de",
      accent: "forest",
      identity: { name: "Ada Example", headline: "Engineer", email: "", phone: "", location: "", links: [] },
      profile: "",
      experience: [],
      education: [],
      skillGroups: [],
      languages: [],
      qualifications: [],
      interests: [],
    });
    expect(migrated).toMatchObject({ version: 1, documentLanguage: "de", accent: "forest" });
    expect(migrated?.identity.name).toBe("Ada Example");
  });

  it("rejects unknown versions and corrupt shapes", () => {
    expect(migrateDraft({ version: 9 })).toBeNull();
    expect(isCvDraftV1({ version: 1, identity: "unsafe" })).toBe(false);
  });
});

describe("builder validation and URL safety", () => {
  it("requires identity, contact, and meaningful work or education", () => {
    const issues = validateDraft(createEmptyDraft("en"), messages.en);
    expect(issues.map((issue) => issue.fieldId)).toEqual([
      "identity-name",
      "identity-headline",
      "identity-email",
      "add-experience",
    ]);
  });

  it("accepts a minimal experience or education draft", () => {
    const draft = createEmptyDraft("en");
    draft.identity.name = "Ada Example";
    draft.identity.headline = "Engineer";
    draft.identity.email = "ada@example.com";
    const experience = createExperienceEntry();
    experience.role = "Engineer";
    draft.experience.push(experience);
    expect(validateDraft(draft, messages.en)).toEqual([]);

    draft.experience = [];
    const education = createEducationEntry();
    education.qualification = "BSc Computer Science";
    draft.education.push(education);
    expect(validateDraft(draft, messages.en)).toEqual([]);
  });

  it("allows only complete HTTP and HTTPS professional links", () => {
    expect(sanitizeProfessionalUrl("https://example.com/profile")).toBe("https://example.com/profile");
    expect(sanitizeProfessionalUrl("http://example.com")).toBe("http://example.com/");
    expect(sanitizeProfessionalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeProfessionalUrl("example.com")).toBeNull();
    expect(sanitizeProfessionalUrl("https://user:secret@example.com")).toBeNull();
  });
});

describe("one-page density and print contrast", () => {
  it("uses standard spacing first, compact spacing second, then reports overflow", () => {
    expect(decideDensity(true, true)).toEqual({ density: "standard", fits: true });
    expect(decideDensity(false, true)).toEqual({ density: "compact", fits: true });
    expect(decideDensity(false, false, "skills")).toEqual({ density: "compact", fits: false, overflowSection: "skills" });
  });

  it("identifies the first section beyond the printable boundary", () => {
    expect(firstOverflowingSection([
      { id: "profile", bottom: 120 },
      { id: "experience", bottom: 702 },
      { id: "skills", bottom: 760 },
    ], 720)).toBe("skills");
  });

  it("keeps all five controlled accents above 4.5:1 on print paper", () => {
    for (const accent of accentIds) {
      expect(accentMeetsPrintContrast(accent), `${accent}: ${accentPresets[accent].value}`).toBe(true);
      expect(contrastRatio(accentPresets[accent].value, "#fffdf9")).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("safe storage fallback", () => {
  it("round-trips and clears drafts in memory", async () => {
    const store = new MemoryDraftStore();
    const draft = createEmptyDraft("en");
    draft.identity.name = "Local only";
    await store.save(draft);
    expect((await store.load())?.identity.name).toBe("Local only");
    await store.clear();
    expect(await store.load()).toBeNull();
  });

  it("degrades to session memory when IndexedDB is unavailable", async () => {
    const store = await createDraftStore(null);
    expect(store.mode).toBe("memory");
    await expect(store.save(createEmptyDraft("en"))).resolves.toBeUndefined();
  });
});
