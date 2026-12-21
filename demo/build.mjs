// Only static assets from this allow-list are published and available offline.
import { zipSync } from "fflate";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const demo = fileURLToPath(new URL(".", import.meta.url));
const output = join(demo, "public");
mkdirSync(join(output, "reports"), { recursive: true });
mkdirSync(join(output, "mini"), {recursive:true});
mkdirSync(join(output, "me"), {recursive:true});
// A first visit to /me/ may still be controlled by the old clinic worker.
// Give incompatible shared scripts their own URLs in the personal app.
const personalScripts = new Map([["me/vault.js","vault.js"],["me/offline.js","offline.js"]]);
const files = [
  ...personalScripts.keys(),
  "mini/transfer.js", "ui.js", "history.js", "me/index.html", "me/manifest.webmanifest", "me/personal.js", "me/personal.css",
  "index.html", "demo.css", "demo.js", "reading.css", "reading.js", "reading-vi.mp3", "cells.webp", "piper-vi.mp3", "player.js",
  "_chiso.js", "pipeline.js", "giong_doc.js", "hoi_dap.js", "offline.js",
  "compare.js", "models.js", "records.js", "clinic.js", "records.css", "vault.js", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "privacy.js", "privacy.css", "lab-ui.js", "labs.js", "labs.css", "lab-vi.mp3", "export.js",
  "reports/index.html",
];
// Optional, same-origin OCR. Never copy node_modules wholesale or add large
// language files to the mandatory offline cache.
const assets = {
  "tesseract.min.js":"tesseract.js/dist/tesseract.min.js",
  "worker.min.js":"tesseract.js/dist/worker.min.js",
  "core.wasm.js":"tesseract.js-core/tesseract-core-lstm.wasm.js",
  "eng.traineddata.gz":"@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "vie.traineddata.gz":"@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz",
  "tesseract.min.js.LICENSE.txt":"tesseract.js/dist/tesseract.min.js.LICENSE.txt",
  "worker.min.js.LICENSE.txt":"tesseract.js/dist/worker.min.js.LICENSE.txt",
  "license.txt":"tesseract.js-core/LICENSE"
};
mkdirSync(join(output,"ocr"),{recursive:true});
for (const [file,source] of Object.entries(assets)) {
  writeFileSync(join(output,"ocr",file),readFileSync(join(demo,"node_modules",source)));
}
const rules = createHash("sha256").update(readFileSync(join(demo, "_chiso.js")))
  .update(readFileSync(join(demo, "pipeline.js"))).digest("hex").slice(0, 10);
const labs = createHash("sha256").update(rules)
  .update(readFileSync(join(demo,"labs.js"))).digest("hex").slice(0,10);
const template = readFileSync(join(demo, "sw-template.js"), "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) {
  const root = file === "reports/index.html" ? join(demo, "..") : demo;
  let data = readFileSync(join(root, personalScripts.get(file) || file));
  if (file === "me/index.html") {
    for (const [alias,source] of personalScripts) {
      data = Buffer.from(data.toString("utf8").replace(`src="../${source}"`, `src="../${alias}"`));
    }
  }
  if (file === "index.html" || file === "me/index.html") {
    data = Buffer.from(data.toString("utf8")
      .replace('data-rules="CBC-v3"', `data-rules="CBC-${rules}"`)
      .replace('data-labs="LAB-v4"', `data-labs="LAB-${labs}"`)
      .replace("../reports/index.html", "reports/index.html")
      .replace('data-build="source"', 'data-build="pwa"'));
  }
  writeFileSync(join(output, file), data);
  hash.update(file).update(data);
}
// Build the standalone station from trusted project files only. No runtime
// database, local configuration or external dependency tree enters the archive.
const mini = join(demo,"mini");
const engine = ["_chiso.js","pipeline.js","labs.js","clinic.js"].map(name =>
  readFileSync(join(demo,name),"utf8")).join("\n") + "\nmodule.exports = {Clinic,Lab};\n";
writeFileSync(join(mini,"engine.cjs"),engine);
const entries = {"QUYEN-RIENG-TU.md":readFileSync(join(demo,"PRIVACY.md"))};
for (const file of ["README.md","index.html","app.js","app.css","transfer.js","start.mjs","store.mjs","engine.cjs"]) {
  entries[file] = readFileSync(join(mini,file));
}
const station = zipSync(entries,{level:9,mtime:new Date(2026,0,1)});
writeFileSync(join(output,"HealthInfo-Mini.zip"),station);
hash.update(station);
const version = hash.digest("hex").slice(0, 16);
writeFileSync(join(output, "sw.js"), template.replace("__BUILD__", JSON.stringify({version, files})));
console.log(`HealthInfo v4.6 · ${version} · ${files.length} assets`);
