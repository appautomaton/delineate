// Bakes the twelve windows: each page in src/ is laid out at 1600 x 900 in headless Chrome, taken at 2560 x 1440, and
// kept whole as large/<name>.avif; all of them, a fifth as wide, make small.webp, which every browser reads; and made.ts
// gets their colours. A quality is right when the whole set stays under 1.6 MB and no letter has a fringe.
//
//   node cut/film/windows/bake.ts [name,name] [--look <folder>] [--dry]
//
// With names, only those are drawn again and the rest are taken from what is there. --look also saves the pages as they
// were before packing, and a sheet of all twelve. --dry leaves the film's own files alone.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { launch } from "../../../portraits/harness/browser.ts";

/** In the order of the layers. The key colour is the one you would name it by; `quality` is the large picture's. */
const WINDOWS: { name: string; key: string; quality?: number }[] = [
  { name: "Lintel", key: "#f08a4b", quality: 58 },
  { name: "Halyard", key: "#0d6b6c", quality: 42 },
  { name: "Selvage", key: "#ff86b3" },
  { name: "Stagger", key: "#f4f3ee" },
  { name: "Vesper", key: "#1d2bd0", quality: 50 },
  { name: "Proof", key: "#ffc928", quality: 50 },
  { name: "Petri", key: "#12e0c8", quality: 40 },
  { name: "Graft", key: "#ff3b14", quality: 48 },
  { name: "Runnel", key: "#bfe9c6", quality: 41 },
  { name: "Sideb", key: "#c3a6f5", quality: 48 },
  { name: "Perennial", key: "#2fa84a", quality: 42 },
  { name: "Fairweather", key: "#5db7f2", quality: 52 },
];
const [W, H, SMALL, QUALITY] = [2560, 1440, 5, 44];

const HERE = fileURLToPath(new URL("./", import.meta.url));
const { values, positionals } = parseArgs({ allowPositionals: true, options: { look: { type: "string" }, dry: { type: "boolean" } } });
const asked = positionals[0]?.toLowerCase().split(",");
const file = (name: string) => join(HERE, "large", `${name.toLowerCase()}.avif`);
const pixels = (raw: Buffer, width: number, height: number) => sharp(raw, { raw: { width, height, channels: 3 } });
const kb = (bytes: number) => `${Math.round(bytes / 1000)} kB`;
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };

mkdirSync(join(HERE, "large"), { recursive: true });
if (values.look) mkdirSync(values.look, { recursive: true });
const browser = await launch();
/** Takes one page. If anything it asked for did not come, its type above all, it is not that page: try again. */
async function take(name: string, low: string, tries = 3): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: W / 1600 });
  let lost = "";
  page.on("requestfailed", (r) => (lost = r.url()));
  page.on("pageerror", (e) => console.error(`${name}: ${e.message}`));
  page.on("console", (m) => (["error", "warning"].includes(m.type()) || values.dry) && console.error(`${name}: ${m.text()}`));
  await page.route("http://windows.local/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    return path === "favicon.ico" ? route.fulfill({ status: 204 }) : route.fulfill({ contentType: TYPES[extname(path)], body: readFileSync(join(HERE, "src", path)) });
  });
  await page.goto(`http://windows.local/${low}.html`, { waitUntil: "load" });
  await page.evaluate(async () => { await document.fonts.ready; await (window as { ready?: Promise<unknown> }).ready; await document.fonts.ready; await new Promise(requestAnimationFrame); });
  const png = await page.screenshot({ type: "png" });
  await page.close();
  if (!lost) return png;
  if (tries > 1) return take(name, low, tries - 1);
  throw new Error(`${name} could not fetch ${lost}`);
}
try {
  const taken = await Promise.all(WINDOWS.map(async ({ name, key, quality = QUALITY }) => {
    const low = name.toLowerCase(), source = join(HERE, "src", `${low}.html`);
    if ((asked && !asked.includes(low)) || !existsSync(source))
      return existsSync(file(name)) ? await sharp(file(name)).removeAlpha().raw().toBuffer() : Buffer.alloc(W * H * 3, Buffer.from(key.slice(1), "hex"));
    const png = await take(name, low);
    const raw = await sharp(png).removeAlpha().raw().toBuffer();
    if (values.look) await sharp(png).webp({ quality: 95 }).toFile(join(values.look, `${low}.webp`));
    if (!values.dry) {
      await pixels(raw, W, H).avif({ quality, effort: 6, chromaSubsampling: "4:4:4" }).toFile(file(name));
      console.log(`${name.padEnd(12)} ${kb(statSync(file(name)).size)}`);
    }
    return raw;
  }));

  // A fifth as wide, averaged as light and not as numbers.
  const linear = Float64Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const back = (v: number) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  const [w, h] = [W / SMALL, H / SMALL], sheet = Buffer.alloc(w * h * 3 * WINDOWS.length);
  const light = taken.map((raw, k) => {
    const all = [0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) sum += linear[raw[((y * SMALL + j) * W + x * SMALL + i) * 3 + c]];
      all[c] += sum /= SMALL ** 2;
      sheet[((k * h + y) * w + x) * 3 + c] = back(sum);
    }
    return all.map((v) => v / (w * h));
  });
  if (!values.dry) {
    await pixels(sheet, w, h * WINDOWS.length).webp({ quality: 57, effort: 6, smartSubsample: true }).toFile(join(HERE, "small.webp"));
    const row = (v: number[]) => `[${v.map((x) => +x.toFixed(4)).join(", ")}]`;
    const key = WINDOWS.map((o) => [1, 3, 5].map((i) => linear[parseInt(o.key.slice(i, i + 2), 16)]));
    writeFileSync(join(HERE, "made.ts"), `// Written by bake.ts. Colours are linear.
export const NAMES = ${JSON.stringify(WINDOWS.map((o) => o.name)).replaceAll(",", ", ")};
export const LIGHT: [number, number, number][] = [
${light.map((v, k) => `  ${row(v)}, // ${WINDOWS[k].name}`).join("\n")}
];
export const KEY: [number, number, number][] = [
${key.map((v, k) => `  ${row(v)}, // ${WINDOWS[k].name}`).join("\n")}
];
`);
    const large = WINDOWS.reduce((n, o) => n + (existsSync(file(o.name)) ? statSync(file(o.name)).size : 0), 0), small = statSync(join(HERE, "small.webp")).size;
    console.log(`small ${kb(small)}, large ${kb(large)}, together ${kb(small + large)}`);
  }
  if (values.look) {
    // The sheet: all twelve, and under them the same at 40 pixels, as they are in the galaxy.
    const tiles = taken.map((raw) => pixels(raw, W, H));
    const at = (k: number) => ({ left: 20 + (k % 3) * 860, top: 20 + Math.floor(k / 3) * 490 });
    const made = await Promise.all(tiles.flatMap((t, k) => [
      t.clone().resize(840, 472).png().toBuffer().then((input) => ({ input, ...at(k) })),
      t.clone().resize(40, 23).png().toBuffer().then((input) => ({ input, left: 20 + k * 52, top: 1984 })),
    ]));
    await sharp({ create: { width: 2600, height: 2030, channels: 3, background: "#0b0b0d" } }).composite(made).webp({ quality: 92 }).toFile(join(values.look, "all.webp"));
  }
} finally {
  await browser.close();
}
