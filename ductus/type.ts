// delineate's type: the serif and the sans compiled from their drawings into the two fonts every page is set in, with
// the stylesheet that names them, at type/ under a site's root. A page takes them with
//
//   <link rel="stylesheet" href="../type/type.css">
//
// which finds the one copy from a work's folder on the site, and from the root where a work is served alone.
//
// For every other page, and for any other site, each family has a stylesheet that does nothing but name its fonts:
// type/appautomaton.css the pair, type/delineate.css and type/renocrypt.css a roman and an italic each. A page that does not ask
// for one fetches nothing of it.
//
//   node ductus/type.ts [<out>]

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FACES, SETS } from "./faces/index.ts";
import { compile } from "./src/compile/compile.ts";
import { woff2 } from "./woff2.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));

const saved = (file: string) => (existsSync(file) ? statSync(file).mtimeMs : 0);

// A folder of fonts and the stylesheets that name them, compiled again only when a drawing or the compiler has changed.
function kept(name: string, keys: readonly string[], sheets: Record<string, () => string>): string {
  const made = join(HERE, "dist", name), [last] = Object.keys(sheets).slice(-1);
  const parts = ["src", "faces"].flatMap((dir) => readdirSync(join(HERE, dir), { recursive: true, encoding: "utf8" }).map((file) => join(HERE, dir, file)));
  const changed = Math.max(...[...parts, join(HERE, "type.ts"), join(HERE, "type.css"), join(HERE, "woff2.ts")].map(saved));
  if (saved(join(made, last)) <= changed) {
    mkdirSync(made, { recursive: true });
    for (const key of keys) writeFileSync(join(made, `${key}.woff2`), woff2(compile(FACES[key], FACES[key].design, FACES[key].targets.web).bytes));
    // Last, so that a folder with its stylesheets is always whole.
    for (const [file, text] of Object.entries(sheets)) writeFileSync(join(made, file), text());
  }
  return made;
}

// The folder the type is kept in. A dev server can serve it from here, under /type.
export const type = (): string => kept("type", SETS[0], { "appautomaton.css": () => sheet(SETS[0]), "type.css": () => readFileSync(join(HERE, "type.css"), "utf8") });

/** The families beyond the pair, each a roman and its italic, by the name of its stylesheet. */
export const FAMILIES: Record<string, readonly string[]> = Object.fromEntries(SETS.slice(1).map((set) => [set[0], set]));

const sheet = (keys: readonly string[]) =>
  keys.map((key) => {
    const { axes, slant, targets } = FACES[key], { min, max } = axes.find((a) => a.tag === "wght")!;
    return `@font-face { font-family: "${targets.web.family}"; src: url("${key}.woff2") format("woff2"); font-weight: ${min} ${max}; font-style: ${slant ? "italic" : "normal"}; font-display: swap; }\n`;
  }).join("");
const families = () => kept("families", Object.values(FAMILIES).flat(), Object.fromEntries(Object.entries(FAMILIES).map(([name, keys]) => [`${name}.css`, () => sheet(keys)])));

// Copies a folder of type to out/type/. What is there and still good is left alone, so a work built again on every save
// writes no font to the disk.
function put(from: string, out: string): void {
  const to = join(out, "type");
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) if (saved(join(to, file)) < saved(join(from, file))) copyFileSync(join(from, file), join(to, file));
}
export const writeType = (out: string): void => put(type(), out);
export const writeFamilies = (out: string): void => put(families(), out);

if (import.meta.main) {
  const out = process.argv[2];
  if (out) [writeType, writeFamilies].forEach((write) => write(out));
  console.log(`delineate's type: ${type()}\nand its families: ${families()}`);
}
