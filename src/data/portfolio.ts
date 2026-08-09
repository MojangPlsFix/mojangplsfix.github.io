import type { Locale } from "@/i18n/config";

export type SupportedDate = `${number}` | `${number}-${number}` | `${number}-${number}-${number}`;

export const skillGroupIds = [
  "application-development",
  "agentic-development",
  "data-and-delivery",
  "additional-experience",
] as const;

export type SkillGroupId = (typeof skillGroupIds)[number];

// Kept as the English public labels for compatibility with existing data consumers.
export const skillGroupOrder = [
  "Application development",
  "Agentic development",
  "Data and delivery",
  "Additional experience",
] as const;

export type SkillGroup = (typeof skillGroupOrder)[number];

export type PrimaryTechnologyId =
  | "angular"
  | "typescript"
  | "dotnet"
  | "java"
  | "oracle"
  | "figma"
  | "teamcity"
  | "podman";

export type TechnologyIconId = PrimaryTechnologyId | "kubernetes" | "openai";

export interface TimelineItem {
  readonly id: string;
  readonly organization: string;
  readonly title: string;
  readonly startDate: SupportedDate;
  readonly endDate?: SupportedDate;
  readonly url?: string;
  readonly status?: string;
  readonly details?: readonly string[];
}

export interface ProjectLink {
  readonly url: string;
  readonly label: string;
}

export interface Project {
  readonly id: string;
  readonly title: string;
  readonly context: string;
  readonly relationship?: string;
  readonly highlights: readonly string[];
  readonly links: readonly ProjectLink[];
  readonly order: number;
}

export interface Skill {
  readonly id: string;
  readonly name: string;
  readonly groupId: SkillGroupId;
  readonly group: string;
  readonly icon?: TechnologyIconId;
}

export interface Qualification {
  readonly id: string;
  readonly label: string;
}

export interface Portfolio {
  readonly identity: {
    readonly name: string;
    readonly role: string;
    readonly location: string;
    readonly email: string;
    readonly portrait: { readonly alt: string };
  };
  readonly links: {
    readonly website: string;
    readonly github: string;
    readonly linkedin: string;
  };
  readonly biography: readonly string[];
  readonly codingSince: SupportedDate;
  readonly currentEmploymentId: string;
  readonly primaryTechnologyIds: readonly PrimaryTechnologyId[];
  readonly skillGroupLabels: Readonly<Record<SkillGroupId, string>>;
  readonly experience: readonly TimelineItem[];
  readonly education: readonly TimelineItem[];
  readonly projects: readonly Project[];
  readonly skills: readonly Skill[];
  readonly qualifications: readonly Qualification[];
  readonly interests: readonly string[];
  readonly cvOnly: {
    readonly birthDate: SupportedDate;
    readonly location: string;
    readonly phone: string;
    readonly nationality: string;
    readonly languages: readonly { readonly name: string; readonly level: string }[];
  };
}

interface PortfolioCopy {
  readonly identity: {
    readonly role: string;
    readonly publicLocation: string;
    readonly countryName: string;
    readonly nationality: string;
    readonly portraitAlt: string;
  };
  readonly biography: readonly [string, string, string];
  readonly skillGroups: Readonly<Record<SkillGroupId, string>>;
  readonly experience: Readonly<Record<string, {
    readonly title: string;
    readonly details: readonly string[];
  }>>;
  readonly education: Readonly<Record<string, {
    readonly title: string;
    readonly status?: string;
    readonly details?: readonly string[];
  }>>;
  readonly projects: Readonly<Record<string, {
    readonly title: string;
    readonly context: string;
    readonly relationship?: string;
    readonly highlights: readonly string[];
    readonly linkLabels: readonly string[];
  }>>;
  readonly skills: Readonly<Record<string, string>>;
  readonly qualifications: Readonly<Record<string, string>>;
  readonly interests: Readonly<Record<string, string>>;
  readonly languages: Readonly<Record<string, { readonly name: string; readonly level: string }>>;
}

