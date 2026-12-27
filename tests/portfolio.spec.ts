import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const runtimeErrors = new WeakMap<Page, string[]>();
const cvDownloadName = "Fabian-Rossmann-CV.pdf";

function pdfPageCount(pdf: Buffer): number {
  return [...pdf.toString("latin1").matchAll(/\/Type\s*\/Page(?!s)\b/g)].length;
}

async function openMobileMenu(page: Page): Promise<void> {
  const menu = page.locator(".mobile-menu");
  if ((await menu.getAttribute("open")) === null) {
    await menu.locator("summary").click();
  }
  await expect(menu).toHaveAttribute("open", "");
}

async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  const root = page.locator("html");
  if ((await root.getAttribute("data-theme")) !== theme) {
    await page.locator("[data-theme-toggle]").click();
  }
  await expect(root).toHaveAttribute("data-theme", theme);
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page), "The page must not report runtime errors.").toEqual([]);
});

test("desktop header balances identity, navigation, and download utilities", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");

  const identity = page.locator(".identity-link");
  await expect(identity).toContainText("Fabian Roßmann");
  await expect(identity.locator("small")).toHaveText("Software Engineer · Austria");

  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link")).toHaveCount(4);
  expect(await navigation.getByRole("link").allTextContents()).toEqual([
    "Experience",
    "Selected Work",
    "Background",
    "Contact",
  ]);

  const cvLink = page.locator('.header-utility-link[href="/cv.pdf"]');
  await expect(cvLink).toBeVisible();
  await expect(cvLink).toHaveText(/Download CV/);
  await expect(cvLink).toHaveAttribute("download", cvDownloadName);
  await expect(cvLink).not.toHaveClass(/button/);
  await expect(page.locator('.header-builder-link')).toHaveAttribute("href", "/cv-builder/");
  const cvSection = page.locator("#cv");
  await expect(cvSection.getByRole("heading", { level: 3 })).toHaveText(["Here’s my CV", "Like it? Create your own!"]);
  await expect(cvSection.getByRole("link", { name: "View CV in browser" })).toHaveAttribute("href", "/cv/");
  await expect(cvSection.getByRole("link", { name: "Create your CV" })).toHaveAttribute("href", "/cv-builder/");
  await expect(page.locator('#contact a[href*="cv"]')).toHaveCount(0);

  const zones = await page.locator(".header-inner").evaluate((header) => {
    const headerBox = header.getBoundingClientRect();
    const start = header.querySelector<HTMLElement>(".header-zone-start")!.getBoundingClientRect();
    const center = header.querySelector<HTMLElement>(".header-zone-center")!.getBoundingClientRect();
    const end = header.querySelector<HTMLElement>(".header-zone-end")!.getBoundingClientRect();
    return {
      centerOffset: Math.abs((center.left + center.right) / 2 - (headerBox.left + headerBox.right) / 2),
      overlaps: start.right > center.left + 0.5 || center.right > end.left + 0.5,
    };
  });
  expect(zones.centerOffset).toBeLessThanOrEqual(1);
  expect(zones.overlaps).toBe(false);
});

test("the Perlis quote stays in English on the German page", async ({ page }) => {
  await page.goto("/de/");
  const quote = page.locator(".hero-quote p");
  await expect(quote).toHaveText("“Simplicity does not precede complexity, but follows it.”");
  await expect(quote).toHaveAttribute("lang", "en");
});

test("the first fold uses the Perlis quote without repeating header identity", async ({ page }) => {
  await page.goto("/");

  const hero = page.locator("#about");
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Fabian Roßmann");
  await expect(hero.locator("blockquote.hero-quote")).toContainText(
    "Simplicity does not precede complexity, but follows it.",
  );
  await expect(hero.getByText("Alan Perlis", { exact: true })).toBeVisible();
  await expect(hero.getByText("Software Engineer in Austria", { exact: true })).toHaveCount(0);
  await expect(hero.locator(".hero-position, .portrait-frame figcaption")).toHaveCount(0);
  const portrait = hero.locator(".portrait-frame img");
  await expect(portrait).toHaveAttribute("src", /\/_astro\/.*\.webp$/);
  await expect(portrait).toHaveAttribute("srcset", /240w.*320w.*400w/);
  await expect(portrait).toHaveAttribute("data-astro-image", "constrained");
  await expect(hero.locator(".hero-actions .button")).toHaveCount(1);
  await expect(hero.locator(".hero-actions .button")).toHaveText("Review experience");
  await expect(hero.getByRole("link", { name: "View selected work" })).toHaveClass(/text-link/);
  await expect(hero.getByRole("link", { name: /CV/ })).toHaveCount(0);
  await expect(hero.locator(".profile-facts")).toHaveCount(0);
});

