// What the page shows as images, painted in Chrome when the site is built. The planes of the portrait are thousands of
// paths that never move on the page: as SVG each costs the reader up to half a second to paint, as an image nothing.
// And the bouquet, the Cabinet and Cut are drawn live, so stills of them are kept for a browser without WebGL2; Cut's is also
// what its place on the page shows until it is played.

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "playwright-core";
import { launch } from "../portraits/harness/browser.ts";
import { serve } from "../tools/serve.ts";
import type { Plane } from "./portrait.ts";

// The portrait's planes, across: twice the largest the page shows them.
const ACROSS = 1254;

// Draws an image, given by its address, at a size and as WebP.
async function webp(page: Page, src: string, width: number, height: number, quality: number): Promise<Buffer> {
  const url = await page.evaluate(
    `(async () => {
      const image = new Image();
      image.src = ${JSON.stringify(src)};
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: ${width}, height: ${height} });
      canvas.getContext("2d").drawImage(image, 0, 0, ${width}, ${height});
      return canvas.toDataURL("image/webp", ${quality});
    })()`,
  );
  return Buffer.from((url as string).split(",")[1], "base64");
}

/** Each plane into assets/portrait/, by its name. */
export async function paintPlanes(planes: Plane[], dist: URL): Promise<void> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    for (const { name, svg } of planes) {
      const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
      writeFileSync(new URL(`assets/portrait/${name}.webp`, dist), await webp(page, src, ACROSS, ACROSS, 0.92));
    }
  } finally {
    await browser.close();
  }
}

/** The bouquet as the built page draws it, by day and by night, into assets/bouquet/. */
export async function paintBouquet(dist: URL): Promise<void> {
  mkdirSync(new URL("assets/bouquet/", dist), { recursive: true });
  const served = await serve(fileURLToPath(dist));
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await page.goto(served.url, { waitUntil: "load" });
    await page.waitForSelector(".bouquet.is-drawn", { state: "attached" });
    // Only the bouquet, on nothing; the page fades its edges itself.
    await page.addStyleTag({
      content: `html, body { background: none !important; } body > :not(main), .opening-text, #work { visibility: hidden !important; }
        .bouquet { -webkit-mask: none !important; mask: none !important; } .hp { transition: none !important; }`,
    });
    for (const light of ["day", "night"]) {
      await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(light)}`);
      await page.waitForTimeout(300);
      const bouquet = page.locator(".bouquet");
      const { width, height } = (await bouquet.boundingBox())!;
      const shot = await bouquet.screenshot({ omitBackground: true });
      const src = `data:image/png;base64,${shot.toString("base64")}`;
      writeFileSync(new URL(`assets/bouquet/${light}.webp`, dist), await webp(page, src, Math.round(width * 1.25), Math.round(height * 1.25), 0.82));
    }
  } finally {
    await browser.close();
    await served.close();
  }
}

/** Cut's still, she, into cut/cut/still/: drawn anew at each width, since its lines are fitted to the picture's size and a
    picture of them made smaller would shimmer. */
export async function paintCut(dist: URL): Promise<void> {
  const out = new URL("cut/cut/still/", dist);
  mkdirSync(out, { recursive: true });
  const served = await serve(fileURLToPath(dist));
  const browser = await launch();
  try {
    for (const width of [720, 1080, 1440, 2160]) {
      const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } });
      await page.goto(`${served.url}cut/?frame=346&bare`);
      await page.waitForFunction("window.__cut?.state.drawn === 346");
      const still = (await page.evaluate("window.__cut.still(0.88)")) as string;
      writeFileSync(new URL(`veil-${width}.webp`, out), Buffer.from(still.split(",")[1], "base64"));
      await page.close();
    }
  } finally {
    await browser.close();
    await served.close();
  }
}

/** Each opening of the Cabinet as its own page paints it, by day and by night, into cabinet/cabinet/still/. */
export async function paintCabinet(dist: URL): Promise<void> {
  const out = new URL("cabinet/cabinet/still/", dist);
  mkdirSync(out, { recursive: true });
  const served = await serve(fileURLToPath(dist));
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
    for (const light of ["day", "night"]) {
      await page.goto(`${served.url}cabinet/?light=${light}`, { waitUntil: "load" });
      await page.waitForSelector("html.is-ready", { state: "attached" });
      const stills = (await page.evaluate(`[...window.__cabinet.openings.values()].map((o) => [o.spec.slug, o.canvas.toDataURL("image/webp", 0.84)])`)) as Array<[string, string]>;
      for (const [slug, url] of stills) writeFileSync(new URL(`${slug}-${light}.webp`, out), Buffer.from(url.split(",")[1], "base64"));
    }
  } finally {
    await browser.close();
    await served.close();
  }
}
