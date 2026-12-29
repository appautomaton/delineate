/**
 * Anatomy: the parts letters are built from, for any face.
 *
 *   loop(p, outer, inner)                  a closed bowl from its outer box and its counter's (o)
 *   inset(box, side, top), ovals(...)      a counter's box inside an outer one; a curve's two ovals
 *   end(p, inner, outer, theta, o)         a terminal on a curve, where its outer contour runs θ off vertical
 *   spring(p, xe, y, o)                    where a curve leaves a stem: the cut joint
 *   arch(p, a)                             from a spring over a crown and down a leg (n, m)
 *   bowlRight(p, b)                        a bowl run into a stem on its right (d, q)
 *   neck(counter, outside), fit(...)       the narrowest ink between two whites; a part drawn to it
 *   archNeck(arch, edge), bowlNeck(...)    the neck where an arch or a bowl leaves its stem
 *   archEdge(arch)                         the edge an arch's leg and shoulder leave on their right (m)
 *   footNeck(bowl, xs, foot)               the neck where a bowl's foot runs up into its stem (a)
 *   legNeck(leg, y, from, outer)           the neck across a straight leg where it leaves a stroke above it (R)
 *   plate(p, ...)                          a bowl on a stem (D, B, P, R)
 *   hook(p, h)                             a bent pipe: a straight that turns into a level stub, cut plumb (t, j, y)
 *   openRound(p, box, side, top, up, down) an o opened on the right (c, C, G)
 *   serpentine(p, box, ..., up, down, o)   an S
 *   diagonal(...), across(w, dx, dy)       a straight stroke cut level or square; a level cut's reach
 *   square(cx, y0, size)                   a square dot
 *
 * Outer contours and counters are drawn separately, as a designer draws them, each with its
 * own extremes and tension; the counter's extremes move along their edges by the stress angle,
 * and their tangents never turn. Every part takes where it stands, how wide its strokes are
 * and the proportions that are a face's taste as arguments, and reads only the face's style
 * from a `Pen`. A part keeps its construction: which points it has and how they are tensioned.
 */

import { sidePoints, type Rib, type Stroke } from '../glyph/stroke.ts';
import { cross, dir } from '../glyph/geometry.ts';
import { flow } from './flow.ts';
import type { Point } from '../sfnt/types.ts';
import { S, cut, oval, ovalAt, ovalDegAtSlant, ovalDegAtY, ovalSlantShortfall, rib, type Box, type Oval } from './shapes.ts';

/**
 * What the anatomy draws with: a face's style at one place, the same for every part of every
 * letter. Widths and heights differ from part to part and are each part's arguments. A face
 * whose metrics carry these fields passes them as they are.
 */
export interface Pen {
  /** Tension of outer curves, and of counters. */
  t: number;
  ti: number;
  /** Stress, degrees: each counter turns counter-clockwise against its bowl. */
  stress: number;
  /** How wide a curve is where it springs from a stem: the cut joint. */
  join: number;
  /** Terminal cut: 0 level … 1 square to the stroke. */
  term: number;
}

/** How far the counter's extremes move along their edges for the stress angle. */
const lean = (p: Pen) => Math.tan((p.stress * Math.PI) / 180);

export function loop(p: Pen, o: Box, i: Box): Stroke {
  const k = lean(p);
  const cxo = (o.x0 + o.x1) / 2;
  const cyo = (o.y0 + o.y1) / 2;
  const cxi = (i.x0 + i.x1) / 2;
  const cyi = (i.y0 + i.y1) / 2;
  const rxi = (i.x1 - i.x0) / 2;
  const ryi = (i.y1 - i.y0) / 2;
  // Counter-clockwise from the bottom: the left of travel is the counter.
  return {
    role: 'bowl',
    closed: true,
    ribs: [
      { l: S(cxi + ryi * k, i.y0, 0, p.ti), r: S(cxo, o.y0, 0, p.t) },
      { l: S(i.x1, cyi + rxi * k, 90, p.ti), r: S(o.x1, cyo, 90, p.t) },
      { l: S(cxi - ryi * k, i.y1, 180, p.ti), r: S(cxo, o.y1, 180, p.t) },
      { l: S(i.x0, cyi - rxi * k, 270, p.ti), r: S(o.x0, cyo, 270, p.t) },
    ],
  };
}

