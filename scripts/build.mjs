import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { format } from "prettier";
import "./data.mjs";
import "./pages.mjs";
const cli = "node_modules/tailwindcss/lib/cli.js";
const r = spawnSync(
  process.execPath,
  [cli, "-i", "css/input.css", "-o", "css/tailwind.css", "--minify"],
  { stdio: "inherit" },
);
if (r.status !== 0) process.exit(r.status || 1);
fs.mkdirSync("dist", { recursive: true });
for (const f of fs.readdirSync(".").filter((f) => f.endsWith(".html"))) {
  fs.writeFileSync(
    f,
    (await format(fs.readFileSync(f, "utf8"), { parser: "html" })).replace(
      /<(meta|link|img|input|br|hr|area|base|col|embed|param|source|track|wbr)\b([^>]*?)\s\/>/g,
      "<$1$2>",
    ),
  );
}
for (const f of fs.readdirSync(".").filter((f) => f.endsWith(".html")))
  fs.copyFileSync(f, path.join("dist", f));
for (const d of ["assets", "css", "js", "data"])
  fs.cpSync(d, path.join("dist", d), { recursive: true });
console.log("Built 9 pages into dist.");
