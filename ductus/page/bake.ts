// What the type page takes from the drawings themselves, where a font has only the shape of the ink: the strokes a letter is
// written in, where in weight and serif it was drawn and not computed, the white in and between its stems, and the facts of
// every file. All of it is read when the site is built, so the page is never behind the letters.

import { statSync } from "node:fs";
import { join } from "node:path";
import { FACES, SETS } from "../faces/index.ts";
import { build, type Built, type Location } from "../src/face.ts";
import { sidePoints } from "../src/glyph/stroke.ts";
import type { CubicContour } from "../src/sfnt/types.ts";
import type { Written } from "./written.d.ts";

/** Points along each span of a stroke's side. */
const FINE = 22;

// A letter of a face at a place, in the form the font shows there.
function letterAt(key: string, char: string, at: Location): Built {
  const face = FACES[key], place = { ...Object.fromEntries(face.axes.map((a) => [a.tag, a.default])), ...face.targets.web.pin, ...at };
  let name = face.glyphs.find((g) => g.unicode === char.codePointAt(0))?.name;
  if (!name) throw new Error(`${face.family} has no "${char}"`);
  const swap = face.features?.find((f) => f.when && place[f.when.axis] >= f.when.from);
  name = swap?.single?.[name] ?? name;
  return build(face, face.glyphs.find((g) => g.name === name)!, face.resolve(place, face.design));
}

/** Letters stroke by stroke, in the order they are written: each side a run of x and y, y down, in thousandths of an em. */
export function written(key: string, chars: string, at: Location): Written {
  return Object.fromEntries([...chars].map((char) => {
    const { strokes, advance } = letterAt(key, char, at);
    const side = (s: Built["strokes"][number], which: "l" | "r") => sidePoints(s, which, FINE).flatMap((span, i) => span.slice(i ? 1 : 0)).flatMap((p) => [+p.x.toFixed(1), +(-p.y).toFixed(1)]);
    return [char, { wide: advance, span: FINE, strokes: strokes.map((s) => ({ left: side(s, "l"), right: side(s, "r") })) }];
  }));
}

/** For each letter, the places between the corners of weight and serif where it has a drawing of its own. */
export function drawn(key: string, chars: string): Record<string, [wght: number, SERF: number][]> {
  const face = FACES[key], usual = Object.fromEntries(face.axes.map((a) => [a.tag, a.default]));
  return Object.fromEntries([...chars].map((char) => {
    const own = face.glyphs.find((g) => g.unicode === char.codePointAt(0))!.name;
    const swap = face.features?.find((f) => f.when && f.single?.[own]);
    // Each of two forms counts only where it is shown.
    const from = (name: string, shown: (serif: number) => boolean) => (face.braces?.[name] ?? []).filter((l) => !l.GRAD).map((l) => ({ ...usual, ...l })).filter((l) => shown(l.SERF)).map((l): [number, number] => [l.wght, l.SERF]);
    return [char, swap ? [...from(own, (v) => v < swap.when!.from), ...from(swap.single![own], (v) => v >= swap.when!.from)] : from(own, () => true)];
  }));
}

// Where a level line through an outline is in ink, from left to right.
function ink(contours: readonly CubicContour[], y: number): [number, number][] {
  const xs: { x: number; way: number }[] = [];
  for (const { start, segments } of contours) {
    const points = [start];
    for (const s of segments) {
      const a = points.at(-1)!;
      if (s.type === "line") points.push(s.to);
      else for (let k = 1; k <= 24; k++) {
        const t = k / 24, u = 1 - t, mix = (p: number, q: number, r: number, z: number) => u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * z;
        points.push({ x: mix(a.x, s.c1.x, s.c2.x, s.to.x), y: mix(a.y, s.c1.y, s.c2.y, s.to.y) });
      }
    }
    points.push(start);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      if (a.y > y !== b.y > y) xs.push({ x: a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y), way: a.y > y ? -1 : 1 });
    }
  }
  const out: [number, number][] = [];
  let [round, from] = [0, 0];
  for (const { x, way } of xs.sort((a, b) => a.x - b.x)) {
    if (!round) from = x;
    round += way;
    if (!round) out.push([from, x]);
  }
  return out;
}

