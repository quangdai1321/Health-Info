// Publish only the UI and the aggregate report. Never copy local keys or review packets.
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const demo = fileURLToPath(new URL(".", import.meta.url));
const output = join(demo, "public");
mkdirSync(join(output, "reports"), { recursive: true });
for (const file of [
  "index.html", "demo.css", "demo.js", "cells.webp", "piper-vi.mp3", "player.js",
  "_chiso.js", "pipeline.js", "giong_doc.js", "hoi_dap.js",
]) {
  copyFileSync(join(demo, file), join(output, file));
}
copyFileSync(join(demo, "..", "reports", "index.html"), join(output, "reports", "index.html"));