test("the name fits on one line at every width", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const fits = await page.locator("#hero-title").evaluate((title) => title.getBoundingClientRect().height < parseFloat(getComputedStyle(title).lineHeight) * 1.5);
    expect(fits, `${width}px`).toBe(true);
  }
});

test("the website uses the recruiter-first section order", async ({ page }) => {
  await page.goto("/");
  const sectionOrder = await page.locator("main > section[id]").evaluateAll((sections) =>
    sections.map((section) => section.id),
  );

  expect(sectionOrder).toEqual([
    "about",
    "experience",
    "projects",
    "skills",
    "background",
    "cv",
    "contact",
  ]);
});

test("candidate identity remains visible at narrow mobile widths", async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    await page.goto("/");

    const identity = page.locator(".identity-link");
    await expect(identity).toBeVisible();
    await expect(identity).toContainText("Fabian Roßmann");
    await expect(identity.locator("small")).toBeVisible();
    await expect(identity.locator("small")).toHaveText("Software Engineer · Austria");
    expect(await identity.boundingBox()).not.toBeNull();
  }
});

test("mobile navigation groups destinations and utilities, closes, and supports Escape", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");

  const summary = page.locator(".mobile-menu summary");
  await summary.focus();
  await page.keyboard.press("Enter");

  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link")).toHaveCount(4);
  await expect(page.getByText("Tools", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "CV Builder", exact: true })).toBeVisible();
  await expect(page.locator(".mobile-cv-link")).toBeVisible();
  await expect(page.locator(".mobile-cv-link")).toHaveAttribute("href", "/cv.pdf");
  await expect(page.locator(".mobile-cv-link")).toHaveAttribute("download", cvDownloadName);

  await page.keyboard.press("Escape");
  await expect(navigation).toBeHidden();
  await expect(summary).toBeFocused();

  await openMobileMenu(page);
  await navigation.getByRole("link", { name: "Selected Work" }).click();
  await expect(page).toHaveURL(/#projects$/);
  await expect(navigation).toBeHidden();
});

test("one sun and moon toggle starts from the system theme and persists explicit choices", async ({ page }) => {
  const root = page.locator("html");
  const toggle = page.locator("[data-theme-toggle]");

  for (const systemTheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: systemTheme });
    await page.goto("/");
    await page.evaluate(() => window.localStorage.removeItem("theme"));
    await page.reload();

    await expect(toggle).toHaveCount(1);
    await expect(toggle).toBeVisible();
    await expect(root).toHaveAttribute("data-theme", systemTheme);
    const oppositeTheme = systemTheme === "light" ? "dark" : "light";
    await expect(toggle).toHaveAccessibleName(`Switch to ${oppositeTheme} theme`);
    await expect(toggle.locator("svg")).toHaveCount(2);
    expect(await toggle.locator("svg[aria-hidden='true']").count()).toBe(2);

    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", oppositeTheme);
    await expect(toggle).toHaveAccessibleName(`Switch to ${systemTheme} theme`);
    expect(await page.evaluate(() => window.localStorage.getItem("theme"))).toBe(oppositeTheme);

    await page.reload();
    await expect(root).toHaveAttribute("data-theme", oppositeTheme);
    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", systemTheme);
    expect(await page.evaluate(() => window.localStorage.getItem("theme"))).toBe(systemTheme);
  }

  await page.evaluate(() => window.localStorage.removeItem("theme"));
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
});

test("the skip link moves focus without a static tabindex", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  const mainContent = page.locator("#main-content");
  expect(await mainContent.getAttribute("tabindex")).toBeNull();
  await expect(skipLink).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(mainContent).toBeFocused();
  await expect(mainContent).toHaveAttribute("tabindex", "-1");

  await page.keyboard.press("Tab");
  expect(await mainContent.getAttribute("tabindex")).toBeNull();
});

