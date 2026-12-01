import { cp, mkdir, rm, stat } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
const files = ["dist/index.html", "dist/src/main.js", "dist/src/views.js", "dist/src/style.css"];
for (const file of files) {
  const info = await stat(file);
  if (!info.isFile() || info.size === 0) throw new Error(`Build output is missing or empty: ${file}`);
}
console.log(`Static build ready in dist/ (${files.length} required entry files checked).`);
