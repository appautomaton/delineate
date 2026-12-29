// Takes from the drawings just the letters the card shows, at a few places of each face, for the browser to run between.
//
// A letter swells along the weights and grows its serifs along SERF, where its face has it; everything else stands where the
// web font holds it, at the largest size's drawing. It is taken at the lightest, the regular and the heaviest weight, and
// halfway between two of them wherever a straight run would leave the drawing by more than an eye could miss.

import { build, type Built, type Face, type Location } from "../src/face.ts";
import type { CubicSegment, Point } from "../src/sfnt/types.ts";
import { FACES } from "../faces/index.ts";
import type { Baked, BakedLetter } from "./letters.js";
import { pack } from "./pack.ts";
import { SHOWN } from "./shown.ts";

/** How far, in thousandths of an em, a point may stray from its drawing between two of the places it is taken at. */
const STRAY = 2.4;
/** Ends shorter than this in every drawing are square, and their corners are left out. */
const SHARP = 0.01;

type Any = Face<any, any>;

const axis = (face: Any, tag: string) => face.axes.find((a) => a.tag === tag);

function place(face: Any, wght: number, SERF: number): Location {
  const size = axis(face, "opsz");
  return { ...Object.fromEntries(face.axes.map((a) => [a.tag, a.default])), ...face.targets.web?.pin, ...(size && { opsz: size.max }), wght, ...(axis(face, "SERF") && { SERF }) };
}

function drawn(face: Any, char: string, wght: number, SERF: number): Built {
  const glyph = face.glyphs.find((g) => g.unicode === char.codePointAt(0));
  if (!glyph) throw new Error(`${face.family} has no "${char}"`);
  return build(face, glyph, face.resolve(place(face, wght, SERF), face.design));
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const points = (s: CubicSegment) => (s.type === "line" ? [s.to] : [s.c1, s.c2, s.to]);
const numbers = ({ contours, advance }: Built) => [...contours.flatMap((c) => [c.start, ...c.segments.flatMap(points)]).flatMap((p) => [p.x, p.y]), advance];

/** The weights a face is taken at, so that no letter strays between them. */
function weights(face: Any, chars: string[]): number[] {
  const { min, default: middle, max } = axis(face, "wght")!;
  const at = new Map<string, number[]>();
  const all = (char: string, w: number, s: number) => {
    const key = `${char}${w}/${s}`;
    return at.get(key) ?? at.set(key, numbers(drawn(face, char, w, s))).get(key)!;
  };
  const strays = (char: string, from: number, to: number) => [0.25, 0.5, 0.75].some((t) => [0, 50, 100].some((s) => {
    const w = from + (to - from) * t;
    const run = (w: number) => all(char, w, 0).map((v, i) => v + ((all(char, w, 100)[i] - v) * s) / 100);
    const [a, b, real] = [run(from), run(to), numbers(drawn(face, char, w, s))];
    if (a.length !== real.length || b.length !== real.length) throw new Error(`${face.family}'s "${char}" is not drawn alike at every weight`);
    return real.some((v, i) => Math.abs(a[i] + (b[i] - a[i]) * t - v) > STRAY);
  }));
  const between = (from: number, to: number): number[] => {
    const half = Math.round((from + to) / 2);
    return half - from > 25 && chars.some((c) => strays(c, from, to)) ? [...between(from, half), ...between(half, to)] : [from];
  };
  const stops = [...new Set([min, middle, max])];
  return [...stops.slice(1).flatMap((to, i) => between(stops[i], to)), max];
}

/** A letter's strokes, in the order they are made, and its points at every place it is taken at. */
function letter(places: Built[], weights: number[]): BakedLetter {
  const rows: number[][] = places.map(() => []);
  // Puts down part of a contour and returns the kinds of its segments. A square corner is an arc in the drawing too, of no
  // length, and is left out.
  const keep = (contour: number, from: number, to: number): string => {
    let kinds = "";
    for (let i = from; i < to; i++) {
      const parts = places.map(({ contours }) => {
        const { start, segments } = contours[contour];
        return { before: i ? segments[i - 1].to : start, points: points(segments[i]) };
      });
      if (parts.every(({ before, points }) => points.every((q) => apart(q, before) < SHARP))) continue;
      parts.forEach(({ points }, k) => rows[k].push(...points.flatMap((q) => [q.x, q.y])));
      kinds += places[0].contours[contour].segments[i].type === "line" ? "l" : "c";
    }
    return kinds;
  };
  const begin = (contour: number) => places.forEach(({ contours }, k) => rows[k].push(contours[contour].start.x, contours[contour].start.y));

  let at = 0;
  const strokes = places[0].strokes.map(({ ribs, closed, ungraded }) => {
    const spans = closed ? ribs.length : ribs.length - 1;
    if (closed) {
      // A ring is two contours, and which comes first goes by the way it turns. The one that runs with the stroke is taken first.
      const along = apart(places[0].contours[at].segments[0].to, ribs[1].l) < SHARP ? at : at + 1;
      const sides = [along, 2 * at + 1 - along].map((contour) => (begin(contour), keep(contour, 0, spans)));
      at += 2;
      return `o${sides.join("/")}`;
    }
    // Across an end there are three segments: a corner, the cut, a corner.
    begin(at);
    const ends = [0, spans, spans + 3, 2 * spans + 3, 2 * spans + 6];
    const parts = ends.slice(1).map((end, i) => keep(at, ends[i], end));
    at += 1;
    return `${ungraded ? "+" : ""}${parts.join("/")}`;
  });
  places.forEach(({ advance }, k) => rows[k].push(advance));
  return { strokes: strokes.join(" "), points: pack(rows.map((row) => row.map(Math.round)), weights) };
}

function kerning(face: Any, places: Location[], pairs: string[]): Baked["kerning"] {
  const tables = places.map((p) => face.kerning?.(p));
  const name = (char: string) => face.glyphs.find((g) => g.unicode === char.codePointAt(0))!.name;
  const among = (classes: Record<string, string[]>, char: string) => Object.keys(classes).find((c) => classes[c].includes(name(char)));
  return Object.fromEntries(pairs.map((pair) => [pair, tables.map((t) => Math.round(t?.pairs.find(([l, r]) => l === among(t.left, pair[0]) && r === among(t.right, pair[1]))?.[2] ?? 0))] as const).filter(([, values]) => values.some(Boolean)));
}

/** letters.js, for the sides in shown.ts. */
export function bake(): string {
  const baked: Record<string, Baked> = {};
  for (const key of new Set(SHOWN.map((side) => side.face))) {
    const face = FACES[key];
    const lines = SHOWN.filter((side) => side.face === key).flatMap((side) => side.lines);
    const chars = [...new Set(lines.join(""))];
    const at = weights(face, chars);
    const places = [0, 100].flatMap((serif) => at.map((w) => [w, serif] as const));
    baked[key] = {
      slant: face.slant ?? 0,
      weights: at,
      letters: Object.fromEntries(chars.map((char) => [char, letter(places.map(([w, s]) => drawn(face, char, w, s)), at)])),
      kerning: kerning(face, places.map(([w, s]) => place(face, w, s)), [...new Set(lines.flatMap((line) => [...line].slice(1).map((char, i) => line[i] + char)))]),
    };
  }
  return `// Written by ductus/card/bake.ts from the drawings. Not to be changed by hand.\nexport const BAKED = ${JSON.stringify(baked)};\n`;
}
