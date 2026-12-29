// Ductus on delineate's page: a card that shows the faces drawn here, one word to a side. Its letters answer a hand as if
// pressed (press.ts), and a click turns it to its next side, a straight edge going across it at the italic's own angle. Left
// alone, a slow press goes along the word by itself, and the card turns when it comes to the end.
//
// It is one canvas, drawn only while something moves and can be seen: sixty times a second under a hand or while it turns,
// thirty when it moves by itself, and on every refresh where the page is set to its full pace. A reader who asks for less
// motion gets the whole family at once, standing: the letters go from thin to black and from sans to slab along the word.

import { Press } from "./press.ts";
import { SHOWN } from "./shown.ts";
import { Word } from "./word.ts";

/** What a page may tell the card: that its line has come up to it, and whether to come to rest. */
export type TypeCard = { touch(): void; rest(on: boolean): void; destroy(): void };

/** The room round the words, as a share of the card's height; the lines' distance, in ems, and the least there is from the foot of one
    to the highest letter of the next. */
const MARGIN = 0.06;
const LEADING = 0.7;
const CLEAR = 0.042;
/** How long the card takes to turn, in seconds. */
const TURN = 1;
/** How many letters a second the press goes by itself, and how far past the ends of the word before it comes back. */
const STROLL = 2.1;
const PAST = 2;
/** How long after a hand has gone the card waits before it moves by itself, and how long it takes to come to rest, in seconds. */
const LINGER = 3;
const SLOW = 0.7;
/** How far a pressed hand may slip and still have clicked, in px. */
const DRAWN = 14;
// What a refresh may come early by, in ms, without its frame being left out.
const EARLY = 3.5;

const root = document.documentElement;
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const towards = (at: number, to: number, step: number) => (at < to ? Math.min(to, at + step) : Math.max(to, at - step));