test("active-section wayfinding updates aria-current", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    document.querySelector("#projects")?.scrollIntoView({ block: "start" });
  });

  const projectLinks = page.locator("[data-section-link='projects']");
  await expect(projectLinks.first()).toHaveAttribute("aria-current", "location");
  await expect(projectLinks.nth(1)).toHaveAttribute("aria-current", "location");
  await expect(page.locator("[aria-current='location']")).toHaveCount(2);
});

test("active-section wayfinding selects Contact at the end of the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, document.documentElement.scrollHeight);
  });

  const contactLinks = page.locator("[data-section-link='contact']");
  await expect(contactLinks.first()).toHaveAttribute("aria-current", "location");
  await expect(contactLinks.nth(1)).toHaveAttribute("aria-current", "location");
  await expect(page.locator("[aria-current='location']")).toHaveCount(2);
});

test("scrolling selects every menu section in order and a click selects its own section", async ({ page }) => {
  for (const [path, height] of [["/", 700], ["/", 1000], ["/", 1300], ["/de/", 1000]] as const) {
    await page.setViewportSize({ width: 1440, height });
    await page.goto(path);
    const seen = await page.evaluate(async () => {
      document.documentElement.style.scrollBehavior = "auto";
      const order: string[] = [];
      for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight + 40; y += 40) {
        window.scrollTo(0, y);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const id = document.querySelector<HTMLElement>(".desktop-nav [aria-current]")?.dataset.sectionLink;
        if (id && order.at(-1) !== id) order.push(id);
      }
      return order;
    });
    expect(seen, `${path} at ${height}px`).toEqual(["experience", "projects", "background", "contact"]);

    const background = page.locator(".desktop-nav [data-section-link='background']");
    await background.click();
    await page.waitForTimeout(200);
    await expect(background).toHaveAttribute("aria-current", "location");
  }
});

test("current experience leads and all four earlier roles remain visible", async ({ page }) => {
  await page.goto("/");

  const experience = page.locator("#experience");
  const currentRole = experience.locator(".current-experience");
  await expect(currentRole).toHaveCount(1);
  await expect(currentRole).toHaveAttribute("data-current", "true");
  await expect(currentRole.getByRole("heading", { level: 3, name: "Software Engineer" })).toBeVisible();
  await expect(currentRole.getByText("Maintain the TeamCity CI/CD platform and Podman deployments.")).toBeVisible();

  const earlier = experience.locator(".earlier-experience");
  await expect(earlier.getByRole("heading", { level: 3, name: "Earlier experience" })).toBeVisible();
  await expect(earlier.locator(".earlier-experience-entry")).toHaveCount(4);
  expect(await earlier.getByRole("heading", { level: 4 }).allTextContents()).toEqual([
    "Summer Worker",
    "Intern",
    "Intern – IT Department",
    "Intern – IT Department",
  ]);
  await expect(earlier.getByText("Jul 2019 – Aug 2019")).toBeVisible();
  await expect(earlier.getByText("Reworked the TeamCity build infrastructure.")).toBeVisible();
  await expect(earlier.getByText("Developed C# applications.")).toBeVisible();
  await expect(earlier.getByText("Developed and tested C# solutions.")).toBeVisible();
  await expect(earlier.getByText("Provided second-level support and developed an iOS app.")).toBeVisible();
  await expect(earlier.getByText("Provided second-level support.", { exact: true })).toBeVisible();
});

test("Background preserves education, qualifications, and interests", async ({ page }) => {
  await page.goto("/");

  const background = page.locator("#background");
  for (const heading of ["Education", "Qualifications", "Interests"]) {
    await expect(background.getByRole("heading", { level: 3, name: heading })).toBeVisible();
  }
  for (const fact of [
    "Bachelor’s Degree Programme in Computer Science",
    "Degree not completed",
    "Reife- und Diplomprüfung (Matura), Computer Science",
    "English as a Working Language. Matura examinations completed in English except German.",
    "CCNA R&S coursework",
    "JA Austria Junior Company regional winner and fourth place nationally (2017)",
    "AI",
    "PC hardware",
    "Tinkering",
  ]) {
    await expect(background.getByText(fact, { exact: true })).toBeVisible();
  }

  await expect(page.locator("#education, #qualifications, #interests")).toHaveCount(0);
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("WIKU BRG Graz");
  expect(bodyText).not.toContain("Bucherlweg");
});

