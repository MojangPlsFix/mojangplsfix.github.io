import { createServer } from "node:http";
import { mkdir, readFile, rename, stat, unlink } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright";

const projectRoot = resolve(new URL("..", import.meta.url).pathname);
const distDirectory = join(projectRoot, "dist");
const maximumUnusedBottomSpaceMm = 18;
const minimumBottomMarginMm = 10;

const cvConfigurations = [
  {
    id: "English",
    route: "/cv/",
    locale: "en-GB",
    htmlLang: "en",
    outputPath: join(distDirectory, "cv.pdf"),
    temporaryPath: join(distDirectory, ".cv.pdf.tmp"),
    requiredText: [
      "Fabian Roßmann",
      "Software Engineer",
      "Summer Worker",
      "KNAPP Systemintegration GmbH",
      "Bachelor’s Degree Programme in Computer Science",
      "Degree not completed",
      "Reife- und Diplomprüfung (Matura), Computer Science",
      "English as a Working Language",
      "C1 — Advanced",
      "Pi Extensions",
      "Application development",
      "Agentic development",
      "Data and delivery",
      "Additional experience",
      "WPF",
      "LLM-assisted development (GPT & Claude)",
      "Coding-agent harness engineering",
      "Kubernetes",
      "Languages",
      "Qualifications",
      "CCNA R&S coursework",
      "JA Austria Junior Company regional winner and fourth place nationally (2017)",
    ],
    unexpectedText: ["Berufserfahrung", "Studium nicht abgeschlossen", "Muttersprache"],
  },
  {
    id: "German",
    route: "/de/cv/",
    locale: "de-AT",
    htmlLang: "de-AT",
    outputPath: join(distDirectory, "de", "cv.pdf"),
    temporaryPath: join(distDirectory, "de", ".cv.pdf.tmp"),
    requiredText: [
      "Fabian Roßmann",
      "Softwareentwickler",
      "Ferialpraktikant",
      "KNAPP Systemintegration GmbH",
      "Bachelorstudium Informatik",
      "Studium nicht abgeschlossen",
      "Reife- und Diplomprüfung (Matura), Informatik",
      "Englisch als Arbeitssprache",
      "C1 — Fortgeschritten",
      "Pi Extensions",
      "Anwendungsentwicklung",
      "Agentische Entwicklung",
      "Daten und Bereitstellung",
      "Weitere Erfahrung",
      "WPF",
      "LLM-gestützte Entwicklung (GPT & Claude)",
      "Coding-Agent-Harness-Engineering",
      "Kubernetes",
      "Sprachen",
      "Qualifikationen",
      "CCNA-R&S-Lehrinhalte",
      "JA Austria Junior Company: Landessieg und vierter Platz österreichweit (2017)",
    ],
    unexpectedText: ["Summer Worker", "Degree not completed", "C1 — Advanced"],
  },
];

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function findStaticFile(pathname) {
  const decodedPath = decodeURIComponent(pathname);
  const relativePath = normalize(decodedPath).replace(/^[/\\]+/, "");
  const candidate = resolve(distDirectory, relativePath || "index.html");
  if (candidate !== distDirectory && !candidate.startsWith(`${distDirectory}${sep}`)) return undefined;

  const candidates = [candidate];
  if (decodedPath.endsWith("/")) candidates.unshift(join(candidate, "index.html"));
  if (!extname(candidate)) candidates.push(`${candidate}.html`, join(candidate, "index.html"));
  for (const filePath of candidates) {
    try {
      if ((await stat(filePath)).isFile()) return filePath;
    } catch {
      // Continue until a matching static file is found.
    }
  }
  return undefined;
}

function startStaticServer() {
  const server = createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url ?? "/", "http://127.0.0.1");
      const filePath = await findStaticFile(requestUrl.pathname);
      if (!filePath) {
        response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        response.end("File not found.");
        return;
      }
      const body = await readFile(filePath);
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": contentTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      });
      response.end(body);
    } catch (error) {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end("The local CV server failed.");
      console.error(error);
    }
  });

  return new Promise((resolveServer, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("The local CV server did not provide a port."));
        return;
      }
      resolveServer({ server, origin: `http://127.0.0.1:${address.port}` });
    });
  });
}