export function mountCard(host: HTMLElement): TypeCard {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.classList.add("type-card");
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d", { alpha: false })!;
  canvas.setAttribute("aria-hidden", "true");
  host.replaceChildren(canvas);

  const sides = SHOWN.map((side) => {
    const press = new Press(new Word(side));
    return { ...side, press, word: press.word, widest: press.widest(), apart: Math.max(LEADING, press.word.rise / 1000 + CLEAR), size: 0, left: 0, base: 0, leading: 0 };
  });
  type Shown = (typeof sides)[number];
  if (calm) for (const side of sides) {
    const { word } = side;
    for (let i = 0; i < word.length; i++) word.weight[i] = word.serif[i] = word.length > 1 ? i / (word.length - 1) : 1;
    side.widest = word.set();
  }

  let [width, height] = [0, 0]; // of the canvas, in its own pixels
  let up = 0; // the side that is up
  let next = 1; // the one it turns to,
  let turned = 0; // how far it has turned,
  let turning = 0; // whether on (1), back (-1) or not at all,
  let from: 1 | -1 = 1; // and whether from the left or the right

  const lay = (side: Shown) => {
    const margin = height * MARGIN, { word } = side;
    const deep = (word.top - word.foot) / 1000 + (word.lines - 1) * side.apart;
    side.size = Math.min((height - 2 * margin) / deep, (width - 2 * margin) / (side.widest / 1000));
    side.leading = side.size * side.apart;
    side.left = margin;
    word.across = ((width - 2 * margin) / side.size) * 1000;
    word.set();
    side.base = (height - deep * side.size) / 2 + (word.top / 1000) * side.size;
  };

  const put = ({ word, size, left, base, leading, day, night }: Shown, written?: number) => {
    const [ground, ink] = root.dataset.theme === "night" ? night : day;
    c.fillStyle = ground;
    c.fillRect(0, 0, width, height);
    c.fillStyle = ink;
    c.beginPath();
    word.trace(c, size, left, base, leading, written);
    c.fill();
  };
  const paint = () => {
    put(sides[up], written);
    if (!turning) return;
    const lean = (Math.max(sides[up].word.lean, sides[next].word.lean) * height) / 2;
    const gone = ease(turned), x = -lean + (width + 2 * lean) * (from > 0 ? gone : 1 - gone), beyond = from > 0 ? -lean : width + lean;
    c.save();
    c.beginPath();
    c.moveTo(beyond, 0);
    c.lineTo(x + lean, 0);
    c.lineTo(x - lean, height);
    c.lineTo(beyond, height);
    c.clip();
    put(sides[next]);
    c.restore();
  };

  let hand = false;
  let [hx, hy, wx, wy] = [0, 0, 0, 0]; // where it is, in the canvas's pixels, and where it was when last drawn
  let drawn = 0; // how far it has gone while pressed down, in the page's
  let went = -Infinity; // when it left
  let written = Infinity; // how long the word has been being written, in seconds
  let at = -PAST; // where the press that goes by itself is, in letters from the first,
  let way = 1; // which way it goes,
  let alone = 1; // and how strong it is
  let resting = false;
  let going = 1; // how fast the card's own time goes: at rest it slows to nothing
  let seen = false;

  /** Turns the card to its next side, from the left or the right; or back again, if it is still turning. */
  const turn = (side: 1 | -1) => {
    if (sides.length < 2) return;
    if (turning) turning = -turning;
    else {
      next = (up + 1) % sides.length;
      if (calm) {
        up = next;
        return paint();
      }
      sides[next].press.take(sides[up].press);
      [turned, turning, from] = [0, 1, side];
    }
    wake();
  };

  let [asked, timer, then, due] = [0, 0, 0, 0];
  const wake = () => {
    asked ||= requestAnimationFrame(frame);
  };
  const frame = (now: number) => {
    asked = 0;
    if (!seen || document.hidden) return void (then = 0);
    const busy = hand || now - went < LINGER * 1000; // a letter let go still answers the hand
    let writing = written < sides[up].word.writing;
    const step = root.dataset.pace === "full" ? 0 : 1000 / (busy || turning || writing ? 60 : 30);
    if (now + EARLY < due) return wake();
    due = due > now - step ? due + step : now + step;
    const dt = Math.min(0.1, then ? (now - then) / 1000 : 1 / 60);
    then = now;

    // What is begun is finished, at rest too: the writing and the turn do not go by the card's own time.
    if (writing) writing = (written += dt) < sides[up].word.writing;
    if (turning) {
      turned += (turning * dt) / TURN;
      if (turned >= 1) [up, written] = [next, Infinity];
      if (turned >= 1 || turned <= 0) turning = 0;
    }

    going = busy ? 1 : towards(going, resting ? 0 : 1, dt / SLOW);
    alone = towards(alone, busy ? 0 : 1, dt / 0.3);
    if (!busy && !writing && !turning) {
      at += way * STROLL * dt * going;
      if (way > 0 ? at > sides[up].word.length - 1 + PAST : at < -PAST) {
        turn(way > 0 ? -1 : 1);
        way = -way;
      }
    }

    let moving = false;
    for (const side of turning ? [sides[up], sides[next]] : [sides[up]]) {
      const { press, size, left, base, apart } = side, k = 1000 / size;
      if (hand && !writing) press.hand((wx - left) * k, (wy - base) * k, (hx - left) * k, (hy - base) * k, apart * 1000);
      if (alone && !writing) press.stroll(at, alone);
      if (press.move(dt * going)) moving = true;
    }
    [wx, wy] = [hx, hy];
    paint();

    if (turning || writing || (going && (moving || !busy))) return wake();
    then = 0;
    clearTimeout(timer);
    if (!hand && !resting) timer = window.setTimeout(wake, LINGER * 1000 - (now - went));
  };

  const feel = (e: PointerEvent) => {
    const k = width / canvas.clientWidth, [x, y] = [e.offsetX * k, e.offsetY * k];
    drawn = e.type === "pointermove" && e.buttons ? drawn + Math.hypot(x - hx, y - hy) / k : 0;
    [hx, hy] = [x, y];
    if (!hand) [wx, wy, hand] = [hx, hy, true];
    wake();
  };
  // It begins again from the first letter, a while after.
  const leave = () => {
    [hand, went, at, way] = [false, performance.now(), -PAST, 1];
    wake();
  };
  // A hand drawn across the letters pressed down is not a click.
  const click = (e: MouseEvent) => {
    if (drawn < DRAWN) turn(e.offsetX < canvas.clientWidth / 2 ? 1 : -1);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat) return;
    if (!hand) leave();
    turn(1);
  };
  const undo = new AbortController(), { signal } = undo;
  host.addEventListener("click", click, { signal });
  host.addEventListener("keydown", key, { signal });
  if (!calm) {
    for (const type of ["pointerenter", "pointerdown", "pointermove"] as const) host.addEventListener(type, feel, { signal });
    host.addEventListener("pointerleave", leave, { signal });
    document.addEventListener("visibilitychange", wake, { signal });
  }

  const sized = new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    [width, height] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
    if (!width || !height) return;
    [canvas.width, canvas.height] = [width, height];
    sides.forEach(lay);
    paint();
  });
  sized.observe(canvas);
  const lit = new MutationObserver(paint);
  lit.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  const near = new IntersectionObserver((entries) => {
    seen = entries.at(-1)!.isIntersecting;
    if (seen && !calm) wake();
  }, { threshold: 0.2 });
  near.observe(host);

  return {
    touch() {
      if (calm) return;
      [written, at, way] = [0, -1, 1];
      wake();
    },
    rest(on) {
      resting = on;
      if (!calm) wake();
    },
    destroy() {
      undo.abort();
      sized.disconnect();
      lit.disconnect();
      near.disconnect();
      cancelAnimationFrame(asked);
      clearTimeout(timer);
      host.replaceChildren();
    },
  };
}
