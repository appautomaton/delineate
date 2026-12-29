/**
 * Spacing measured from a face's own drawings: every side is given the white that sets it off
 * from a plumb stem exactly as far as two plumb stems stand from each other.
 *
 *   measureSides(bodies, metrics, o)   the sidebearings of every body at one place
 *
 * The gap between two stems is the face's rhythm: `rhythm` of the white inside its own n (or H,
 * for capitals and figures) and a quarter of its stem, so the white between letters keeps pace
 * with the white inside them as weight and size move it, and heavy stems get the air they need. A side that is not plumb leaves white of its own. It is seen as
 * the kerning measure sees it (`kerning.ts`): in the letter's zone, closed at `slope` from the
 * ink above and below, and no deeper than `depth` of the gap. Its mean is taken off the side's
 * half of the gap, so a serif, a bowl, an arm and a stem all read as equally far.
 *
 * Two limits keep ink apart where the mean alone would not: a side comes no nearer its edge
 * than `least` of the gap, and ink outside the zone (f's hood, j's tail) hangs over it by no
 * more than `hang`.
 */

import { sidePoints, type Stroke } from '../glyph/stroke.ts';
import type { Body } from '../kit/spacing.ts';

export interface SideOptions {
  /** White between two stems, as a share of the white inside n (lowercase) or H (capitals, figures) and a quarter stem. */
  rhythm: { x: number; cap: number };
  /** Height of one band, font units. */
  band: number;
  slope: number;
  depth: number;
  least: number;
  hang: number;
  /** Letters that keep within their edges above and below the zone too: a serif on a tall stem's head is not a hood. */
  within?: RegExp;
}

export const SIDE_OPTIONS: Omit<SideOptions, 'rhythm' | 'least'> = { band: 5, slope: 1, depth: 0.75, hang: 0.32 };

type Edge = { lo: number; hi: number };

/** The ink's left and right extent in each band of `band` units from y0 up, or none. */
function extents(strokes: Stroke[], y0: number, y1: number, band: number): (Edge | null)[] {
  const n = Math.round((y1 - y0) / band);
  const out: (Edge | null)[] = Array.from({ length: n }, () => null);
  const put = (i: number, x: number) => {
    if (i < 0 || i >= n) return;
    const e = out[i];
    if (!e) out[i] = { lo: x, hi: x };
    else {
      e.lo = Math.min(e.lo, x);
      e.hi = Math.max(e.hi, x);
    }
  };
  const line = (ax: number, ay: number, bx: number, by: number) => {
    const steps = Math.max(1, Math.ceil(Math.abs(by - ay) / (band / 2)));
    for (let k = 0; k <= steps; k++) put(Math.floor((ay + ((by - ay) * k) / steps - y0) / band), ax + ((bx - ax) * k) / steps);
  };
  for (const s of strokes) {
    const sides = [sidePoints(s, 'l', 24).flat(), sidePoints(s, 'r', 24).flat()];
    for (const pts of sides) for (let k = 1; k < pts.length; k++) line(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y);
    if (!s.closed) for (const at of [0, -1]) line(sides[0].at(at)!.x, sides[0].at(at)!.y, sides[1].at(at)!.x, sides[1].at(at)!.y);
  }
  return out;
}

/** White inside a letter between its two stems, at height y (low, where an italic's arch has not yet left its stem), and a quarter of the first of them. */
function counter(body: Body, y: number): number {
  const xs = body.strokes.flatMap((s) => {
    const e = extents([s], y, y + 10, 10)[0];
    return e ? [e] : [];
  });
  xs.sort((a, b) => a.lo - b.lo);
  return xs.at(-1)!.lo - xs[0].hi + (xs[0].hi - xs[0].lo) / 4;
}

export interface Measured {
  /** Sidebearings from the body's own left and right edges. */
  sides: Record<string, [number, number]>;
  gap: { x: number; cap: number };
}

export function measureSides(
  bodies: { name: string; draw: (x0: number) => Body; zone: 'x' | 'cap' }[],
  heights: { x: number; cap: number },
  o: SideOptions,
): Measured {
  const find = (name: string) => bodies.find((b) => b.name === name)!.draw(0);
  const gap = { x: counter(find('n'), heights.x * 0.33) * o.rhythm.x, cap: counter(find('H'), heights.cap * 0.25) * o.rhythm.cap };
  const sides: Measured['sides'] = {};
  for (const { name, draw, zone } of bodies) {
    const body = draw(0);
    const g = gap[zone];
    const rows = extents(body.strokes, 0, heights[zone], o.band);
    const all = extents(body.strokes, -400, 1100, o.band).filter((e): e is Edge => e !== null);
    const side = (pick: (e: Edge) => number): { near: number; mean: number; far: number } => {
      const at = rows.map((e) => (e ? pick(e) : Infinity));
      // Light closes the white behind an overhang: each band is seen no deeper than its neighbours allow.
      for (let i = 1; i < at.length; i++) at[i] = Math.min(at[i], at[i - 1] + o.band * o.slope);
      for (let i = at.length - 2; i >= 0; i--) at[i] = Math.min(at[i], at[i + 1] + o.band * o.slope);
      const near = Math.min(...at);
      const mean = at.reduce((t, x) => t + Math.min(x - near, g * o.depth), 0) / at.length;
      return { near, mean, far: Math.min(...all.map(pick)) };
    };
    const hang = o.within?.test(name) ? 0 : o.hang;
    const bearing = (s: { near: number; mean: number; far: number }): number => {
      const own = Math.max(g / 2 - s.mean, g * o.least);
      // From the ink's nearest point in the zone to the edge, unless ink outside the zone would hang too far over.
      return Math.max(own - s.near, -g * hang - s.far);
    };
    const l = side((e) => e.lo);
    const r = side((e) => body.x1 - e.hi);
    sides[name] = [Math.round(bearing(l)), Math.round(bearing(r))];
  }
  return { sides, gap };
}