function validatePdf(pdfBuffer, label) {
  if (!pdfBuffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) throw new Error(`${label} output is not a valid PDF file.`);
  if (pdfBuffer.length < 10_000) throw new Error(`${label} PDF is unexpectedly small.`);
  const pdfText = pdfBuffer.toString("latin1");
  const pageCount = [...pdfText.matchAll(/\/Type\s*\/Page(?!s)\b/g)].length;
  if (pageCount !== 1) throw new Error(`${label} PDF has ${pageCount} pages instead of 1.`);
  const mediaBoxes = [...pdfText.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)]
    .map((match) => ({ width: Number(match[1]), height: Number(match[2]) }));
  const invalidMediaBox = mediaBoxes.find(({ width, height }) => Math.abs(width - 595.28) > 2 || Math.abs(height - 841.89) > 2);
  if (mediaBoxes.length < 1 || invalidMediaBox) throw new Error(`${label} PDF does not contain one A4 page.`);
  if (/localhost|127\.0\.0\.1/i.test(pdfText)) throw new Error(`${label} PDF contains a local URL.`);
}

async function validateAndGenerate(configuration, browser, origin) {
  await mkdir(dirname(configuration.temporaryPath), { recursive: true });
  await Promise.all([
    unlink(configuration.temporaryPath).catch(() => undefined),
    unlink(configuration.outputPath).catch(() => undefined),
  ]);

  const context = await browser.newContext({
    colorScheme: "light",
    locale: configuration.locale,
    timezoneId: "UTC",
    reducedMotion: "reduce",
  });
  const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  const failedRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => failedRequests.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText ?? "failed"}`));

  try {
    await page.emulateMedia({ media: "print", colorScheme: "light", reducedMotion: "reduce" });
    const response = await page.goto(`${origin}${configuration.route}`, { waitUntil: "load" });
    if (!response?.ok()) throw new Error(`${configuration.id} CV returned HTTP ${response?.status() ?? "unknown"}.`);
    await page.locator("[data-cv-ready]").waitFor({ state: "visible" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.complete ? Promise.resolve() : image.decode()));
    });

    const validation = await page.evaluate(() => {
      const pages = [...document.querySelectorAll("[data-cv-page]")];
      const anchors = [...document.querySelectorAll("[data-cv-page] a[href]")];
      const contactIcons = [...document.querySelectorAll(".cv-contact-icon svg")];
      const toolbar = document.querySelector(".cv-toolbar");
      return {
        htmlLang: document.documentElement.lang,
        robots: document.querySelector('meta[name="robots"]')?.getAttribute("content"),
        pageCount: pages.length,
        toolbarDisplay: toolbar ? getComputedStyle(toolbar).display : null,
        documentFontStatus: document.fonts.status,
        plexLoaded: document.fonts.check('7.7pt "IBM Plex Sans Variable"'),
        localLinks: anchors.map((anchor) => anchor.href).filter((href) => /localhost|127\.0\.0\.1/i.test(href)),
        contactIcons: contactIcons.map((icon) => {
          const box = icon.getBoundingClientRect();
          return { width: box.width, height: box.height, ariaHidden: icon.getAttribute("aria-hidden") };
        }),
        pages: pages.map((cvPage) => {
          const pageBox = cvPage.getBoundingClientRect();
          const contentElements = [...cvPage.querySelectorAll(".cv-header, .cv-section")];
          const contentBottom = Math.max(pageBox.top, ...contentElements.map((element) => element.getBoundingClientRect().bottom));
          const clippedElements = [...cvPage.querySelectorAll("*")]
            .filter((element) => {
              const box = element.getBoundingClientRect();
              return box.bottom > pageBox.bottom + 0.5 || box.right > pageBox.right + 0.5;
            })
            .slice(0, 5)
            .map((element) => `${element.tagName.toLowerCase()}.${element.className}`);
          return {
            clientHeight: cvPage.clientHeight,
            scrollHeight: cvPage.scrollHeight,
            clientWidth: cvPage.clientWidth,
            scrollWidth: cvPage.scrollWidth,
            unusedBottomSpace: pageBox.bottom - contentBottom,
            clippedElements,
            text: cvPage.textContent ?? "",
          };
        }),
        images: [...document.images].map((image) => ({ className: image.className, complete: image.complete, naturalWidth: image.naturalWidth })),
      };
    });

    if (pageErrors.length) throw new Error(`${configuration.id} CV reported an error: ${pageErrors.join(" | ")}`);
    if (failedRequests.length) throw new Error(`${configuration.id} CV resource failed: ${failedRequests.join(" | ")}`);
    if (validation.htmlLang !== configuration.htmlLang) throw new Error(`${configuration.id} CV has lang=${validation.htmlLang}.`);
    if (validation.robots !== "noindex, nofollow") throw new Error(`${configuration.id} CV lost its noindex metadata.`);
    if (validation.pageCount !== 1) throw new Error(`${configuration.id} CV route has ${validation.pageCount} pages instead of 1.`);
    if (validation.toolbarDisplay !== "none") throw new Error(`${configuration.id} screen toolbar is visible in print media.`);
    if (validation.documentFontStatus !== "loaded" || !validation.plexLoaded) throw new Error(`${configuration.id} CV font did not load.`);
    if (validation.localLinks.length) throw new Error(`${configuration.id} CV contains local links: ${validation.localLinks.join(", ")}`);
    if (validation.contactIcons.length !== 6 || validation.contactIcons.some((icon) => icon.width <= 0 || icon.height <= 0 || icon.ariaHidden !== "true")) {
      throw new Error(`${configuration.id} CV contact icons did not load as six decorative icons.`);
    }

    const [cvPage] = validation.pages;
    if (cvPage.scrollHeight > cvPage.clientHeight + 1 || cvPage.scrollWidth > cvPage.clientWidth + 1) throw new Error(`${configuration.id} CV overflows its A4 container.`);
    if (cvPage.clippedElements.length) throw new Error(`${configuration.id} CV clips: ${cvPage.clippedElements.join(", ")}.`);
    const unusedBottomSpaceMm = cvPage.unusedBottomSpace * 25.4 / 96;
    if (unusedBottomSpaceMm < minimumBottomMarginMm) throw new Error(`${configuration.id} CV leaves only ${unusedBottomSpaceMm.toFixed(1)}mm at the bottom; printers need ${minimumBottomMarginMm}mm.`);
    if (unusedBottomSpaceMm > maximumUnusedBottomSpaceMm) throw new Error(`${configuration.id} CV leaves ${unusedBottomSpaceMm.toFixed(1)}mm unused; limit is ${maximumUnusedBottomSpaceMm}mm.`);
    for (const requiredText of configuration.requiredText) {
      if (!cvPage.text.includes(requiredText)) throw new Error(`${configuration.id} CV does not contain required text: ${requiredText}`);
    }
    for (const unexpectedText of configuration.unexpectedText) {
      if (cvPage.text.includes(unexpectedText)) throw new Error(`${configuration.id} CV contains text from the other translation: ${unexpectedText}`);
    }
    if (/WIKU BRG Graz|Bucherlweg|Driving licen[cs]e|School activities/i.test(cvPage.text)) throw new Error(`${configuration.id} CV contains removed education or personal data.`);
    if (/Selected Work|Ausgewählte Projekte/.test(cvPage.text)) throw new Error(`${configuration.id} CV contains the removed Selected Work section.`);
    if (validation.images.length !== 1 || validation.images[0].className !== "cv-portrait" || !validation.images[0].complete || validation.images[0].naturalWidth === 0) {
      throw new Error(`${configuration.id} CV portrait did not load.`);
    }

    await page.pdf({
      path: configuration.temporaryPath,
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
      tagged: true,
      outline: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });
    const pdfBuffer = await readFile(configuration.temporaryPath);
    validatePdf(pdfBuffer, configuration.id);
    await rename(configuration.temporaryPath, configuration.outputPath);
    console.log(`Generated ${configuration.outputPath} (${pdfBuffer.length} bytes, 1 A4 page).`);
    return pdfBuffer;
  } finally {
    await context.close();
    await unlink(configuration.temporaryPath).catch(() => undefined);
  }
}

let browser;
let server;
const failures = [];
const generated = [];

try {
  const localServer = await startStaticServer();
  server = localServer.server;
  browser = await chromium.launch({ headless: true });
  for (const configuration of cvConfigurations) {
    try {
      generated.push(await validateAndGenerate(configuration, browser, localServer.origin));
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (generated.length === 2 && generated[0].equals(generated[1])) failures.push("English and German PDF files are identical.");
  if (failures.length) throw new Error(failures.join("\n"));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) await new Promise((resolveClose) => server.close(resolveClose));
}
