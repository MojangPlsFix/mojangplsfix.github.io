# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary users are recruiters and engineering hiring leads who evaluate Fabian Roßmann for general software engineering roles.

Recruiters need to verify role, experience, skills, location, and contact paths quickly. Engineering leads need enough work history and project evidence to assess technical breadth.

Job seekers are a secondary audience. They need a private, guided tool to create a clear one-page CV without an account or data upload.

## Product Purpose

The product is Fabian Roßmann’s public professional portfolio, CV, and local CV builder. The portfolio presents an accurate record of his experience, education, skills, qualifications, and selected projects.

Success means relevant software engineering job conversations for Fabian. The CV builder succeeds when a job seeker can print a readable one-page CV without sending personal data to a server.

## Positioning

Fabian is positioned as a polyglot application engineer with coding-agent harness engineering experience. The evidence combines current enterprise work across Angular, TypeScript, Java, C#/.NET, Oracle Database, and Figma with earlier iOS and cross-platform application work, Pi coding-agent extensions, and maintained developer tooling.

The portfolio must demonstrate this range through verified responsibilities and projects rather than unsupported claims.

## Operating Context

The public website is a fast-scanning professional profile. Visitors move through Fabian’s profile, experience, projects, skills, education, qualifications, interests, and contact options, with external links to his website, GitHub, LinkedIn, employers, and project organizations.

The English portfolio uses unprefixed routes. German pages use `/de/`. Each language has an equivalent portfolio, CV, and CV builder route.

The `/cv/` and `/de/cv/` routes provide Fabian’s formal CV. Both routes are noindexed and contain approved private details that do not appear on public portfolio pages.

The `/cv-builder/` and `/de/cv-builder/` routes provide the public CV builder. The interface language and document language can differ. The site never redirects visitors based on browser language.

The CV builder starts with an empty draft. It stores the draft and resized photo in IndexedDB on the current origin. If storage fails, it keeps the draft in memory for the current session.

The site uses Astro and GitHub Pages at `https://mojangplsfix.github.io`. A GitHub Actions workflow validates and publishes the site and both generated CV files.

## Capabilities and Constraints

- `src/data/portfolio.ts` holds locale-neutral facts and approved English and German portfolio copy.
- The public portfolio includes five experience entries, four selected projects, four ordered skill groups, education, qualifications, interests, and contact links.
- Current professional evidence includes enterprise application development, Oracle Database work, TeamCity CI/CD and Podman maintenance, agentic AI lectures, technical interviews, and coding-agent harness engineering.
- Selected project evidence includes the maintained Pi Extensions suite, MyFTB administration and development, the Caritas Steiermark consulting platform diploma thesis, and the Medical University of Graz iOS app.
- The public site must omit the exact birth date, phone number, nationality, and precise location. These approved details may appear only in the noindexed CV outputs.
- Both generated Fabian CV files must remain one semantic, ATS-readable A4 page. They omit Selected Work and include all approved qualifications.
- The CV builder uses one fixed ATS reading order and five tested accent colors.
- The CV builder supports one A4 page only. It can use standard or compact spacing, but it cannot shrink type or remove content.
- The CV builder has no accounts, cloud sync, server PDF service, arbitrary templates, custom colors, or direct-download PDF library.
- The CV builder does not translate user text. Document language changes labels only.
- Website, CV page, and PDF content must remain factually consistent. Future work must not invent claims, outcomes, employers, customers, or qualifications.
- Automated checks cover shared data, dates, translations, accessibility, responsive layouts, themes, local storage, print output, and both PDF files.

## Brand Commitments

Use the professional name **Fabian Roßmann** and role **Software Engineer**. Preserve correct spelling and the `ß` character.

The product voice is direct, factual, and specific. It must not inflate responsibilities, imply an unfinished degree was completed, or present unverified outcomes as proof.

Existing identity assets include Fabian’s optimized portrait source at `src/assets/me.jpg`, the site favicons, and the verified contact and profile links in `src/data/portfolio.ts`.

## Evidence on Hand

- Approved professional and personal data: `src/data/portfolio.ts`
- Approved website/CV privacy and parity rules: `docs/content-parity.md`
- Portrait source: `src/assets/me.jpg` (rendered through Astro’s Image component)
- Project images: `public/images/project1.jpg`, `public/images/project2.jpg`, and `public/images/project3.png`
- Generated CV artifacts: `dist/cv.pdf` and `dist/de/cv.pdf`
- Verified work history: Knapp Systemintegration GmbH and Medical University of Graz
- Verified project records: Pi Extensions, MyFTB, Caritas Steiermark consulting platform, and Medical University of Graz iOS app
- Verified qualifications: CCNA R&S coursework and the JA Austria Junior Company result

No testimonials, press coverage, quantified business outcomes, customer logos, or independent performance benchmarks are currently approved. Future work must not fabricate them.

## Product Principles

1. **Evidence before assertion.** Let specific work, responsibilities, and projects support every professional claim.
2. **Fast to scan, substantial on inspection.** Serve recruiter triage without depriving engineering leads of meaningful detail.
3. **One truth across outputs.** Keep the website, CV page, and PDF synchronized through approved shared data.
4. **Privacy follows the surface.** Keep sensitive CV details out of the indexed public portfolio.
5. **Access is a product requirement.** Preserve semantic structure and usable interactions across devices and input methods.
6. **Local means local.** The CV builder must not upload, analyze, or transmit a visitor’s draft or photo.

## Accessibility & Inclusion

Accessibility is required. Preserve semantic HTML, keyboard use, clear control names, decorative-icon handling, 44px targets, responsive layouts, and readable themes.

The CV builder uses native form controls, field groups, visible status text, and keyboard move controls. Mobile users can switch between Edit and Preview tabs.

Fabian’s CV and the builder print document must keep a clear ATS reading order.

No formal accessibility conformance level is currently specified.
