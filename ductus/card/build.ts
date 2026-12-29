// Builds the type card into a folder laid out as a site's root: its modules under ductus/, compiled from TypeScript a module
// to a file, with its letters, taken from the drawings (bake.ts), and its stylesheet. A host page needs ductus/card.js and
// ductus/card.css, as delineate's does. The card has no page on the site; built alone it comes with a bare one, to look at.
//
//   node ductus/card/build.ts [<out>]        (writes ductus/dist/card; node tools/serve.ts ductus/dist/card serves it)

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TSC } from "../../tools/tsc.ts";
import { bake } from "./bake.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));

/** Into `out`: out/ductus/ always; out/index.html, the card on a sheet of paper, `?night` for the night's, unless `page` is false. */
export function build(out: string, { page = true } = {}): void {
  const assets = join(out, "ductus");
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  execFileSync(TSC, ["-p", HERE, "--noEmit", "false", "--outDir", assets], { stdio: "inherit" });
  writeFileSync(join(assets, "letters.js"), bake());
  cpSync(join(HERE, "card.css"), join(assets, "card.css"));
  if (page) writeFileSync(join(out, "index.html"), PAGE);
}

const PAGE = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ductus, the card</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="ductus/card.css">
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #F8F7F2; }
  [data-theme="night"] body { background: #111A24; }
  #art { width: min(90vw, 56rem); aspect-ratio: 16 / 9; }
  @media (max-width: 40rem) { #art { aspect-ratio: 7 / 5; } }
</style>
<div id="art"><div id="card" role="button" tabindex="0" aria-label="Turn the card over"></div></div>
<script type="module">
  import { mountCard } from "./ductus/card.js";
  if (location.search.includes("night")) document.documentElement.dataset.theme = "night";
  window.card = mountCard(document.querySelector("#card"));
</script>
</html>
`;

if (import.meta.main) build(process.argv[2] ?? join(HERE, "../dist/card"));
