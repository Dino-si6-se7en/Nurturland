
import { cp, mkdir, rm, stat } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

const files = [
  "index.html",
  "main.js",
  "views.js",
  "style.css",
  "data.js",
  "helpers.js",
  "learning.js",
  "session-ui.js",
  "store.js"
];

for (const file of files) {
  await cp(file, `dist/${file}`);
}

for (const file of files) {
  const info = await stat(`dist/${file}`);

  if (!info.isFile() || info.size === 0) {
    throw new Error(`Build output is missing or empty: ${file}`);
  }
}

console.log("Static build ready in dist/");
