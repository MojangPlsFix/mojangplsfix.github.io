import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const productionOrigin = "https://mojangplsfix.github.io";
const previewOrigin = "http://127.0.0.1:4322";

function pdfPageCount(pdf: Buffer): number {
  return [...pdf.toString("latin1").matchAll(/\/Type\s*\/Page(?!s)\b/g)].length;
}

async function fillMinimalDraft(page: Page): Promise<void> {
  await page.locator("#identity-name").fill("Ada Example");
  await page.locator("#identity-headline").fill("Systems Engineer");
  await page.locator("#identity-email").fill("ada@example.com");
  await page.locator('[data-add="experience"]').click();
  const entry = page.locator('[data-list="experience"] fieldset').first();
  await entry.getByLabel("Role", { exact: true }).fill("Engineer");
  await entry.getByLabel("Organization", { exact: true }).fill("Example GmbH");
}

test("all localized routes expose the correct language, canonical, metadata, and reciprocal alternates", async ({ page }) => {
  const cases = [
    { path: "/", lang: "en", canonical: "/", title: "Fabian Roßmann | Software Engineer", robots: "index, follow" },
    { path: "/de/", lang: "de-AT", canonical: "/de/", title: "Fabian Roßmann | Softwareentwickler", robots: "index, follow" },
    { path: "/cv-builder/", lang: "en", canonical: "/cv-builder/", title: "Free CV Builder", robots: "index, follow" },
    { path: "/de/cv-builder/", lang: "de-AT", canonical: "/de/cv-builder/", title: "Kostenloser Lebenslauf-Editor", robots: "index, follow" },
    { path: "/cv/", lang: "en", canonical: "/cv/", title: "Curriculum Vitae", robots: "noindex, nofollow" },
    { path: "/de/cv/", lang: "de-AT", canonical: "/de/cv/", title: "Lebenslauf", robots: "noindex, nofollow" },
  ];

  for (const item of cases) {
    await page.goto(item.path);
    await expect(page.locator("html")).toHaveAttribute("lang", item.lang);
    await expect(page).toHaveTitle(new RegExp(item.title));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", item.robots);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${productionOrigin}${item.canonical}`);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="de-AT"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  }
});

test("the language switch preserves the equivalent route and current section hash", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#projects");
  await page.locator('.desktop-language-switcher [data-language-choice="de"]').click();
  await expect(page).toHaveURL(`${previewOrigin}/de/#projects`);
  expect(await page.evaluate(() => localStorage.getItem("preferred-locale"))).toBe("de");
  await expect(page.locator("#projects h2")).toHaveText("Ausgewählte Projekte");

  await page.goto("/de/cv-builder/#top");
  await page.locator('.desktop-language-switcher [data-language-choice="en"]').click();
  await expect(page).toHaveURL(`${previewOrigin}/cv-builder/#top`);
});

test("German browser visitors receive a dismissible suggestion without an automatic redirect", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: previewOrigin, locale: "de-DE" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(`${previewOrigin}/`);
  const suggestion = page.locator("[data-language-suggestion]");
  await expect(suggestion).toBeVisible();
  await expect(suggestion.getByRole("link")).toHaveAttribute("href", "/de/");
  await suggestion.getByRole("button").click();
  await expect(suggestion).toBeHidden();
  await page.reload();
  await expect(suggestion).toBeHidden();
  await context.close();
});

test("German portfolio layouts remain usable across supported widths and themes", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    for (const viewport of [
      { width: 320, height: 720 },
      { width: 375, height: 760 },
      { width: 768, height: 900 },
      { width: 1440, height: 1000 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/de/");
      await page.evaluate((selectedTheme) => localStorage.setItem("theme", selectedTheme), theme);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        emptyHeadings: [...document.querySelectorAll("h1, h2, h3")].some((heading) => !heading.textContent?.trim()),
      }));
      expect(result).toEqual({ overflow: false, emptyHeadings: false });
    }
  }
});