test("Selected Work leads with Pi Extensions in a two-column grid", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  const projects = page.locator("#projects");

  await expect(projects.getByRole("heading", { level: 2 })).toHaveText("Selected Work");
  expect(await projects.locator("article h3").allTextContents()).toEqual([
    "Pi Extensions",
    "MyFTB",
    "Caritas consulting platform",
    "Med Uni Graz iOS app",
  ]);

  const cards = projects.locator(".project");
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0).getByText("Maintained TypeScript extension suite for the Pi coding-agent harness.", { exact: true })).toBeVisible();
  await expect(cards.nth(0).getByText("Maintainer and developer.", { exact: true })).toBeVisible();
  for (const highlight of [
    "Support planning, subagent orchestration, and managed repository inspection.",
    "Provide provider-aware research and usage tooling.",
    "Develop safer workflows for coding agents.",
  ]) {
    await expect(cards.nth(0).getByText(highlight, { exact: true })).toBeVisible();
  }
  await expect(cards.nth(1).getByText("German Minecraft network for modded servers.", { exact: true })).toBeVisible();
  await expect(cards.nth(1).getByText("Administrator and developer since December 2018.", { exact: true })).toBeVisible();
  await expect(cards.nth(2).getByText("Diploma thesis project for Caritas Steiermark.", { exact: true })).toBeVisible();
  await expect(cards.nth(3).getByText("iOS app for students, employees, and visitors.", { exact: true })).toBeVisible();
  await expect(cards.nth(3).locator(".project-relationship")).toHaveCount(0);

  for (const label of [
    "Pi Extensions on GitHub",
    "MyFTB website",
    "MyFTB on GitHub",
    "Caritas Steiermark website",
    "Medical University of Graz website",
    "AppleIndoorApp on GitHub",
  ]) {
    await expect(projects.getByRole("link", { name: new RegExp(label) })).toBeVisible();
  }
  const piExtensionsLink = projects.getByRole("link", { name: /Pi Extensions on GitHub/ });
  await expect(piExtensionsLink).toHaveAttribute("href", "https://github.com/MojangPlsFix/pi-extensions");
  expect(await piExtensionsLink.getAttribute("href")).not.toContain("git@");

  const boxes = await cards.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect();
      return { left: box.left, top: box.top, width: box.width, height: box.height };
    }),
  );
  expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(2);
  expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(2);
  await expect(projects.locator("article img, dialog, [role='dialog']")).toHaveCount(0);
});

test("external text links use one visible and announced new-tab pattern", async ({ page }) => {
  await page.goto("/");

  const links = page.locator(
    "#experience a.external-text-link, #projects a.external-text-link, #background a.external-text-link",
  );
  await expect(links).toHaveCount(12);

  for (let index = 0; index < await links.count(); index += 1) {
    const link = links.nth(index);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noreferrer");
    await expect(link.locator("svg[aria-hidden='true']")).toBeVisible();
    await expect(link.locator(".sr-only")).toContainText("opens in a new tab");
  }
});

test("skills are plain text and the current-role technology set is unchanged", async ({ page }) => {
  await page.goto("/");

  const currentTechnologies = page.locator("#experience .current-technologies li");
  await expect(currentTechnologies).toHaveCount(8);
  expect((await currentTechnologies.allTextContents()).map((name) => name.trim())).toEqual([
    "Angular",
    "TypeScript",
    "C#/.NET",
    "Java",
    "Oracle Database",
    "Figma",
    "TeamCity CI/CD",
    "Podman",
  ]);

  const skills = page.locator("#skills");
  expect(await skills.locator(".skill-group h3").allTextContents()).toEqual([
    "Application development",
    "Agentic development",
    "Data and delivery",
    "Additional experience",
  ]);
  for (const textOnlySkill of [
    "Kubernetes",
    "LLM-assisted development (GPT & Claude)",
    "Xamarin",
    "WPF",
    "Coding-agent harness engineering",
    "Swift",
    "C/C++",
    "SAP ERP",
  ]) {
    const tag = skills.locator("li").filter({ hasText: textOnlySkill });
    await expect(tag).toBeVisible();
    await expect(tag.locator("svg")).toHaveCount(0);
  }
  await expect(skills.getByText("Git", { exact: true })).toHaveCount(0);
  await expect(skills.getByText("SQL", { exact: true })).toHaveCount(0);
});

