import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = process.cwd(),
  port = Number(process.env.PORT || 5520);
export const server = http
  .createServer((q, r) => {
    let p;
    try {
      p = path.resolve(
        root,
        "." + decodeURIComponent(new URL(q.url, "http://localhost").pathname),
      );
    } catch {
      r.writeHead(400);
      r.end();
      return;
    }
    if (p !== root && !p.startsWith(root + path.sep)) {
      r.writeHead(403);
      r.end();
      return;
    }
    if (p === root) p = path.join(root, "index.html");
    fs.readFile(p, (e, b) => {
      if (e) {
        r.writeHead(404);
        r.end("Not found");
        return;
      }
      r.setHeader(
        "Content-Type",
        {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript",
          ".css": "text/css",
          ".json": "application/json",
          ".svg": "image/svg+xml",
          ".woff2": "font/woff2",
        }[path.extname(p)] || "application/octet-stream",
      );
      r.end(b);
    });
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`ClearShift: http://127.0.0.1:${port}`),
  );
