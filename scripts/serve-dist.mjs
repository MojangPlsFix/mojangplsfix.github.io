import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const distDirectory = resolve(new URL("../dist", import.meta.url).pathname);
const args = process.argv.slice(2);
const argument = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const host = argument("--host", "127.0.0.1");
const port = Number(argument("--port", "4321"));

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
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

const server = createServer(async (request, response) => {
  try {
    const requestUrl = new URL(request.url ?? "/", `http://${host}`);
    const filePath = await findStaticFile(requestUrl.pathname);
    if (!filePath) {
      // Like GitHub Pages, answer every missing address with 404.html.
      const notFoundPath = await findStaticFile("/404.html");
      response.writeHead(404, { "content-type": notFoundPath ? "text/html; charset=utf-8" : "text/plain; charset=utf-8" });
      response.end(notFoundPath ? await readFile(notFoundPath) : "File not found.");
      return;
    }

    const body = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();
    const headers = {
      "cache-control": "no-store",
      "content-length": body.length,
      "content-type": contentTypes[extension] ?? "application/octet-stream",
    };
    if (extension === ".pdf") headers["x-robots-tag"] = "noindex, nofollow";
    response.writeHead(200, headers);
    response.end(body);
  } catch (error) {
    response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    response.end("The static server failed.");
    console.error(error);
  }
});

server.listen(port, host, () => {
  console.log(`Serving ${distDirectory} at http://${host}:${port}`);
});
