// Looks Zoom over, as its audience meets it, in a Chrome no one sees.
//
//   node zoom/look.ts                 the checks: seams, idle frames, frame times, weak GPUs, lost contexts, errors
//   node zoom/look.ts quick           the same at one size
//   node zoom/look.ts pictures <dir>  every world by day and by night, at rest and on the way, at three sizes
//
// It builds Zoom by itself into a temporary folder and serves it on 5420. Pixels are compared in memory.

import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright-core";
import { launch, photograph } from "../portraits/harness/browser.ts";
import { serve } from "../tools/serve.ts";
import { build } from "./build.ts";
import type { Fall } from "./fall.ts";
import { WORLDS } from "./worlds/index.ts";

type Zoom = { fall: Fall; place: (t: number) => number };
declare global {
  interface Window {
    zoom: Zoom;
  }
}

const SIZES = [[1440, 900, 1], [390, 844, 2], [2400, 1000, 1]] as const;
const [what, dir] = process.argv.slice(2);
// `quick` looks at the first size only.
const site = mkdtempSync(join(tmpdir(), "zoom-look-"));
build(site);
const { url, close } = await serve(site, { port: 5420 });
const base = url.replace(/\/$/, "");
const browser = await launch();
const wrong: string[] = [];
const say = (name: string, fact: unknown, good = true): void => {
  console.log(`${good ? "  ok " : "WRONG"} ${name}: ${typeof fact === "string" ? fact : JSON.stringify(fact)}`);
  if (!good) wrong.push(name);
};

async function open(at: Browser, [width, height, deviceScaleFactor]: readonly [number, number, number], query: string, more: object = {}): Promise<Page> {
  const context = await at.newContext({ viewport: { width, height }, deviceScaleFactor, ...more });
  const page = await context.newPage();
  // Fonts come from elsewhere, and may not be had; that is no fault of the page.
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && !/ERR_|Failed to load/.test(m.text()) && say("console", m.text().slice(0, 300), false));
  page.on("pageerror", (e) => say("error", e.message, false));
  await page.goto(`${base}/?${query}`);
  await page.waitForFunction("document.documentElement.dataset.ready !== undefined", undefined, { timeout: 60_000 });
  return page;
}

async function pictures(into: string): Promise<void> {
  mkdirSync(into, { recursive: true });
  for (const size of SIZES) {
    const page = await open(browser, size, "still&at=0");
    for (const night of [false, true]) for (const [k, { id }] of WORLDS.entries()) for (const way of [0.02, 0.5, 0.78]) {
      await page.evaluate(async ([t, night]) => {
        const { fall, place } = window.zoom;
        document.documentElement.dataset.theme = night ? "night" : "day";
        fall.at = place(t as number);
        fall.time = 3;
        fall.night(night as boolean, true);
        await fall.ready();
        fall.draw();
      }, [k + way, night]);
      await page.waitForTimeout(way < 0.1 ? 2200 : 60);
      await photograph(page, join(into, `${k + 1}-${id}-${night ? "night" : "day"}-${Math.round(way * 100)}-${size[0]}.webp`));
    }
    await page.context().close();
  }
}

