// Which of the works on the page is awake. A work lies on the paper as a faint print until the line comes up to it; there
// it soaks in, from the place the line touched, and begins to move. From then on one work moves at a time, the one the
// reader has before them, and the others come to rest where they are.
//
// A work that holds the GPU is made as the reader comes near and let go once they are well past, so the page never keeps
// more than a few WebGL contexts, of which a phone may have as few as eight. The rest are made once, and kept.

import { box } from "./place.ts";

/** What a work's card may do for the page. Each stands alone, and moves whenever it can be seen, unless it is told to rest. */
export type Card = {
  /** The line has just come up to it. */
  touch?(): void;
  /** Whether to come to rest, or to take up again from there. */
  rest?(on: boolean): void;
  destroy?(): void;
};
type Making = {
  /** Fetches what it is made of, and returns the making of it. */
  load: () => Promise<() => Card | void | Promise<Card | void>>;
  /** Whether it holds the GPU. */
  gpu?: boolean;
  /** Whether it moves only as the page scrolls, and so leaves the page to its neighbour. */
  still?: boolean;
};

type Work = Making & {
  name: string;
  el: HTMLElement;
  ready: ReturnType<Making["load"]> | null;
  card: Card | null;
  making: boolean;
  wanted: boolean;
  met: boolean;
  touched: boolean; // whether its card has been told
  lost: number; // how many times the GPU was taken from it
  top: number;
  middle: number;
  bottom: number;
  since: number; // when it was first seen waiting for the line
};