/** The counter's box inside an outer box: `side` in from each side, `top` from the top and foot. */
export const inset = (o: Box, side: number, top: number): Box => ({ x0: o.x0 + side, x1: o.x1 - side, y0: o.y0 + top, y1: o.y1 - top });

/** The two ovals of a curve: outer, and the counter's inside it at the given side and top widths. */
export function ovals(p: Pen, o: Box, side: number, top: number): { outer: Oval; inner: Oval } {
  return { outer: oval(o.x0, o.x1, o.y0, o.y1, p.t), inner: oval(o.x0 + side, o.x1 - side, o.y0 + top, o.y1 - top, p.ti) };
}

/**
 * A bowl run into a stem on its right, whose left edge is `xs`: d and q, b and p mirrored.
 * The counter touches the stem's edge at `cy` only; the outer contour runs on into the stem,
 * to `deep` at `cy`, so it leaves the stem's edge with a notch above and below.
 */
export interface BowlRight {
  /** The outer contour's left, and the stem's left edge. */
  x0: number;
  xs: number;
  /** The bowl's left side, from the outer contour in to the counter, and its top and foot. */
  side: number;
  thin: number;
  /** The outer contour's foot and top, and the height where the counter touches the stem. */
  y0: number;
  y1: number;
  cy: number;
  /** How far into the stem the outer contour runs at `cy`, and how far past the stem's edge its top and foot are centred. */
  deep: number;
  reach: number;
}

export function bowlRight(p: Pen, b: BowlRight): Stroke {
  const { x0, xs, y0: bot, y1: top, cy, deep, thin } = b;
  const k = lean(p);
  const xi0 = x0 + b.side;
  const cxi = xi0 + (xs - xi0) * 0.5;
  const cxo = x0 + (xs + b.reach - x0) * 0.5;
  const ryi = (top - bot - 2 * thin) / 2;
  const rxi = (xs - xi0) / 2;
  return {
    role: 'bowl',
    closed: true,
    ribs: [
      { l: S(cxi + ryi * k, bot + thin, 0, p.ti), r: S(cxo, bot, 0, p.t) },
      { l: S(xs, cy + rxi * k, 90, 0.56), r: S(deep, cy, 90, p.t), joint: 'buried' },
      { l: S(cxi - ryi * k, top - thin, 180, p.ti), r: S(cxo, top, 180, p.t) },
      { l: S(xi0, cy - rxi * k, 270, p.ti), r: S(x0, cy, 270, p.t) },
    ],
  };
}

/**
 * The neck of a joint: the narrowest ink between the white inside a counter and the white
 * outside the letter, each given as points along its edge. A reader sees a joint's weight
 * here, not in any one rib, so a part that joins a stem is drawn to a neck, not to a rib width.
 */
export function neck(counter: Point[], outside: Point[]): number {
  let best = Infinity;
  for (let i = 0; i < counter.length; i++) {
    const px = counter[i].x;
    const py = counter[i].y;
    for (let j = 0; j < outside.length; j++) {
      const dx = px - outside[j].x;
      const dx2 = dx * dx;
      if (dx2 >= best) continue;
      const dy = py - outside[j].y;
      const d2 = dx2 + dy * dy;
      if (d2 < best) best = d2;
    }
  }
  return Math.sqrt(best);
}

/**
 * The value in [lo, hi] at which `measure`, rising with it, reaches `target`: how a part is
 * drawn to a measured quantity. Bracketed bisection followed by secant interpolation keeps the
 * answer smooth and continuous in every parameter, so a font interpolates it; a target out of
 * reach settles at the nearer end in one step.
 */
