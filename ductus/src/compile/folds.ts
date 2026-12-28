/**
 * Faults: where an outline is not the shape its strokes describe.
 *
 *   folds(contour): number                how many times the contour, flattened, crosses itself
 *   crossings(a, b): number               how many times two contours cross each other
 *   area(contour): number                 signed area, y up: negative runs clockwise
 *   faults(contours, strokes): string[]   every fault of one glyph's outline
 *   foldReport(face, design?)             every glyph at every master that has a fault
 *
 * Letters overlap between strokes by design; a single stroke's outline never should. When a
 * stroke is wider than the curve it turns through, its inner side folds back, and the fold
 * renders as a hairline of paper inside the ink; when a counter outgrows its bowl, it
 * crosses the outer contour. A stroke's contours also turn one way: an open stroke's runs
 * clockwise, a closed stroke's outer contour clockwise and its counter counter-clockwise, and
 * every rib holds `l` left of travel, so a swapped rib cannot reverse a contour unseen.
 */

import type { CubicContour, Point } from '../sfnt/types.ts';
import { centre, type Stroke } from '../glyph/stroke.ts';
import { cross, dir, dist, sub } from '../glyph/geometry.ts';
import { build, type Face } from '../face.ts';
import { sampled, type Master } from './compile.ts';

const STEPS = 8;
const FLAT_W0 = new Float64Array(STEPS);
const FLAT_W1 = new Float64Array(STEPS);
const FLAT_W2 = new Float64Array(STEPS);
const FLAT_W3 = new Float64Array(STEPS);
for (let i = 1; i <= STEPS; i++) {
  const t = i / STEPS;
  const u = 1 - t;
  FLAT_W0[i - 1] = u * u * u;
  FLAT_W1[i - 1] = 3 * u * u * t;
  FLAT_W2[i - 1] = 3 * u * t * t;
  FLAT_W3[i - 1] = t * t * t;
}

type Chunk = { pts: Point[]; x0: number; y0: number; x1: number; y1: number };

/** Each segment flattened into a polyline with its bounding box. */
function chunks(c: CubicContour): Chunk[] {
  const out: Chunk[] = [];
  let p = c.start;
  for (let si = 0; si < c.segments.length; si++) {
    const s = c.segments[si];
    let x0 = p.x;
    let x1 = p.x;
    let y0 = p.y;
    let y1 = p.y;
    let pts: Point[];
    if (s.type === 'line') {
      pts = [p, s.to];
      if (s.to.x < x0) x0 = s.to.x;
      if (s.to.x > x1) x1 = s.to.x;
      if (s.to.y < y0) y0 = s.to.y;
      if (s.to.y > y1) y1 = s.to.y;
    } else {
      pts = new Array<Point>(STEPS + 1);
      pts[0] = p;
      const p0x = p.x, p0y = p.y;
      const c1x = s.c1.x, c1y = s.c1.y;
      const c2x = s.c2.x, c2y = s.c2.y;
      const tox = s.to.x, toy = s.to.y;
      for (let i = 0; i < STEPS; i++) {
        const w0 = FLAT_W0[i], w1 = FLAT_W1[i], w2 = FLAT_W2[i], w3 = FLAT_W3[i];
        const x = w0 * p0x + w1 * c1x + w2 * c2x + w3 * tox;
        const y = w0 * p0y + w1 * c1y + w2 * c2y + w3 * toy;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        pts[i + 1] = { x, y };
      }
    }
    if (x1 - x0 + y1 - y0 > 1e-6) {
      out.push({ pts, x0, y0, x1, y1 });
    }
    p = s.to;
  }
  return out;
}

function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  const o = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = o(c, d, a);
  const d2 = o(c, d, b);
  const d3 = o(a, b, c);
  const d4 = o(a, b, d);
  return d1 * d2 < -1e-6 && d3 * d4 < -1e-6;
}

/** Crossings between the polylines of two chunk lists; within one list, neighbouring pieces never count. */
function count(as: Chunk[], bs: Chunk[], self: boolean): number {
  let n = 0;
  for (let i = 0; i < as.length; i++) {
    for (let j = self ? i : 0; j < bs.length; j++) {
      const a = as[i];
      const b = bs[j];
      if (a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0) continue;
      for (let k = 0; k < a.pts.length - 1; k++) {
        for (let l = self && i === j ? k + 2 : 0; l < b.pts.length - 1; l++) {
          if (crosses(a.pts[k], a.pts[k + 1], b.pts[l], b.pts[l + 1])) n++;
        }
      }
    }
  }
  return n;
}

export const folds = (c: CubicContour): number => {
  const cs = chunks(c);
  return count(cs, cs, true);
};

export const crossings = (a: CubicContour, b: CubicContour): number => count(chunks(a), chunks(b), false);

export function area(c: CubicContour): number {
  let sum = 0;
  for (const { pts } of chunks(c)) for (let k = 0; k < pts.length - 1; k++) sum += cross(pts[k], pts[k + 1]);
  return sum / 2;
}

/**
 * Every fault of one glyph: `contours` as the font draws them, `strokes` as the code drew them,
 * an open stroke giving one contour and a closed stroke two, outer first.
 */
export function faults(contours: readonly CubicContour[], strokes: readonly Stroke[]): string[] {
  const out: string[] = [];
  let k = 0;
  strokes.forEach((s, i) => {
    const own = contours.slice(k, (k += s.closed ? 2 : 1));
    if (own.some((c) => folds(c) > 0)) out.push(`stroke ${i} folds`);
    if (area(own[0]) > 0) out.push(`stroke ${i} ${s.closed ? 'outer contour' : 'contour'} runs counter-clockwise`);
    if (s.closed && area(own[1]) < 0) out.push(`stroke ${i} counter runs clockwise`);
    if (s.closed && crossings(own[0], own[1]) > 0) out.push(`stroke ${i} counter crosses its outer contour`);
    s.ribs.forEach((r, j) => {
      if (dist(r.l, r.r) > 1e-6 && cross(dir(centre(r).a), sub(r.l, r.r)) <= 0) out.push(`stroke ${i} rib ${j} has l right of travel`);
    });
  });
  return out;
}

/** A location as one reads it: the axes away from their default. */
export const where = (m: Master): string => Object.keys(m.normal).map((tag) => `${tag} ${m.user[tag]}`).join(', ') || 'default';

/** Every glyph of a face at every master: what is wrong with its outline there. */
export function foldReport<D, M>(face: Face<D, M>, design: D = face.design): { glyph: string; where: string; faults: string[] }[] {
  const found: { glyph: string; where: string; faults: string[] }[] = [];
  const { ms, metrics } = sampled(face, design);
  metrics.forEach((m, i) => {
    for (const def of face.glyphs) {
      const b = build(face as Face<unknown, M>, def, m);
      const f = faults(b.contours, b.strokes);
      if (f.length) found.push({ glyph: def.name, where: where(ms[i]), faults: f });
    }
  });
  return found;
}
