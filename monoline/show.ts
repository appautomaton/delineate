// A card that keeps itself. The first arrangement arrives whole, the bottle first; after that the
// bottle stays: each arrangement grows, stands a while, and is taken back into it, and the bottle
// itself becomes the next one, moving along the table to where that one stands, while its colours come
// in behind an edge; then the next grows from it, from the other garden. A click brings the next at once.
//
// It works only while it can be seen: off screen, or in a tab put aside, it waits where it is, and
// while an arrangement stands nothing runs at all. A reader who asks for less motion gets each
// arrangement standing, and the next only on a click.
//
//   mount(element, { caption })      the card fills the element, at three by four

import { arrange, describe, H, W, type Arrangement } from "./arrange.ts";
import { draw, frontAt, rest, scene, turn } from "./grow.ts";

const RISE = 700;     // ms the first vessel takes to stand
const HOLD = 6000;    // ms an arrangement stands, grown, before it is taken back
const BACK = 2.6;     // how many times faster it is taken back than it grew
const TURN = 1000;    // ms the vessel takes to become the next

export type Options = {
  /** Called with each arrangement as it arrives: its garden and region, and words for it. */
  caption?: (a: Arrangement, words: string) => void;
  /** The first arrangement's seed; random if not given. The next is dealt from the seed after it. */
  seed?: number;
  /** Which layers to draw, by name, for judging one alone. */
  shown?: (layer: string) => boolean;
};

export function mount(host: HTMLElement, { caption, seed = 1 + Math.floor(Math.random() * 1e6), shown }: Options = {}): { redraw(): void; rest(on: boolean): void } {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.classList.add("ml");
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.setAttribute("role", "img");
  host.append(canvas);

  // What the card shows now, so it can be drawn again at another size.
  let paint = () => {};
  const show = (f: () => void) => (paint = f)();
  new ResizeObserver(() => {
    const width = Math.round(canvas.clientWidth * Math.min(3, devicePixelRatio));
    if (!width || width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round((width * H) / W);
    paint();
  }).observe(canvas);

  const clock = pacer(host);
  const say = (a: Arrangement) => {
    canvas.setAttribute("aria-label", describe(a));
    caption?.(a, describe(a));
  };
  const options = { shown };

  let hurry = () => {};
  host.addEventListener("click", () => hurry());

  void (async () => {
    let now = arrange(seed), s = scene(now);
    say(now);
    if (!still) {
      show(() => draw(c, s, 0, { ...options, rise: 0 }));
      await clock.play(RISE, (t) => show(() => draw(c, s, 0, { ...options, rise: ease(t / RISE) })));
    }
    for (;;) {
      // It grows, unless a click cuts it short, and stands.
      let at = still ? s.ms : 0;
      const cut = new Promise<void>((yes) => (hurry = yes));
      const front = () => frontAt(s, at);
      if (!still) await clock.play(s.ms, (t) => { at = t; show(() => draw(c, s, front(), options)); }, cut);
      if (at >= s.ms) {
        show(() => draw(c, s, Infinity, options));
        rest(s);
        await (still ? cut : Promise.race([cut, clock.wait(HOLD)]));
      }
      hurry = () => {};

      // It is taken back, the vessel becomes the next, and the next is dealt.
      const next = arrange(++seed), after = scene(next);
      if (!still) {
        const from = at;
        await clock.play(from / BACK, (t) => { at = from - t * BACK; show(() => draw(c, s, front(), options)); });
        await clock.play(TURN, (t) => show(() => turn(c, now.stand, next.stand, ease(t / TURN))));
      }
      rest(s);
      [now, s] = [next, after];
      say(now);
      if (still) show(() => draw(c, s, Infinity, options));
    }
  })();
  return { redraw: () => paint(), rest: clock.rest };
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Time that passes only while the element is on screen and its tab in view. It asks for frames only
 * while something plays, sixty a second at the most, or every refresh where the page is set to its full pace.
 */
function pacer(host: HTMLElement) {
  const SLACK = 3.5;
  let seen = false, resting = false, raf = 0, last = 0, due = 0;
  let playing: { t: number; ms: number; frame: (t: number) => void; done: () => void } | null = null;
  let waiting: { left: number; since: number; timer: number; done: () => void } | null = null;
  const on = () => seen && !resting && !document.hidden;

  const tick = (now: number) => {
    raf = 0;
    const p = playing;
    if (!p || !on()) return;
    if (now + SLACK >= due) {
      const step = document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60;
      due = Math.max(now, due + step);
      p.t = Math.min(p.ms, p.t + (last ? Math.min(100, now - last) : 0));
      last = now;
      p.frame(p.t);
      if (p.t >= p.ms) {
        playing = null;
        p.done();
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  };
  const change = () => {
    if (on()) {
      if (playing && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
      if (waiting && !waiting.timer) {
        waiting.since = performance.now();
        waiting.timer = window.setTimeout(waiting.done, waiting.left);
      }
    } else if (waiting?.timer) {
      clearTimeout(waiting.timer);
      waiting.timer = 0;
      waiting.left = Math.max(0, waiting.left - (performance.now() - waiting.since));
    }
  };
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; change(); }, { threshold: 0.35 }).observe(host);
  document.addEventListener("visibilitychange", change);

  return {
    /** Stops its time where it is, or lets it run on. */
    rest: (on: boolean) => { resting = on; change(); },
    /** Plays `frame` from 0 to ms; `cut` ends it where it is. */
    play: (ms: number, frame: (t: number) => void, cut?: Promise<void>) => new Promise<void>((done) => {
      playing = { t: 0, ms, frame, done };
      const mine = playing;
      last = 0;
      void cut?.then(() => { if (playing === mine) { playing = null; done(); } });
      change();
    }),
    /** Waits; a wait left behind by another is dropped by the next. */
    wait: (ms: number) => new Promise<void>((done) => {
      if (waiting?.timer) clearTimeout(waiting.timer);
      waiting = { left: ms, since: 0, timer: 0, done: () => { waiting = null; done(); } };
      change();
    }),
  };
}
