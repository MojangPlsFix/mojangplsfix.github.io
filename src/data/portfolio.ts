export type SupportedDate = `${number}` | `${number}-${number}` | `${number}-${number}-${number}`;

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
  readonly group: SkillGroup;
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
    readonly portrait: {
      readonly alt: string;
    };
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
    readonly languages: readonly {
      readonly name: string;
      readonly level: string;
    }[];
  };
}

export const portfolio: Portfolio = {
  identity: {
    name: "Fabian Roßmann",
    role: "Software Engineer",
    location: "Austria",
    email: "fabrossmann@gmail.com",
    portrait: {
      alt: "Portrait of Fabian Roßmann",
    },
  },
  links: {
    website: "https://mojangplsfix.github.io",
    github: "https://github.com/fabrossmann",
    linkedin: "https://www.linkedin.com/in/fabrossmann/",
  },
  biography: [
    "I work at KNAPP, where I build Angular front ends and Java and C#/.NET applications.",
    "I also maintain CI/CD tooling, teach agentic AI development, conduct technical interviews, and develop MyFTB.",
    "I maintain Pi Extensions, a TypeScript suite for coding-agent harness engineering and safer agent workflows.",
  ],
  codingSince: "2011",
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
  ],
  experience: [
    {
      id: "knapp-software-engineer",
      organization: "KNAPP Systemintegration GmbH",
      title: "Software Engineer",
      url: "https://www.knapp.com",
      startDate: "2020-02",
      details: [
        "Develop Java, C#/.NET, Xamarin, and Angular applications with Oracle Database and Figma.",
        "Maintain the TeamCity CI/CD platform and Podman deployments.",
        "Give lectures about agentic AI development and conduct technical interviews.",
      ],
    },
    {
      id: "knapp-summer-worker-2019",
      organization: "KNAPP Systemintegration GmbH",
      title: "Summer Worker",
      url: "https://www.knapp.com",
      startDate: "2019-07",
      endDate: "2019-08",
      details: [
        "Reworked the TeamCity build infrastructure.",
        "Developed C# applications.",
      ],
    },
    {
      id: "knapp-intern-2018",
      organization: "KNAPP Systemintegration GmbH",
      title: "Intern",
      url: "https://www.knapp.com",
      startDate: "2018-07",
      endDate: "2018-07",
      details: ["Developed and tested C# solutions."],
    },
    {
      id: "meduni-intern-2017",
      organization: "Medical University of Graz",
      title: "Intern – IT Department",
      url: "https://www.medunigraz.at",
      startDate: "2017-07",
      endDate: "2017-08",
      details: ["Provided second-level support and developed an iOS app."],
    },
    {
      id: "meduni-intern-2016",
      organization: "Medical University of Graz",
      title: "Intern – IT Department",
      url: "https://www.medunigraz.at",
      startDate: "2016-07",
      endDate: "2016-08",
      details: ["Provided second-level support."],
    },
  ],
  education: [
    {
      id: "tu-graz",
      organization: "TU Graz",
      title: "Bachelor’s Degree Programme in Computer Science",
      startDate: "2019",
      endDate: "2024",
      status: "Degree not completed",
    },
    {
      id: "htl-pinkafeld",
      organization: "HTL Pinkafeld",
      title: "Reife- und Diplomprüfung (Matura), Computer Science",
      url: "https://www.htlpinkafeld.at",
      startDate: "2014",
      endDate: "2019",
      details: [
        "English as a Working Language. Matura examinations completed in English except German.",
      ],
    },
  ],
  projects: [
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
      order: 1,
    },
    {
      id: "myftb",
      title: "MyFTB",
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
      order: 2,
    },
    {
      id: "caritas-platform",
      title: "Caritas consulting platform",
      context: "Support for people with addictions through a daily consumption diary.",
      relationship: "Diploma thesis project for Caritas Steiermark.",
      highlights: [
        "People could seek addiction support without revealing their identity.",
        "Video and message contact with supervisors and other users.",
      ],
      links: [
        { url: "https://www.caritas-steiermark.at/", label: "Caritas Steiermark website" },
      ],
      order: 3,
    },
    {
      id: "meduni-app",
      title: "Med Uni Graz iOS app",
      context: "iOS app for students, employees, and visitors.",
      highlights: ["Implemented route navigation across the new campus using Bluetooth Low Energy (BLE)."],
      links: [
        { url: "https://www.medunigraz.at/", label: "Medical University of Graz website" },
        { url: "https://github.com/medunigraz/AppleIndoorApp", label: "AppleIndoorApp on GitHub" },
      ],
      order: 4,
    },
  ],
  skills: [
    { id: "angular", name: "Angular", group: "Application development", icon: "angular" },
    { id: "typescript", name: "TypeScript", group: "Application development", icon: "typescript" },
    { id: "dotnet", name: "C#/.NET", group: "Application development", icon: "dotnet" },
    { id: "java", name: "Java", group: "Application development", icon: "java" },
    { id: "xamarin", name: "Xamarin", group: "Application development" },
    { id: "wpf", name: "WPF", group: "Application development" },
    {
      id: "llm-assisted-development",
      name: "LLM-assisted development (GPT & Claude)",
      group: "Agentic development",
      icon: "openai",
    },
    {
      id: "coding-agent-harness-engineering",
      name: "Coding-agent harness engineering",
      group: "Agentic development",
    },
    { id: "oracle", name: "Oracle Database", group: "Data and delivery", icon: "oracle" },
    { id: "teamcity", name: "TeamCity CI/CD", group: "Data and delivery", icon: "teamcity" },
    { id: "podman", name: "Podman", group: "Data and delivery", icon: "podman" },
    { id: "kubernetes", name: "Kubernetes", group: "Data and delivery", icon: "kubernetes" },
    { id: "figma", name: "Figma", group: "Additional experience", icon: "figma" },
    { id: "swift", name: "Swift", group: "Additional experience" },
    { id: "cpp", name: "C/C++", group: "Additional experience" },
    { id: "sap", name: "SAP ERP", group: "Additional experience" },
  ],
  qualifications: [
    { id: "ccna", label: "CCNA R&S coursework" },
    {
      id: "ja-austria",
      label: "JA Austria Junior Company regional winner and fourth place nationally (2017)",
    },
  ],
  interests: ["AI", "PC hardware", "Tinkering"],
  cvOnly: {
    birthDate: "2000-01-15",
    location: "Raaba-Grambach, Austria",
    phone: "+43 650 4446171",
    nationality: "Austrian",
    languages: [
      { name: "German", level: "Native" },
      { name: "English", level: "C1 — Advanced" },
    ],
  },
};

const { cvOnly: _cvOnly, ...websiteData } = portfolio;

export const websitePortfolio = websiteData;