test("icons remain decorative while controls retain visible labels", async ({ page }) => {
  await page.goto("/");

  const decorativeIcons = page.locator(".site-header svg, main svg");
  expect(await decorativeIcons.count()).toBeGreaterThan(0);
  const ariaValues = await decorativeIcons.evaluateAll((icons) =>
    icons.map((icon) => icon.getAttribute("aria-hidden")),
  );
  expect(new Set(ariaValues)).toEqual(new Set(["true"]));
  await expect(page.locator("main h2 svg, main h3 svg, main h4 svg")).toHaveCount(0);

  const iconControls = page.locator(
    ".site-header a:has(svg), .site-header summary:has(svg), .site-header button:has(svg), main a:has(svg)",
  );
  for (let index = 0; index < await iconControls.count(); index += 1) {
    const control = iconControls.nth(index);
    const name = await control.evaluate((element) =>
      (element.textContent ?? "").trim() || element.getAttribute("aria-label") || "",
    );
    expect(name.length).toBeGreaterThan(0);
  }
});

test("Selected Work follows the light and dark theme", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    const brightness = await page.locator("#projects").evaluate((section) =>
      [section, section.querySelector(".tile")!].map((element) => Number(getComputedStyle(element).backgroundColor.match(/\d+/)![0])));
    for (const value of brightness) {
      if (theme === "light") expect(value).toBeGreaterThan(200);
      else expect(value).toBeLessThan(60);
    }
  }
});

test("selected text is visibly highlighted on every surface", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    const hidden = await page.evaluate(() => {
      const luminance = (color: string) => {
        const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((part) => {
          const value = Number(part) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: string, b: string) => {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
      };
      const surface = (element: Element | null): string => {
        for (; element; element = element.parentElement) {
          const color = getComputedStyle(element).backgroundColor;
          if (color !== "rgba(0, 0, 0, 0)") return color;
        }
        return "rgb(255, 255, 255)";
      };
      return Array.from(document.querySelectorAll("main h1, main h2, main h3, main p, main li, main a, main dd"))
        .filter((element) => {
          const selection = getComputedStyle(element, "::selection");
          return contrast(selection.backgroundColor, surface(element)) < 2 || contrast(selection.backgroundColor, selection.color) < 4.5;
        })
        .map((element) => element.textContent?.trim().slice(0, 40));
    });
    expect(hidden, theme).toEqual([]);
  }
});

test("mobile interactive controls provide at least 44 by 44 pixel targets", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");
  await openMobileMenu(page);

  const controls = page.locator(
    ".site-header a, .site-header summary, .site-header button, main a, .site-footer a",
  );
  for (let index = 0; index < await controls.count(); index += 1) {
    const control = controls.nth(index);
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    expect(box, `Control ${index} must have a rendered box.`).not.toBeNull();
    expect(box!.width, `Control ${index} must be at least 44px wide.`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `Control ${index} must be at least 44px high.`).toBeGreaterThanOrEqual(44);
  }
});

test("layouts do not overflow in both themes at supported widths", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    for (const viewport of [
      { width: 320, height: 720 },
      { width: 375, height: 760 },
      { width: 768, height: 900 },
      { width: 1440, height: 1000 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await setTheme(page, theme);

      const result = await page.evaluate(() => {
        const root = document.documentElement;
        const icon = document.querySelector<SVGElement>("#contact svg");
        return {
          overflow: root.scrollWidth > root.clientWidth + 1,
          iconColor: icon ? getComputedStyle(icon).color : "",
          background: getComputedStyle(document.querySelector("#contact")!).backgroundColor,
        };
      });
      expect(result.overflow).toBe(false);
      expect(result.iconColor).not.toBe(result.background);
    }
  }
});