async function checks(): Promise<void> {
  for (const size of what === "quick" ? SIZES.slice(0, 1) : SIZES) {
    console.log(`${size[0]}x${size[1]}`);
    const page = await open(browser, size, "at=0.1&theme=night");
    const found = await page.evaluate(async () => {
      const { fall } = window.zoom;
      const { stage, camera } = fall;
      const gl = stage.canvas.getContext("webgl2")!;
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const drawn = async (ms: number): Promise<number> => {
        const from = fall.frames;
        await wait(ms);
        return fall.frames - from;
      };
      // Left to itself, for three seconds.
      const gaps: number[] = [];
      let last = 0;
      let on = true;
      const tick = (t: number): void => {
        if (last) gaps.push(t - last);
        last = t;
        if (on) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      const live = await drawn(3000);
      on = false;
      gaps.sort((a, b) => a - b);
      // At rest, out of sight, and in a hidden tab.
      fall.play(false);
      await wait(700);
      const paused = await drawn(1200);
      fall.play(true);
      fall.seen = false;
      const unseen = await drawn(800);
      fall.seen = true;
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      const hidden = await drawn(800);
      delete (document as { hidden?: boolean }).hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      const back = await drawn(400);
      fall.play(false);
      await wait(100);

      // What a frame costs, along the round.
      const costs: number[] = [];
      for (let i = 0; i < 24; i++) {
        fall.at = (camera.round * i) / 24;
        await fall.ready();
        fall.draw();
        stage.finish();
        const t = performance.now();
        for (let k = 0; k < 6; k++) fall.draw();
        stage.finish();
        costs.push((performance.now() - t) / 6);
      }
      // The picture on either side of each place where the world the eye is in is let go, and where one begins.
      const read = async (at: number): Promise<Uint8Array> => {
        fall.at = at;
        await fall.ready();
        stage.draw(camera, at, 1, 3, [0, 0]);
        const p = new Uint8Array(stage.canvas.width * stage.canvas.height * 4);
        gl.readPixels(0, 0, stage.canvas.width, stage.canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, p);
        return p;
      };
      const apart = async (a: number, b: number): Promise<number> => {
        const [p, q] = [await read(a), await read(b)];
        let n = 0;
        for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 3) n++;
        return n / (p.length / 4);
      };
      const seams: [string, number][] = [];
      let k = camera.root(0.3, [0, 0]);
      for (let at = 0.3; at < camera.round + 0.3; at += 0.05) {
        const next = camera.root(at + 0.05, [0, 0]);
        if (next === k) continue;
        let [lo, hi] = [at, at + 0.05];
        for (let i = 0; i < 40; i++) {
          const m = (lo + hi) / 2;
          if (camera.root(m, [0, 0]) === k) lo = m;
          else hi = m;
        }
        seams.push([`leaving ${camera.world(k).id}`, await apart(lo - 1e-7, hi + 1e-7)]);
        k = next;
      }
      for (const [i, at] of camera.starts.slice(1).entries()) seams.push([`into ${camera.world(i + 1).id}`, await apart(at - 1e-7, at + 1e-7)]);

      // The same with the painting drawn less finely, as a weak GPU has it.
      stage.fine = 0.71;
      for (const [i, at] of camera.starts.slice(1).entries()) seams.push([`into ${camera.world(i + 1).id}, coarse`, await apart(at - 1e-7, at + 1e-7)]);
      stage.fine = 1;

      // A GPU a good deal slower, played by drawing each frame many times over; then a quick one again.
      fall.at = 1;
      fall.play(true);
      const draw = stage.draw.bind(stage);
      const slow = Math.max(3, Math.ceil(26 / Math.max(1, Math.max(...costs))));
      stage.draw = (...a) => {
        for (let i = 0; i < slow; i++) draw(...a);
      };
      const cost = Object.getOwnPropertyDescriptor(stage, "cost");
      let one: number | null = null;
      Object.defineProperty(stage, "cost", { configurable: true, get: () => (one === null ? null : one * slow), set: (v: number) => (one = v) });
      await wait(3500);
      const strained = stage.fine;
      const kept = await drawn(1500);
      stage.draw = draw;
      Object.defineProperty(stage, "cost", { ...cost, value: null, writable: true });
      let least = 0;
      for (; stage.fine < 1 && least < 60; least++) await wait(500);
      const recovered = stage.fine;
      fall.play(false);

      // The context taken away and given back.
      const lose = gl.getExtension("WEBGL_lose_context")!;
      await wait(200);
      lose.loseContext();
      await wait(300);
      lose.restoreContext();
      await wait(300);
      await fall.ready();
      await wait(300);
      const whole = new Uint8Array(4);
      fall.draw();
      gl.readPixels(stage.canvas.width >> 1, stage.canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, whole);

      const m = stage.memory();
      return {
        px: `${stage.canvas.width}x${stage.canvas.height}`, live, median: gaps[gaps.length >> 1], worst: gaps.at(-1)!, paused, unseen, hidden, back,
        cost: [Math.min(...costs), Math.max(...costs)].map((c) => +c.toFixed(1)), seams, strained, kept, recovered, whole: [...whole], lost: stage.lost(),
        memory: { targets: Math.round(m.targets / 1e6), strokes: Math.round(m.strokes / 1e6), worlds: stage.laid.length },
      };
    });
    say("left to itself", `${found.live} frames in 3 s, median ${found.median.toFixed(1)} ms, worst ${found.worst.toFixed(1)} ms, at ${found.px}`, found.live > 165);
    say("frames when paused, unseen, hidden", [found.paused, found.unseen, found.hidden], !found.paused && !found.unseen && !found.hidden);
    say("frames once seen again", found.back, found.back > 10);
    say("GPU and CPU for a frame, least and most", `${found.cost.join(" to ")} ms`, found.cost[1] < 14);
    for (const [name, share] of found.seams) say(`seam ${name}`, `${(share * 100).toFixed(3)}% of pixels differ`, share < 0.0005);
    say("on a weak GPU it draws at", `${found.strained.toFixed(2)}, ${found.kept} frames in 1.5 s; then again at ${found.recovered.toFixed(2)}`, found.strained < 1 && found.recovered === 1);
    say("after the context is lost and found", found.whole, !found.lost && found.whole[3] === 255);
    say("GPU memory, MB", found.memory);
    await page.context().close();
  }

  console.log("calm");
  const calm = await open(browser, SIZES[0], "theme=day", { reducedMotion: "reduce" });
  const still = await calm.evaluate(async () => {
    const { fall } = window.zoom;
    const from = fall.frames;
    await new Promise((r) => setTimeout(r, 1000));
    return fall.frames - from;
  });
  say("frames for a reader who asks for less motion", still, still === 0);
  await calm.keyboard.press("ArrowRight");
  await calm.waitForTimeout(400);
  say("and a key goes to the next world", await calm.evaluate(() => document.querySelector(".line")!.textContent), (await calm.evaluate(() => document.querySelector(".line")!.textContent)) === WORLDS[1].line);
  await calm.context().close();

  console.log("without WebGL2");
  const context = await browser.newContext({ viewport: { width: 1200, height: 750 } });
  const bare = await context.newPage();
  await bare.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === "webgl2" ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof get;
  });
  await bare.goto(`${base}/?theme=day`);
  await bare.waitForFunction("document.body.dataset.still !== undefined");
  await bare.waitForTimeout(5000);
  const painted = await bare.evaluate(() => {
    const canvas = document.querySelector("canvas")!;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4 * 997) seen.add((data[i] >> 3) * 1024 + (data[i + 1] >> 3) * 32 + (data[i + 2] >> 3));
    return seen.size;
  });
  say("colours in the still", painted, painted > 200);
  if (dir) await photograph(bare, join(dir, "still.webp"));
  await context.close();
}

try {
  if (what === "pictures") await pictures(resolve(dir ?? "zoom/dist/pictures"));
  else await checks();
} finally {
  await browser.close();
  await close();
  if (existsSync(site)) rmSync(site, { recursive: true, force: true });
}
if (wrong.length) console.log(`${wrong.length} wrong: ${[...new Set(wrong)].join(", ")}`);
process.exit(wrong.length ? 1 : 0);
