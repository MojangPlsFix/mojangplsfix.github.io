import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const productionOrigin = "https://fabianrossmann.com";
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

test("missing addresses show a not-found page in the matching language", async ({ page }) => {
  for (const item of [
    { path: "/missing/page", lang: "en", heading: "Page not found", home: "/", action: "Go to the homepage" },
    { path: "/de/missing/page", lang: "de-AT", heading: "Seite nicht gefunden", home: "/de/", action: "Zur Startseite" },
  ]) {
    const response = await page.goto(item.path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.heading);
    await expect(page.locator("html")).toHaveAttribute("lang", item.lang);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    await expect(page.locator('link[rel="canonical"], link[rel="alternate"]')).toHaveCount(0);
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.getByRole("link", { name: item.action }).click();
    await expect(page).toHaveURL(`${previewOrigin}${item.home}`);
  }
  expect(await readFile("dist/sitemap-0.xml", "utf8")).not.toContain("404");
});

test("every page links to a legal notice with only the required details", async ({ page }) => {
  for (const [prefix, label, residence] of [["", "Legal notice", "Raaba-Grambach, Austria"], ["/de", "Impressum", "Raaba-Grambach, Österreich"]] as const) {
    for (const path of ["/", "/cv-builder/", "/cv/", "/404/", "/impressum/"]) {
      await page.goto(`${prefix}${path}`);
      await expect(page.locator("body > footer").getByRole("link", { name: label, exact: true })).toHaveAttribute("href", `${prefix}/impressum/`);
    }
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
    await expect(main).toContainText("§ 25");
    await expect(main).toContainText("Fabian Roßmann");
    await expect(main).toContainText(residence);
    await expect(main.getByRole("link", { name: "fabrossmann@gmail.com" })).toBeVisible();
    expect(await page.content()).not.toMatch(/4446171|2000-01-15/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  expect(await readFile("dist/sitemap-0.xml", "utf8")).not.toContain("impressum");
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

  await page.locator("[data-delete-draft]").click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator("#identity-name")).toHaveValue("Ada Example");
  await page.locator("[data-delete-draft]").click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete saved draft" }).click();
  await expect(page.locator("#identity-name")).toHaveValue("");
  await expect(page.locator('[data-list="experience"] fieldset')).toHaveCount(0);
  await expect(page.locator("[data-save-status]")).toHaveText("Saved draft deleted");
});

test("the example fills an empty builder and the whole page stays visible beside the editor", async ({ browser }) => {
  for (const [path, section] of [["/cv-builder/", "Experience"], ["/de/cv-builder/", "Berufserfahrung"]] as const) {
    const context = await browser.newContext({ baseURL: previewOrigin });
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const example = page.locator("[data-example]");
    await expect(example).toBeVisible();
    await expect(page.locator("[data-fit-status]")).not.toContainText("A4");
    await example.click();
    await expect(example).toBeHidden();
    await expect(page.locator("[data-cv-preview]")).toContainText(section);
    await expect(page.locator("[data-fit-status]")).toContainText("A4");
    const clipped = () => page.locator("[data-preview-viewport]").evaluate((element) =>
      element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1);
    expect(await clipped()).toBe(false);
    await page.locator("[data-zoom]").click();
    expect(await clipped()).toBe(true);
    await context.close();
  }
});

test("zooming enlarges the preview in every desktop window size", async ({ page }) => {
  await page.goto("/de/cv-builder/");
  await page.locator("[data-example]").click();
  const zoom = page.locator("[data-zoom]");
  const paper = page.locator("[data-cv-preview]");
  const width = () => paper.evaluate((element) => element.getBoundingClientRect().width);
  for (const size of [{ width: 1100, height: 800 }, { width: 1440, height: 900 }, { width: 1920, height: 1200 }, { width: 2560, height: 1300 }]) {
    await page.setViewportSize(size);
    await page.reload();
    await expect(zoom).toHaveText("Vergrößern");
    await expect(paper).toContainText("Berufserfahrung");
    await expect.poll(async () => (await width()) < 640).toBe(true);
    const before = await width();
    await zoom.click();
    await expect(zoom).toHaveText("Ganze Seite zeigen");
    expect(await width()).toBeGreaterThan(before * 1.2);
    const leftEdgeReachable = await page.locator("[data-preview-viewport]").evaluate((element) => {
      element.scrollLeft = 0;
      return element.querySelector("[data-cv-preview]")!.getBoundingClientRect().left >= element.getBoundingClientRect().left;
    });
    expect(leftEdgeReachable).toBe(true);
    if (size.width >= 1440) {
      const scrollsSideways = await page.locator("[data-preview-viewport]").evaluate((element) => element.scrollWidth > element.clientWidth + 1);
      expect(scrollsSideways).toBe(false);
    }
    await zoom.click();
    await expect.poll(width).toBeCloseTo(before, 0);
  }
});

test("removed entries can be restored in place with undo", async ({ page }) => {
  await page.goto("/cv-builder/");
  await page.locator("[data-example]").click();
  const titles = page.locator('[data-list="experience"] .builder-entry-title');
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Remove", exact: true });
  await page.getByRole("button", { name: "Remove: Bullet points 2" }).first().click();
  await confirm.click();
  await page.getByRole("button", { name: "Remove: Experience 1" }).click();
  await expect(dialog).toContainText("Remove “Logistics Coordinator · Example Freight GmbH”?");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(titles).toHaveCount(2);
  await page.getByRole("button", { name: "Remove: Experience 1" }).click();
  await confirm.click();
  await expect(titles).toHaveText(["Warehouse Assistant · Example Storage AG"]);
  await expect(page.locator("[data-undo-text]")).toHaveText("Removed: Logistics Coordinator · Example Freight GmbH");
  // Edits made after the removal must survive the undo.
  await page.locator("#identity-name").fill("Changed Name");
  await page.locator("[data-undo]").click();
  await expect(titles).toHaveText(["Logistics Coordinator · Example Freight GmbH", "Warehouse Assistant · Example Storage AG"]);
  await expect(page.locator("#identity-name")).toHaveValue("Changed Name");
  await page.locator("[data-undo]").click();
  await expect(page.getByLabel("Bullet points 2", { exact: true }).first()).toHaveValue("Introduced a shared checklist for customs documents.");
  await expect(page.locator("[data-undo-bar]")).toBeHidden();

  // Empty entries hold nothing to lose, so they go without a question.
  await page.locator('[data-add="interests"]').click();
  await page.getByRole("button", { name: "Remove: Interests 1" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-list="interests"] fieldset')).toHaveCount(0);
});

test("entries move by button without losing focus and by dragging", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cv-builder/");
  await page.locator("[data-example]").click();
  const titles = page.locator('[data-list="experience"] .builder-entry-title');
  const original = ["Logistics Coordinator · Example Freight GmbH", "Warehouse Assistant · Example Storage AG"];
  const down = page.getByRole("button", { name: "Move down: Experience 1" });
  await down.click();
  await expect(titles).toHaveText([...original].reverse());
  await expect(page.getByRole("button", { name: "Move up: Experience 2" })).toBeFocused();
  await expect(page.locator("[data-move-status]")).toHaveText(`${original[0]} is now number 2 of 2.`);

  const drag = async (finish: () => Promise<void>) => {
    const handle = page.locator('[data-list="experience"] .builder-entry-header [data-drag]').nth(1);
    await handle.scrollIntoViewIfNeeded();
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 10, box.y - 60, { steps: 6 });
    await finish();
  };
  await drag(async () => { await page.keyboard.press("Escape"); await page.mouse.up(); });
  await expect(titles).toHaveText([...original].reverse());
  await drag(() => page.mouse.up());
  await expect(titles).toHaveText(original);
  await expect(page.locator("[data-cv-preview] .cvb-entry-title").first()).toHaveText(original[0]);
});

test("adding a bullet point moves focus to the new bullet", async ({ page }) => {
  await page.goto("/cv-builder/");
  await page.locator('[data-add="experience"]').click();
  await page.getByRole("button", { name: "Add bullet point" }).click();
  await expect(page.getByLabel("Bullet points 2", { exact: true })).toBeFocused();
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
  expect(paper.background).toBe("rgb(255, 255, 255)");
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
      // The app stays hidden until the saved draft has loaded from IndexedDB.
      await expect(page.locator("[data-builder-app]")).toBeVisible();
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
