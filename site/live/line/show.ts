// One pen draws one line down the whole page, a little ahead of the reader, changing its medium at every work. The
// scroll says how far it may go; the hand keeps its own speed on the way there, and never takes back what it drew.
//
// The line lies on three canvases. One is a little taller than the window and lies in the page, moving on when the window
// nears its edge. The other two lie in the row and slide with it: the rail over its works, and the tail, which takes the
// line down past the last of them. Nothing runs while nothing moves.

import { beat } from "../pace.ts";
import { STEP, type Rib, type Step, type Walk } from "./path.ts";
import { Ribbon, type Stretch } from "./ribbon.ts";
import { route, type Box, type Leg, type Places } from "./route.ts";
import { toolbox } from "./tools.ts";

// How far under the line the rail's canvas reaches, and how wide the tail's is.
const UNDER = 60;
const TAIL = 64;
// The hand's speed, px a second: at least the first, at most the last, and between them so many times the way to go.
const SPEED = { least: 90, most: 5200, eager: 4.2 };
// How far down the window the line is drawn to, as a share of its height, and how far across it along the row.
const DOWN = 0.66;
const ACROSS = 0.62;
// How many windows behind the reader the hand may fall before it leaves out what nobody is there to see drawn.
const BEHIND = 2.5;

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Where the works are stacked under their words, and whether a row too wide for the page can slide as the page scrolls.
const beside = matchMedia("(min-width: 64rem)");
const slides = !calm && CSS.supports("animation-timeline: view()");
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
  /** How far to draw it. The line thins towards the hand, and once the hand has gone on it no longer does. */
  get shown(): number {
    return this.done ? this.head + 100 : this.head;
  }

  /** Takes the head on for `dt` seconds towards where the line reaches `place`, and says whether it moved. It is never
      left further behind than `most`. */
  follow(place: number, dt: number, most: number): boolean {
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
    else if (gap > most) this.head = aim - most;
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
  const band = find(".lineup-frame");
  const track = find(".lineup-track");
  const work = find("#work");
  const canvas = (id: string, parent: Element) => {
    const made = Object.assign(document.createElement("canvas"), { id });
    made.setAttribute("aria-hidden", "true");
    parent.append(made);
    return made;
  };

  const sheet = Object.assign(document.createElement("div"), { id: "line-sheet" });
  const page = new Ribbon(canvas("line", sheet));
  const rail = new Ribbon(canvas("rail", track));
  const tail = new Ribbon(canvas("tail", track));
  const { element: pen, take } = toolbox();
  document.body.append(sheet, pen);

  // The three legs, and how far along the whole line the second and third begin. `slid` is how far the row goes.
  let runs: { down: Run; along: Run | null; home: Run; second: number; third: number; slid: number } | null = null;
  let [width, screen] = [0, 0];
  let top = -Infinity; // where the page's canvas starts
  let stale = true; // whether what is drawn is out of date, whatever the heads say
  let drawn = { page: -1, rail: -1 };

  const measure = () => {
    [width, screen] = [root.clientWidth, innerHeight];
    const row = box(lineup);
    const strip = box(track);
    const runsOn = lineup.classList.contains("is-run");
    const slid = runsOn && slides ? track.offsetWidth - width : 0;
    const places: Places = {
      width, margin: parseFloat(getComputedStyle(track).paddingLeft), stacked: !beside.matches, row,
      strip: runsOn && !slides ? null : {
        top: strip.y - row.y, h: slid ? band.offsetHeight : row.h, slid,
        works: [...track.querySelectorAll<HTMLElement>(".work-art")].map(box).map((o) => ({ x: o.x - strip.x, r: o.r - strip.x })),
      },
      call: box(find(".call")), cut: box(find("[data-cut-stage]")), moments: box(find(".moments-host")), mesh: box(find(".mesh-host")),
      assembly: box(find(".assembly-host")), cabinet: box(find(".cabinet-host")), garden: box(find("#garden > span")),
    };
    const legs = route(places);
    // The legs are numbered on from one another, so that a hand crosses from one to the next without a seam.
    const second = legs.down.walk.length;
    const third = second + (legs.along?.walk.length ?? 0);
    const on = ({ walk, stretches }: Leg, by: number): [Rib[], Stretch[]] =>
      [walk.ribs.map((q) => ({ ...q, s: q.s + by })), stretches.map((o) => ({ ...o, from: o.from + by, to: o.to + by, ...(o.folds && { folds: o.folds.map((f) => f + by) }) }))];
    runs = {
      down: new Run(legs.down, "y", runs?.down.head ?? 0),
      along: legs.along && new Run(legs.along, "x", runs?.along?.head ?? 0),
      home: new Run(legs.home, "y", runs?.home.head ?? 0),
      second, third, slid,
    };
    page.resize(width, Math.round(screen * 1.7));
    page.lay([on(legs.down, 0), on(legs.home, third)]);
    rail.canvas.hidden = tail.canvas.hidden = !legs.along;
    if (legs.along) {
      const above = strip.y - row.y;
      const { steps } = legs.along.walk;
      const [level, end] = [steps[steps.length >> 1].y, steps.at(-1)!];
      const deep = Math.round(level + UNDER);
      const laid = on(legs.along, second);
      rail.resize(track.offsetWidth, deep);
      rail.lay([laid]);
      rail.canvas.style.top = `${-above}px`;
      tail.resize(TAIL, Math.max(1, Math.round(end.y) - deep));
      tail.look(end.x - TAIL / 2, deep);
      tail.lay([laid]);
      tail.canvas.style.top = `${deep - above}px`;
      tail.canvas.style.left = `${end.x - TAIL / 2}px`;
    }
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
    if (!runs) return;
    const { down, along, home, second, third, slid } = runs;
    const y = scrollY;
    const eye = y + screen * DOWN;
    const row = lineup.getBoundingClientRect();
    const held = band.getBoundingClientRect();
    const left = track.getBoundingClientRect().left;
    const near = row.top < screen * 1.2 && row.bottom > -screen * 0.2;
    const onBeat = due(now);
    const dt = Math.min(0.05, then ? (now - then) / 1000 : 1 / 60);
    if (onBeat) {
      then = now;
      moving = false;
      const most = screen * BEHIND;
      // Each leg sets out when the one before it has arrived.
      if (y > 24 && down.follow(eye, dt, most)) moving = true;
      if (along && down.done && row.top < screen * 0.5) {
        // A row that slides is drawn a little ahead of the reader, and to its end while it rests. One that stands still is
        // crossed as it comes up the screen.
        const rest = (-row.top - slid) / ((row.height - held.height - slid) * 0.5);
        const across = row.bottom < screen * 0.5 ? Infinity
          : slid ? width * (ACROSS + (1.05 - ACROSS) * Math.min(1, Math.max(0, rest))) - left
          : (width * 1.1 * (screen * 0.5 - row.top)) / (screen * 0.5);
        if (along.follow(across, dt, most)) moving = true;
      }
      if ((along ?? down).done && eye > home.start.y && home.follow(eye - screen * 0.06, dt, most)) moving = true;

      if (y < top + screen * 0.1 || y > top + screen * 0.6) {
        top = Math.max(0, Math.round(y - screen * 0.35));
        page.move(top);
        stale = true;
      }
      const head = home.head ? third + home.shown : down.shown;
      if (stale || head !== drawn.page) page.draw(head);
      const across = second + (along?.shown ?? 0);
      if (along && near && (stale || across !== drawn.rail)) {
        rail.draw(across);
        tail.draw(across);
      }
      drawn = { page: head, rail: near ? across : stale ? -1 : drawn.rail };
      stale = false;
    }

    const run = home.head ? home : along?.head ? along : down.head ? down : null;
    if (run) {
      const at = run.tip();
      const [px, py] = run === along ? [at.x + left, at.y + (slid ? held : row).top] : [at.x, at.y - y];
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
    measure();
    wake();
  };
  const relight = () => {
    for (const ribbon of [page, rail, tail]) ribbon.light(root.dataset.theme === "night");
    stale = true;
    wake();
  };
  relight();
  again();
  // The works make room for themselves as they load, a few at a time; the line is laid again once they are still.
  let wait = 0;
  let laid = "";
  const settle = () => {
    const now = `${innerWidth} ${innerHeight} ${work.offsetHeight} ${track.offsetWidth} ${box(track).y}`;
    if (now === laid) return;
    laid = now;
    clearTimeout(wait);
    wait = setTimeout(again, 160);
  };
  const sizes = new ResizeObserver(settle);
  for (const el of [work, lineup, track]) sizes.observe(el);
  addEventListener("resize", settle);
  addEventListener("scroll", wake, { passive: true });
  new MutationObserver(relight).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  font.then((family) => {
    rail.letters(family);
    stale = true;
    wake();
  }, () => {}); // without the font that stretch is left blank
}
