// Builds Cut into a folder laid out as a site's root: index.html at the root, and under cut/ the compiled modules, the
// styles, the reels of cloth and the score. Its stills are drawn from the built page, by site/raster.ts.
//
//   node cut/build.ts [<out>]        (npm run cut:build; writes cut/dist)

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Head, head, needs } from "./film/reel.ts";
import { FRAMES } from "./film/score.ts";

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

/** Every frame of the film must find its cloth, or the film would stand and wait for it for ever. */
function whole(): void {
  const reels = new Map<string, Head>();
  for (let frame = 0; frame < FRAMES; frame++)
    for (const name of needs(frame)) {
      if (!reels.has(name)) reels.set(name, head(readFileSync(join(HERE, `reels/${name}.reel`))));
      const { first, count } = reels.get(name)!;
      if (name !== "veil" && (frame < first || frame >= first + count)) throw new Error(`frame ${frame} needs ${name}, which runs from ${first} to ${first + count - 1}: npm run cut:make`);
    }
}

export function build(out = DIST, { page = true } = {}): void {
  whole();
  const assets = join(out, "cut");
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  for (const file of ["style.css", "bar.css"]) cpSync(join(HERE, file), join(assets, file));
  cpSync(join(HERE, "reels"), join(assets, "reels"), { recursive: true });
  mkdirSync(join(assets, "score"));
  cpSync(join(HERE, "score/deep.m4a"), join(assets, "score/deep.m4a"));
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