export function fit(target: number, lo: number, hi: number, measure: (v: number) => number): number {
  let a = lo;
  let b = hi;
  let fa = measure(a);
  if (fa >= target) return a;
  let fb = measure(b);
  if (fb <= target) return b;
  for (let i = 0; i < 9; i++) {
    const mid = (a + b) / 2;
    const fm = measure(mid);
    if (fm < target) {
      a = mid;
      fa = fm;
    } else {
      b = mid;
      fb = fm;
    }
  }
  return fb > fa ? a + ((target - fa) / (fb - fa)) * (b - a) : (a + b) / 2;
}

/** Squared distance from point (px, py) to line segment (ax, ay)-(bx, by). */
function ptSeg2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 1e-12 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const ex = px - (ax + dx * t);
  const ey = py - (ay + dy * t);
  return ex * ex + ey * ey;
}

/** Exact minimum distance between two non-intersecting open polylines. */
function polyDist(a: Point[], b: Point[]): number {
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return Infinity;
  let best = Infinity;
  if (nb === 1) {
    const q = b[0];
    for (let i = 0; i < na; i++) {
      const dx = a[i].x - q.x;
      const dy = a[i].y - q.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) best = d2;
    }
    return Math.sqrt(best);
  }
  for (let i = 0; i < na; i++) {
    const px = a[i].x;
    const py = a[i].y;
    for (let j = 0; j + 1 < nb; j++) {
      const d2 = ptSeg2(px, py, b[j].x, b[j].y, b[j + 1].x, b[j + 1].y);
      if (d2 < best) best = d2;
    }
  }
  for (let j = 0; j < nb; j++) {
    const qx = b[j].x;
    const qy = b[j].y;
    for (let i = 0; i + 1 < na; i++) {
      const d2 = ptSeg2(qx, qy, a[i].x, a[i].y, a[i + 1].x, a[i + 1].y);
      if (d2 < best) best = d2;
    }
  }
  return Math.sqrt(best);
}

/** Where a run of points first crosses the plumb line x, going from one side of it to the other. */
function meetsPlumb(run: Point[], x: number): Point | undefined {
  for (let k = 1; k < run.length; k++) {
    const a = run[k - 1];
    const b = run[k];
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) return { x, y: a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) };
  }
}

/** The x of a polyline rising through `edge` at height y; above its top, nothing is left of it. */
function edgeX(edge: Point[], y: number): number {
  if (y > edge[edge.length - 1].y) return -Infinity;
  for (let k = 1; k < edge.length; k++) {
    const a = edge[k - 1];
    const b = edge[k];
    if (y <= b.y) return b.y === a.y ? Math.min(a.x, b.x) : a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
  }
  return edge[edge.length - 1].x;
}

/** Slice of a y-monotone rising polyline `edge` between yLo and yHi (inclusive endpoints interpolated). */
function edgeSlice(edge: Point[], yLo: number, yHi: number): Point[] {
  const top = edge[edge.length - 1].y;
  const bot = edge[0].y;
  const lo = Math.max(bot, yLo);
  const hi = Math.min(top, yHi);
  if (lo > hi) return [];
  const out: Point[] = [{ x: edgeX(edge, lo), y: lo }];
  for (let k = 0; k < edge.length; k++) {
    const p = edge[k];
    if (p.y > lo && p.y < hi) out.push(p);
  }
  if (hi > lo) out.push({ x: edgeX(edge, hi), y: hi });
  return out;
}

/**
 * An arch's neck, where it leaves the ink on its left, whose edge rises through `edge`: a
 * stem's edge up to its top, or, for m's second arch, the middle stem's and the first arch's
 * shoulder above it (`archEdge`). From the counter (the edge just below the spring, and the
 * arch's inner side to its crown) to the outside (the arch's outer side where it has left that
 * ink, and the edge above where it leaves).
 */
