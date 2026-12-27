import { describe, expect, it } from "vitest";
import { getPortfolio, getWebsitePortfolio, portfolioCopy, portfolioFacts } from "@/data/portfolio";
import { messages } from "./messages";

function structuralPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.keys(value as Record<string, unknown>)
    .sort()
    .flatMap((key) => structuralPaths((value as Record<string, unknown>)[key], prefix ? `${prefix}.${key}` : key));
}

function idsFor(locale: "en" | "de") {
  const portfolio = getPortfolio(locale);
  return {
    experience: portfolio.experience.map((entry) => entry.id),
    education: portfolio.education.map((entry) => entry.id),
    projects: portfolio.projects.map((entry) => entry.id),
    skills: portfolio.skills.map((entry) => entry.id),
    qualifications: portfolio.qualifications.map((entry) => entry.id),
  };
}

describe("localized content structure", () => {
  it("keeps every English and German interface translation key in parity", () => {
    expect(structuralPaths(messages.de)).toEqual(structuralPaths(messages.en));
  });

  it("keeps localized portfolio copy and stable IDs structurally complete", () => {
    expect(structuralPaths(portfolioCopy.de)).toEqual(structuralPaths(portfolioCopy.en));
    expect(idsFor("de")).toEqual(idsFor("en"));
    expect(idsFor("en").experience).toEqual(portfolioFacts.experience.map((entry) => entry.id));
    expect(getPortfolio("de").identity.role).toBe("Softwareentwickler");
    expect(getPortfolio("en").identity.role).toBe("Software Engineer");
  });

  it.each(["en", "de"] as const)("keeps CV-only facts out of the %s public projection", (locale) => {
    const full = getPortfolio(locale);
    const publicData = getWebsitePortfolio(locale);
    const serialized = JSON.stringify(publicData);
    expect(publicData).not.toHaveProperty("cvOnly");
    expect(serialized).not.toContain(full.cvOnly.birthDate);
    expect(serialized).not.toContain(full.cvOnly.phone);
    expect(serialized).not.toContain("Raaba-Grambach");
    expect(serialized).not.toContain(full.cvOnly.nationality);
  });

  it("addresses German visitors with du", () => {
    expect(JSON.stringify(messages.de)).not.toMatch(/\b(?:Sie|Ihnen|Ihr(?:e[mnrs]?)?)\b/);
  });
});
