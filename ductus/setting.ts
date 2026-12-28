// A line of words as drawings: where each letter stands, its outline, and the strokes it is made of, in the order they
// are made, each as its two sides. What a hand needs to write the word, where a font gives only the shape of the ink.

import { build, type Face, type Location } from "./src/face.ts";
import { sidePoints, type Role } from "./src/glyph/stroke.ts";
import type { Point } from "./src/sfnt/types.ts";

type Pt = [number, number];
/** The left and right side of a stroke in its direction of travel, point for point across from each other. */
export type Written = { role?: Role; left: Pt[]; right: Pt[] };
export type Letter = { outline: string; strokes: Written[] };

/** Points along each span of a stroke's side. */
const FINE = 14;

/**
 * Sets `text` on a baseline at y 0 from x 0, y down, `size` px to the em, kerned, with `tracking` in ems after each
 * letter, as the browser sets the same words. `at` is a place in the face's axes, in the units CSS gives them; what it
 * leaves out stands where the web font holds it. A character the face does not have is an error.
 */
export function setLine(face: Face<any, any>, text: string, { size, at = {}, tracking = 0 }: { size: number; at?: Location; tracking?: number }): { width: number; letters: Letter[] } {
  const place: Location = { ...Object.fromEntries(face.axes.map((a) => [a.tag, a.default])), ...face.targets.web?.pin, ...at };
  const metrics = face.resolve(place, face.design), k = size / 1000;
  const kerning = face.kerning?.(place);
  const classOf = (classes: Record<string, string[]>, glyph: string) => Object.keys(classes).find((c) => classes[c].includes(glyph));
  const kern = (a: string, b: string): number => {
    if (!kerning) return 0;
    const [l, r] = [classOf(kerning.left, a), classOf(kerning.right, b)];
    return kerning.pairs.find(([left, right]) => left === l && right === r)?.[2] ?? 0;
  };
  const letters: Letter[] = [];
  let x = 0, before = "";
  for (const char of text) {
    const glyph = face.glyphs.find((g) => g.unicode === char.codePointAt(0));
    if (!glyph) throw new Error(`${face.family} has no "${char}"`);
    if (before) x += kern(before, glyph.name) * k;
    const { contours, strokes, advance } = build(face, glyph, metrics), from = x;
    const pt = (p: Point): Pt => [from + p.x * k, -p.y * k];
    const say = (...points: Point[]) => points.map((p) => pt(p).map((v) => +v.toFixed(1)).join(" ")).join(" ");
    if (contours.length) {
      letters.push({
        outline: contours.map((c) => `M${say(c.start)}${c.segments.map((s) => (s.type === "line" ? `L${say(s.to)}` : `C${say(s.c1, s.c2, s.to)}`)).join("")}Z`).join(""),
        strokes: strokes.map((s) => ({ role: s.role, left: sidePoints(s, "l", FINE).flat().map(pt), right: sidePoints(s, "r", FINE).flat().map(pt) })),
      });
    }
    x += advance * k + tracking * size;
    before = glyph.name;
  }
  return { width: x, letters };
}
