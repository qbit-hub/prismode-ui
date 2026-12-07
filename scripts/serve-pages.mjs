import { createServer } from "node:http";
import { stat, readFile } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const base = "/";
const root = fileURLToPath(new URL("../apps/docs/build/", import.meta.url));
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
};

export async function startPages(port = 4180, fixtures) {
  await stat(resolve(root, "index.html"));
  const server = createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(
        new URL(request.url, "http://127.0.0.1").pathname,
      );
      if (base !== "/" && path === base.slice(0, -1)) {
        response.writeHead(308, { location: base }).end();
        return;
      }
      if (!path.startsWith(base)) {
        response.writeHead(404).end();
        return;
      }
      const local = path.slice(base === "/" ? 1 : base.length);
      const fixture = fixtures?.get(local);
      if (fixture) {
        response.writeHead(200, { "content-type": mime[".js"] });
        response.end(request.method === "HEAD" ? undefined : fixture);
        return;
      }
      const file = resolve(
        root,
        local.endsWith("/") || !local ? `${local}index.html` : local,
      );
      const inside = relative(root, file);
      if (!inside || inside.startsWith("..") || isAbsolute(inside)) {
        response.writeHead(404).end();
        return;
      }
      if ((await stat(file)).isDirectory()) {
        response
          .writeHead(308, {
            location: `${path}/${new URL(request.url, "http://127.0.0.1").search}`,
          })
          .end();
        return;
      }
      const content = await readFile(file);
      response.writeHead(200, {
        "content-type": mime[extname(file)] ?? "application/octet-stream",
      });
      response.end(request.method === "HEAD" ? undefined : content);
    } catch {
      try {
        const content = await readFile(resolve(root, "404.html"));
        response.writeHead(404, { "content-type": mime[".html"] });
        response.end(request.method === "HEAD" ? undefined : content);
      } catch {
        response.writeHead(404).end();
      }
    }
  });
  await new Promise((ready, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", ready);
  });
  return server;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PRISMODE_PAGES_PORT ?? 4180);
  await startPages(port);
  console.log(`Prismode Pages preview http://127.0.0.1:${port}${base}`);
}
