// @ts-check

import { createReadStream, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

const generatedCvPath = fileURLToPath(new URL("./dist/cv.pdf", import.meta.url));
const cvDownloadName = "Fabian-Rossmann-CV.pdf";

/** @returns {import("vite").Plugin} */
function serveGeneratedCv() {
  return {
    name: "serve-generated-cv",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
        if (
          pathname !== "/cv.pdf" ||
          (request.method !== "GET" && request.method !== "HEAD")
        ) {
          next();
          return;
        }

        if (!existsSync(generatedCvPath)) {
          response.statusCode = 503;
          response.setHeader("content-type", "text/plain; charset=utf-8");
          response.end("The generated CV is unavailable. Restart npm run dev to rebuild it.");
          return;
        }

        const { size } = statSync(generatedCvPath);
        response.statusCode = 200;
        response.setHeader("cache-control", "no-store");
        response.setHeader("content-disposition", `attachment; filename="${cvDownloadName}"`);
        response.setHeader("content-length", String(size));
        response.setHeader("content-type", "application/pdf");

        if (request.method === "HEAD") {
          response.end();
          return;
        }
        createReadStream(generatedCvPath).pipe(response);
      });
    },
  };
}

export default defineConfig({
  site: "https://mojangplsfix.github.io",
  integrations: [
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith("/cv/"),
    }),
  ],
  vite: {
    plugins: [serveGeneratedCv()],
  },
});
