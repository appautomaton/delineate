// A still of each poster at rest, taken from the built page and laid under its canvas: what a reader sees before a
// poster has been made, and all that a browser without WebGL2 or without scripts will see.
//
//   node sideshow/stills.ts        (into sideshow/dist, once built; needs Chrome)

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "../portraits/harness/browser.ts";
import { serve } from "../tools/serve.ts";
import { DIST } from "./build.ts";

const WIDE = 1000, TALL = 1250;

export async function paintStills(out: string): Promise<void> {
  const served = await serve(out), browser = await launch(), stills = join(out, "sideshow", "stills");
  mkdirSync(stills, { recursive: true });
  try {
    // A window in which a poster comes out at just that size (style.css, --high), asking for less motion, so all are at rest.
    const page = await browser.newPage({ viewport: { width: 2200, height: TALL + 48 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await page.goto(served.url, { waitUntil: "load" });
    await page.waitForFunction(`[...document.querySelectorAll(".poster canvas")].every((c) => c.width === ${WIDE} && c.height === ${TALL})`, null, { timeout: 60_000 });
    const drawn = (await page.evaluate(`[...document.querySelectorAll(".poster")].map((p) => [p.id, p.querySelector("canvas").toDataURL("image/webp", 0.84)])`)) as [string, string][];
    for (const [name, url] of drawn) writeFileSync(join(stills, `${name}.webp`), Buffer.from(url.split(",")[1], "base64"));
  } finally {
    await browser.close();
    await served.close();
  }
  const index = join(out, "index.html");
  let first = true;
  writeFileSync(index, readFileSync(index, "utf8").replace(/(<article class="poster" id="(\w+)"[^>]*>\s*)<canvas/g, (_, open: string, name: string) => {
    const when = first ? 'fetchpriority="high"' : 'loading="lazy"';
    first = false;
    return `${open}<img class="still" src="sideshow/stills/${name}.webp" alt="" width="${WIDE}" height="${TALL}" ${when} decoding="async" />\n        <canvas`;
  }));
}

if (import.meta.main) await paintStills(DIST);
