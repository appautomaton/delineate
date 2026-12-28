// One pen draws one line down the whole page, a little ahead of the reader, changing its medium at every work. The
// scroll says how far it may go; the hand keeps its own speed on the way there, and never takes back what it drew.
//
// The line lies on two canvases. One is a little taller than the window and lies in the page, moving on when the window
// nears its edge; the other lies in the row and slides with it. Nothing runs while nothing moves.

import { beat } from "../pace.ts";
import { STEP, type Step, type Walk } from "./path.ts";
import { Ribbon, type Stretch } from "./ribbon.ts";
import { along, down, home, type Box, type Leg, type Places } from "./route.ts";
import { toolbox } from "./tools.ts";

// Narrower than this, the works are stacked and there is no margin for a line to run in.
const ROOM = 1024;
// The row's canvas: how tall it is, and how far above the row it starts.
const RAIL = { height: 200, above: 80 };
// The hand's speed, px a second: at least the first, at most the last, and between them so many times the way to go.
const SPEED = { least: 90, most: 5200, eager: 4.2 };
// How far down the window the line is drawn to, as a share of its height, and how far across it along the row.
const DOWN = 0.66;
const ACROSS = 0.62;

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;

// Where an element is laid out in the page. Not where it is seen: a work is still scaled and shifted while it develops.
function box(el: HTMLElement): Box {
  let [x, y] = [0, 0];
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  const { offsetWidth: w, offsetHeight: h } = el;
  return { x, y, r: x + w, b: y + h, w, h };
}

// One run of the line and how far the hand has come along it. `reach` is the furthest down, or along, that the run has
// been by each step, so a scroll position finds its place on it even where the line turns back.
class Run {
  readonly walk: Walk;
  readonly stretches: Stretch[];
  readonly #reach: number[];
  head: number;

  constructor({ walk, stretches }: Leg, by: "x" | "y", head: number) {
    this.walk = walk;
    this.stretches = stretches;
    let far = -Infinity;
    this.#reach = walk.steps.map((p) => (far = Math.max(far, p[by])));
    this.head = Math.min(head, walk.length);
  }

  get start(): Step {
    return this.walk.steps[0];
  }
  get done(): boolean {
    return this.head >= this.walk.length;
  }

