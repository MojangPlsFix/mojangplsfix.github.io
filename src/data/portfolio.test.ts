import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { portfolio, skillGroupOrder, websitePortfolio } from "./portfolio";
import { isSupportedDate } from "../lib/dates";

const packageJson = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function readSource(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

describe("portfolio data", () => {
  it("contains five corrected experience entries in reverse chronological order", () => {
    expect(portfolio.experience).toMatchObject([
      {
        title: "Software Engineer",
        organization: "KNAPP Systemintegration GmbH",
        startDate: "2020-02",
      },
      {
        title: "Summer Worker",
        organization: "KNAPP Systemintegration GmbH",
        startDate: "2019-07",
        endDate: "2019-08",
      },
      {
        title: "Intern",
        organization: "KNAPP Systemintegration GmbH",
        startDate: "2018-07",
        endDate: "2018-07",
      },
      {
        title: "Intern – IT Department",
        organization: "Medical University of Graz",
        startDate: "2017-07",
        endDate: "2017-08",
      },
      {
        title: "Intern – IT Department",
        organization: "Medical University of Graz",
        startDate: "2016-07",
        endDate: "2016-08",
      },
    ]);
    expect(portfolio.experience[0]?.endDate).toBeUndefined();
  });

  it("stores the confirmed current-role work and primary technologies", () => {
    const currentRole = portfolio.experience.find((item) => item.id === portfolio.currentEmploymentId);
    expect(currentRole?.details).toEqual([
      "Develop Java, C#/.NET, Xamarin, and Angular applications with Oracle Database and Figma.",
      "Maintain the TeamCity CI/CD platform and Podman deployments.",
      "Give lectures about agentic AI development and conduct technical interviews.",
    ]);
    expect(portfolio.primaryTechnologyIds).toEqual([
      "angular",
      "typescript",
      "dotnet",
      "java",
      "oracle",
      "figma",
      "teamcity",
      "podman",
    ]);
    const currentRoleSkills = portfolio.primaryTechnologyIds.map((id) =>
      portfolio.skills.find((skill) => skill.id === id),
    );
    expect(currentRoleSkills.every((skill) => skill !== undefined && skill.icon === skill.id)).toBe(true);
    expect(portfolio.skills.filter((skill) => skill.icon).map((skill) => skill.icon).sort()).toEqual(
      [...portfolio.primaryTechnologyIds, "kubernetes", "openai"].sort(),
    );
    expect(portfolio.primaryTechnologyIds).not.toContain("kubernetes");
    expect(portfolio.primaryTechnologyIds).not.toContain("openai");
  });

  it("stores only the corrected education entries", () => {
    expect(portfolio.education).toHaveLength(2);
    expect(portfolio.education[0]).toMatchObject({
      organization: "TU Graz",
      title: "Bachelor’s Degree Programme in Computer Science",
      startDate: "2019",
      endDate: "2024",
      status: "Degree not completed",
    });
    expect(portfolio.education[1]).toMatchObject({
      organization: "HTL Pinkafeld",
      title: "Reife- und Diplomprüfung (Matura), Computer Science",
      startDate: "2014",
      endDate: "2019",
      details: [
        "English as a Working Language. Matura examinations completed in English except German.",
      ],
    });
    expect(JSON.stringify(portfolio)).not.toContain("WIKU BRG Graz");
  });

  it("stores the corrected location and languages without obsolete personal data", () => {
    expect(portfolio.identity.location).toBe("Austria");
    expect(portfolio.cvOnly.location).toBe("Raaba-Grambach, Austria");
    expect(portfolio.cvOnly.languages).toEqual([
      { name: "German", level: "Native" },
      { name: "English", level: "C1 — Advanced" },
    ]);
    const serialized = JSON.stringify(portfolio);
    expect(serialized).not.toContain("Bucherlweg");
    expect(serialized).not.toContain("drivingLicenses");
    expect(serialized).not.toContain("activities");
  });

  it("stores the approved biography, earlier-role details, qualification, and interests", () => {
    expect(portfolio.biography).toEqual([
      "I work at KNAPP, where I build Angular front ends and Java and C#/.NET applications.",
      "I also maintain CI/CD tooling, teach agentic AI development, conduct technical interviews, and develop MyFTB.",
      "I maintain Pi Extensions, a TypeScript suite for coding-agent harness engineering and safer agent workflows.",
    ]);
    expect(portfolio.experience.find((item) => item.id === "knapp-summer-worker-2019")?.details).toEqual([
      "Reworked the TeamCity build infrastructure.",
      "Developed C# applications.",
    ]);
    expect(
      portfolio.experience
        .filter((item) => item.organization === "Medical University of Graz")
        .map((item) => item.title),
    ).toEqual(["Intern – IT Department", "Intern – IT Department"]);
    expect(portfolio.experience.find((item) => item.id === "meduni-intern-2017")?.details).toEqual([
      "Provided second-level support and developed an iOS app.",
    ]);
    expect(portfolio.qualifications.find((item) => item.id === "ja-austria")?.label).toBe(
      "JA Austria Junior Company regional winner and fourth place nationally (2017)",
    );
    expect(portfolio.interests).toEqual(["AI", "PC hardware", "Tinkering"]);
  });

  it("stores structured project evidence using only approved facts", () => {
    expect([...portfolio.projects].sort((a, b) => a.order - b.order)).toMatchObject([
      {
        id: "pi-extensions",
        title: "Pi Extensions",
        context: "Maintained TypeScript extension suite for the Pi coding-agent harness.",
        relationship: "Maintainer and developer.",
        highlights: [
          "Support planning, subagent orchestration, and managed repository inspection.",
          "Provide provider-aware research and usage tooling.",
          "Develop safer workflows for coding agents.",
        ],
        links: [
          { url: "https://github.com/MojangPlsFix/pi-extensions", label: "Pi Extensions on GitHub" },
        ],
      },
      {
        id: "myftb",
        context: "German Minecraft network for modded servers.",
        relationship: "Administrator and developer since December 2018.",
        highlights: [
          "Develop and maintain Minecraft servers and Kubernetes infrastructure.",
          "Build Forge/Sponge/Bukkit mods and plugins.",
          "Moderate the server community.",
        ],
        links: [
          { url: "https://myftb.de/", label: "MyFTB website" },
          { url: "https://github.com/MyFTB", label: "MyFTB on GitHub" },
        ],
      },
      {
        id: "caritas-platform",
        context: "Support for people with addictions through a daily consumption diary.",
        relationship: "Diploma thesis project for Caritas Steiermark.",
        highlights: [
          "People could seek addiction support without revealing their identity.",
          "Video and message contact with supervisors and other users.",
        ],
        links: [
          { url: "https://www.caritas-steiermark.at/", label: "Caritas Steiermark website" },
        ],
      },
      {
        id: "meduni-app",
        context: "iOS app for students, employees, and visitors.",
        highlights: ["Implemented route navigation across the new campus using Bluetooth Low Energy (BLE)."],
        links: [
          { url: "https://www.medunigraz.at/", label: "Medical University of Graz website" },
          { url: "https://github.com/medunigraz/AppleIndoorApp", label: "AppleIndoorApp on GitHub" },
        ],
      },
    ]);
    expect(portfolio.projects).toHaveLength(4);
    expect(portfolio.projects[3]).not.toHaveProperty("relationship");
    for (const project of portfolio.projects) {
      expect(project).not.toHaveProperty("description");
      expect(project).not.toHaveProperty("cvSummary");
    }
  });

  it("uses the shared four-group skill order without Git or SQL", () => {
    expect(skillGroupOrder).toEqual([
      "Application development",
      "Agentic development",
      "Data and delivery",
      "Additional experience",
    ]);
    expect([...new Set(portfolio.skills.map((skill) => skill.group))]).toEqual(skillGroupOrder);
    expect(portfolio.skills.map((skill) => skill.name)).toEqual([
      "Angular",
      "TypeScript",
      "C#/.NET",
      "Java",
      "Xamarin",
      "WPF",
      "LLM-assisted development (GPT & Claude)",
      "Coding-agent harness engineering",
      "Oracle Database",
      "TeamCity CI/CD",
      "Podman",
      "Kubernetes",
      "Figma",
      "Swift",
      "C/C++",
      "SAP ERP",
    ]);
    expect(portfolio.skills.map((skill) => skill.name)).not.toEqual(
      expect.arrayContaining(["Git", "SQL"]),
    );
    expect(portfolio.skills.find((skill) => skill.id === "wpf")?.icon).toBeUndefined();
    expect(portfolio.skills.find((skill) => skill.id === "coding-agent-harness-engineering")?.icon).toBeUndefined();
    expect(portfolio.skills.find((skill) => skill.id === "kubernetes")?.icon).toBe("kubernetes");
    expect(portfolio.skills.find((skill) => skill.id === "llm-assisted-development")?.icon).toBe("openai");
    for (const skill of portfolio.skills) {
      expect(skill).not.toHaveProperty("value");
      expect(skill).not.toHaveProperty("rating");
    }
  });

  it("uses unique IDs and supported dates", () => {
    const ids = [
      ...portfolio.experience.map((item) => item.id),
      ...portfolio.education.map((item) => item.id),
      ...portfolio.projects.map((item) => item.id),
      ...portfolio.qualifications.map((item) => item.id),
      ...portfolio.skills.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);

    const dates = [
      portfolio.codingSince,
      portfolio.cvOnly.birthDate,
      ...portfolio.experience.flatMap((item) => item.endDate ? [item.startDate, item.endDate] : [item.startDate]),
      ...portfolio.education.flatMap((item) => item.endDate ? [item.startDate, item.endDate] : [item.startDate]),
    ];
    for (const date of dates) expect(isSupportedDate(date)).toBe(true);
  });

  it("uses valid URLs and keeps CV-only data out of website selectors", () => {
    const urls = [
      ...Object.values(portfolio.links),
      ...portfolio.experience.flatMap((item) => item.url ? [item.url] : []),
      ...portfolio.education.flatMap((item) => item.url ? [item.url] : []),
      ...portfolio.projects.flatMap((project) => project.links.map((link) => link.url)),
    ];
    for (const url of urls) expect(() => new URL(url)).not.toThrow();

    expect(websitePortfolio).not.toHaveProperty("cvOnly");
    expect(JSON.stringify(websitePortfolio)).not.toContain(portfolio.cvOnly.birthDate);
    expect(JSON.stringify(websitePortfolio)).not.toContain("Raaba-Grambach");
  });
});

describe("restrained icon implementation", () => {
  it("uses the required icon packages without React icon dependencies", () => {
    expect(packageJson.dependencies).toHaveProperty("simple-icons");
    expect(packageJson.dependencies).toHaveProperty("@lucide/astro");
    const dependencyNames = Object.keys({
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    });
    expect(dependencyNames).not.toContain("react-icons");
    expect(dependencyNames).not.toContain("lucide-react");
  });

  it("imports Simple Icons by individual named exports", () => {
    const sources = [
      readSource("../components/icons/TechnologyLabel.astro"),
      readSource("../components/Contact.astro"),
      readSource("../components/pages/CvPage.astro"),
    ];
    expect(sources[0]).toContain("siKubernetes");
    expect(sources[0]).toContain("siOpenai");
    for (const source of sources) {
      expect(source).toContain('from "simple-icons"');
      expect(source).not.toMatch(/import\s+\*\s+as\s+\w+\s+from\s+["']simple-icons["']/);
    }
  });

  it("uses Lucide Astro and a shared external-link pattern without an icon CDN", () => {
    const iconSources = [
      readSource("../components/SiteHeader.astro"),
      readSource("../components/ExternalTextLink.astro"),
      readSource("../components/Contact.astro"),
      readSource("../components/pages/CvPage.astro"),
    ];
    expect(iconSources.every((source) => source.includes('from "@lucide/astro"'))).toBe(true);

    const externalLinkConsumers = [
      readSource("../components/Experience.astro"),
      readSource("../components/Projects.astro"),
      readSource("../components/Background.astro"),
    ];
    expect(externalLinkConsumers.every((source) => source.includes("ExternalTextLink"))).toBe(true);
    expect([...iconSources, ...externalLinkConsumers].join("\n")).not.toMatch(
      /cdn\.simpleicons|simple-icons\.github\.io|jsdelivr.*simple-icons/i,
    );
  });

  it("makes brand SVGs decorative by default", () => {
    const source = readSource("../components/icons/BrandIcon.astro");
    expect(source).toContain("ariaHidden = true");
    expect(source).toContain('aria-hidden={ariaHidden ? "true" : undefined}');
    expect(source).toContain('viewBox="0 0 24 24"');
    expect(source).toContain('fill="currentColor"');
  });
});

describe("optimized portrait implementation", () => {
  it("uses Astro assets instead of raw image elements", () => {
    const imageSources = [
      readSource("../components/HeroProfile.astro"),
      readSource("../components/pages/CvPage.astro"),
    ];
    for (const source of imageSources) {
      expect(source).toContain('import { Image } from "astro:assets"');
      expect(source).toContain("<Image");
      expect(source).not.toContain("<img");
    }
    expect(readSource("../layouts/BaseLayout.astro")).toContain(
      'import portraitImage from "@/assets/me.jpg"',
    );
  });
});
