# Content parity inventory

This inventory records the approved facts for both portfolio languages, both Fabian CV pages, and both PDF files. `src/data/portfolio.ts` is the shared source.

## Locale parity

English uses `/`, `/cv/`, and `/cv-builder/`. German uses `/de/`, `/de/cv/`, and `/de/cv-builder/`.

Dates, IDs, URLs, order, and private values come from one locale-neutral fact record. English and German copy use the same IDs and array lengths.

A translation can change wording, but it cannot change a fact. The German portfolio and Fabian CV copy remain marked for Fabian’s final language review.

Section IDs stay the same in both languages. The language switch keeps the equivalent route and current section hash.

The interface language does not control the CV builder document language. The document setting changes standard labels only. It does not translate user text.

## Identity and contact

| Fact | Website value | CV value |
| --- | --- | --- |
| Name | Fabian Roßmann | Fabian Roßmann |
| Role | Software Engineer | Software Engineer |
| Location | Austria | Raaba-Grambach, Austria |
| Email | `fabrossmann@gmail.com` | `fabrossmann@gmail.com` |
| Website | `https://fabianrossmann.com` | `https://fabianrossmann.com` |
| GitHub | `https://github.com/MojangPlsFix` | `https://github.com/MojangPlsFix` |
| LinkedIn | `https://www.linkedin.com/in/fabrossmann/` | `https://www.linkedin.com/in/fabrossmann/` |
| Portrait | Optimized from `src/assets/me.jpg` | Optimized from `src/assets/me.jpg` |
| Birth date | Not included | 15 January 2000 |
| Phone | Not included | +43 650 4446171 |
| Nationality | Not included | Austrian |

The CV uses the city and country only. The former street address is not part of the shared data.

## Profile

The profile targets general software engineering roles. It says that Fabian works at KNAPP and describes Angular front-end work and Java and C#/.NET application development.

It also includes CI/CD maintenance, agentic AI lectures, technical interviews, MyFTB development, and Pi coding-agent extensions for harness engineering and safer workflows. The website pairs Fabian’s name with the attributed Alan Perlis quote “Simplicity does not precede complexity, but follows it.” The hero does not repeat the role or caption the portrait; the persistent header identifies Fabian as `Software Engineer · Austria`.

## Experience

The website and CV use this order:

| Order | Organization and role | Dates |
| --- | --- | --- |
| 1 | KNAPP Systemintegration GmbH, Software Engineer | February 2020 to present |
| 2 | KNAPP Systemintegration GmbH, Summer Worker | July 2019 to August 2019 |
| 3 | KNAPP Systemintegration GmbH, Intern | July 2018 |
| 4 | Medical University of Graz, Intern – IT Department | July 2017 to August 2017 |
| 5 | Medical University of Graz, Intern – IT Department | July 2016 to August 2016 |

The current role includes three approved details:

- Develop Java, C#/.NET, Xamarin, and Angular applications with Oracle Database and Figma.
- Maintain the TeamCity CI/CD platform and Podman deployments.
- Give lectures about agentic AI development and conduct technical interviews.

The 2019 Summer Worker entry records a TeamCity build infrastructure rework and C# development. The 2017 Medical University entry records second-level support and development of one iOS app.

## Education

| Organization | Program or qualification | Dates | Status or detail |
| --- | --- | --- | --- |
| TU Graz | Bachelor’s Degree Programme in Computer Science | 2019 to 2024 | Degree not completed |
| HTL Pinkafeld | Reife- und Diplomprüfung (Matura), Computer Science | 2014 to 2019 | English as a Working Language |

Students completed the Matura examinations in English except German. The record does not claim an awarded university degree.

We removed WIKU BRG Graz and other secondary school records from all outputs.

## Selected Work

The website uses this heading and order. The CV omits Selected Work:

1. Pi Extensions
2. MyFTB
3. Caritas consulting platform
4. Med Uni Graz iOS app

Pi Extensions records Fabian as maintainer and developer of a maintained TypeScript extension suite for the Pi coding-agent harness. It covers planning, subagents, managed repository inspection, provider-aware research, usage tooling, and safer agent workflows. It uses the public HTTPS repository link: `https://github.com/MojangPlsFix/pi-extensions`.

