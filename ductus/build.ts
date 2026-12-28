// Builds the bench where delineate's type is looked at and changed: every letter at every weight and size, its strokes
// with a grip on each part, and the fonts to take away. For whoever draws the letters, not for the site's readers, so
// the site leaves it out; what the site takes from here is the type itself (type.ts).
//
//   node ductus/build.ts [<out>]        (npm run ductus serves it)

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TSC } from "../tools/tsc.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));
export const DIST = join(HERE, "dist");

// Into `out`: index.html, and under ductus/ its modules, compiled from TypeScript a module to a file, and stylesheets.
export function build(out = DIST): void {
  const assets = join(out, "ductus");
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  for (const file of ["style.css", "tokens.css"]) cpSync(join(HERE, "src/playground", file), join(assets, "src/playground", file));
  writeFileSync(join(out, "index.html"), readFileSync(join(HERE, "index.html"), "utf8").replace(/(<script\b[^>]*\bsrc="[^"]+)\.ts"/g, '$1.js"'));
}

if (import.meta.main) build(process.argv[2]);
