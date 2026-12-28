// Frames of the film side by side on one sheet, for judging it: drawn by the film's own code in headless Chrome, at the
// size asked for, one pixel to one.
//
//   node cut/make/stills.ts <out.webp> <frames> [--width 640] [--across 4] [--crop left,top,width,height] [--zoom 1] [--clay]
//
// `frames` is a list of frames and stretches of them: 0,40,160-170,310-338/4 (every fourth). `--crop` keeps that piece of
// each. `--clay` shows the light on the cloth without the lines: judge the form there first, then the drawing.

import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { launch, photograph } from "../../portraits/harness/browser.ts";
import type { Stock } from "../film/reel.ts";

const CUT = fileURLToPath(new URL("../", import.meta.url));

export type Sheet = { frames: number[]; width: number; across: number; crop?: number[]; zoom: number; clay: boolean };

export async function stills(out: string, { frames, width, across, crop, zoom, clay }: Sheet): Promise<void> {
  const height = Math.round((width * 9) / 16);
  const [x, y, w, h] = crop ?? [0, 0, width, height];
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: w * zoom * across, height: h * zoom * Math.ceil(frames.length / across) } });
    page.on("pageerror", (e) => console.error(e.message));
    await page.route("http://cut.local/**", (route) => {
      const at = new URL(route.request().url()).pathname.slice(1);
      if (!at) return route.fulfill({ contentType: "text/html", body: '<body style="margin:0;background:#000">' });
      if (at.endsWith(".reel")) return route.fulfill({ body: readFileSync(join(CUT, at)) });
      return route.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(readFileSync(join(CUT, at), "utf8")) });
    });
    await page.goto("http://cut.local/");
    await page.evaluate(
      async ({ frames, width, height, across, x, y, w, h, zoom, clay }) => {
        const from = (name: string) => import(`http://cut.local/film/${name}.ts`);
        const { Burin } = (await from("burin")) as typeof import("../film/burin.ts");
        const { picture } = (await from("film")) as typeof import("../film/film.ts");
        const { needs, unpack } = (await from("reel")) as typeof import("../film/reel.ts");
        const stock: Partial<Stock> = {};
        for (const name of new Set(frames.flatMap(needs)))
          for (const part of unpack(new Uint8Array(await (await fetch(`/reels/${name}.reel`)).arrayBuffer()))) (stock[name] ??= { first: part.from, frames: [] }).frames.push(...part.frames);
        const burin = new Burin(Object.assign(document.createElement("canvas"), { width, height }));
        const sheet = Object.assign(document.createElement("canvas"), { width: w * zoom * across, height: h * zoom * Math.ceil(frames.length / across) });
        sheet.style.display = "block";
        const pen = sheet.getContext("2d")!;
        pen.imageSmoothingEnabled = false;
        frames.forEach((frame, n) => {
          burin.draw({ ...picture(frame, stock), clay });
          pen.drawImage(burin.canvas, x, y, w, h, (n % across) * w * zoom, Math.floor(n / across) * h * zoom, w * zoom, h * zoom);
        });
        if (burin.gl.getError()) throw new Error("the graphics card complained");
        document.body.append(sheet);
      },
      { frames, width, height, across, x, y, w, h, zoom, clay },
    );
    await photograph(page, out);
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { width: { type: "string", default: "640" }, across: { type: "string" }, crop: { type: "string" }, zoom: { type: "string", default: "1" }, clay: { type: "boolean", default: false } },
  });
  const [out, list] = positionals;
  if (!out || !list) throw new Error("node cut/make/stills.ts <out.webp> <frames>");
  const frames = list.split(",").flatMap((part) => {
    const [, a, b = a, by = "1"] = part.match(/^(\d+)(?:-(\d+))?(?:\/(\d+))?$/) ?? [];
    return Array.from({ length: Math.floor((Number(b) - Number(a)) / Number(by)) + 1 }, (_, k) => Number(a) + k * Number(by));
  });
  await stills(out, {
    frames, width: Number(values.width), across: Math.min(frames.length, Number(values.across ?? 4)), crop: values.crop?.split(",").map(Number), zoom: Number(values.zoom), clay: values.clay,
  });
}
