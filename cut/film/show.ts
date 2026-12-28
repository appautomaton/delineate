// Shows the film: 24 pictures a second and never one more, each drawn when its time has come. With the score on, time
// is what is heard; without it, the page's own clock. Paused, out of sight or in a hidden tab, nothing runs.

import { Burin } from "./burin.ts";
import { picture } from "./film.ts";
import { needs } from "./reel.ts";
import { FPS, FRAMES } from "./score.ts";
import { Sound } from "./sound.ts";
import { Store } from "./stock.ts";

/** How large the picture is drawn, as a share of the screen's own pixels, and how finely its cloth is cut; for a slower
    machine, less and less. The lines keep their distance in pixels, so with the picture their number falls. */
const LEVELS = [[1, 1], [0.84, 0.85], [0.7, 0.7], [0.56, 0.6], [0.44, 0.5], [0.34, 0.5]] as const;
/** The most pixels it is drawn at, whatever the screen. */
const MOST = 3456 * 1944;
/** What is drawn now is seen at the screen's next refresh: so many milliseconds on. */
const AHEAD = 14;
/** What one picture may cost, in milliseconds, of the 41.7 there are. */
const MAY = 27;
/** The frame that costs the most: the loom, all its threads apart. */
const HARDEST = 124;
/** Where the picture's size may change unseen: the cuts, and the loop's dark ends. */
const CUTS = new Set([0, 160, 240, 310, 366]);

export type Look = { frame: number; playing: boolean; sound: boolean; waiting: boolean };

export class Show {
  readonly canvas: HTMLCanvasElement;
  readonly #store: Store;
  readonly #tell: (look: Look) => void;
  readonly #scoreAt: string;
  #burin: Burin;
  #sound: Sound | null = null;
  #wanted = false;
  #playing = false;
  #waiting = false;
  /** In the window; and the page is the one being looked at. */
  #near = true;
  #seen = true;
  /** The place in the film, in seconds, at a time of the page's clock. */
  #place = 0;
  #since = 0;
  #drawn = -1;
  #turn = 0;
  #level = 0;
  #next = 0;
  #times: number[] = [];
  #watch: WebGLQuery[] = [];
  #timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  readonly #size: ResizeObserver;
  readonly #sight: IntersectionObserver;
  #css: [number, number] = [0, 0];
  #closed = false;