test("both Fabian CV routes and distinct downloads remain one-page A4 documents", async ({ page }) => {
  for (const cv of [
    { path: "/cv/", lang: "en", expected: "Technical skills", absent: "Technische Kenntnisse" },
    { path: "/de/cv/", lang: "de-AT", expected: "Technische Kenntnisse", absent: "Technical skills" },
  ]) {
    await page.goto(cv.path);
    await expect(page.locator("html")).toHaveAttribute("lang", cv.lang);
    await expect(page.getByText(cv.expected, { exact: true })).toBeVisible();
    await expect(page.getByText(cv.absent, { exact: true })).toHaveCount(0);
    const dimensions = await page.locator("[data-cv-page]").evaluate((cvPage) => {
      const pageBox = cvPage.getBoundingClientRect();
      return {
        widthMm: pageBox.width * 25.4 / 96,
        heightMm: pageBox.height * 25.4 / 96,
        overflow: cvPage.scrollHeight > cvPage.clientHeight + 1 || cvPage.scrollWidth > cvPage.clientWidth + 1,
        clipped: [...cvPage.querySelectorAll("*")].some((element) => {
          const box = element.getBoundingClientRect();
          return box.bottom > pageBox.bottom + 0.5 || box.right > pageBox.right + 0.5;
        }),
      };
    });
    expect(dimensions.widthMm).toBeCloseTo(210, 0);
    expect(dimensions.heightMm).toBeCloseTo(297, 0);
    expect(dimensions.overflow).toBe(false);
    expect(dimensions.clipped).toBe(false);
  }

  await page.goto("/de/");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#contact").getByRole("link", { name: "Lebenslauf als PDF herunterladen" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("Fabian-Rossmann-Lebenslauf.pdf");

  const english = await readFile("dist/cv.pdf");
  const german = await readFile("dist/de/cv.pdf");
  expect(pdfPageCount(english)).toBe(1);
  expect(pdfPageCount(german)).toBe(1);
  expect(english.equals(german)).toBe(false);
});

test("the CV builder edits, reorders, localizes, restores, removes photos, and deletes local data", async ({ page }) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.hostname !== "127.0.0.1" && url.protocol !== "data:") externalRequests.push(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/cv-builder/");
  await expect(page.locator("[data-builder-app]")).toBeVisible();
  await expect(page.locator("[data-cv-preview]")).not.toContainText("Fabian Roßmann");

  await fillMinimalDraft(page);
  let entries = page.locator('[data-list="experience"] fieldset');
  await entries.first().getByRole("button", { name: "Add bullet point" }).click();
  await entries.first().getByLabel("Bullet points 1", { exact: true }).fill("Built reliable systems.");
  await page.locator('[data-add="experience"]').click();
  entries = page.locator('[data-list="experience"] fieldset');
  await entries.nth(1).getByLabel("Role", { exact: true }).fill("Earlier role");
  await entries.nth(1).getByLabel("Organization", { exact: true }).fill("Earlier GmbH");
  await entries.nth(1).getByRole("button", { name: /^Move up:/ }).click();
  await expect(page.locator('[data-cv-preview] .cvb-entry-title').first()).toContainText("Earlier role");

  await page.locator("#document-language").selectOption("de");
  await expect(page.locator("[data-cv-preview]")).toContainText("Berufserfahrung");
  await expect(page.locator("#identity-headline")).toHaveValue("Systems Engineer");
  await page.getByLabel("Graphite").check();
  await expect(page.locator("[data-cv-preview]")).toHaveAttribute("data-accent", "graphite");

  await page.locator("#builder-photo").setInputFiles("src/assets/me.jpg");
  await expect(page.locator("[data-cv-preview] .cvb-photo")).toBeVisible();
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.locator("[data-cv-preview] .cvb-photo")).toHaveCount(0);
  await expect(page.locator("[data-save-status]")).toHaveText("Saved on this device", { timeout: 3_000 });
  expect(externalRequests).toEqual([]);

  await page.reload();
  await expect(page.locator("#identity-name")).toHaveValue("Ada Example");
  await expect(page.locator("#document-language")).toHaveValue("de");
  await expect(page.locator('[data-list="experience"] fieldset')).toHaveCount(2);

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete saved draft" }).click();
  await expect(page.locator("#identity-name")).toHaveValue("");
  await expect(page.locator('[data-list="experience"] fieldset')).toHaveCount(0);
  await expect(page.locator("[data-save-status]")).toHaveText("Saved draft deleted");
});

