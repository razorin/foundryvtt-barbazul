import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const STAGE = path.join(DIST, "stage");
const ZIP_PATH = path.join(DIST, "barbazul.zip");

const INCLUDE_FILES = ["system.json", "README.md", "LICENSE"];
const INCLUDE_DIRS = ["assets", "lang", "module", "packs", "styles", "templates"];
const EXCLUDE_NAMES = new Set(["LOCK", "LOG", "LOG.old", ".DS_Store", "Thumbs.db", "desktop.ini"]);

async function copyFiltered(src, dest) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    for (const entry of await fs.readdir(src)) {
      if (EXCLUDE_NAMES.has(entry)) continue;
      await copyFiltered(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    await fs.copyFile(src, dest);
  }
}

await fs.rm(DIST, { recursive: true, force: true });
await fs.mkdir(STAGE, { recursive: true });

for (const file of INCLUDE_FILES) {
  await fs.copyFile(path.join(ROOT, file), path.join(STAGE, file));
}
for (const dir of INCLUDE_DIRS) {
  await copyFiltered(path.join(ROOT, dir), path.join(STAGE, dir));
}

await fs.copyFile(path.join(ROOT, "system.json"), path.join(DIST, "system.json"));

const pyScript = `
import os, zipfile, sys
stage, zip_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, _, files in os.walk(stage):
        for f in sorted(files):
            full = os.path.join(root, f)
            rel = os.path.relpath(full, stage).replace(os.sep, "/")
            zf.write(full, rel)
print("ZIP creado:", zip_path)
`;

execFileSync("python", ["-c", pyScript, STAGE, ZIP_PATH], { stdio: "inherit" });
await fs.rm(STAGE, { recursive: true, force: true });