/** The width of a stem of `n`, and of the white inside it and between two of them, in thousandths of an em. */
export function measure(key: string, char: string, at: Location): { stem: number; inside: number; between: number } {
  const { contours, advance } = letterAt(key, char, at), stems = ink(contours, char === "H" ? 200 : 180);
  const [first, last] = [stems[0], stems.at(-1)!];
  return { stem: Math.round(first[1] - first[0]), inside: Math.round(last[0] - first[1]), between: Math.round(advance - last[1] + first[0]) };
}

/** Two of a letter side by side as a drawing, the white inside the first and between the two laid in behind them; every such
    drawing is equally high, to be shown at one scale. */
export function whites(key: string, char: string, at: Location): { wide: number; svg: string } {
  const { contours, advance } = letterAt(key, char, at), stems = ink(contours, char === "H" ? 200 : 180), high = level(key, char, at);
  const [first, last] = [stems[0], stems.at(-1)!], n = (v: number) => +v.toFixed(1);
  const d = (dx: number) => contours.map((c) => `M${n(c.start.x + dx)} ${n(-c.start.y)}${c.segments.map((s) => (s.type === "line" ? `L${n(s.to.x + dx)} ${n(-s.to.y)}` : `C${[s.c1, s.c2, s.to].map((p) => `${n(p.x + dx)} ${n(-p.y)}`).join(" ")}`)).join("")}Z`).join("");
  const band = (kind: string, x: number, r: number) => `<rect class="${kind}" x="${n(x)}" y="${-high}" width="${n(r - x)}" height="${high}"/>`;
  return { wide: 2 * advance, svg: `<svg viewBox="0 -720 ${2 * advance} 740" style="--w: ${2 * advance}" aria-hidden="true">${band("inside", first[1], last[0])}${band("between", last[1], advance + first[0])}<path d="${d(0)}${d(advance)}"/></svg>` };
}

// The line a letter stands up to: the capitals' or the small letters'.
function level(key: string, char: string, at: Location): number {
  const face = FACES[key], { capHeight, xHeight } = face.vertical(face.resolve({ ...Object.fromEntries(face.axes.map((a) => [a.tag, a.default])), ...at }, face.design));
  return char === "H" ? capHeight : xHeight;
}

export type Facts = { family: string; style: string; file: string; varies: string; glyphs: number; pairs: number; bytes: number };

const PLAIN: Record<string, string> = { wght: "weight", SERF: "serif", opsz: "size", GRAD: "grade" };

/** What there is to say of each web font, `folders` being where its file may lie. */
export function facts(folders: readonly string[]): Record<string, Facts> {
  return Object.fromEntries(SETS.flat().map((key) => {
    const face = FACES[key], web = face.targets.web, axes = face.axes.filter((a) => !web.axes || web.axes.includes(a.tag));
    const usual = Object.fromEntries(face.axes.map((a) => [a.tag, a.default]));
    const bytes = folders.map((dir) => statSync(join(dir, `${key}.woff2`), { throwIfNoEntry: false })?.size).find(Boolean);
    if (!bytes) throw new Error(`there is no ${key}.woff2 to weigh`);
    return [key, {
      family: web.family, style: face.slant ? "Italic" : "Roman", file: `${key}.woff2`,
      varies: axes.map((a) => `${PLAIN[a.tag] ?? a.name} ${a.min} to ${a.max}`).join(", "),
      glyphs: face.glyphs.length, pairs: face.kerning?.(usual).pairs.length ?? 0, bytes,
    }];
  }));
}

/** Every character a face has, letters first and then figures and signs, each once. */
export function characters(key: string): string[] {
  const all = FACES[key].glyphs.flatMap((g) => (g.unicode && g.unicode > 32 && g.unicode !== 160 ? [String.fromCodePoint(g.unicode)] : []));
  const kind = (c: string) => [/[A-Z]/, /[a-z]/, /[0-9]/, /[^\p{L}]/u].findIndex((of) => of.test(c)) + 1 || 5;
  return [...new Set(all)].sort((a, b) => kind(a) - kind(b));
}