test("long text and 200 percent text scaling reflow without clipping or header overlap", async ({ page }) => {
  for (const viewport of [
    { width: 320, height: 720 },
    { width: 375, height: 760 },
    { width: 768, height: 900 },
    { width: 1440, height: 1000 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
      const context = document.querySelector<HTMLElement>(".project-context");
      if (context) context.textContent += ` ${"LongUnbrokenEvidence".repeat(8)}`;
    });
    if (await page.locator(".mobile-menu summary").isVisible()) await openMobileMenu(page);

    const result = await page.evaluate(() => {
      const root = document.documentElement;
      const identity = document.querySelector<HTMLElement>(".identity-link")!.getBoundingClientRect();
      const actions = document.querySelector<HTMLElement>(".header-actions")!.getBoundingClientRect();
      const navigationElement = document.querySelector<HTMLElement>(".desktop-nav")!;
      const navigation = navigationElement.getBoundingClientRect();
      const navigationVisible = getComputedStyle(navigationElement).display !== "none";
      const resilientElements = Array.from(document.querySelectorAll<HTMLElement>(
        ".identity-link, .hero-copy, .current-experience, .earlier-experience-entry, .project, .background-education-entry, .contact-links a, .mobile-menu-panel",
      )).filter((element) => element.getClientRects().length > 0);
      return {
        overflow: root.scrollWidth > root.clientWidth + 1,
        headerOverlap: navigationVisible
          ? identity.right > navigation.left + 0.5 || navigation.right > actions.left + 0.5
          : identity.right > actions.left + 0.5,
        clipped: resilientElements.some((element) => {
          const overflowY = getComputedStyle(element).overflowY;
          const hiddenVerticalOverflow =
            (overflowY === "hidden" || overflowY === "clip") &&
            element.scrollHeight > element.clientHeight + 1;
          return element.scrollWidth > element.clientWidth + 1 || hiddenVerticalOverflow;
        }),
      };
    });

    expect(result, `${viewport.width}px viewport`).toEqual({
      overflow: false,
      headerOverlap: false,
      clipped: false,
    });
  }
});

test("the CV section fits small phones at 200 percent text size in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of ["/", "/de/"]) {
    await page.goto(path);
    const widest = await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
      return Math.max(...Array.from(document.querySelectorAll("#cv *"), (element) => element.getBoundingClientRect().right));
    });
    expect(widest, path).toBeLessThanOrEqual(320);
  }
});

test("essential content and native mobile navigation work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("http://127.0.0.1:4322/");

  await expect(page.locator(".identity-link")).toContainText("Fabian Roßmann");
  await page.locator(".mobile-menu summary").click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await expect(page.locator("#projects").getByText("Develop and maintain Minecraft servers and Kubernetes infrastructure.")).toBeVisible();
  await expect(page.locator("#experience .earlier-experience-entry")).toHaveCount(4);
  await expect(page.locator("#background").getByText("Degree not completed")).toBeVisible();
  await expect(page.locator("#contact").getByRole("link", { name: /fabrossmann@gmail.com/ })).toBeVisible();
  await context.close();
});

test("the public portfolio omits CV-only personal information and ratings", async ({ page }) => {
  await page.goto("/");
  const bodyText = await page.locator("body").innerText();
  const skillsText = await page.locator("#skills").innerText();

  expect(bodyText).not.toContain("15 January 2000");
  expect(bodyText).not.toContain("Raaba-Grambach");
  expect(bodyText).not.toContain("+43 650");
  expect(bodyText).not.toContain("Austrian nationality");
  expect(skillsText).not.toMatch(/\b\d{1,3}\s*%/);
  await expect(page.locator("#skills progress, #skills [role='progressbar']")).toHaveCount(0);
});

