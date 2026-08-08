# Fabian Roßmann Portfolio

This repository builds the portfolio at <https://mojangplsfix.github.io>.

## Edit portfolio content

Edit `src/data/portfolio.ts` for all website and CV facts. The home page, CV page, and PDF use this file.

Do not edit `dist/cv.pdf`. The build creates this file from the `/cv/` page.

Review `docs/content-parity.md` before you change a migrated fact.

## Content rules

The portfolio targets general software engineering roles. It lists five experience entries, four selected projects, and four shared skill groups. Pi Extensions leads the selected work.

The education record states that the TU Graz degree was not completed. It includes HTL Pinkafeld and excludes the former secondary school.

The website uses icons only when they clarify an action or identify a brand. Interactive controls keep visible text where space permits; the sun/moon theme button uses a dynamic accessible action label.

The site uses these icon packages:

- `simple-icons` for GitHub, LinkedIn, the eight current-role technologies, Kubernetes, and OpenAI
- `@lucide/astro` for familiar actions, theme state, and contact information

`src/components/icons/BrandIcon.astro` renders monochrome brand icons without client-side JavaScript. Decorative icons use `aria-hidden="true"`. The portrait source at `src/assets/me.jpg` is rendered through Astro’s Image component. The responsive hero generates WebP variants; the CV uses an optimized JPEG for efficient PDF embedding. The theme button starts from the system preference, then persists an explicit light or dark choice after the first click.

The header downloads `/cv.pdf` directly as `Fabian-Rossmann-CV.pdf`. Contact keeps the same download and a quieter link to `/cv/`.

Do not add icons to section headings, dates, timeline entries, education entries, qualifications, interests, or footer links.

## Run the site

Use Node.js 22 or a later compatible version.

```sh
npm ci
npx playwright install chromium
npm run dev
```

The `predev` script builds the site and PDF first. Astro’s development server then serves that generated PDF at `/cv.pdf`, so the download never falls back to an HTML error page.

## Build the site and CV

Install Playwright Chromium once on each development computer, then run:

```sh
npm run build
```

The build completes these actions:

1. Astro builds the static site in `dist/`.
2. A local server loads the built CV page.
3. Playwright checks the single A4 page for overflow, missing resources, required copy, and excessive unused bottom space.
4. Playwright creates `dist/cv.pdf`.
5. The generator checks the PDF page count and A4 media box.

The build stops if the CV page or PDF fails a check.

Run `npm run preview` after the build to preview all static files, including `cv.pdf`.

## Run checks

```sh
npm test
npm run check
npm run build
npm run test:browser
```

Unit tests validate shared data, dates, dependencies, and icon source rules. Browser tests validate content, accessibility, themes, responsive layouts, and PDF output.

Review the site in light and dark themes. Check mobile, tablet, desktop, and print layouts before deployment.

## CV privacy and search indexing

The CV and PDF include the exact birth date, phone number, and Raaba-Grambach location. The `/cv/` route uses `noindex` metadata.

The home page uses `websitePortfolio`. This selector excludes all fields under `cvOnly`.

The CV contains one semantic A4 page with separate Languages and Qualifications sections. It includes all approved qualifications and omits the website’s Selected Work section. Its screen-only toolbar links back to the portfolio and downloads the PDF; print output hides the toolbar. The CV uses icons only in the contact row to protect space and ATS reading order.

## Deployment

The GitHub Actions workflow runs on changes to `master`, manual requests, and a monthly schedule. It installs Chromium before the full build.

The workflow uploads `dist/` only after all checks pass.
