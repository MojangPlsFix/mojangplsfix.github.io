// @ts-check

import { createReadStream, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

const generatedCvs = new Map([
  ["/cv.pdf", {
    path: fileURLToPath(new URL("./dist/cv.pdf", import.meta.url)),
    downloadName: "Fabian-Rossmann-CV.pdf",
  }],
  ["/de/cv.pdf", {
    path: fileURLToPath(new URL("./dist/de/cv.pdf", import.meta.url)),
    downloadName: "Fabian-Rossmann-Lebenslauf.pdf",
  }],
]);

/** @returns {import("vite").Plugin} */
function serveGeneratedCv() {
  return {
    name: "serve-generated-cv",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
        const generatedCv = generatedCvs.get(pathname);
        if (!generatedCv || (request.method !== "GET" && request.method !== "HEAD")) {
          next();
          return;
        }

        if (!existsSync(generatedCv.path)) {
          response.statusCode = 503;
          response.setHeader("content-type", "text/plain; charset=utf-8");
          response.end("The generated CV is unavailable. Restart npm run dev to rebuild it.");
          return;
        }

        const { size } = statSync(generatedCv.path);
        response.statusCode = 200;
        response.setHeader("cache-control", "no-store");
        response.setHeader("content-disposition", `attachment; filename="${generatedCv.downloadName}"`);
        response.setHeader("content-length", String(size));
        response.setHeader("content-type", "application/pdf");
        response.setHeader("x-robots-tag", "noindex, nofollow");

        if (request.method === "HEAD") {
          response.end();
          return;
        }
        createReadStream(generatedCv.path).pipe(response);
      });
    },
  };
}

export default defineConfig({
  site: "https://fabianrossmann.com",
  i18n: {
    defaultLocale: "en",
    locales: ["en", "de"],
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !/^\/(?:de\/)?(?:cv|404|impressum)\/?$/.test(new URL(page).pathname),
    }),
  ],
  vite: {
    plugins: [serveGeneratedCv()],
  },
});
