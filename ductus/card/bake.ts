// Takes from the drawings just the letters the card shows, at a few places of each face, for the browser to run between.
//
// A letter swells along the weights and grows its serifs along SERF, where its face has it; everything else stands where the
// web font holds it, at the largest size's drawing. It is taken at the lightest, the regular and the heaviest weight, at every design the
// serif's axis names, and halfway between two of either wherever a straight run would leave the drawing by more than an eye could miss.

import { build, type Built, type Face, type Location } from "../src/face.ts";
import type { CubicSegment, Point } from "../src/sfnt/types.ts";
import { FACES } from "../faces/index.ts";
import type { Baked, BakedLetter } from "./letters.js";
import { pack } from "./pack.ts";
import { SHOWN } from "./shown.ts";

/** How far, in thousandths of an em, an outline may stray from its drawing between two weights it is taken at, and between two stops of the
    serif, which it runs past in a moment. */
const STRAY = 2.4;
const PASSING = 6;
/** Ends shorter than this in every drawing are square, and their corners are left out. */
const SHARP = 0.01;

type Any = Face<any, any>;

const axis = (face: Any, tag: string) => face.axes.find((a) => a.tag === tag);

function place(face: Any, wght: number, SERF: number): Location {
  const size = axis(face, "opsz");
  return { ...Object.fromEntries(face.axes.map((a) => [a.tag, a.default])), ...face.targets.web?.pin, ...(size && { opsz: size.max }), wght, ...(axis(face, "SERF") && { SERF }) };
}

/** A letter's glyph. One that changes its form as the serif grows is shown from the start in the form it comes to: there is nothing halfway. */
function glyph(face: Any, char: string) {
  const plain = face.glyphs.find((g) => g.unicode === char.codePointAt(0));
  if (!plain) throw new Error(`${face.family} has no "${char}"`);
  return plain.changes ? { ...plain, draw: plain.changes.into } : plain;
}

function drawn(face: Any, char: string, wght: number, SERF: number): Built {
  const { strokes, contours, advance } = build(face, glyph(face, char), face.resolve(place(face, wght, SERF), face.design));
  // A stroke of the form it is not in lies hidden in the others, and the card has no use for it.
  let at = 0;
  const kept = strokes.map((s) => ({ s, own: contours.slice(at, (at += s.closed ? 2 : 1)) })).filter(({ s }) => !s.tucked);
  return { strokes: kept.map(({ s }) => s), contours: kept.flatMap(({ own }) => own), advance };
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const points = (s: CubicSegment) => (s.type === "line" ? [s.to] : [s.c1, s.c2, s.to]);
const numbers = ({ contours, advance }: Built) => [...contours.flatMap((c) => [c.start, ...c.segments.flatMap(points)]).flatMap((p) => [p.x, p.y]), advance];

/** An outline's segments as short straight ones, from its numbers; `kinds` are its contours' segments. */
function traced(row: number[], kinds: string[]): Point[][] {
  const point = (i: number): Point => ({ x: row[i], y: row[i + 1] });
  let at = 0;
  return kinds.flatMap((contour) => {
    at += 2;
    return [...contour].map((kind) => {
      const from = at - 2;
      at += kind === "c" ? 6 : 2;
      if (kind !== "c") return [point(from), point(from + 2)];
      const [a, b, c, d] = [0, 2, 4, 6].map((i) => point(from + i));
      return Array.from({ length: 13 }, (_, i) => {
        const t = i / 12, u = 1 - t, on = (k: "x" | "y") => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
        return { x: on("x"), y: on("y") };
      });
    });
  });
}

const off = (p: Point, line: Point[]) => Math.min(...line.slice(1).map((b, i) => {
  const a = line[i], [dx, dy] = [b.x - a.x, b.y - a.y], long = dx * dx + dy * dy;
  const t = long && Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / long));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}));

/** The designs the serif's axis goes through, from the first to the last; a face without one stands at 0 the whole way. */
const grownTo = (face: Any): number[] => [...new Set((axis(face, "SERF")?.stops ?? [{ value: 0 }, { value: 100 }]).map((s) => s.value))].sort((a, b) => a - b);

/** The weights and the stops of the serif a face is taken at, so that no letter strays between them. */
function stops(face: Any, chars: string[]): { weights: number[]; serifs: number[] } {
  const { min, default: middle, max } = axis(face, "wght")!;
  const thirds = [...new Set([min, middle, max])];
  const at = new Map<string, number[]>();
  const row = (char: string, w: number, s: number) => {
    const key = `${char}${w}/${s}`;
    return at.get(key) ?? at.set(key, numbers(drawn(face, char, w, s))).get(key)!;
  };
  const kinds = new Map(chars.map((char) => [char, drawn(face, char, middle, 0).contours.map((c) => c.segments.map((s) => (s.type === "line" ? "l" : "c")).join(""))]));
  // Whether a letter, run straight from a to b, leaves its drawing by more than `most` on the way.
  const strays = (char: string, most: number, a: readonly [number, number], b: readonly [number, number]) => [0.25, 0.5, 0.75].some((t) => {
    const [from, to, real] = [row(char, ...a), row(char, ...b), row(char, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)];
    if (from.length !== real.length || to.length !== real.length) throw new Error(`${face.family}'s "${char}" is not drawn alike at every weight`);
    const run = from.map((v, i) => v + (to[i] - v) * t), lines = traced(real, kinds.get(char)!);
    return Math.abs(run.at(-1)! - real.at(-1)!) > most || traced(run, kinds.get(char)!).some((line, i) => line.some((p) => off(p, lines[i]) > most));
  });
  const between = (from: number, to: number, least: number, bad: (from: number, to: number) => boolean): number[] => {
    const half = Math.round((from + to) / 2);
    return half - from > least && bad(from, to) ? [...between(from, half, least, bad), ...between(half, to, least, bad)] : [from];
  };
  const named = grownTo(face);
  const heavier = (a: number, b: number) => chars.some((c) => named.some((s) => strays(c, STRAY, [a, s], [b, s])));
  const weights = [...thirds.slice(1).flatMap((to, i) => between(thirds[i], to, 25, heavier)), max];
  const grown = (a: number, b: number) => chars.some((c) => thirds.some((w) => strays(c, PASSING, [w, a], [w, b])));
  return { weights, serifs: [...named.slice(1).flatMap((to, i) => between(named[i], to, 10, grown)), named.at(-1)!] };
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
  const name = (char: string) => glyph(face, char).name;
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
    const { weights, serifs } = stops(face, chars);
    const places = serifs.flatMap((serif) => weights.map((w) => [w, serif] as const));
    baked[key] = {
      slant: face.slant ?? 0,
      weights,
      serifs: serifs.map((s) => s / serifs.at(-1)!),
      letters: Object.fromEntries(chars.map((char) => [char, letter(places.map(([w, s]) => drawn(face, char, w, s)), weights)])),
      kerning: kerning(face, places.map(([w, s]) => place(face, w, s)), [...new Set(lines.flatMap((line) => [...line].slice(1).map((char, i) => line[i] + char)))]),
    };
  }
  return `// Written by ductus/card/bake.ts from the drawings. Not to be changed by hand.\nexport const BAKED = ${JSON.stringify(baked)};\n`;
}
