/**
 * Plane geometry for glyph construction, in font units with y up.
 *
 *   add sub mul dot cross len dist lerp      vector arithmetic on { x, y }
 *   dir(deg)                                 unit vector at an angle, degrees counter-clockwise from +x
 *   normal(d)                                d turned a quarter counter-clockwise: the left side of travel
 *   meet(p, d, q, e)                         where p + s·d crosses q + u·e, as { s, u }, or null if parallel
 *   pull(p0, d0, p1, d1, t0, t1)             the handles of a curve from p0 leaving along d0 to p1 arriving along d1
 */

import type { Point } from '../sfnt/types.ts';

export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
export const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x;
export const len = (a: Point): number => Math.hypot(a.x, a.y);
export const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const dir = (deg: number): Point => ({ x: Math.cos((deg * Math.PI) / 180), y: Math.sin((deg * Math.PI) / 180) });
export const normal = (d: Point): Point => ({ x: -d.y, y: d.x });
export const unit = (a: Point): Point => {
  const l = len(a);
  return l < 1e-12 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l };
};

export function meet(p: Point, d: Point, q: Point, e: Point): { s: number; u: number } | null {
  const den = cross(d, e);
  if (Math.abs(den) < 1e-9) return null;
  const w = sub(q, p);
  return { s: cross(w, e) / den, u: cross(w, d) / den };
}

/**
 * Handles by tension, as a type designer sets them: each handle runs along its tangent
 * toward the point where the two tangents meet, a fraction t of the way. That distance is
 * held between a third of the chord and the chord: where the tangents run parallel the
 * meeting point is far away and the chord rules; where it lies behind an end (an S-bend) or
 * right at it, the third does, so a handle never collapses into a corner. Each bound is
 * continuous, so a handle's length never jumps however the ends turn: a font interpolates
 * it, and a slider never makes it start.
 */
export function pull(p0: Point, d0: Point, p1: Point, d1: Point, t0: number, t1: number): { c1: Point; c2: Point } {
  const wx = p1.x - p0.x;
  const wy = p1.y - p0.y;
  const chord = Math.hypot(wx, wy);
  if (chord < 1e-9) return { c1: p0, c2: p1 };
  const ex = -d1.x;
  const ey = -d1.y;
  const den = d0.x * ey - d0.y * ex;
  const third = chord / 3;
  let s = chord;
  let u = chord;
  if (Math.abs(den) >= 1e-9) {
    const ds = Math.abs((wx * ey - wy * ex) / den);
    const du = Math.abs((wx * d0.y - wy * d0.x) / den);
    s = Math.min(chord, Math.max(ds, third));
    u = Math.min(chord, Math.max(du, third));
  }
  return {
    c1: { x: p0.x + d0.x * (s * t0), y: p0.y + d0.y * (s * t0) },
    c2: { x: p1.x - d1.x * (u * t1), y: p1.y - d1.y * (u * t1) },
  };
}