export const portfolioFacts = {
  identity: {
    name: "Fabian Roßmann",
    email: "fabrossmann@gmail.com",
    countryCode: "AT",
  },
  links: {
    website: "https://mojangplsfix.github.io",
    github: "https://github.com/fabrossmann",
    linkedin: "https://www.linkedin.com/in/fabrossmann/",
  },
  codingSince: "2011" as SupportedDate,
  currentEmploymentId: "knapp-software-engineer",
  primaryTechnologyIds: [
    "angular",
    "typescript",
    "dotnet",
    "java",
    "oracle",
    "figma",
    "teamcity",
    "podman",
  ] as const satisfies readonly PrimaryTechnologyId[],
  experience: [
    { id: "knapp-software-engineer", organization: "KNAPP Systemintegration GmbH", url: "https://www.knapp.com", startDate: "2020-02" },
    { id: "knapp-summer-worker-2019", organization: "KNAPP Systemintegration GmbH", url: "https://www.knapp.com", startDate: "2019-07", endDate: "2019-08" },
    { id: "knapp-intern-2018", organization: "KNAPP Systemintegration GmbH", url: "https://www.knapp.com", startDate: "2018-07", endDate: "2018-07" },
    { id: "meduni-intern-2017", organization: "Medical University of Graz", url: "https://www.medunigraz.at", startDate: "2017-07", endDate: "2017-08" },
    { id: "meduni-intern-2016", organization: "Medical University of Graz", url: "https://www.medunigraz.at", startDate: "2016-07", endDate: "2016-08" },
  ] as const,
  education: [
    { id: "tu-graz", organization: "TU Graz", startDate: "2019", endDate: "2024" },
    { id: "htl-pinkafeld", organization: "HTL Pinkafeld", url: "https://www.htlpinkafeld.at", startDate: "2014", endDate: "2019" },
  ] as const,
  projects: [
    { id: "pi-extensions", order: 1, links: ["https://github.com/MojangPlsFix/pi-extensions"] },
    { id: "myftb", order: 2, links: ["https://myftb.de/", "https://github.com/MyFTB"] },
    { id: "caritas-platform", order: 3, links: ["https://www.caritas-steiermark.at/"] },
    { id: "meduni-app", order: 4, links: ["https://www.medunigraz.at/", "https://github.com/medunigraz/AppleIndoorApp"] },
  ] as const,
  skills: [
    { id: "angular", groupId: "application-development", icon: "angular" },
    { id: "typescript", groupId: "application-development", icon: "typescript" },
    { id: "dotnet", groupId: "application-development", icon: "dotnet" },
    { id: "java", groupId: "application-development", icon: "java" },
    { id: "xamarin", groupId: "application-development" },
    { id: "wpf", groupId: "application-development" },
    { id: "llm-assisted-development", groupId: "agentic-development", icon: "openai" },
    { id: "coding-agent-harness-engineering", groupId: "agentic-development" },
    { id: "oracle", groupId: "data-and-delivery", icon: "oracle" },
    { id: "teamcity", groupId: "data-and-delivery", icon: "teamcity" },
    { id: "podman", groupId: "data-and-delivery", icon: "podman" },
    { id: "kubernetes", groupId: "data-and-delivery", icon: "kubernetes" },
    { id: "figma", groupId: "additional-experience", icon: "figma" },
    { id: "swift", groupId: "additional-experience" },
    { id: "cpp", groupId: "additional-experience" },
    { id: "sap", groupId: "additional-experience" },
  ] as const,
  qualificationIds: ["ccna", "ja-austria"] as const,
  interestIds: ["ai", "pc-hardware", "tinkering"] as const,
  cvOnly: {
    birthDate: "2000-01-15" as SupportedDate,
    city: "Raaba-Grambach",
    phone: "+43 650 4446171",
    languageIds: ["german", "english"] as const,
  },
} as const;