  /** Takes the head on for `dt` seconds towards where the line reaches `place`, and says whether it moved. */
  follow(place: number, dt: number): boolean {
    let [lo, hi] = [0, this.#reach.length - 1];
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (this.#reach[m] <= place) lo = m;
      else hi = m - 1;
    }
    const aim = lo === this.#reach.length - 1 ? this.walk.length : lo * STEP;
    const gap = aim - this.head;
    if (gap <= 0) return false;
    if (calm || gap < 0.5) this.head = aim;
    else this.head += Math.min(gap, Math.max(SPEED.least, Math.min(gap * SPEED.eager, SPEED.most)) * dt);
    return true;
  }

  tip(): Step & Pick<Stretch, "hand"> {
    const step = this.walk.steps[Math.min(this.walk.steps.length - 1, Math.round(this.head / STEP))];
    return { ...step, hand: this.stretches.findLast((s) => s.from <= this.head)?.hand ?? this.stretches[0].hand };
  }
}

/** Lays the line over the page. `font` resolves to the family its letters are set in, once that has loaded. */
export function mountLine(font: Promise<string>): void {
  const lineup = find(".lineup");
  const track = find(".lineup-track");
  const work = find("#work");
  const canvas = (id: string) => Object.assign(document.createElement("canvas"), { id, hidden: true });

  const sheet = Object.assign(document.createElement("div"), { id: "line-sheet" });
  sheet.setAttribute("aria-hidden", "true");
  const page = new Ribbon(canvas("line"));
  sheet.append(page.canvas);
  const rail = new Ribbon(canvas("rail"));
  rail.canvas.setAttribute("aria-hidden", "true");
  rail.canvas.style.top = `${-RAIL.above}px`;
  track.append(rail.canvas);
  const { element: pen, take } = toolbox();
  document.body.append(sheet, pen);

  let runs: { down: Run; home: Run; along: Run; gap: number } | null = null;
  let slides = false; // whether the row slides through a pinned screen
  let [width, screen] = [0, 0];
  let top = -Infinity; // where the page's canvas starts
  let stale = true; // whether what is drawn is out of date, whatever the heads say
  let drawn = { page: -1, rail: -1 };

  const measure = () => {
    [width, screen] = [root.clientWidth, innerHeight];
    slides = lineup.classList.contains("is-run");
    const places: Places = {
      width, screen, runs: slides,
      call: box(find(".call")), cut: box(find("[data-cut-stage]")), moments: box(find(".moments-host")), mesh: box(find(".mesh-host")),
      assembly: box(find(".assembly-host")), row: box(lineup), garden: box(find("#garden > span")),
    };
    const row = box(track);
    const works = [...track.querySelectorAll<HTMLElement>(".work-art")].map(box);
    const y = Math.min(...works.map((o) => o.y)) - row.y - 46 + RAIL.above;
    const legs = { down: down(places), home: home(places), along: along(works.map((o) => ({ x: o.x - row.x, r: o.r - row.x })), track.scrollWidth, y) };
    // One ribbon holds the way down and the way home, a gap in arc length between them.
    const gap = legs.down.walk.length + 300;
    runs = {
      down: new Run(legs.down, "y", runs?.down.head ?? 0),
      home: new Run(legs.home, "y", runs?.home.head ?? 0),
      along: new Run(legs.along, "x", runs?.along.head ?? 0),
      gap,
    };
    page.resize(width, Math.round(screen * 1.7));
    page.lay(
      [...legs.down.walk.ribs, ...legs.home.walk.ribs.map((q) => ({ ...q, s: q.s + gap }))],
      [...legs.down.stretches, ...legs.home.stretches.map((s) => ({ ...s, from: s.from + gap, to: s.to + gap }))],
    );
    rail.resize(track.scrollWidth + 60, RAIL.height);
    rail.lay(legs.along.walk.ribs, legs.along.stretches);
    top = -Infinity;
    stale = true;
  };

  const due = beat();
  let asked = 0;
  let then = 0;
  let moving = false;
  let tilt = 0;
  const wake = () => {
    asked ||= requestAnimationFrame(frame);
  };
  // The line is drawn on the beat. The pen is only moved, so it is moved on every frame and keeps to the line as the
  // page scrolls under it.
  const frame = (now: number) => {
    asked = 0;
    const room = innerWidth >= ROOM;
    page.canvas.hidden = !room;
    // For less motion the row is a strip to swipe, which clips what lies above it.
    rail.canvas.hidden = !room || (calm && slides);
    if (!room || !runs) {
      pen.classList.remove("on");
      then = 0;
      return;
    }
    const { down, home, along, gap } = runs;
    const y = scrollY;
    const eye = y + screen * DOWN;
    const row = lineup.getBoundingClientRect();
    const strip = track.getBoundingClientRect();
    const inRow = row.top < screen * 0.5;
    const onBeat = due(now);
    const dt = Math.min(0.05, then ? (now - then) / 1000 : 1 / 60);
    if (onBeat) {
      then = now;
      moving = false;
      if (y > 24 && down.follow(eye, dt)) moving = true;
      // A row that stands still is crossed as it comes up the screen.
      const across = slides ? width * ACROSS - strip.left : (width * 1.1 * (screen * 0.5 - row.top)) / (screen * 0.5);
      if (inRow && along.follow(across, dt)) moving = true;
      if (eye > home.start.y && home.follow(eye - screen * 0.06, dt)) moving = true;

      if (y < top + screen * 0.1 || y > top + screen * 0.6) {
        top = Math.max(0, Math.round(y - screen * 0.35));
        page.move(top);
        stale = true;
      }
      const head = home.head ? gap + home.head : down.head;
      if (stale || head !== drawn.page) page.draw(head);
      const near = row.top < screen * 1.2 && row.bottom > -screen * 0.2;
      if (near && (stale || along.head !== drawn.rail)) rail.draw(along.head);
      drawn = { page: head, rail: near ? along.head : stale ? -1 : drawn.rail };
      stale = false;
    }

    const onRail = !home.head && along.head > 0 && inRow && !rail.canvas.hidden;
    const run = home.head ? home : onRail ? along : down.head ? down : null;
    if (run) {
      const at = run.tip();
      const [px, py] = onRail ? [at.x + strip.left, at.y - RAIL.above + strip.top] : [at.x, at.y - y];
      // It is put down once it has drawn the rule under the last title.
      pen.classList.toggle("on", px > -40 && px < width + 40 && !home.done);
      take(at.hand);
      if (onBeat) tilt += (at.tx * 7 - tilt) * (1 - Math.exp(-dt * 9));
      pen.style.transform = `translate(${px}px, ${py}px) rotate(${tilt.toFixed(2)}deg)`;
    }
    if (moving || !onBeat) wake();
    else then = 0;
  };

  const again = () => {
    if (innerWidth >= ROOM) measure();
    wake();
  };
  const relight = () => {
    for (const ribbon of [page, rail]) ribbon.light(root.dataset.theme === "night");
    stale = true;
    wake();
  };
  relight();
  again();
  // The works make room for themselves as they load, a few at a time; the line is laid again once they are still.
  let wait = 0;
  let laid = "";
  const settle = () => {
    const now = `${innerWidth} ${innerHeight} ${work.offsetHeight} ${track.scrollWidth}`;
    if (now === laid) return;
    laid = now;
    clearTimeout(wait);
    wait = setTimeout(again, 160);
  };
  const sizes = new ResizeObserver(settle);
  for (const el of [work, track]) sizes.observe(el);
  addEventListener("resize", settle);
  addEventListener("scroll", wake, { passive: true });
  new MutationObserver(relight).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  font.then((family) => {
    rail.letters(family);
    stale = true;
    wake();
  }, () => {}); // without the font that stretch is left blank
}