export function archNeck(arch: Stroke, edge: Point[]): number {
  const inner = sidePoints(arch, 'r')[0];
  const outer = sidePoints(arch, 'l')[0];
  const past = (p: Point) => p.x - edgeX(edge, p.y);
  let k = -1;
  for (let i = 1; i < outer.length; i++) {
    if (past(outer[i - 1]) < 0 && past(outer[i]) >= 0) {
      k = i;
      break;
    }
  }
  const out: Point[] = [];
  if (k > 0) {
    const a = outer[k - 1];
    const b = outer[k];
    const pa = past(a);
    const pb = past(b);
    const t = Number.isFinite(pb) ? pa / (pa - pb) : 1;
    const exit = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    const above = edgeSlice(edge, exit.y, edge[edge.length - 1].y);
    for (let i = above.length - 1; i >= 1; i--) out.push(above[i]);
    out.push(exit);
    for (let i = k; i < outer.length; i++) out.push(outer[i]);
  } else {
    for (let i = 0; i < outer.length; i++) if (past(outer[i]) >= 0) out.push(outer[i]);
  }
  const below = edgeSlice(edge, inner[0].y - 40, inner[0].y);
  const counter = below.length ? [...below.slice(0, -1), ...inner] : inner;
  return polyDist(counter, out);
}

/** The edge an arch leaves on its right, rising from its leg's foot up its shoulder to the crown: where m's second arch springs from. */
export function archEdge(arch: Stroke): Point[] {
  const shoulder = sidePoints(arch, 'l')[1];
  const legTop = shoulder[shoulder.length - 1];
  return [{ x: legTop.x, y: 0 }, ...[...shoulder].reverse()];
}

/**
 * The neck of a bowl run into a stem on its right (`bowlRight`), at its top: from the counter's
 * upper side to the outer contour where it is still left of the stem's edge `xs`, and the
 * stem's edge above where the contour enters it, up to `top`.
 */
export function bowlNeck(bowl: Stroke, xs: number, top: number): number {
  const inner = sidePoints(bowl, 'l')[1];
  const outer = sidePoints(bowl, 'r')[1];
  const entry = meetsPlumb(outer, xs);
  const out: Point[] = [];
  if (entry && entry.y < top) out.push({ x: xs, y: top }, entry);
  for (let i = 0; i < outer.length; i++) if (outer[i].x <= xs) out.push(outer[i]);
  return polyDist(inner, out);
}

/**
 * The neck where a bowl's last span runs up into a stem on its right, as a's foot: from the
 * counter (the span's inner side, and the stem's edge `xs` above where it ends) to the outside
 * (the outer side where it is still left of the edge, and the edge below where the contour
 * enters the stem, down to `foot`).
 */
export function footNeck(bowl: Stroke, xs: number, foot: number): number {
  const inner = sidePoints(bowl, 'l', 24).at(-1)!;
  const outer = sidePoints(bowl, 'r', 24).at(-1)!;
  const out: Point[] = [];
  for (let i = 0; i < outer.length; i++) if (outer[i].x <= xs) out.push(outer[i]);
  const entry = meetsPlumb(outer, xs);
  if (entry && entry.y > foot) out.push(entry, { x: xs, y: foot });
  const end = inner[inner.length - 1];
  return polyDist([...inner, { x: xs, y: end.y + 40 }], out);
}

const lowerCache = new WeakMap<Point[], Point[]>();

function lowerOuter(outer: Point[]): Point[] {
  let cached = lowerCache.get(outer);
  if (cached) return cached;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (let i = 0; i < outer.length; i++) {
    const y = outer[i].y;
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }
  const yMid = (yMin + yMax) / 2;
  cached = outer.filter((p) => p.y < yMid).sort((a, b) => a.x - b.x);
  lowerCache.set(outer, cached);
  return cached;
}

/**
 * The neck of a straight leg leaving the underside of a stroke above it, as R's leaves its
 * bowl: the narrowest ink across the leg, from the white on its inside (its inner side below
 * the underside `y`, and the underside back to `from`) to the white on its outside (its outer
 * side where it has left the stroke, whose outer contour is `outer`, and that contour beyond).
 * The leg runs down and to the right, so its outer side is its left of travel.
 */
