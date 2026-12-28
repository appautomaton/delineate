// Builds Sideshow into a site's root: its page as index.html, and under sideshow/ its modules, stylesheets and faces.
// Every picture is drawn in the browser. The stills the page rests on until then, and keeps where it cannot draw, are
// taken from the built page itself, in Chrome, by stills.ts; the site's build asks for them, and this one does not.
//
//   node sideshow/build.ts [<out>]        (npm run sideshow:build; writes sideshow/dist)

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL("./", import.meta.url));
export const DIST = join(HERE, "dist");
const TSC = fileURLToPath(new URL("../node_modules/.bin/tsc", import.meta.url));

export function build(out = DIST): void {
  const assets = join(out, "sideshow");
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  for (const file of ["fonts.css", "style.css"]) cpSync(join(HERE, file), join(assets, file));
  cpSync(join(HERE, "fonts"), join(assets, "fonts"), { recursive: true });
  const html = readFileSync(join(HERE, "index.html"), "utf8").replace(/(<script\b[^>]*\bsrc="[^"]+)\.ts"/g, '$1.js"');
  writeFileSync(join(out, "index.html"), html);
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) rmSync(DIST, { recursive: true, force: true });
  build(out);
  if (!out) console.log("built sideshow/dist");
}
