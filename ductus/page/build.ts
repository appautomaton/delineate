// Builds the type page into a folder laid out as a site's root: ductus/index.html, its modules under ductus/page/, and the
// fonts it shows under type/. What it says of the letters is read from the drawings (bake.ts).
//
//   node ductus/page/build.ts [<out>]        (writes ductus/dist/page; node tools/serve.ts ductus/dist/page serves it, at /ductus/)

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fill } from "../../footers/lib/template.ts";
import { TSC } from "../../tools/tsc.ts";
import { FACES } from "../faces/index.ts";
import { writeFamilies, writeType } from "../type.ts";
import { characters, drawn, facts, measure, whites, written } from "./bake.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));
const count = (n: number) => n.toLocaleString("en-US");
const text = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const PASSAGE = "A letter is a line with somewhere to go. It leaves the stem thin, gathers weight as it turns, and stops where one clean cut tells it to. Set enough of them side by side and they stop being lines. They become a tone of grey, and then a voice.";

/** The whites of `n` and `H` in the sans and the serif, with the share the one is of the other. */
function exhibit(): string {
  const { sans, serif } = { sans: 0, serif: 100 };
  const pairs = [["n", sans, "Sans, small letters"], ["H", sans, "Sans, capitals"], ["n", serif, "Serif, small letters"], ["H", serif, "Serif, capitals"]].map(([char, SERF, name]) => {
    const at = { wght: 400, SERF: SERF as number }, { inside, between } = measure("delineate", char as string, at);
    const { wide, svg } = whites("delineate", char as string, at);
    return { wide, html: `<div>${svg}<b>${Math.round((between / inside) * 100)}%</b><span>${name}</span></div>` };
  });
  // How wide they are side by side, and two and two, so that the page can show them all at one scale.
  const all = pairs.reduce((sum, { wide }) => sum + wide, 0), two = Math.max(pairs[0].wide, pairs[2].wide) + Math.max(pairs[1].wide, pairs[3].wide);
  return `<div class="pairs" style="--all: ${all}; --two: ${two}">${pairs.map(({ html }) => html).join("")}</div>`;
}

function stems(): string {
  return FACES.delineate.axes[0].stops.map(({ name, value }) => {
    const [sans, serif] = [0, 100].map((SERF) => measure("delineate", "n", { wght: value, SERF }));
    return `<tr><th scope="row">${name}</th>${[sans.stem, serif.stem, sans.between, serif.between].map((n) => `<td>${n}</td>`).join("")}</tr>`;
  }).join("");
}

/** Into `out`: out/ductus/index.html, out/ductus/page/ and out/type/. */
export function build(out: string): void {
  const assets = join(out, "ductus/page");
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  cpSync(join(HERE, "page.css"), join(assets, "page.css"));
  writeType(out);
  writeFamilies(out);
  writeFileSync(join(assets, "letters.js"), `// Written by ductus/page/build.ts from the drawings. Not to be changed by hand.
export const WRITTEN = ${JSON.stringify(written("delineate", "Q&Rfge", { wght: 620, SERF: 100 }))};
export const DRAWN = ${JSON.stringify(drawn("delineate", "agReQ&5"))};
`);

  const all = facts([join(out, "type")]), { renocrypt: roman, "renocrypt-italic": italic } = all;
  writeFileSync(join(out, "ductus/index.html"), fill(readFileSync(join(HERE, "index.html"), "utf8"), {
    WHITES: exhibit(),
    STEMS: stems(),
    PASSAGE,
    PAIRS: count(all.serif.pairs),
    CASE: characters("renocrypt").map((c) => `<span>${text(c)}</span>`).join(""),
    FIGURES: ([["Glyphs", roman.glyphs], ["Kerning pairs", roman.pairs], ["Bytes, roman", roman.bytes], ["Bytes, italic", italic.bytes]] as const).map(([name, n]) => `<div><dt>${name}</dt><dd>${count(n)}</dd></div>`).join(""),
    FILES: ["delineate", "delineate-italic", "renocrypt", "renocrypt-italic", "serif", "sans"].map((key) => all[key]).map((f) => `<tr><th scope="row">${f.family}${f.family.startsWith("App") ? "" : ` ${f.style}`}</th><td>${f.varies}</td><td>${count(f.glyphs)}</td><td>${count(f.pairs)}</td><td>${Math.round(f.bytes / 1000)} KB</td></tr>`).join(""),
  }, "ductus/page/index.html"));
}

if (import.meta.main) build(process.argv[2] ?? join(HERE, "../dist/page"));
