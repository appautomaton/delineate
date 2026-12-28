// Builds Cut into a folder laid out as a site's root: index.html at the root, and under cut/ the compiled modules, the
// styles, the twelve windows and the score. Its stills are drawn from the built page, by site/raster.ts.
//
//   node cut/build.ts [<out>]        (npm run cut:build; writes cut/dist)

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NAMES } from "./film/windows/made.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));
export const DIST = join(HERE, "dist");

function findTsc(startDir: string): string {
  let dir = startDir;
  for (let i = 0; i < 8; i++) {
    const candidate = join(dir, "node_modules", ".bin", "tsc");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return fileURLToPath(new URL("../node_modules/.bin/tsc", import.meta.url));
}

const TSC = findTsc(HERE);

export function build(out = DIST, { page = true } = {}): void {
  const assets = join(out, "cut"), windows = join(HERE, "film/windows");
  // A window that is missing would only be a soft one in the film, and nobody would be told.
  const large = readdirSync(join(windows, "large"));
  for (const name of NAMES) if (!large.includes(`${name.toLowerCase()}.avif`)) throw new Error(`${name} has no large picture: node cut/film/windows/bake.ts ${name}`);
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  for (const file of ["style.css", "bar.css", "film/windows/small.webp", "film/windows/large", "score/deep.m4a"]) cpSync(join(HERE, file), join(assets, file), { recursive: true });
  if (page) {
    const html = readFileSync(join(HERE, "index.html"), "utf8").replace(/(<(?:script|link)\b[^>]*\b(?:src|href)="[^"]+)\.ts"/g, '$1.js"');
    writeFileSync(join(out, "index.html"), html);
  }
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) rmSync(DIST, { recursive: true, force: true });
  build(out);
  if (!out) console.log("built cut/dist");
}
