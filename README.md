# Fabian Roßmann Portfolio

This repository builds the bilingual portfolio at <https://fabianrossmann.com>.

## Routes

English is the unprefixed default language. German routes use `/de/`.

| Output | English | German |
| --- | --- | --- |
| Portfolio | `/` | `/de/` |
| Fabian CV | `/cv/` | `/de/cv/` |
| Public CV builder | `/cv-builder/` | `/de/cv-builder/` |
| Generated PDF | `/cv.pdf` | `/de/cv.pdf` |

The English PDF downloads as `Fabian-Rossmann-CV.pdf`. The German PDF downloads as `Fabian-Rossmann-Lebenslauf.pdf`.

The language switch keeps the equivalent route and current section hash. The site does not redirect visitors based on browser language.

## Edit portfolio content

Edit locale-neutral facts and localized portfolio copy in `src/data/portfolio.ts`. Edit interface text and metadata in `src/i18n/messages.ts`.

Keep dates, IDs, URLs, and private data in the shared fact record. Do not copy these values into route files.

Do not edit either PDF in `dist/`. The build creates both files from the localized CV pages.

Read `docs/content-parity.md` before you change a migrated fact or translation.

## Content rules

The portfolio targets general software engineering roles. It lists five experience entries, four selected projects, and four shared skill groups. Pi Extensions remains the first selected project.

The education record states that Fabian did not complete the TU Graz degree. It includes HTL Pinkafeld and excludes the former secondary school.

The website uses icons only when they clarify an action or identify a brand. Interactive controls keep visible text where space permits.

The site uses these icon packages:

- `simple-icons` for the GitHub mark (the LinkedIn mark is stored in `src/components/icons/linkedin.ts` because the package no longer includes it)
- `@lucide/astro` for familiar actions, theme state, and CV contact details

`src/components/icons/BrandIcon.astro` renders monochrome brand icons without client JavaScript. Decorative icons use `aria-hidden="true"`.

Astro renders the portrait from `src/assets/me.jpg`. The responsive hero uses WebP variants. Fabian’s CV uses an optimized JPEG for PDF output.

## Public CV builder privacy

The CV builder starts with an empty draft. Example placeholders do not appear in printed output.

The builder stores the draft and resized photo in IndexedDB on the current website origin. It does not use an API, analytics, cloud sync, or third-party scripts.

If browser storage fails, the builder keeps the draft in memory. The draft is then lost when the page closes.

The Delete saved draft action removes the stored draft and photo. Browser storage is not encryption. Anyone with access to the same browser profile can access local data.

The builder uses one controlled A4 template and five tested accent colors. It does not support arbitrary templates, custom colors, or multiple pages.

The interface language and document language are independent. Changing the document language changes labels only. It does not translate user text.

The print action uses the browser print dialog. Select A4 and Save as PDF. Turn off browser headers and footers.

## Run the site

Use Node.js 22 or a later compatible version.

```sh
npm ci
npx playwright install chromium
npm run dev
```

The `predev` script builds the site and both PDF files first. Astro then serves `/cv.pdf` and `/de/cv.pdf` during development.

## Build the site and CV files

Install Playwright Chromium once on each development computer. Then run:

```sh
npm run build
```

The build completes these actions:

1. Astro builds all six localized HTML routes.
2. A local server loads `/cv/` and `/de/cv/`.
3. Playwright checks each CV for required text, resources, overflow, clipping, and unused space.
4. Playwright creates `dist/cv.pdf` and `dist/de/cv.pdf`.
5. The generator checks each PDF page count and A4 media box.
6. The generator checks that the two PDF files differ.

The build stops if either language exceeds one A4 page. The generator does not remove content or reduce type size.

Run `npm run preview` after the build to preview all static files.

## Run checks

```sh
npm test
npm run check
npm run build
npm run test:browser
```

Unit tests validate shared facts, translation parity, dates, CV builder schema, storage fallback, URL safety, density choices, and accent contrast.

Browser tests validate localized metadata, language switching, responsive layouts, accessibility, local drafts, print output, and both PDF files.

## Fabian CV privacy and indexing

Fabian’s CV and PDF files contain the exact birth date, phone number, and Raaba-Grambach location. Both CV HTML routes use `noindex, nofollow` metadata.

The sitemap excludes `/cv/` and `/de/cv/`. It includes both portfolio routes and both public CV builder routes.

Public portfolio components use `getWebsitePortfolio(locale)`. This projection excludes every field under `cvOnly`.

The legal notice at `/impressum/` and `/de/impressum/` is the one exception. It shows the place of residence because § 25 of the Austrian Media Act requires it. It uses `noindex, nofollow` and is not in the sitemap. Every page links to it in the footer.

## Deployment

The GitHub Actions workflow runs for changes to `master`, manual requests, and a monthly schedule. It installs Chromium before the full build.

The workflow uploads `dist/` only after all checks pass.
