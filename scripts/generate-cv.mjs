import { createServer } from "node:http";
import { readFile, rename, stat, unlink } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright";

const projectRoot = resolve(new URL("..", import.meta.url).pathname);
const distDirectory = join(projectRoot, "dist");
const outputPath = join(distDirectory, "cv.pdf");
const temporaryPath = join(distDirectory, ".cv.pdf.tmp");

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

const requiredCvText = [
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
];

const maximumUnusedBottomSpaceMm = 18;

async function findStaticFile(pathname) {
  const decodedPath = decodeURIComponent(pathname);
  const relativePath = normalize(decodedPath).replace(/^[/\\]+/, "");
  const candidate = resolve(distDirectory, relativePath || "index.html");

  if (candidate !== distDirectory && !candidate.startsWith(`${distDirectory}${sep}`)) {
    return undefined;
  }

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

function validatePdf(pdfBuffer) {
  if (!pdfBuffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    throw new Error("Chromium did not create a valid PDF file.");
  }
  if (pdfBuffer.length < 10_000) {
    throw new Error("The generated PDF file is unexpectedly small.");
  }

  const pdfText = pdfBuffer.toString("latin1");
  const pageCount = [...pdfText.matchAll(/\/Type\s*\/Page(?!s)\b/g)].length;
  if (pageCount !== 1) {
    throw new Error(`The generated PDF has ${pageCount} pages instead of 1.`);
  }

  const mediaBoxes = [...pdfText.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)]
    .map((match) => ({ width: Number(match[1]), height: Number(match[2]) }));
  const invalidMediaBox = mediaBoxes.find(
    ({ width, height }) => Math.abs(width - 595.28) > 2 || Math.abs(height - 841.89) > 2,
  );
  if (mediaBoxes.length < 1 || invalidMediaBox) {
    throw new Error("The generated PDF does not contain one A4 page.");
  }

  if (/localhost|127\.0\.0\.1/i.test(pdfText)) {
    throw new Error("The generated PDF contains a local URL.");
  }
}

let browser;
let server;

try {
  await unlink(temporaryPath).catch(() => undefined);
  const localServer = await startStaticServer();
  server = localServer.server;

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    colorScheme: "light",
    locale: "en-GB",
    timezoneId: "UTC",
    reducedMotion: "reduce",
  });
  const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  const failedRequests = [];

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    failedRequests.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText ?? "failed"}`);
  });

  await page.emulateMedia({ media: "print", colorScheme: "light", reducedMotion: "reduce" });
  const response = await page.goto(`${localServer.origin}/cv/`, { waitUntil: "load" });
  if (!response?.ok()) {
    throw new Error(`The CV page returned HTTP ${response?.status() ?? "unknown"}.`);
  }

  await page.locator("[data-cv-ready]").waitFor({ state: "visible" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolveImage, rejectImage) => {
          image.addEventListener("load", () => resolveImage(undefined), { once: true });
          image.addEventListener("error", () => rejectImage(new Error(`Image failed: ${image.src}`)), {
            once: true,
          });
        });
      }),
    );
  });

  const validation = await page.evaluate(() => {
    const pages = [...document.querySelectorAll("[data-cv-page]")];
    const anchors = [...document.querySelectorAll("[data-cv-page] a[href]")];
    const contactIcons = [...document.querySelectorAll(".cv-contact-icon svg")];
    const toolbar = document.querySelector(".cv-toolbar");
    return {
      pageCount: pages.length,
      toolbarDisplay: toolbar ? getComputedStyle(toolbar).display : null,
      documentFontStatus: document.fonts.status,
      geistLoaded: document.fonts.check('7.7pt "Geist Variable"'),
      localLinks: anchors.map((anchor) => anchor.href).filter((href) => /localhost|127\.0\.0\.1/i.test(href)),
      contactIcons: contactIcons.map((icon) => {
        const box = icon.getBoundingClientRect();
        return { width: box.width, height: box.height, ariaHidden: icon.getAttribute("aria-hidden") };
      }),
      pages: pages.map((cvPage) => {
        const pageBox = cvPage.getBoundingClientRect();
        const contentElements = [...cvPage.querySelectorAll(".cv-header, .cv-section")];
        const contentBottom = Math.max(
          pageBox.top,
          ...contentElements.map((element) => element.getBoundingClientRect().bottom),
        );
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
      images: [...document.images].map((image) => ({
        className: image.className,
        complete: image.complete,
        naturalWidth: image.naturalWidth,
      })),
    };
  });

  if (pageErrors.length > 0) throw new Error(`The CV page reported an error: ${pageErrors.join(" | ")}`);
  if (failedRequests.length > 0) throw new Error(`A CV resource failed: ${failedRequests.join(" | ")}`);
  if (validation.pageCount !== 1) throw new Error(`The CV route has ${validation.pageCount} pages instead of 1.`);
  if (validation.toolbarDisplay !== "none") {
    throw new Error("The screen-only CV toolbar is visible in print media.");
  }
  if (validation.documentFontStatus !== "loaded" || !validation.geistLoaded) {
    throw new Error("The CV font did not load.");
  }
  if (validation.localLinks.length > 0) {
    throw new Error(`The CV contains local links: ${validation.localLinks.join(", ")}`);
  }
  if (
    validation.contactIcons.length !== 6 ||
    validation.contactIcons.some((icon) => icon.width <= 0 || icon.height <= 0 || icon.ariaHidden !== "true")
  ) {
    throw new Error("The CV contact icons did not load as six decorative icons.");
  }

  const [cvPage] = validation.pages;
  if (cvPage.scrollHeight > cvPage.clientHeight + 1 || cvPage.scrollWidth > cvPage.clientWidth + 1) {
    throw new Error("The CV page overflows its A4 container.");
  }
  if (cvPage.clippedElements.length > 0) {
    throw new Error(`The CV page clips: ${cvPage.clippedElements.join(", ")}.`);
  }
  const unusedBottomSpaceMm = cvPage.unusedBottomSpace * 25.4 / 96;
  if (unusedBottomSpaceMm > maximumUnusedBottomSpaceMm) {
    throw new Error(
      `The CV leaves ${unusedBottomSpaceMm.toFixed(1)}mm of unused bottom space; the limit is ${maximumUnusedBottomSpaceMm}mm.`,
    );
  }
  for (const requiredText of requiredCvText) {
    if (!cvPage.text.includes(requiredText)) {
      throw new Error(`The CV page does not contain required text: ${requiredText}`);
    }
  }
  if (/WIKU BRG Graz|Bucherlweg|Driving licen[cs]e|School activities/i.test(cvPage.text)) {
    throw new Error("The CV page contains removed education or personal data.");
  }
  if (cvPage.text.includes("Selected Work")) {
    throw new Error("The CV page contains the removed Selected Work section.");
  }
  if (
    validation.images.length !== 1 ||
    validation.images[0].className !== "cv-portrait" ||
    !validation.images[0].complete ||
    validation.images[0].naturalWidth === 0
  ) {
    throw new Error("The CV portrait did not load.");
  }

  await page.pdf({
    path: temporaryPath,
    format: "A4",
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
    tagged: true,
    outline: true,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
  });

  const pdfBuffer = await readFile(temporaryPath);
  validatePdf(pdfBuffer);
  await rename(temporaryPath, outputPath);
  console.log(`Generated ${outputPath} (${pdfBuffer.length} bytes, 1 A4 page).`);
} catch (error) {
  await unlink(temporaryPath).catch(() => undefined);
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) await new Promise((resolveClose) => server.close(resolveClose));
}