export function legNeck(leg: Stroke, y: number, from: number, outer: Point[]): number {
  const lower = lowerOuter(outer);
  const r0 = leg.ribs[0].r;
  const r1 = leg.ribs[leg.ribs.length - 1].r;
  const tr = r0.y !== r1.y ? Math.max(0, Math.min(1, (y - r0.y) / (r1.y - r0.y))) : 0;
  const top: Point = { x: r0.x + (r1.x - r0.x) * tr, y: r0.y + (r1.y - r0.y) * tr };
  const counter: Point[] = [{ x: from, y }, top, { x: r1.x, y: r1.y }];

  const l0 = leg.ribs[0].l;
  const l1 = leg.ribs[leg.ribs.length - 1].l;
  // Find where the straight outer edge l0->l1 crosses below `lower` (left-to-right polyline).
  let leaves: Point = { x: l0.x, y: l0.y };
  const dx = l1.x - l0.x;
  const dy = l1.y - l0.y;
  for (let i = 0; i + 1 < lower.length; i++) {
    const a = lower[i];
    const b = lower[i + 1];
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const den = dx * sy - dy * sx;
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a.x - l0.x) * sy - (a.y - l0.y) * sx) / den;
    const v = ((a.x - l0.x) * dy - (a.y - l0.y) * dx) / den;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      leaves = { x: l0.x + dx * u, y: l0.y + dy * u };
      break;
    }
  }
  const outside: Point[] = [{ x: l1.x, y: l1.y }, leaves];
  for (let i = 0; i < lower.length; i++) if (lower[i].x > leaves.x) outside.push(lower[i]);
  return polyDist(counter, outside);
}

/**
 * Where a curve leaves a stem whose inner edge is xe, at height y: its inner point stands on
 * the edge, rising at `inner` degrees, almost plumb; its outer point is inside the stem, the
 * joint's width away and `rise` of it higher, leaving at `lean` degrees, so the outer contour
 * notches out of the stem only where the curve has turned.
 */
export interface Spring {
  lean: number;
  inner: number;
  rise: number;
  /** The joint's width; absent, the pen's. */
  join?: number;
}

export function spring(p: Pick<Pen, 'join'>, xe: number, y: number, o: Spring): Rib {
  const join = o.join ?? p.join;
  return { l: S(xe - join, y + join * o.rise, o.lean, 0.5), r: S(xe - 0.5, y, o.inner, 0.56), round: 0, joint: 'spring' };
}

/**
 * An arch: from a spring on a stem's inner edge `xe`, over a crown, down a leg to the baseline.
 * The outer crown sits a little right of the counter's, so the arch leans into its leg; the
 * leg's curve begins low, its handle long, so the straight runs into the curve without a knee.
 */
export interface Arch {
  /** The joint it leaves the stem by, and the stem's inner edge. */
  spring: Rib;
  xe: number;
  /** The leg's left edge and its width. */
  xr: number;
  leg: number;
  /** The outer crown's height, the arch's thin there, and how far right of the counter's crown the outer crown sits. */
  top: number;
  thin: number;
  crown: number;
  /** Where the leg's outer side turns from straight to curve, and how much higher its inner side does. */
  legTop: number;
  rise: number;
}

export function arch(p: Pen, a: Arch): Stroke {
  const { xe, xr, leg, top, legTop } = a;
  const xIn = xe + (xr - xe) * 0.5;
  // The counter's arch starts at the crotch, higher than a bowl's middle, so its shorter span
  // takes five times the counter's extra tension to keep the same shoulder as the o's.
  const ti = p.ti + 5 * (p.ti - p.t);
  return {
    role: 'arch',
    ribs: [
      { ...a.spring, r: { ...a.spring.r, tout: ti } },
      { l: S(xIn + a.crown, top, 0, p.t + 0.03, p.t), r: S(xIn, top - a.thin, 0, ti) },
      { l: S(xr + leg, legTop, 270, undefined, p.t + 0.02), r: S(xr, legTop + a.rise, 270, undefined, ti), line: true },
      rib(xr + leg / 2, 0, 270, leg, { joint: 'free', terminal: 'stem' }),
    ],
  };
}

/** Where a terminal sits on its curve's two ovals, and how its cut runs. */
export interface EndAt {
  /** The quarter of the ovals it sits in: x and y each 1 or −1 from their centre. */
  at: readonly [1 | -1, 1 | -1];
  /** How long its cut is: the bowl's side. */
  side: number;
  /** Travel runs clockwise through the end. */
  cw?: boolean;
  innerLeft: boolean;
}