test("validation and one-page overflow prevent printing and focus the recovery target", async ({ page }) => {
  await page.goto("/cv-builder/");
  await page.evaluate(() => {
    (window as Window & { printCalls?: number }).printCalls = 0;
    window.print = () => { (window as Window & { printCalls?: number }).printCalls = ((window as Window & { printCalls?: number }).printCalls ?? 0) + 1; };
  });
  await page.locator("[data-print]").click();
  await expect(page.locator("#identity-name")).toBeFocused();
  await expect(page.locator("#identity-name")).toHaveAttribute("aria-invalid", "true");
  expect(await page.evaluate(() => (window as Window & { printCalls?: number }).printCalls)).toBe(0);

  await fillMinimalDraft(page);
  await page.locator("#builder-profile").fill("Detailed verified work. ".repeat(900));
  await expect(page.locator("[data-fit-status]")).toContainText("runs beyond one A4 page", { timeout: 5_000 });
  await expect(page.locator("[data-print]")).toBeDisabled();
  expect(await page.evaluate(() => (window as Window & { printCalls?: number }).printCalls)).toBe(0);
});

test("print media emits only the light one-page A4 preview", async ({ page }) => {
  await page.goto("/cv-builder/");
  await fillMinimalDraft(page);
  await expect(page.locator("[data-fit-status]")).toContainText("Fits one A4 page");
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.locator(".builder-editor-panel")).toBeHidden();
  await expect(page.locator(".builder-command-bar")).toBeHidden();
  await expect(page.locator("[data-cv-preview]")).toBeVisible();
  const paper = await page.locator("[data-cv-preview]").evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { widthMm: box.width * 25.4 / 96, heightMm: box.height * 25.4 / 96, background: getComputedStyle(element).backgroundColor };
  });
  expect(paper.widthMm).toBeCloseTo(210, 0);
  expect(paper.heightMm).toBeCloseTo(297, 0);
  expect(paper.background).toBe("rgb(255, 253, 249)");
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
  expect(pdfPageCount(pdf)).toBe(1);
});

test("both builder languages reflow at 200 percent across supported widths with accessible mobile tabs", async ({ page }) => {
  for (const path of ["/cv-builder/", "/de/cv-builder/"]) {
    for (const viewport of [
      { width: 320, height: 720 },
      { width: 375, height: 760 },
      { width: 768, height: 900 },
      { width: 1440, height: 1000 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        printVisible: document.querySelector<HTMLElement>("[data-print]")?.getClientRects().length === 1,
      }));
      expect(result, `${path} at ${viewport.width}px`).toEqual({ overflow: false, printVisible: true });
      if (viewport.width < 1024) {
        const previewTab = page.getByRole("tab", { name: path.startsWith("/de/") ? "Vorschau" : "Preview" });
        await previewTab.click();
        await expect(previewTab).toHaveAttribute("aria-selected", "true");
        await expect(page.locator("#builder-preview-panel")).toBeVisible();
        await expect(page.locator("#builder-editor-panel")).toBeHidden();
      }
    }
  }
});

test("blocked storage degrades to an editable session-only draft", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: previewOrigin });
  await context.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { configurable: true, value: undefined });
  });
  const page = await context.newPage();
  await page.goto("/cv-builder/");
  await expect(page.locator("[data-storage-warning]")).toBeVisible();
  await expect(page.locator("[data-save-status]")).toHaveText("Session only");
  await page.locator("#identity-name").fill("Memory Draft");
  await expect(page.locator("[data-cv-preview]")).toContainText("Memory Draft");
  await context.close();
});

test("without JavaScript the localized builder explains the limitation and leaves the portfolio usable", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: previewOrigin });
  const page = await context.newPage();
  await page.goto("/de/cv-builder/");
  await expect(page.getByRole("heading", { name: "Für den Lebenslauf-Editor ist JavaScript erforderlich" })).toBeVisible();
  await expect(page.locator("[data-builder-app]")).toBeHidden();
  await expect(page.getByRole("link", { name: "Zurück zum Portfolio" })).toHaveAttribute("href", "/de/");
  await expect(page.locator(".identity-link")).toContainText("Fabian Roßmann");
  await context.close();
});

test("the sitemap indexes both public language trees and excludes both private CV routes", async () => {
  const sitemap = await readFile("dist/sitemap-0.xml", "utf8");
  expect(sitemap).toContain(`${productionOrigin}/`);
  expect(sitemap).toContain(`${productionOrigin}/de/`);
  expect(sitemap).toContain(`${productionOrigin}/cv-builder/`);
  expect(sitemap).toContain(`${productionOrigin}/de/cv-builder/`);
  expect(sitemap).not.toContain(`${productionOrigin}/cv/`);
  expect(sitemap).not.toContain(`${productionOrigin}/de/cv/`);
});
