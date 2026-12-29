// How a plate moves. Each shows one thing its font can do, as a place between 0 and 1 along a rail. Left alone it goes from
// one end to the other and back, resting at each; a hand anywhere over it takes the place from where it points, for the rail
// is as wide as the plate, and a rail is a slider for a finger or a keyboard. One plate moves at a time: the one nearest the
// middle of the window. A reader who asks for less motion moves them all by hand.

/** What the page's one loop drives. It says whether it wants the next frame too. */
export interface Act {
  host: HTMLElement;
  /** `front` is whether this is the plate that may move by itself. */
  step(dt: number, front: boolean): boolean;
}

export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const need = <E extends Element = HTMLElement>(host: ParentNode, what: string): E => {
  const found = host.querySelector<E>(what);
  if (!found) throw new Error(`the page has no ${what}`);
  return found;
};

const acts: Act[] = [];
const seen = new Set<Element>();
let [asked, then, due] = [0, 0, 0];
export const wake = (): void => {
  asked ||= requestAnimationFrame(frame);
};

const sight = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) seen[isIntersecting ? "add" : "delete"](target);
  wake();
});

export function perform(act: Act): void {
  acts.push(act);
  sight.observe(act.host);
}

// What a refresh may come early by, in ms, without its frame being left out.
const EARLY = 3.5;

function frame(now: number): void {
  asked = 0;
  if (document.hidden) return void (then = 0);
  const step = document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60;
  if (now + EARLY < due) return wake();
  due = due > now - step ? due + step : now + step;
  const dt = Math.min(0.1, then ? (now - then) / 1000 : 1 / 60);
  then = now;

  const shown = acts.filter((a) => seen.has(a.host)), middle = innerHeight / 2;
  const off = (a: Act) => {
    const { top, bottom } = a.host.getBoundingClientRect();
    return Math.max(top - middle, middle - bottom, 0);
  };
  const front = shown.length > 1 ? shown.map((a) => [a, off(a)] as const).sort((a, b) => a[1] - b[1])[0][0] : shown[0];
  let on = false;
  for (const act of shown) if (act.step(dt, act === front && !calm)) on = true;
  if (on) wake();
  else then = 0;
}
document.addEventListener("visibilitychange", wake);
addEventListener("scroll", wake, { passive: true });

/** How long a plate rests at each end, and how long after a hand has gone it moves by itself again, in seconds. */
const REST = 1.1;
const LINGER = 2.4;

export type Slide = {
  /** Draws the plate at `p` along its rail. What it returns is written out under the plate. */
  at(p: number): string;
  /** Seconds from one end to the other. */
  seconds?: number;
  /** Where it stands before anything moves, and for good where nothing may. */
  start?: number;
  /** Told as it leaves its first end again, having been to both. */
  round?(): void;
};

/** Builds a plate's rail and moves the plate along it. */
export function slide(host: HTMLElement, { at, seconds = 3.2, start = 0, round }: Slide): { to(p: number): void } {
  const rail = need(host, "[data-rail]"), said = host.querySelector("output");
  const [from, to] = rail.dataset.ends!.split(", ");
  const input = Object.assign(document.createElement("input"), { type: "range", min: "0", max: "100", step: "any", value: String(start * 100) });
  input.setAttribute("aria-label", rail.dataset.rail!);
  const ends = Object.assign(document.createElement("div"), { className: "ends" });
  ends.setAttribute("aria-hidden", "true");
  ends.append(...[from, to].map((t) => Object.assign(document.createElement("span"), { textContent: t })));
  const marks = (rail.dataset.stops ?? "0, 100").split(", ").map((x) => {
    const tick = document.createElement("i");
    tick.style.left = `${x}%`;
    return tick;
  });
  rail.append(...marks, input, ends);

  let p = start;
  let [goal, hand] = [0, false];
  let quiet = 0; // seconds left before it moves by itself
  let [way, rest, travel] = [start < 0.5 ? 1 : -1, 0.5, seconds]; // travel: how much of the way is behind it, in seconds
  const put = () => {
    input.value = String(p * 100);
    rail.style.setProperty("--p", String(p));
    const words = at(p);
    if (said && said.textContent !== words) said.textContent = words;
  };
  // The time at which a plate moving by itself would stand where a hand has left it.
  const resume = () => {
    const along = way > 0 ? p : 1 - p;
    travel = (Math.acos(1 - 2 * clamp(along)) / Math.PI) * seconds;
    rest = 0;
  };
  resume();
  if (start === 0 || start === 1) [travel, rest] = [0, 0.5];

  const reach = (x: number) => {
    const { left, width } = rail.getBoundingClientRect();
    [goal, hand] = [clamp((x - left) / width), true];
    wake();
  };
  const leave = () => {
    if (!hand) return;
    [hand, quiet] = [false, LINGER];
    resume();
    wake();
  };
  host.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !(e.target as Element).closest("button, a, [data-still]")) reach(e.clientX);
  });
  host.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && leave());
  input.addEventListener("input", () => {
    [p, hand, quiet] = [Number(input.value) / 100, false, LINGER];
    resume();
    put();
    wake();
  });

  put();
  perform({
    host,
    step(dt, front) {
      if (hand) {
        const gap = goal - p;
        if (Math.abs(gap) < 0.0004) return false;
        p += gap * (1 - Math.exp(-dt * 11));
        put();
        return true;
      }
      if (!front) return false;
      if (quiet > 0) return (quiet -= dt), true;
      if (rest > 0) return (rest -= dt), true;
      travel += dt;
      const along = (1 - Math.cos(Math.PI * clamp(travel / seconds))) / 2;
      p = way > 0 ? along : 1 - along;
      if (travel >= seconds) {
        [way, travel, rest] = [-way, 0, REST];
        if (way > 0) round?.();
      }
      put();
      return true;
    },
  });
  return {
    to(next) {
      [p, way, travel, rest, hand, quiet] = [next, 1, 0, 0, false, 0];
      put();
      wake();
    },
  };
}

/** A row of buttons, one of them pressed. */
export function choose(row: HTMLElement, names: readonly string[], chosen: (name: string, by: "hand" | "itself") => void, label = (name: string) => name): (name: string) => void {
  const buttons = names.map((name) => Object.assign(document.createElement("button"), { type: "button", textContent: label(name) }));
  const press = (name: string, by: "hand" | "itself") => {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(names[i] === name)));
    chosen(name, by);
  };
  buttons.forEach((b, i) => b.addEventListener("click", () => press(names[i], "hand")));
  row.append(...buttons);
  return (name) => press(name, "itself");
}