// How far off a work is made, and how far off let go, in windows.
const NEAR = 0.9;
const FAR = 1.2;
// How many that hold the GPU there may be at once, the nearest: the bouquet has three contexts of its own and the line one.
const MOST = 3;
// How long a work the line has just come up to keeps the page to itself, and how long one waits for a line that does not
// come, in ms.
const FIRST = 2800;
const PATIENCE = 1500;
// How much nearer another must be to take over, as a share of the window.
const HOLD = 0.06;
// Works side by side are as near as one another. Those within this much of the nearest, as a share of the window, have the
// page in turn, each for so long, in ms.
const ROW = 0.1;
const TURN = 6000;

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Works {
  readonly #works = new Map<string, Work>();
  readonly #turn: () => Promise<void>;
  #queue: Promise<void> = Promise.resolve();
  #lead: Work | null = null;
  #under: Work | null = null; // the pointer is on it
  #until = 0; // the lead is not to change before this
  #since = 0; // when it became the lead
  #turned = 0; // the timer of the next turn in a row
  #asked = 0;

  /** `turn` lets a frame go by, between two heavy pieces of work. */
  constructor(turn: () => Promise<void>) {
    this.#turn = turn;
    addEventListener("scroll", this.#ask, { passive: true });
    addEventListener("resize", this.#measure);
    new ResizeObserver(this.#measure).observe(document.querySelector("#work")!);
  }

  add(name: string, making: Making): void {
    const el = document.querySelector<HTMLElement>(`[data-work="${name}"]`)!;
    const work: Work = { ...making, name, el, ready: null, card: null, making: false, wanted: false, met: true, touched: false, lost: 0, top: 0, middle: 0, bottom: 0, since: 0 };
    this.#works.set(name, work);
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      this.#under = work;
      if (!work.met) this.meet(name, e.pageX, e.pageY);
      this.#ask();
    });
    el.addEventListener("pointerleave", () => {
      if (this.#under === work) this.#under = null;
      this.#ask();
    });
    // The browser may take the GPU away. A card that does not see to that itself is made again, unless it keeps happening.
    if (work.gpu) el.addEventListener("webglcontextlost", (e) => setTimeout(() => {
      if (e.defaultPrevented || !work.card || ++work.lost > 3) return;
      work.card.destroy?.();
      work.card = null;
      this.#ask();
    }), true);
    this.#measure();
  }

  /** The line is about to set out: what lies further down waits for it. What the reader has already seen stays as it is. */
  begin(): void {
    if (calm) return;
    for (const work of this.#works.values()) {
      if (work.top < scrollY + innerHeight) continue;
      work.met = false;
      work.el.classList.add("awaits");
    }
    this.#ask();
  }

  /** The line has come up to the work `name`, at a place on the page. */
  meet = (name: string, x: number, y: number): void => {
    const work = this.#works.get(name);
    if (!work || work.met) return;
    work.met = true;
    const o = box(work.el);
    work.el.style.setProperty("--ax", `${Math.round(x - o.x)}px`);
    work.el.style.setProperty("--ay", `${Math.round(y - o.y)}px`);
    work.el.classList.replace("awaits", "met");
    work.el.addEventListener("animationend", (e) => { if (e.animationName === "soak") work.el.classList.remove("met"); });
    this.#tell(work);
    if (work.top < scrollY + innerHeight && work.bottom > scrollY) {
      if (!work.still) this.#pass(work);
      this.#until = performance.now() + FIRST;
      setTimeout(this.#ask, FIRST);
    }
    this.#ask();
  };

  /** Has everything fetched, one after another, and makes what is made only once. `still` resolves when the reader is. */
  async warm(still: () => Promise<void>): Promise<void> {
    for (const work of this.#works.values()) {
      await still();
      await this.#ready(work).catch(reportError);
      if (work.gpu) continue;
      work.wanted = true;
      await this.#see(work);
    }
  }

  #ready(work: Work): ReturnType<Making["load"]> {
    return (work.ready ??= work.load());
  }

  // Makes a work that is wanted, or lets go of one that is not; one at a time, for each may hold up a frame.
  #see(work: Work): Promise<void> {
    if (work.making || work.wanted === !!work.card) return Promise.resolve();
    if (!work.wanted) {
      if (work.gpu) {
        work.card?.destroy?.();
        work.card = null;
      }
      return Promise.resolve();
    }
    work.making = true;
    return (this.#queue = this.#queue.then(async () => {
      try {
        const make = await this.#ready(work);
        await this.#turn();
        // The reader may have gone by in the meantime.
        if (!work.wanted) return;
        work.card = (await make()) ?? {};
        work.card.rest?.(!calm && work !== this.#lead);
        // A work let go and made again was told the first time.
        if (work.met) this.#tell(work);
      } catch (error) {
        reportError(error);
        work.card = {};
      } finally {
        work.making = false;
      }
      if (work.wanted !== !!work.card) void this.#see(work);
    }));
  }

  #tell(work: Work): void {
    if (work.touched || !work.card) return;
    work.touched = true;
    work.card.touch?.();
  }

  #measure = (): void => {
    for (const work of this.#works.values()) {
      const { y, b } = box(work.el);
      [work.top, work.middle, work.bottom] = [y, (y + b) / 2, b];
    }
    this.#ask();
  };

  #ask = (): void => {
    this.#asked ||= requestAnimationFrame(this.#look);
  };

  #look = (): void => {
    this.#asked = 0;
    const [top, screen, now] = [scrollY, innerHeight, performance.now()];
    const bottom = top + screen;
    const away = (work: Work) => Math.max(work.top - bottom, top - work.bottom) / screen;
    const kept = new Set([...this.#works.values()].filter((work) => work.gpu).sort((a, b) => away(a) - away(b)).slice(0, MOST));
    const seen: Work[] = [];
    const far = (work: Work) => Math.abs(work.middle - (top + screen * 0.5)) - (work === this.#lead ? screen * HOLD : 0);
    for (const work of this.#works.values()) {
      if (work.gpu && (!kept.has(work) || away(work) > FAR)) work.wanted = false;
      else if (away(work) < NEAR) work.wanted = true;
      void this.#see(work);

      const shown = Math.min(bottom, work.bottom) - Math.max(top, work.top);
      if (!work.met && shown > (work.bottom - work.top) * 0.4) {
        work.since ||= now;
        const { left, width } = work.el.getBoundingClientRect();
        if (now - work.since > PATIENCE) this.meet(work.name, left + width / 2, work.top);
        else setTimeout(this.#ask, PATIENCE - (now - work.since) + 20);
      }
      if (work.met && !work.still && shown > 0) seen.push(work);
    }
    const lead = this.#lead;
    let best = seen.length ? seen.reduce((a, b) => (far(b) < far(a) ? b : a)) : null;
    const row = seen.filter((work) => best && Math.abs(work.middle - best.middle) < screen * ROW);
    if (lead && row.length > 1 && row.includes(lead)) best = now - this.#since < TURN ? lead : row[(row.indexOf(lead) + 1) % row.length];
    const gone = !lead || lead.bottom < top || lead.top > bottom;
    if (this.#under?.met && !this.#under.still) this.#pass(this.#under);
    else if (gone || now >= this.#until) this.#pass(best);
    clearTimeout(this.#turned);
    if (row.length > 1 && !calm && !this.#under?.met) this.#turned = window.setTimeout(this.#ask, Math.max(200, this.#since + TURN - now + 20));
  };

  #pass(lead: Work | null): void {
    if (lead === this.#lead || calm) return;
    this.#lead?.card?.rest?.(true);
    this.#lead = lead;
    this.#since = performance.now();
    lead?.card?.rest?.(false);
  }
}