  /** `root` is the folder of the film's files; `tell` hears of every change. Throws where WebGL2 is not to be had. */
  constructor(canvas: HTMLCanvasElement, { root, frame = 0, tell = () => {} }: { root: string; frame?: number; tell?: (look: Look) => void }) {
    this.canvas = canvas;
    this.#tell = tell;
    this.#scoreAt = new URL("score/deep.m4a", root).href;
    this.#place = frame / FPS;
    this.#burin = new Burin(canvas);
    this.#timer = this.#burin.gl.getExtension("EXT_disjoint_timer_query_webgl2");
    this.#store = new Store(new URL("reels/", root).href, () => this.#came());
    this.#measure();
    this.#suit();
    this.#store.fetch(needs(frame));
    this.#draw(this.frame);
    this.#size = new ResizeObserver(() => {
      const [w, h] = this.#css;
      this.#measure();
      if (w === this.#css[0] && h === this.#css[1]) return;
      this.#fit();
      this.#draw(this.frame, true);
    });
    this.#size.observe(canvas);
    this.#sight = new IntersectionObserver(([{ isIntersecting }]) => this.#see(isIntersecting && !document.hidden, isIntersecting), { threshold: 0.1 });
    this.#sight.observe(canvas);
    document.addEventListener("visibilitychange", this.#hide);
    canvas.addEventListener("webglcontextlost", this.#lost);
    canvas.addEventListener("webglcontextrestored", this.#found);
  }

  get frame(): number {
    return Math.floor((this.#place * FPS + 1e-4) % FRAMES);
  }
  get playing(): boolean {
    return this.#playing;
  }
  get sound(): boolean {
    return this.#wanted;
  }
  /** For checks: the frame that stands, the second of the score that is heard, how large the film is drawn, and what the
      last pictures cost the graphics card, in milliseconds. */
  get state(): { drawn: number; heard: number | null; size: [number, number]; level: number; times: number[] } {
    const heard = this.#sound?.playing ? this.#sound.place(performance.now()) : null;
    return { drawn: this.#drawn, heard, size: [this.canvas.width, this.canvas.height], level: this.#level, times: [...this.#times] };
  }

  /** The picture that stands, as a WebP. */
  still(quality: number): string {
    this.#draw(this.frame, true);
    return this.canvas.toDataURL("image/webp", quality);
  }

  #say(): void {
    this.#tell({ frame: Math.max(0, this.#drawn), playing: this.#playing, sound: this.#wanted, waiting: this.#waiting });
  }

  // ---- How large ----

  #measure(): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    const by = devicePixelRatio || 1;
    this.#css = [Math.max(16, Math.round(width * by)), Math.max(9, Math.round(height * by))];
  }
  #fit(): void {
    const [w, h] = this.#css;
    const k = LEVELS[this.#level][0] * Math.min(1, Math.sqrt(MOST / (w * h)));
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    if (this.canvas.width !== cw) this.canvas.width = cw;
    if (this.canvas.height !== ch) this.canvas.height = ch;
    this.#burin.detail = LEVELS[this.#level][1];
  }
  /** Before the first picture: draws the hardest one, sees how long it takes, and chooses the size by that. It is never
      shown; and what the graphics card has to make ready for the film is ready. */
  #suit(): void {
    const { gl } = this.#burin;
    const one = new Uint8Array(4);
    for (let tries = 0; tries < 3; tries++) {
      this.#fit();
      const took: number[] = [];
      for (let k = 0; k < 2; k++) {
        const began = performance.now();
        this.#burin.draw(picture(HARDEST, {}));
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
        took.push(performance.now() - began);
      }
      const cost = took[1]; // the first is spent on getting ready
      if (cost <= MAY || this.#level === LEVELS.length - 1) return;
      this.#level = this.#next = this.#lower(cost);
    }
  }
  /** The level that a cost asks for, at least one down: a picture costs mostly by the pixel. */
  #lower(cost: number): number {
    const want = LEVELS[this.#level][0] * Math.sqrt(MAY / cost) * 1.04;
    const found = LEVELS.findIndex(([k], n) => n > this.#level && k <= want);
    return found < 0 ? LEVELS.length - 1 : found;
  }

  // ---- What a picture costs ----

  #begin(): void {
    if (!this.#timer || !this.#playing || this.#watch.length > 4) return;
    const { gl } = this.#burin;
    const query = gl.createQuery()!;
    gl.beginQuery(this.#timer.TIME_ELAPSED_EXT, query);
    this.#watch.push(query);
  }
  #end(before: number): void {
    if (this.#timer && this.#watch.length > before) this.#burin.gl.endQuery(this.#timer.TIME_ELAPSED_EXT);
  }
  #read(): void {
    if (!this.#timer) return;
    const { gl } = this.#burin;
    while (this.#watch.length && gl.getQueryParameter(this.#watch[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = this.#watch.shift()!;
      const took = gl.getParameter(this.#timer.GPU_DISJOINT_EXT) ? 0 : gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(query);
      if (took) this.#times.push(took);
      if (this.#times.length > 48) this.#times.shift();
    }
    // Three pictures running that cost too much: smaller from the next cut on; at once, if one is late already.
    const last = this.#times.slice(-3);
    if (last.length < 3 || Math.min(...last) <= MAY || this.#next > this.#level || this.#level === LEVELS.length - 1) return;
    const cost = [...last].sort((a, b) => a - b)[1];
    this.#next = this.#lower(cost);
    if (cost > 40) {
      this.#level = this.#next;
      this.#fit();
    }
    this.#times.length = 0;
  }

  // ---- The picture ----

  #draw(frame: number, again = false): boolean {
    if (this.#closed || (frame === this.#drawn && !again)) return true;
    if (!this.#store.has(frame)) return false;
    if (this.#next > this.#level && CUTS.has(frame)) {
      this.#level = this.#next;
      this.#fit();
    }
    const before = this.#watch.length;
    this.#begin();
    this.#burin.draw(picture(frame, this.#store.stock));
    this.#end(before);
    this.#drawn = frame;
    this.#say();
    return true;
  }

  #came(): void {
    if (this.#waiting && this.#store.has(this.frame)) {
      this.#waiting = false;
      if (this.#playing) this.#go();
      else this.#draw(this.frame);
      this.#say();
    } else if (this.#drawn < 0) this.#draw(this.frame);
  }

  // ---- Time ----

  /** Brings the place in the film up to `now`. */
  #keep(now: number): void {
    const at = this.#sound?.playing ? this.#sound.place(now) : (this.#place + Math.max(0, now - this.#since) / 1000) % (FRAMES / FPS);
    this.#since = now;
    // What is heard is told in steps, and may seem to go back by a hair. The film does not.
    const back = (this.#place - at) * FPS;
    if (back > 0 && back < 12) return;
    this.#place = at;
  }

  #tick = (now: number): void => {
    this.#turn = requestAnimationFrame(this.#tick);
    this.#keep(now + AHEAD);
    this.#read();
    if (this.#draw(this.frame)) return;
    // The cloth for this frame has not come yet. The film waits for it, and the music with it.
    this.#waiting = true;
    this.#halt();
    this.#say();
  };

  /** Starts the clock from where the film stands. */
  #go(): void {
    if (this.#turn || !this.#seen || this.#waiting || this.#closed) return;
    this.#since = performance.now();
    this.#turn = requestAnimationFrame(this.#tick);
    void this.#music(!this.#sound?.loaded);
  }
  #halt(): void {
    if (this.#turn) cancelAnimationFrame(this.#turn);
    this.#turn = 0;
    this.#sound?.rest();
  }

  async play(): Promise<void> {
    if (this.#playing) return;
    this.#playing = true;
    this.#say();
    // The first kick should be heard, so the film waits for the music a moment; not longer.
    if (this.#wanted && this.#sound) await Promise.race([this.#sound.ready(), new Promise((r) => setTimeout(r, 1200))]);
    if (!this.#playing || this.#closed) return;
    this.#go();
  }
  pause(): void {
    if (!this.#playing) return;
    if (this.#turn) this.#keep(performance.now());
    this.#playing = false;
    this.#halt();
    this.#say();
  }

  /** Brings the music in, if it is wanted: with the film as it starts, or where the `running` film has got to by then. */
  async #music(running: boolean): Promise<void> {
    const sound = this.#sound;
    if (!sound || !this.#wanted || !(await sound.ready()) || !this.#wanted || !this.#turn) return;
    await sound.start(() => (running && this.#keep(performance.now()), this.#place), running);
  }

  /** Turns the score on or off. Call it from the reader's own click. */
  hear(on: boolean, context?: AudioContext): void {
    if (on === this.#wanted) return;
    if (!on && this.#turn) this.#keep(performance.now());
    this.#wanted = on;
    if (on) {
      this.#sound ??= new Sound(this.#scoreAt, context);
      void this.#sound.ready();
      if (this.#turn) void this.#music(true);
    } else {
      this.#since = performance.now();
      this.#sound?.rest();
    }
    this.#say();
  }

  /** Goes to a frame. While `held`, the film stands on it and nothing is heard. */
  seek(frame: number, held = false): void {
    this.#halt();
    this.#place = (((frame % FRAMES) + FRAMES) % FRAMES) / FPS;
    this.#waiting = !this.#draw(this.frame);
    if (!held && this.#playing) this.#go();
    this.#say();
  }

  // ---- Sight ----

  #see(seen: boolean, near = this.#near): void {
    this.#near = near;
    if (seen === this.#seen) return;
    if (!seen && this.#turn) this.#keep(performance.now());
    this.#seen = seen;
    if (!seen) this.#halt();
    else if (this.#playing) this.#go();
  }
  #hide = (): void => this.#see(this.#near && !document.hidden);

  #lost = (e: Event): void => {
    e.preventDefault();
    this.#halt();
  };
  #found = (): void => {
    if (this.#closed) return;
    this.#burin = new Burin(this.canvas);
    this.#timer = this.#burin.gl.getExtension("EXT_disjoint_timer_query_webgl2");
    this.#watch = [];
    this.#fit();
    this.#draw(this.frame, true);
    if (this.#playing) this.#go();
  };

  close(): void {
    this.#halt();
    this.#closed = true;
    this.#size.disconnect();
    this.#sight.disconnect();
    document.removeEventListener("visibilitychange", this.#hide);
    this.canvas.removeEventListener("webglcontextlost", this.#lost);
    this.canvas.removeEventListener("webglcontextrestored", this.#found);
    this.#store.close();
    this.#sound?.close();
    this.#burin.close();
  }
}