test("the CV is one full semantic A4 page with separate language and qualification sections", async ({ page }) => {
  await page.goto("/cv/");

  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, nofollow");
  const toolbar = page.getByRole("navigation", { name: "CV actions" });
  await expect(toolbar).toBeVisible();
  await expect(toolbar.getByRole("link", { name: "Back to portfolio" })).toHaveAttribute("href", "/");
  const toolbarDownload = toolbar.getByRole("link", { name: "Download PDF" });
  await expect(toolbarDownload).toHaveAttribute("href", "/cv.pdf");
  await expect(toolbarDownload).toHaveAttribute("download", cvDownloadName);
  await page.emulateMedia({ media: "print" });
  await expect(toolbar).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  await expect(page.locator("[data-cv-page]")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1, name: "Fabian Roßmann" })).toBeVisible();
  await expect(page.getByText("Born 15 January 2000 · Austrian nationality")).toBeVisible();
  await expect(page.getByText("Raaba-Grambach, Austria")).toBeVisible();
  expect(await page.getByRole("heading", { level: 2 }).allTextContents()).toEqual([
    "Profile",
    "Experience",
    "Technical skills",
    "Education",
    "Languages",
    "Qualifications",
  ]);
  await expect(page.getByText("CCNA R&S coursework", { exact: true })).toBeVisible();
  await expect(page.getByText("JA Austria Junior Company regional winner and fourth place nationally (2017)", { exact: true })).toBeVisible();
  await expect(page.getByText("Selected Work", { exact: true })).toHaveCount(0);
  await expect(page.locator(".cv-projects")).toHaveCount(0);
  await expect(page.getByText("Languages and CCNA", { exact: true })).toHaveCount(0);

  await expect(page.locator(".cv-contact-list svg[aria-hidden='true']")).toHaveCount(6);
  await expect(page.locator("body svg")).toHaveCount(6);
  await expect(page.locator(".cv-section svg, .cv-toolbar svg")).toHaveCount(0);

  const dimensions = await page.locator("[data-cv-page]").evaluate((cvPage) => {
    const pageBox = cvPage.getBoundingClientRect();
    const contentBottom = Math.max(
      ...[...cvPage.querySelectorAll(".cv-header, .cv-section")]
        .map((element) => element.getBoundingClientRect().bottom),
    );
    const clipped = [...cvPage.querySelectorAll("*")].some((element) => {
      const box = element.getBoundingClientRect();
      return box.bottom > pageBox.bottom + 0.5 || box.right > pageBox.right + 0.5;
    });
    return {
      horizontalOverflow: cvPage.scrollWidth > cvPage.clientWidth + 1,
      verticalOverflow: cvPage.scrollHeight > cvPage.clientHeight + 1,
      unusedBottomSpaceMm: (pageBox.bottom - contentBottom) * 25.4 / 96,
      clipped,
    };
  });
  expect(dimensions.horizontalOverflow).toBe(false);
  expect(dimensions.verticalOverflow).toBe(false);
  expect(dimensions.clipped).toBe(false);
  expect(dimensions.unusedBottomSpaceMm).toBeLessThanOrEqual(18);

  const bodyText = await page.locator("body").innerText();
  expect(bodyText).toContain("Summer Worker");
  expect(bodyText).toContain("Degree not completed");
  expect(bodyText).toContain("C1 — Advanced");
  expect(bodyText).toContain("Pi Extensions");
  expect(bodyText).toContain("Agentic development");
  expect(bodyText).toContain("WPF");
  expect(bodyText).toContain("Kubernetes");
  expect(bodyText).not.toContain("Coursework completed");
  expect(bodyText).not.toMatch(/CCNA (certification|certified)/i);
  expect(bodyText).not.toContain("WIKU BRG Graz");
  expect(bodyText).not.toContain("Bucherlweg");

  const cvPortrait = page.locator(".cv-portrait");
  await expect(cvPortrait).toHaveAttribute("src", /\/_astro\/.*\.jpg$/);
  const portraitWidth = await cvPortrait.evaluate((image: HTMLImageElement) => image.naturalWidth);
  expect(portraitWidth).toBeGreaterThan(0);
});

test("the generated CV PDF downloads as one A4 page", async ({ page }) => {
  await page.goto("/");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#cv").getByRole("link", { name: "Download CV as PDF" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe(cvDownloadName);
  expect(await download.failure()).toBeNull();
  const path = await download.path();
  expect(path).toBeTruthy();
  const pdf = await readFile(path!);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdfPageCount(pdf)).toBe(1);

  const mediaBoxes = [...pdf.toString("latin1").matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)];
  expect(mediaBoxes.length).toBeGreaterThanOrEqual(1);
  expect(Number(mediaBoxes[0]?.[1])).toBeCloseTo(595.28, 0);
  expect(Number(mediaBoxes[0]?.[2])).toBeCloseTo(841.89, 0);
});
