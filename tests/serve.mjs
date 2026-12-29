import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

export async function serve(root) {
  const mime = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webmanifest": "application/manifest+json",
    ".woff2": "font/woff2",
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const name = url.pathname.slice(1) || "index.html";
    if (
      req.method !== "GET" ||
      !/^[a-z0-9_./-]+$/i.test(name) ||
      name.includes("..")
    ) {
      res.writeHead(400).end();
      return;
    }
    try {
      const bytes = await readFile(join(root, name));
      res
        .writeHead(200, {
          "content-type": mime[extname(name)] ?? "application/octet-stream",
        })
        .end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}
