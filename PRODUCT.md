# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary users are recruiters and engineering hiring leads evaluating Fabian Roßmann for general software engineering roles.

Recruiters need to verify role, experience, skills, location, and contact paths quickly. Engineering leads need enough concrete work history and project evidence to assess technical breadth and decide whether to start a hiring conversation.

## Product Purpose

The product is Fabian Roßmann’s public professional portfolio and CV. It presents an accurate, maintainable account of his experience, education, skills, qualifications, and selected projects.

Success means earning relevant software engineering job conversations by helping recruiters and hiring leads understand his fit and contact him with confidence.

## Positioning

Fabian is positioned as a polyglot application engineer with coding-agent harness engineering experience. The evidence combines current enterprise work across Angular, TypeScript, Java, C#/.NET, Oracle Database, and Figma with earlier iOS and cross-platform application work, Pi coding-agent extensions, and maintained developer tooling.

The portfolio must demonstrate this range through verified responsibilities and projects rather than unsupported claims.

## Operating Context

The public website is a fast-scanning professional profile. Visitors move through Fabian’s profile, experience, projects, skills, education, qualifications, interests, and contact options, with external links to his website, GitHub, LinkedIn, employers, and project organizations.

A dedicated `/cv/` route and generated PDF provide a formal CV for recruiting workflows. The CV is intentionally noindexed and contains approved private details that do not appear on the public homepage.

The site is built with Astro and deployed to GitHub Pages at `https://mojangplsfix.github.io`. A GitHub Actions workflow validates and publishes the built site and CV.

## Capabilities and Constraints

- `src/data/portfolio.ts` is the approved shared source for the website, CV page, and generated PDF.
- The public portfolio includes five experience entries, four selected projects, four ordered skill groups, education, qualifications, interests, and contact links.
- Current professional evidence includes enterprise application development, Oracle Database work, TeamCity CI/CD and Podman maintenance, agentic AI lectures, technical interviews, and coding-agent harness engineering.
- Selected project evidence includes the maintained Pi Extensions suite, MyFTB administration and development, the Caritas Steiermark consulting platform diploma thesis, and the Medical University of Graz iOS app.
- The public site must omit the exact birth date, phone number, nationality, and precise location. These approved details may appear only in the noindexed CV outputs.
- The generated CV must remain one semantic, ATS-readable A4 page, omit Selected Work, and include all approved qualifications.
- Website, CV page, and PDF content must remain factually consistent. Future work must not invent claims, proof, outcomes, employers, customers, or qualifications.
- Automated checks cover shared data, dates, dependencies, content, accessibility behaviors, responsive layouts, themes, and PDF output.

## Brand Commitments

Use the professional name **Fabian Roßmann** and role **Software Engineer**. Preserve correct spelling and the `ß` character.

The product voice is direct, factual, and specific. It must not inflate responsibilities, imply an unfinished degree was completed, or present unverified outcomes as proof.

Existing identity assets include Fabian’s optimized portrait source at `src/assets/me.jpg`, the site favicons, and the verified contact and profile links in `src/data/portfolio.ts`.

## Evidence on Hand

- Approved professional and personal data: `src/data/portfolio.ts`
- Approved website/CV privacy and parity rules: `docs/content-parity.md`
- Portrait source: `src/assets/me.jpg` (rendered through Astro’s Image component)
- Project images: `public/images/project1.jpg`, `public/images/project2.jpg`, and `public/images/project3.png`
- Generated CV artifact: `dist/cv.pdf`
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

## Accessibility & Inclusion

Accessibility is required. Preserve semantic HTML, keyboard usability, clear accessible control names, decorative-icon handling, 44px targets, responsive layouts, and readable light and dark themes. The CV must keep a clear ATS reading order.

No formal accessibility conformance level is currently specified.