export const portfolioCopy: Record<Locale, PortfolioCopy> = {
  en: {
    identity: {
      role: "Software Engineer",
      publicLocation: "Austria",
      countryName: "Austria",
      nationality: "Austrian",
      portraitAlt: "Portrait of Fabian Roßmann",
    },
    biography: [
      "I work at KNAPP, where I build Angular front ends and Java and C#/.NET applications.",
      "I also maintain CI/CD tooling, teach agentic AI development, conduct technical interviews, and develop MyFTB.",
      "I maintain Pi Extensions, a TypeScript suite for coding-agent harness engineering and safer agent workflows.",
    ],
    skillGroups: {
      "application-development": "Application development",
      "agentic-development": "Agentic development",
      "data-and-delivery": "Data and delivery",
      "additional-experience": "Additional experience",
    },
    experience: {
      "knapp-software-engineer": {
        title: "Software Engineer",
        details: [
          "Develop Java, C#/.NET, Xamarin, and Angular applications with Oracle Database and Figma.",
          "Maintain the TeamCity CI/CD platform and Podman deployments.",
          "Give lectures about agentic AI development and conduct technical interviews.",
        ],
      },
      "knapp-summer-worker-2019": { title: "Summer Worker", details: ["Reworked the TeamCity build infrastructure.", "Developed C# applications."] },
      "knapp-intern-2018": { title: "Intern", details: ["Developed and tested C# solutions."] },
      "meduni-intern-2017": { title: "Intern – IT Department", details: ["Provided second-level support and developed an iOS app."] },
      "meduni-intern-2016": { title: "Intern – IT Department", details: ["Provided second-level support."] },
    },
    education: {
      "tu-graz": { title: "Bachelor’s Degree Programme in Computer Science", status: "Degree not completed", details: [] },
      "htl-pinkafeld": { title: "Reife- und Diplomprüfung (Matura), Computer Science", details: ["English as a Working Language. Matura examinations completed in English except German."] },
    },
    projects: {
      "pi-extensions": {
        title: "Pi Extensions",
        context: "Maintained TypeScript extension suite for the Pi coding-agent harness.",
        relationship: "Maintainer and developer.",
        highlights: ["Support planning, subagent orchestration, and managed repository inspection.", "Provide provider-aware research and usage tooling.", "Develop safer workflows for coding agents."],
        linkLabels: ["Pi Extensions on GitHub"],
      },
      myftb: {
        title: "MyFTB",
        context: "German Minecraft network for modded servers.",
        relationship: "Administrator and developer since December 2018.",
        highlights: ["Develop and maintain Minecraft servers and Kubernetes infrastructure.", "Build Forge/Sponge/Bukkit mods and plugins.", "Moderate the server community."],
        linkLabels: ["MyFTB website", "MyFTB on GitHub"],
      },
      "caritas-platform": {
        title: "Caritas consulting platform",
        context: "Support for people with addictions through a daily consumption diary.",
        relationship: "Diploma thesis project for Caritas Steiermark.",
        highlights: ["People could seek addiction support without revealing their identity.", "Video and message contact with supervisors and other users."],
        linkLabels: ["Caritas Steiermark website"],
      },
      "meduni-app": {
        title: "Med Uni Graz iOS app",
        context: "iOS app for students, employees, and visitors.",
        highlights: ["Implemented route navigation across the new campus using Bluetooth Low Energy (BLE)."],
        linkLabels: ["Medical University of Graz website", "AppleIndoorApp on GitHub"],
      },
    },
    skills: {
      angular: "Angular", typescript: "TypeScript", dotnet: "C#/.NET", java: "Java", xamarin: "Xamarin", wpf: "WPF",
      "llm-assisted-development": "LLM-assisted development (GPT & Claude)",
      "coding-agent-harness-engineering": "Coding-agent harness engineering",
      oracle: "Oracle Database", teamcity: "TeamCity CI/CD", podman: "Podman", kubernetes: "Kubernetes", figma: "Figma", swift: "Swift", cpp: "C/C++", sap: "SAP ERP",
    },
    qualifications: {
      ccna: "CCNA R&S coursework",
      "ja-austria": "JA Austria Junior Company regional winner and fourth place nationally (2017)",
    },
    interests: { ai: "AI", "pc-hardware": "PC hardware", tinkering: "Tinkering" },
    languages: {
      german: { name: "German", level: "Native" },
      english: { name: "English", level: "C1 — Advanced" },
    },
  },
  de: {
    identity: {
      role: "Softwareentwickler",
      publicLocation: "Österreich",
      countryName: "Österreich",
      nationality: "Österreichische",
      portraitAlt: "Porträt von Fabian Roßmann",
    },
    biography: [
      "Bei KNAPP entwickle ich Angular-Frontends sowie Anwendungen mit Java und C#/.NET.",
      "Außerdem betreue ich CI/CD-Werkzeuge, halte Vorträge zu agentischer KI, führe technische Interviews und entwickle MyFTB.",
      "Ich betreue Pi Extensions, eine TypeScript-Suite für Coding-Agent-Harness-Engineering und sichere Agenten-Workflows.",
    ],
    skillGroups: {
      "application-development": "Anwendungsentwicklung",
      "agentic-development": "Agentische Entwicklung",
      "data-and-delivery": "Daten und Bereitstellung",
      "additional-experience": "Weitere Erfahrung",
    },
    experience: {
      "knapp-software-engineer": {
        title: "Softwareentwickler",
        details: [
          "Entwicklung von Java-, C#/.NET-, Xamarin- und Angular-Anwendungen mit Oracle Database und Figma.",
          "Betreuung der TeamCity-CI/CD-Plattform und von Podman-Deployments.",
          "Vorträge über agentische KI-Entwicklung und Durchführung technischer Bewerbungsgespräche.",
        ],
      },
      "knapp-summer-worker-2019": { title: "Ferialpraktikant", details: ["Überarbeitung der TeamCity-Build-Infrastruktur.", "Entwicklung von C#-Anwendungen."] },
      "knapp-intern-2018": { title: "Praktikant", details: ["Entwicklung und Test von C#-Lösungen."] },
      "meduni-intern-2017": { title: "Praktikant – IT-Abteilung", details: ["Second-Level-Support und Entwicklung einer iOS-App."] },
      "meduni-intern-2016": { title: "Praktikant – IT-Abteilung", details: ["Second-Level-Support."] },
    },
    education: {
      "tu-graz": { title: "Bachelorstudium Informatik", status: "Studium nicht abgeschlossen", details: [] },
      "htl-pinkafeld": { title: "Reife- und Diplomprüfung (Matura), Informatik", details: ["Englisch als Arbeitssprache. Maturaprüfungen außer Deutsch auf Englisch abgelegt."] },
    },
    projects: {
      "pi-extensions": {
        title: "Pi Extensions",
        context: "Betreute TypeScript-Erweiterungssuite für den Pi-Coding-Agent-Harness.",
        relationship: "Betreuer und Entwickler.",
        highlights: ["Unterstützt Planung, Subagenten-Orchestrierung und kontrollierte Repository-Prüfung.", "Bietet anbieterabhängige Recherche- und Nutzungswerkzeuge.", "Entwickelt sicherere Abläufe für Coding-Agenten."],
        linkLabels: ["Pi Extensions auf GitHub"],
      },
      myftb: {
        title: "MyFTB",
        context: "Deutsches Minecraft-Netzwerk für Modded-Server.",
        relationship: "Administrator und Entwickler seit Dezember 2018.",
        highlights: ["Entwicklung und Betrieb von Minecraft-Servern und Kubernetes-Infrastruktur.", "Entwicklung von Forge-/Sponge-/Bukkit-Mods und -Plugins.", "Moderation der Server-Community."],
        linkLabels: ["MyFTB-Website", "MyFTB auf GitHub"],
      },
      "caritas-platform": {
        title: "Caritas-Beratungsplattform",
        context: "Unterstützung für Menschen mit Suchterkrankungen durch ein tägliches Konsumtagebuch.",
        relationship: "Diplomarbeitsprojekt für die Caritas Steiermark.",
        highlights: ["Anonyme Kontaktaufnahme mit der Suchtberatung.", "Video- und Nachrichtenkontakt mit Betreuungspersonen und anderen Nutzenden."],
        linkLabels: ["Website der Caritas Steiermark"],
      },
      "meduni-app": {
        title: "Med Uni Graz iOS-App",
        context: "iOS-App für Studierende, Mitarbeitende und Besuchende.",
        highlights: ["Umsetzung der Routennavigation am neuen Campus mit Bluetooth Low Energy (BLE)."],
        linkLabels: ["Website der Medizinischen Universität Graz", "AppleIndoorApp auf GitHub"],
      },
    },
    skills: {
      angular: "Angular", typescript: "TypeScript", dotnet: "C#/.NET", java: "Java", xamarin: "Xamarin", wpf: "WPF",
      "llm-assisted-development": "LLM-gestützte Entwicklung (GPT & Claude)",
      "coding-agent-harness-engineering": "Coding-Agent-Harness-Engineering",
      oracle: "Oracle Database", teamcity: "TeamCity CI/CD", podman: "Podman", kubernetes: "Kubernetes", figma: "Figma", swift: "Swift", cpp: "C/C++", sap: "SAP ERP",
    },
    qualifications: {
      ccna: "CCNA-R&S-Lehrinhalte",
      "ja-austria": "JA Austria Junior Company: Landessieg und vierter Platz österreichweit (2017)",
    },
    interests: { ai: "KI", "pc-hardware": "PC-Hardware", tinkering: "Tüfteln" },
    languages: {
      german: { name: "Deutsch", level: "Muttersprache" },
      english: { name: "Englisch", level: "C1 — Fortgeschritten" },
    },
  },
};

