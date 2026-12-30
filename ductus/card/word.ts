// The words on one side of the card, each letter at a weight of its own and with its serifs as far out as they have come.
// Outlines, advances and kerning are run between the places the letters were taken at (bake.ts), so a letter that swells
// pushes the rest of its line along, as it would in type.
//
// Lengths are in thousandths of an em, y up, until a word is traced. Nothing is made while it moves.

import { BAKED } from "./letters.js";
import { unpack } from "./pack.ts";
import type { Side } from "./shown.ts";

type Rows = readonly Float32Array[];
/** Part of a stroke's outline: its points begin at `from`, where the part before it ended; each segment is straight or curved. */
type Part = { from: number; curved: readonly boolean[] };
/** `spans` are the lengths of the segments down its first side, thin and without serifs. */
type Stroke = { ring: boolean; serif: boolean; parts: readonly Part[]; spans: readonly number[]; length: number };
type Letter = { strokes: readonly Stroke[]; length: number; rows: Rows; advance: number };

// How a hand writes: thousandths of an em a second, and how long after one letter it begins the next, in seconds.
const HAND = 3400;
const NEXT = 0.115;

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

function letter(face: string, char: string): Letter {
  const { letters, weights, serifs } = BAKED[face];
  const rows = unpack(letters[char].points, weights, serifs.length);
  const [thin] = rows;
  let at = 0;
  const strokes = letters[char].strokes.split(" ").map((said): Stroke => {
    const ring = said[0] === "o";
    const spans: number[] = [];
    const parts = said.replace(/^[o+]/, "").split("/").map((kinds, i): Part => {
      if (ring || !i) at += 2; // the point its contour begins at
      const part = { from: at - 2, curved: [...kinds].map((kind) => kind === "c") };
      for (const curved of part.curved) {
        const from = at - 2;
        at += curved ? 6 : 2;
        if (!i) spans.push(Math.hypot(thin[at - 2] - thin[from], thin[at - 1] - thin[from + 1]));
      }
      return part;
    });
    return { ring, serif: said[0] === "+", parts, spans, length: sum(spans) };
  });
  // Serifs are not written: on a thin letter they still lie inside the strokes they stand on.
  return { strokes, length: sum(strokes.filter((s) => !s.serif).map((s) => s.length)), rows, advance: at };
}

export class Word {
  /** How many letters it has, and which line each is on. */
  readonly length: number;
  readonly line: readonly number[];
  readonly lines: number;
  /** How heavy each is, from 0, the lightest, to 1, and how far its serifs are out: to be set by whoever moves it. */
  readonly weight: Float32Array;
  readonly serif: Float32Array;
  /** Where each stands on its line, and how wide it is. */
  readonly x: Float32Array;
  readonly width: Float32Array;
  /** How far up the first line reaches, how far up the highest of those under it, and how far down the last. */
  readonly top: number;
  readonly rise: number;
  readonly foot: number;
  /** How wide a line may be. The first begins at the left of it and the last ends at its right, and any between step across,
      so that a word on two lines fills a card from corner to corner; at nothing, every line begins at the left. */
  across = 0;
  /** How far it leans, as x to y. */
  readonly lean: number;
  /** How long it takes to write, in seconds. */
  readonly writing: number;

  readonly #letters: readonly Letter[];
  readonly #kerning: readonly (Rows | undefined)[]; // of each letter and the next on its line
  readonly #hang: readonly Rows[]; // the white a line begins with, taken back so that its ink stands at the edge however it swells,
  readonly #trail: readonly Rows[]; // and the white it ends with
  readonly #wide: Float32Array; // how wide each line is now
  readonly #stops: readonly number[];
  readonly #grown: readonly number[]; // the serif's own stops
  readonly #points: Float32Array; // of the letter being traced, in px
  // Where a letter stands: the first row it lies between, and how far to the next weight and to the serif's next stop.
  #row = 0;
  #heavier = 0;
  #serifed = 0;

