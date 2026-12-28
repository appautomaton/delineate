// delineate's type: the serif and the sans compiled from their drawings into the two fonts every page is set in, with
// the stylesheet that names them, at type/ under a site's root. A page takes them with
//
//   <link rel="stylesheet" href="../type/type.css">
//
// which finds the one copy from a work's folder on the site, and from the root where a work is served alone.
//
//   node ductus/type.ts [<out>]

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FACES, SETS } from "./faces/index.ts";
import { compile } from "./src/compile/compile.ts";
import { woff2 } from "./woff2.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));
const MADE = join(HERE, "dist/type");

const saved = (file: string) => (existsSync(file) ? statSync(file).mtimeMs : 0);

// The folder the type is kept in, compiled again only when a drawing or the compiler has changed. A dev server can
// serve it from here, under /type.
export function type(): string {
  const parts = ["src", "faces"].flatMap((dir) => readdirSync(join(HERE, dir), { recursive: true, encoding: "utf8" }).map((file) => join(HERE, dir, file)));
  const changed = Math.max(...[...parts, join(HERE, "type.ts"), join(HERE, "type.css"), join(HERE, "woff2.ts")].map(saved));
  if (saved(join(MADE, "type.css")) <= changed) {
    mkdirSync(MADE, { recursive: true });
    for (const key of SETS[0]) writeFileSync(join(MADE, `${key}.woff2`), woff2(compile(FACES[key], FACES[key].design, FACES[key].targets.web).bytes));
    // Last, so that a folder with a stylesheet is always whole.
    copyFileSync(join(HERE, "type.css"), join(MADE, "type.css"));
  }
  return MADE;
}

// Puts the type at out/type/. What is there and still good is left alone, so a work built again on every save writes
// no font to the disk.
export function writeType(out: string): void {
  const from = type(), to = join(out, "type");
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) if (saved(join(to, file)) < saved(join(from, file))) copyFileSync(join(from, file), join(to, file));
}

if (import.meta.main) {
  const out = process.argv[2];
  if (out) writeType(out);
  console.log(`delineate's type: ${type()}`);
}