/**
 * A terminal on a curve, placed where its outer contour runs `theta` degrees off vertical: the
 * outer point is there on the outer oval, and the cut runs level from it into the stroke,
 * `side` long. Equal θ shows equal openness on bowls of any proportion. As an end opens up its
 * curve, the counter's oval would lengthen a level cut past the bowl's side; held to the side,
 * the stroke tapers into the end instead. Both points move smoothly with θ, so a font
 * interpolates them. The pen's `term` turns the cut about its outer point toward square to the
 * stroke.
 */
export function end(p: Pen, inner: Oval, outer: Oval, theta: number, o: EndAt): Rib {
  const po = ovalAt(outer, ovalDegAtSlant(outer, theta, o.at));
  // Level is straight in toward the counter; square to the stroke is along its normal there.
  const level = o.at[0] > 0 ? 180 : 0;
  const delta = ((((po.a + 90 - level) % 360) + 540) % 360) - 180;
  const u = dir(level + delta * p.term);
  const pi = { x: po.x + u.x * o.side, y: po.y + u.y * o.side };
  // The counter's side runs on as its oval does at that height.
  const ia = ovalAt(inner, ovalDegAtY(inner, pi.y, o.at[0])).a;
  const flipA = (a: number) => (o.cw ? a + 180 : a);
  const ip = S(pi.x, pi.y, flipA(ia), p.ti);
  const op = S(po.x, po.y, flipA(po.a), p.t);
  return o.innerLeft ? { l: ip, r: op, joint: 'free', terminal: 'curve' } : { l: op, r: ip, joint: 'free', terminal: 'curve' };
}

/**
 * A bent pipe: a straight stroke that turns tightly into a short level stub, cut plumb (t, f,
 * j, y, J). `from` is the stroke's first rib, its points on the straight's edges, and `a` its
 * direction of travel into the turn. Each side turns on its own corner, where its straight
 * edge meets the stub's: `outer` on the outside of the turn, `inner` on the counter's. It
 * leaves the straight `reach` before its corner and joins the stub as far after it, the
 * outside wide and the inside tight, so the stroke keeps its width round the bend. The stub
 * runs level from both turns to a plumb cut at `end`, right or left as `end` lies.
 */
export interface Hook {
  from: Rib;
  a: number;
  outer: { x: number; y: number };
  inner: { x: number; y: number };
  /** How far each side's turn begins before its corner and ends after it: outside, inside. */
  reach: [number, number];
  end: number;
}

export function hook(p: Pen, h: Hook): Stroke {
  const d = dir(h.a);
  const b = h.end < h.outer.x ? 180 : 0;
  const run = b === 0 ? 1 : -1;
  // Turning left, the counter is on the left of travel.
  const left = cross(d, dir(b)) > 0;
  const turn = (c: { x: number; y: number }, r: number, t: number, past: number) => ({
    from: S(c.x - d.x * r, c.y - d.y * r, h.a, t, t),
    to: S(c.x + run * r, c.y, b, t, t),
    end: S(h.end + run * past, c.y, b),
  });
  const cutBack = Math.abs(h.outer.y - h.inner.y) * 0.36 * p.term;
  const o = turn(h.outer, h.reach[0], p.t, cutBack / 2);
  const i = turn(h.inner, h.reach[1], p.ti, -cutBack / 2);
  const pick = (k: 'from' | 'to' | 'end') => (left ? { l: i[k], r: o[k] } : { l: o[k], r: i[k] });
  return {
    role: 'hook',
    ribs: [{ ...h.from, line: true }, pick('from'), { ...pick('to'), line: true }, { ...pick('end'), joint: 'free', terminal: 'curve' }],
  };
}

/** How a diagonal's end is cut: level, with this corner rounding (absent, the face's), or square to the stroke. */
export type DiagonalCut = Rib['round'] | 'square';

/**
 * A straight stroke from (x0, y0) to (x1, y1), each end cut level or square. Both ends are
 * free until `ends` says what they meet.
 */