  constructor({ face, lines }: Side) {
    const { slant, weights, serifs, kerning } = BAKED[face];
    const chars = lines.flatMap((said, line) => [...said].map((char, i) => ({ char, line, pair: char + said[i + 1] })));
    this.#letters = chars.map(({ char }) => letter(face, char));
    this.#kerning = chars.map(({ pair }) => kerning[pair]?.map((v) => Float32Array.of(v)));
    this.#stops = weights.map((w) => (w - weights[0]) / (weights.at(-1)! - weights[0]));
    this.#grown = serifs;
    this.#points = new Float32Array(Math.max(...this.#letters.map((l) => l.advance)));
    this.length = chars.length;
    this.line = chars.map(({ line }) => line);
    this.lines = lines.length;
    this.weight = new Float32Array(this.length);
    this.serif = new Float32Array(this.length);
    this.x = new Float32Array(this.length);
    this.width = new Float32Array(this.length);
    this.lean = Math.tan((slant * Math.PI) / 180);
    const on = (line: number) => this.#letters.filter((_, i) => this.line[i] === line);
    const across = (row: Float32Array, advance: number) => row.subarray(0, advance).filter((_, i) => i % 2 === 0);
    this.#hang = lines.map((_, line) => {
      const [{ rows, advance }] = on(line);
      return rows.map((row) => Float32Array.of(Math.min(...across(row, advance))));
    });
    this.#trail = lines.map((_, line) => {
      const { rows, advance } = on(line).at(-1)!;
      return rows.map((row) => Float32Array.of(row[advance] - Math.max(...across(row, advance))));
    });
    this.#wide = new Float32Array(this.lines);
    const heights = (line: number) => on(line).flatMap(({ rows, advance }) => rows.flatMap((row) => [...row.subarray(0, advance).filter((_, i) => i % 2)]));
    this.top = Math.max(...heights(0));
    this.rise = Math.max(0, ...lines.slice(1).flatMap((_, i) => heights(i + 1)));
    this.foot = Math.min(...heights(this.lines - 1));
    this.writing = Math.max(...this.#letters.map((l, i) => i * NEXT + l.length / HAND));
  }

  // Finds the place of `weight` and `serif` among those the letters were taken at.
  #stand(weight: number, serif: number): void {
    const stops = this.#stops, grown = this.#grown;
    let k = 0, j = 0;
    while (k < stops.length - 2 && weight > stops[k + 1]) k++;
    while (j < grown.length - 2 && serif > grown[j + 1]) j++;
    this.#row = j * stops.length + k;
    this.#heavier = (weight - stops[k]) / (stops[k + 1] - stops[k]);
    this.#serifed = (serif - grown[j]) / (grown[j + 1] - grown[j]);
  }

  #at(rows: Rows, i: number): number {
    const k = this.#row, slab = k + this.#stops.length, w = this.#heavier, s = this.#serifed;
    return (rows[k][i] * (1 - w) + rows[k + 1][i] * w) * (1 - s) + (rows[slab][i] * (1 - w) + rows[slab + 1][i] * w) * s;
  }

  /** Sets the letters along their lines, each as wide as it now is, and says how wide the widest line is. */
  set(): number {
    const { weight, serif, line } = this, wide = this.#wide;
    let x = 0;
    for (let i = 0; i < this.length; i++) {
      const { rows, advance } = this.#letters[i], kern = this.#kerning[i];
      this.#stand(weight[i], serif[i]);
      if (!i || line[i] !== line[i - 1]) x = -this.#at(this.#hang[line[i]], 0);
      this.x[i] = x;
      this.width[i] = this.#at(rows, advance);
      x += this.width[i];
      wide[line[i]] = x - this.#at(this.#trail[line[i]], 0);
      if (!kern) continue;
      this.#stand((weight[i] + weight[i + 1]) / 2, (serif[i] + serif[i + 1]) / 2);
      x += this.#at(kern, 0);
    }
    let widest = 0;
    for (let l = 0; l < this.lines; l++) widest = Math.max(widest, wide[l]);
    if (this.across && this.lines > 1) for (let i = 0; i < this.length; i++) this.x[i] += ((this.across - wide[line[i]]) * line[i]) / (this.lines - 1);
    return widest;
  }

  /** Adds the word to `c`'s path: `size` px to the em, from `left`, its first baseline at `base` and `leading` px from one to
      the next. `written` is how long a hand has been writing it, in seconds. */
  trace(c: CanvasRenderingContext2D, size: number, left: number, base: number, leading: number, written = Infinity): void {
    const p = this.#points, k = size / 1000;
    for (let i = 0; i < this.length; i++) {
      const { strokes, rows, advance, length } = this.#letters[i];
      const time = ((written - i * NEXT) * HAND) / length;
      if (time <= 0) continue;
      this.#stand(this.weight[i], this.serif[i]);
      const x = left + this.x[i] * k, y = base + this.line[i] * leading;
      for (let j = 0; j < advance; j += 2) {
        p[j] = x + this.#at(rows, j) * k;
        p[j + 1] = y - this.#at(rows, j + 1) * k;
      }
      let way = time < 1 ? ease(time) * length : Infinity;
      for (let j = 0; j < strokes.length && way > 0; j++) {
        const stroke = strokes[j];
        if (stroke.serif && time < 1) continue;
        if (way < stroke.length) this.#begun(c, stroke, way);
        else this.#whole(c, stroke);
        way -= stroke.length;
      }
    }
  }

  #whole(c: CanvasRenderingContext2D, { ring, parts }: Stroke): void {
    const p = this.#points;
    for (let i = 0; i < parts.length; i++) {
      const { from, curved } = parts[i];
      if (ring || !i) c.moveTo(p[from], p[from + 1]);
      for (let j = 0, at = from; j < curved.length; j++) at = this.#segment(c, at, curved[j]);
      if (ring || i === parts.length - 1) c.closePath();
    }
  }

  // A stroke as far as the hand has come with it: down one side, straight across, and back along the other.
  #begun(c: CanvasRenderingContext2D, { ring, parts, spans }: Stroke, way: number): void {
    const p = this.#points, down = parts[0], up = parts[ring ? 1 : 2], last = spans.length - 1;
    let span = 0;
    while (span < last && way > spans[span]) way -= spans[span++];
    const t = way / spans[span];
    let at = down.from;
    c.moveTo(p[at], p[at + 1]);
    for (let j = 0; j < span; j++) at = this.#segment(c, at, down.curved[j]);
    this.#piece(c, at, down.curved[span], 0, t);
    at = up.from;
    for (let j = 0; j < last - span; j++) at += up.curved[j] ? 6 : 2;
    at = this.#piece(c, at, up.curved[last - span], 1 - t, 1);
    for (let j = last - span + 1; j <= last; j++) at = this.#segment(c, at, up.curved[j]);
    c.closePath();
  }

  // Draws the segment that begins at the point `at`, and returns where it ends.
  #segment(c: CanvasRenderingContext2D, at: number, curved: boolean): number {
    const p = this.#points;
    if (curved) c.bezierCurveTo(p[at + 2], p[at + 3], p[at + 4], p[at + 5], p[at + 6], p[at + 7]);
    else c.lineTo(p[at + 2], p[at + 3]);
    return at + (curved ? 6 : 2);
  }

  // Draws on to where the segment is at `from`, and then the segment from there to where it is at `to`.
  #piece(c: CanvasRenderingContext2D, at: number, curved: boolean, from: number, to: number): number {
    const p = this.#points;
    if (curved) {
      c.lineTo(bloom(p, at, from, from, from), bloom(p, at + 1, from, from, from));
      c.bezierCurveTo(bloom(p, at, from, from, to), bloom(p, at + 1, from, from, to), bloom(p, at, from, to, to), bloom(p, at + 1, from, to, to), bloom(p, at, to, to, to), bloom(p, at + 1, to, to, to));
    } else {
      c.lineTo(mix(p[at], p[at + 2], from), mix(p[at + 1], p[at + 3], from));
      c.lineTo(mix(p[at], p[at + 2], to), mix(p[at + 1], p[at + 3], to));
    }
    return at + (curved ? 6 : 2);
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A cubic's blossom, which gives the handles of any piece of it. */
function bloom(p: Float32Array, i: number, r: number, s: number, t: number): number {
  const a = mix(p[i], p[i + 2], r), b = mix(p[i + 2], p[i + 4], r), c = mix(p[i + 4], p[i + 6], r);
  return mix(mix(a, b, s), mix(b, c, s), t);
}
