// Only static assets from this allow-list are published and available offline.
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const demo = fileURLToPath(new URL(".", import.meta.url));
const output = join(demo, "public");
mkdirSync(join(output, "reports"), { recursive: true });
const files = [
  "index.html", "demo.css", "demo.js", "cells.webp", "piper-vi.mp3", "player.js",
  "_chiso.js", "pipeline.js", "giong_doc.js", "hoi_dap.js", "offline.js",
  "compare.js", "models.js", "records.js", "clinic.js", "records.css", "vault.js", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "lab-ui.js", "labs.js", "labs.css", "lab-vi.mp3", "export.js",
  "reports/index.html",
];
const rules = createHash("sha256").update(readFileSync(join(demo, "_chiso.js")))
  .update(readFileSync(join(demo, "pipeline.js"))).digest("hex").slice(0, 10);
const labs = createHash("sha256").update(rules)
  .update(readFileSync(join(demo,"labs.js"))).digest("hex").slice(0,10);
const template = readFileSync(join(demo, "sw-template.js"), "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) {
  const root = file === "reports/index.html" ? join(demo, "..") : demo;
  let data = readFileSync(join(root, file));
  if (file === "index.html") {
    data = Buffer.from(data.toString("utf8")
      .replace('data-rules="CBC-v3"', `data-rules="CBC-${rules}"`)
      .replace('data-labs="LAB-v4"', `data-labs="LAB-${labs}"`)
      .replace("../reports/index.html", "reports/index.html")
      .replace('data-build="source"', 'data-build="pwa"'));
  }
  writeFileSync(join(output, file), data);
  hash.update(file).update(data);
}
const version = hash.digest("hex").slice(0, 16);
writeFileSync(join(output, "sw.js"), template.replace("__BUILD__", JSON.stringify({version, files})));
console.log(`HealthInfo v4 · ${version} · ${files.length} assets`);
