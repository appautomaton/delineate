// The film as still pictures, for judging: each shot drawn by the film's own code in headless Chrome, at the size asked
// for, and saved as WebP. What the pictures are made from takes a minute to work out, so it is kept beside them.
//
//   node cut/film/stills.ts <folder> [names]        names: thread,loom,wave,hand,veil,weather,face,weave,pass
//
// The last three are pieces: the face and the weave at their own pixels, and ten frames of a kick crossing the sheet.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, photograph } from "../../portraits/harness/browser.ts";
import { HANG, Struck } from "./beat.ts";
import type { Sheet, Shot } from "./burin.ts";
import type { Cloth } from "./cloth.ts";
import { drape } from "./drape.ts";
import { press } from "./press.ts";
import { bar, BEAT } from "./score.ts";
import { CLOUD, loom, reaching, thread, veiled, WAVE, wave, weather } from "./shots.ts";

const [folder, names] = process.argv.slice(2);
if (!folder) throw new Error("where to? node cut/film/stills.ts <folder> [names]");
const OUT = folder;
const wanted = (name: string) => !names || names.split(",").includes(name);
mkdirSync(join(OUT, "made"), { recursive: true });

function kept(name: string, make: () => Sheet): Sheet {
  const [table, about] = [join(OUT, "made", `${name}.bin`), join(OUT, "made", `${name}.json`)];
  if (!existsSync(table)) {
    const started = Date.now();
    const { cols, rows, at } = make();
    writeFileSync(table, Buffer.from(at.buffer, at.byteOffset, at.byteLength));
    writeFileSync(about, JSON.stringify({ cols, rows }));
    console.log(`made ${name} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
  const bytes = readFileSync(table);
  return { ...JSON.parse(readFileSync(about, "utf8")), at: new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)) };
}

const copy = ({ cols, rows, at }: Cloth): Sheet => ({ cols, rows, at: at.slice() });
/** The veil's threads that carry the picture run from chin to crown, so its table is read the other way. */
function turned({ cols, rows, at }: Sheet): Sheet {
  const out = new Float32Array(at.length);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (let e = 0; e < 3; e++) out[(i * rows + j) * 3 + e] = at[(j * cols + i) * 3 + e];
  return { cols: rows, rows: cols, at: out };
}
/** The sheet through the first beat of bar 5: hung a bar earlier, so the blows have settled into their rhythm. */
function beaten(f: number): Sheet {
  return kept(`sheet-${f}`, () => {
    const struck = new Struck({ ...HANG, ...WAVE }, bar(4));
    while (struck.frame < bar(5)) struck.next();
    const sheets = Array.from({ length: BEAT }, () => (struck.next(), copy(struck.cloth)));
    sheets.forEach((sheet, n) => n !== f && kept(`sheet-${n}`, () => sheet));
    return sheets[f];
  });
}
const veil = () => turned(kept("veil", () => copy(drape().veil)));
const cloud = () =>
  kept("cloud", () => {
    const struck = new Struck({ ...HANG, ...CLOUD }, bar(10));
    while (struck.frame <= bar(10) + 37) struck.next();
    return copy(struck.cloth);
  });

/** `crop` is a piece of the picture at its own pixels: left, top, width, height. A `strip` lays its frames out five across. */
type Job = { name: string; shot?: () => Shot; strip?: () => Shot[]; size?: [number, number]; crop?: [number, number, number, number] };
const ALL: Job[] = [
  { name: "thread", shot: () => thread(3) },
  { name: "loom", shot: () => loom(5) },
  { name: "wave", shot: () => wave(beaten(4)) },
  { name: "hand", shot: () => reaching(kept("hand", () => copy(press()))) },
  { name: "veil", shot: () => veiled(veil()) },
  { name: "weather", shot: () => weather(cloud()) },
  { name: "face", shot: () => veiled(veil()), crop: [980, 420, 1100, 780] },
  { name: "weave", shot: () => loom(5), crop: [1100, 860, 1100, 580] },
  { name: "pass", strip: () => Array.from({ length: BEAT }, (_, f) => wave(beaten(f))), size: [960, 540] },
];
const JOBS = ALL.filter(({ name }) => wanted(name));

const HERE = fileURLToPath(new URL("./", import.meta.url));
const browser = await launch();
try {
  for (const { name, shot, strip, size: [w, h] = [2560, 1440], crop: [x, y, cw, ch] = strip ? [0, 0, w * 5, h * 2] : [0, 0, w, h] } of JOBS) {
    const tables: Float32Array[] = [];
    const pictures = JSON.stringify(strip ? strip() : [shot!()], (_, v) => (v instanceof Float32Array ? { table: tables.push(v) - 1 } : v));
    const page = await browser.newPage({ viewport: { width: cw / 2, height: ch / 2 }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => console.error(name, e.message));
    await page.route("http://cut.local/**", (route) => {
      const path = new URL(route.request().url()).pathname.slice(1);
      if (!path) return route.fulfill({ contentType: "text/html", body: `<body style="margin:0;overflow:hidden;background:#000"><canvas width="${w}" height="${h}" style="position:absolute;left:${-x / 2}px;top:${-y / 2}px;width:${w / 2}px;height:${h / 2}px"></canvas>` });
      if (path.startsWith("table/")) {
        const t = tables[Number(path.slice(6))];
        return route.fulfill({ contentType: "application/octet-stream", body: Buffer.from(t.buffer, t.byteOffset, t.byteLength) });
      }
      return route.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(readFileSync(join(HERE, path), "utf8")) });
    });
    await page.goto("http://cut.local/");
    const [half, full, off] = await page.evaluate(async (text) => {
      const at = "http://cut.local/burin.ts";
      const { Burin } = (await import(at)) as typeof import("./burin.ts");
      const burin = new Burin(document.querySelector("canvas")!);
      const waiting: Promise<void>[] = [];
      const pictures = JSON.parse(text, function (this: Record<string, unknown>, key, v) {
        if (v && typeof v === "object" && "table" in v)
          waiting.push(fetch(`/table/${v.table}`).then((r) => r.arrayBuffer()).then((b) => void (this[key] = new Float32Array(b))));
        return v;
      }) as Shot[];
      await Promise.all(waiting);
      const { gl } = burin;
      const { width, height } = gl.canvas;
      const seen: Uint8Array[] = [];
      const took: number[] = [];
      for (const detail of [0.5, 1]) {
        burin.detail = detail;
        const one = new Uint8Array(4);
        const times: number[] = [];
        for (let n = 0; n < 24; n++) {
          const started = performance.now();
          burin.draw(pictures[0]);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // waits for the drawing to be done
          times.push(performance.now() - started);
        }
        took.push(times.sort((a, b) => a - b)[12]);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, seen[seen.push(new Uint8Array(width * height * 4)) - 1]);
      }
      // How many of a thousand pixels the coarser cut would change by more than an eighth of the way from black to white.
      let off = 0;
      for (let n = 0; n < seen[0].length; n += 4) if (Math.abs(seen[0][n] - seen[1][n]) > 32) off++;
      if (pictures.length > 1) {
        const sheet = Object.assign(document.createElement("canvas"), { width: width * 5, height: height * 2 });
        sheet.style.cssText = `position:absolute;left:0;top:0;width:${(width * 5) / 2}px;height:${height}px`;
        pictures.forEach((one, n) => {
          burin.draw(one);
          sheet.getContext("2d")!.drawImage(gl.canvas as HTMLCanvasElement, (n % 5) * width, Math.floor(n / 5) * height);
        });
        document.body.append(sheet);
      } else burin.draw(pictures[0]);
      await new Promise((r) => requestAnimationFrame(r));
      if (gl.getError()) throw new Error("the GPU complained");
      return [...took, (off / (width * height)) * 1000];
    }, pictures);
    await photograph(page, join(OUT, `${name}.webp`));
    await page.close();
    console.log(`${name}: ${full.toFixed(1)} ms a frame; cut half as fine ${half.toFixed(1)} ms, ${off.toFixed(1)} pixels in a thousand differ`);
  }
} finally {
  await browser.close();
}