MyFTB records administrator and developer work since December 2018. It covers Minecraft server maintenance, Kubernetes infrastructure, Forge/Sponge/Bukkit development, and server moderation. It links to the MyFTB website and GitHub organization.

The Caritas project records the diploma thesis purpose, anonymous help-seeking flow, consumption diary, and contact features. It links to Caritas Steiermark.

The Med Uni Graz project records the audience and route navigation across the new campus with Bluetooth Low Energy. It links to the Medical University of Graz and the public AppleIndoorApp repository.

## Skills

The website and CV share this four-group order from `skillGroupOrder` in `src/data/portfolio.ts`.

### Application development

- Angular
- TypeScript
- C#/.NET
- Java
- Xamarin
- WPF

### Agentic development

- LLM-assisted development (GPT & Claude)
- Coding-agent harness engineering

### Data and delivery

- Oracle Database
- TeamCity CI/CD
- Podman
- Kubernetes

### Additional experience

- Figma
- Swift
- C/C++
- SAP ERP

Skills and current-role technologies are plain comma-separated text without icons. `primaryTechnologyIds` keeps the eight technologies of the current KNAPP role.

Git and SQL are not included. The skills have no percentages or ratings.

## Qualifications, languages, and interests

The website includes these selected qualifications:

- CCNA R&S coursework
- JA Austria Junior Company regional winner and fourth place nationally (2017)

The CV presents German as native and English as `C1 — Advanced` in a full-width Languages section. A separate Qualifications section contains both approved qualification labels. `CCNA R&S coursework` does not claim certification.

The website includes AI, PC hardware, and tinkering. The CV omits personal interests.

## Public CV builder boundary

The public CV builder starts with no personal content. It does not load Fabian’s CV data into the draft or preview.

The builder can store user-entered personal data and a resized photo in IndexedDB. This data stays on the current origin. It does not become part of static HTML, metadata, the sitemap, or Fabian’s portfolio data.

Placeholder text can appear in form controls and the empty screen preview. Print CSS removes placeholder content. Validation prevents export until the required user fields exist.

The Delete saved draft action clears the draft and photo. If IndexedDB is not available, the draft remains in memory for the current page session.

## Removed CV data

The shared data does not contain these obsolete items:

- Street address
- WIKU BRG Graz
- School activities
- HTL subject lists
- Driving licenses
- Duplicate legacy skills

## Icon rules

The site uses `simple-icons` and `@lucide/astro`. It imports Simple Icons by individual named exports. The LinkedIn mark is a local file because `simple-icons` no longer includes it.

Interactive controls show no more than one icon at a time. Controls keep visible text except the 44px sun/moon button, whose dynamic accessible label names the next theme action. Decorative SVGs use `aria-hidden="true"`.

A CV section before Contact offers Fabian’s CV and, in a separate tile, invites visitors to create their own with the CV builder.

The website uses icons in the header, project links, CV download, and contact links. Section headings and timeline content remain text-only.

The CV uses six icons in the contact row. No CV section uses an icon.

## Output destinations

English and German public pages use `getWebsitePortfolio(locale)`. This projection excludes all `cvOnly` data in both languages. The legal notice (`/impressum/`, `/de/impressum/`) also shows the place of residence, as § 25 of the Austrian Media Act requires.

The `/cv/` and `/de/cv/` pages use the complete localized portfolio. Both routes use `noindex, nofollow`. The sitemap excludes both CV routes.

English CV actions download `/cv.pdf` as `Fabian-Rossmann-CV.pdf`. German actions download `/de/cv.pdf` as `Fabian-Rossmann-Lebenslauf.pdf`.

The build creates one semantic A4 page at `dist/cv.pdf` and one at `dist/de/cv.pdf`. Each screen preview has a localized toolbar that print media removes.

The generator checks each DOM page, PDF page, media box, resource, language marker, required text, overflow, clipping, and unused bottom space. It also checks that the two PDF files differ.

The public CV builder prints its validated preview through the browser. It does not modify or replace Fabian’s two generated PDF files.
