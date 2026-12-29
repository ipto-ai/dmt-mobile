import { build } from "esbuild";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
const files = [
  "index.html",
  "style.css",
  "manifest.webmanifest",
  "192.png",
  "512.png",
];
for (const file of files) await copyFile(`app/${file}`, `dist/${file}`);
await copyFile("mark.svg", "dist/mark.svg");
// Only for link previews, so it stays out of the offline cache.
await copyFile("app/preview.png", "dist/preview.png");
await build({
  entryPoints: ["app/main.js"],
  bundle: true,
  loader: { ".csv": "text" },
  minify: true,
  outfile: "dist/app.js",
  target: ["safari16", "chrome110"],
  legalComments: "inline",
});
const assets = [...files, "mark.svg", "app.js"];
const hash = createHash("sha256");
for (const file of assets) hash.update(await readFile(`dist/${file}`));
const worker = await readFile("app/sw.js", "utf8");
hash.update(worker);
await writeFile(
  "dist/sw.js",
  `const VERSION="${hash.digest("hex")}", ASSETS=${JSON.stringify(["./", ...assets])};\n${worker}`,
);
await writeFile(
  "dist/LICENSE.txt",
  (
    await Promise.all(
      [
        "LICENSE",
        "node_modules/@ipto-ai/dmt-profile/LICENSE",
        "node_modules/papaparse/LICENSE",
      ].map((p) => readFile(p, "utf8")),
    )
  ).join("\n\n"),
);