export function diagonal(x0: number, y0: number, x1: number, y1: number, w: number, cuts?: { start?: DiagonalCut; end?: DiagonalCut }): Stroke {
  const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const at = (x: number, y: number, e: DiagonalCut | undefined): Rib => (e === 'square' ? rib(x, y, a, w, { round: 0, joint: 'free', terminal: 'diagonal' }) : cut(x, y, a, w, 0, { round: e, joint: 'free', terminal: 'diagonal' }));
  return { role: 'diagonal', ribs: [{ ...at(x0, y0, cuts?.start), line: true }, at(x1, y1, cuts?.end)] };
}

/** Horizontal extent of a level cut across a diagonal of width w running dx across and dy up. */
export const across = (w: number, dx: number, dy: number) => (w * Math.hypot(dx, dy)) / Math.abs(dy);

/** A square dot standing on y0. */
export const square = (cx: number, y0: number, size: number): Stroke => ({
  role: 'dot',
  ribs: [rib(cx, y0, 90, size, { line: true, joint: 'free', terminal: 'stem' }), rib(cx, y0 + size, 90, size, { joint: 'free', terminal: 'stem' })],
});

/**
 * An o opened on the right: c, C, and the round of G. Each end sits where the outer contour
 * runs its angle off vertical, `up` the upper's and `down` the lower's, cut level as long as the
 * side, so the aperture is one logic everywhere.
 */
export function openRound(p: Pen, box: Box, side: number, top: number, up: number, down: number): Stroke {
  const { outer, inner } = ovals(p, box, side, top);
  const ring = loop(p, box, inset(box, side, top)).ribs;
  return { role: 'bowl', ribs: [end(p, inner, outer, up, { at: [1, 1], side, innerLeft: true }), ring[2], ring[3], ring[0], end(p, inner, outer, down, { at: [1, -1], side, innerLeft: true })] };
}

/**
 * The s's spine in a box: an upper bowl and a lower, joined by a diagonal spine and faired as one curve (flow.ts), each end where
 * its bowl's outer contour runs its angle off vertical: `up` on the upper bowl's right, `down`
 * on the lower's left. s and S, and the $.
 */
export interface Serpentine {
  /** The spine's slant from the horizontal, degrees, and the height of its middle, a share of the box. */
  spine: number;
  waist: number;
  /** The upper bowl's width, and its left side's, against the lower's. */
  upper: number;
  upperSide: number;
  /** How far its two sides are faired as one (flow.ts). */
  together?: number;
}

