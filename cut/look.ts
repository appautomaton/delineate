// Frames of a scene side by side on one sheet, drawn by the film's own code in headless Chrome, and what each cost.
//
//   node cut/look.ts <scene> <out.webp> <frames> [--width 960] [--across 3] [--pointer x,y] [--moments n]
//
// `scene` is a file in cut/film/ (without .ts) whose default export makes the scene: (gl) => Scene | Promise<Scene>.
// `frames`: 0,40,160-170,310-338/4 (every fourth).

import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { launch, photograph } from "../portraits/harness/browser.ts";

const CUT = fileURLToPath(new URL("./", import.meta.url));
const { values, positionals: [scene, out, list] } = parseArgs({
  allowPositionals: true,
  options: { width: { type: "string", default: "960" }, across: { type: "string", default: "3" }, pointer: { type: "string" }, moments: { type: "string" } },
});
if (!list) throw new Error("node cut/look.ts <scene> <out.webp> <frames>");
const frames = list.split(",").flatMap((part) => {
  const [, a, b = a, by = "1"] = part.match(/^(\d+)(?:-(\d+))?(?:\/(\d+))?$/) ?? [];
  return Array.from({ length: Math.floor((Number(b) - Number(a)) / Number(by)) + 1 }, (_, k) => Number(a) + k * Number(by));
});
const width = Number(values.width), height = Math.round((width * 9) / 16), across = Math.min(frames.length, Number(values.across));
const at = values.pointer?.split(",").map(Number);
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: width * across, height: height * Math.ceil(frames.length / across) } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.error(m.text()));
  await page.route("http://cut.local/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path) return route.fulfill({ contentType: "text/html", body: '<body style="margin:0;background:#000">' });
    if (!path.endsWith(".ts")) return route.fulfill({ body: readFileSync(join(CUT, path)) });
    return route.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(readFileSync(join(CUT, path), "utf8"), { mode: "transform" }) });
  });
  await page.goto("http://cut.local/");
  const cost = await page.evaluate(
    async ({ scene, frames, width, height, across, at, moments }) => {
      const from = (name: string) => import(`http://cut.local/film/${name}.ts`);
      const { Stage } = (await from("stage")) as typeof import("./film/stage.ts");
      const stage = new Stage(Object.assign(document.createElement("canvas"), { width, height }));
      const { gl } = stage;
      const play = await (await from(scene)).default(gl);
      const sheet = Object.assign(document.createElement("canvas"), { width: width * across, height: height * Math.ceil(frames.length / across) });
      sheet.style.display = "block";
      const pen = sheet.getContext("2d")!, one = new Uint8Array(4), cost: string[] = [];
      frames.forEach((frame, n) => {
        let took = 0;
        for (let k = 0; k < 2; k++) {
          const began = performance.now();
          stage.draw(play, frame, at ? { x: at[0], y: at[1], near: 1 } : undefined, moments);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
          took = performance.now() - began;
        }
        cost.push(`${frame}: ${took.toFixed(1)}`);
        pen.drawImage(stage.canvas, (n % across) * width, Math.floor(n / across) * height);
      });
      if (gl.getError()) throw new Error("the graphics card complained");
      document.body.append(sheet);
      return cost;
    },
    { scene, frames, width, height, across, at, moments: values.moments ? Number(values.moments) : undefined },
  );
  await photograph(page, out);
  console.log(`ms at ${width} wide  ${cost.join("  ")}`);
} finally {
  await browser.close();
}
