// Builds Cabinet into a folder laid out as a site's root: index.html and cabinet/*.js + style.css + card.css.
//
//   node cabinet/build.ts [<out>]

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeType } from "../ductus/type.ts";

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

export function build(out = DIST): void {
  const assets = join(out, "cabinet");
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  cpSync(join(HERE, "style.css"), join(assets, "style.css"));
  cpSync(join(HERE, "card.css"), join(assets, "card.css"));
  const html = readFileSync(join(HERE, "index.html"), "utf8").replace(
    /(<(?:script|link)\b[^>]*\b(?:src|href)="[^"]+)\.ts"/g,
    '$1.js"',
  );
  writeFileSync(join(out, "index.html"), html);
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) rmSync(DIST, { recursive: true, force: true });
  build(out);
  writeType(out ?? DIST);
  if (!out) console.log("built cabinet/dist");
}