function getRequiredCopy<T>(record: Readonly<Record<string, T>>, id: string): T {
  const value = record[id];
  if (!value) throw new Error(`Missing localized portfolio copy for ${id}`);
  return value;
}

export function getPortfolio(locale: Locale): Portfolio {
  const copy = portfolioCopy[locale];
  const experience = portfolioFacts.experience.map((fact) => {
    const localized = getRequiredCopy(copy.experience, fact.id);
    return { ...fact, ...localized };
  });
  const education = portfolioFacts.education.map((fact) => {
    const localized = getRequiredCopy(copy.education, fact.id);
    return { ...fact, ...localized };
  });
  const projects = portfolioFacts.projects.map((fact) => {
    const localized = getRequiredCopy(copy.projects, fact.id);
    return {
      id: fact.id,
      order: fact.order,
      title: localized.title,
      context: localized.context,
      ...(localized.relationship ? { relationship: localized.relationship } : {}),
      highlights: localized.highlights,
      links: fact.links.map((url, index) => ({ url, label: localized.linkLabels[index] ?? url })),
    };
  });
  const skills = portfolioFacts.skills.map((fact) => ({
    ...fact,
    name: getRequiredCopy(copy.skills, fact.id),
    group: copy.skillGroups[fact.groupId],
  }));

  return {
    identity: {
      name: portfolioFacts.identity.name,
      role: copy.identity.role,
      location: copy.identity.publicLocation,
      email: portfolioFacts.identity.email,
      portrait: { alt: copy.identity.portraitAlt },
    },
    links: portfolioFacts.links,
    biography: copy.biography,
    codingSince: portfolioFacts.codingSince,
    currentEmploymentId: portfolioFacts.currentEmploymentId,
    primaryTechnologyIds: portfolioFacts.primaryTechnologyIds,
    skillGroupLabels: copy.skillGroups,
    experience,
    education,
    projects,
    skills,
    qualifications: portfolioFacts.qualificationIds.map((id) => ({ id, label: copy.qualifications[id] })),
    interests: portfolioFacts.interestIds.map((id) => copy.interests[id]),
    cvOnly: {
      birthDate: portfolioFacts.cvOnly.birthDate,
      location: `${portfolioFacts.cvOnly.city}, ${copy.identity.countryName}`,
      phone: portfolioFacts.cvOnly.phone,
      nationality: copy.identity.nationality,
      languages: portfolioFacts.cvOnly.languageIds.map((id) => copy.languages[id]),
    },
  };
}

export type WebsitePortfolio = Omit<Portfolio, "cvOnly">;

export function getWebsitePortfolio(locale: Locale): WebsitePortfolio {
  const { cvOnly: _cvOnly, ...websiteData } = getPortfolio(locale);
  return websiteData;
}

export const portfolio = getPortfolio("en");
export const websitePortfolio = getWebsitePortfolio("en");