export function serpentine(p: Pen, box: Box, side: number, thin: number, spineW: number, up: number, down: number, o: Serpentine): Stroke {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const cx = (box.x0 + box.x1) / 2;
  const top = box.y1;
  const bot = box.y0;
  const yMid = bot + h * o.waist;
  const rx = (w - side) / 2;
  const rxU = rx * o.upper;
  const spine = o.spine;
  // The spine carries the ink of the upper half to the left, so an S leans left unless its upper bowl answers: it is smaller
  // than the lower one, stands to the right of its middle, and its end hangs down far enough to weigh there.
  const shiftU = (rx - rxU) * 0.3;
  const yLo = bot + h * 0.722;
  const yLi = bot + h * 0.737;
  const yRo = bot + h * 0.278;
  const yRi = bot + h * 0.263;
  // Centre each terminal's oval inside its own bowl (rather than at the waist) so the lower-left
  // curve fills out proudly to box.x0 and terminates near ~0.32h, grounding S/s dead plumb 90°.
  const ryU = h * 0.37;
  const ryL = h * 0.37;
  const reachL = (rx + side / 2) * ovalSlantShortfall(p.t, rx + side / 2, ryL, down) * 0.92;
  const reachU = (rxU + side / 2) * ovalSlantShortfall(p.t, rxU + side / 2, ryU, up) * 0.92;
  const upO = oval(cx + shiftU - rxU - side / 2, cx + shiftU + rxU + side / 2 + reachU, top - 2 * ryU, top, p.t);
  const upI = oval(cx + shiftU - rxU + side / 2, cx + shiftU + rxU - side / 2 + reachU, top - 2 * ryU + thin, top - thin, p.ti);
  const loO = oval(cx - rx - side / 2 - reachL, cx + rx + side / 2, bot, bot + 2 * ryL, p.t);
  const loI = oval(cx - rx + side / 2 - reachL, cx + rx - side / 2, bot + thin, bot + 2 * ryL - thin, p.ti);
  const tCrown = p.t - 0.02;
  const tiCrown = p.ti - 0.02;
  // Natural zero lean lets normal(-spine) offset the upper spine point slightly right of the lower
  // (matching Helvetica Neue / Geist), giving smooth curves across the waist without a steep plank.
  const sp = rib(cx + shiftU * 0.15, yMid, -spine, spineW);
  const topCx = cx + shiftU + rx * 0.02;
  const botCx = cx + rx * 0.02;
  const stroke: Stroke = {
    role: 'spine',
    ribs: [
      end(p, upI, upO, up, { at: [1, 1], side, innerLeft: true }),
      { l: S(topCx, top - thin, 180, tiCrown, p.ti), r: S(topCx, top, 180, tCrown, p.t) },
      { l: S(cx + shiftU - rxU + (side * o.upperSide) / 2, yLi, 270, 0.98, 0.62), r: S(cx + shiftU - rxU - (side * o.upperSide) / 2, yLo, 270, 0.98, 0.62) },
      // Where the curve changes sides it does not bend at all, so each bowl's handle runs all the way to the spine's line.
      { l: { ...sp.l, tin: 0.3, tout: 0.3 }, r: { ...sp.r, tin: 0.3, tout: 0.3 } },
      { l: S(cx + rx + side / 2, yRo, 270, 0.62, 0.98), r: S(cx + rx - side / 2, yRi, 270, 0.62, 0.98) },
      { l: S(botCx, bot, 180, p.t, tCrown), r: S(botCx, bot + thin, 180, p.ti, tiCrown) },
      end(p, loI, loO, down, { at: [-1, -1], side, cw: true, innerLeft: false }),
    ],
  };
  return flow(stroke, { together: o.together, free: { 1: [h * 0.05, 0], 2: [h * 0.04, 0], 3: [0, 3], 4: [h * 0.04, 0], 5: [h * 0.05, 0] } });
}

/**
 * A bowl on a stem, as in D, B, P and R: from inside the stem it runs level out to where it
 * turns, round the right, and level back into the stem. `y1` and `y0` are the outer edges of
 * its top and bottom bars; `x1` its outer right; `thin` its bars, `side` its right side;
 * `round` how much of the outer turn is round, `inner` how much of its half-height the
 * counter's turn takes.
 */
export function plate(p: Pen, xStem: number, y0: number, y1: number, x1: number, thin: number, side: number, round: number, inner: number): Stroke {
  const h = y1 - y0;
  const r = Math.min((x1 - xStem) * round, h / 2);
  const xTurn = x1 - r;
  const cy = (y0 + y1) / 2;
  // The counter turns on its own radius, a share of its half-height, so a heavy bowl's
  // counter stays a rounded oblong instead of folding back on the outer turn.
  const xTurnIn = x1 - side - (h / 2 - thin) * inner;
  // Travelling right along the top, or left along the foot, the left of travel is outside.
  const o = { tl: p.t, tr: p.ti };
  const turning = (y: number, a: number) => {
    const k = rib(xTurn, y, a, thin, o);
    return { ...k, r: { ...k.r, x: xTurnIn } };
  };
  return {
    role: 'bowl',
    ribs: [
      rib(xStem, y1 - thin / 2, 0, thin, { ...o, line: true, round: 0, joint: 'buried' }),
      turning(y1 - thin / 2, 0),
      rib(x1 - side / 2, cy, 270, side, o),
      { ...turning(y0 + thin / 2, 180), line: true },
      rib(xStem, y0 + thin / 2, 180, thin, { ...o, round: 0, joint: 'buried' }),
    ],
  };
}
