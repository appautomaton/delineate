/**
 * Strokes: the drawing primitive.
 *
 * A stroke is a run of ribs. A rib is a pair of outline points across the stroke — `l` on
 * the left of travel, `r` on the right — and each point is its own: its own position, its
 * own direction of travel, its own handle tension in and out. The two sides of a stroke are
 * drawn the way a type designer draws contours, point by point at the extremes, so the outer
 * contour and the counter can each take their own shape: a counter rounder than its bowl, a
 * stress axis that leans, a crown that is not above its counter's crown.
 *
 *   outline(stroke): CubicContour[]   an open stroke gives one clockwise contour, its open
 *                                     ends cut straight from `l` to `r`; a closed stroke gives
 *                                     an outer clockwise and an inner counter-clockwise contour
 *   spine(stroke): CubicSegment[]     the path between the sides, for the construction view
 *   sidePoints(stroke, side)          points along one side, span by span, as the outline draws it
 *
 * Every rib gives each side one point and every open end two corners, whatever the
 * parameters, so all masters of a glyph are point-compatible by construction; a sharp corner
 * is a round one of radius zero. Each side is faired: where two curves meet at a point, their
 * handles are balanced so the curvature runs on across it instead of jumping.
 *
 * Strokes overlap where letters join; the font keeps overlaps, as variable fonts do.
 *
 * A stroke says what it is (`role`) and each end what it meets (`joint`), and a free end what
 * it ends (`terminal`), a joined one which stroke it meets (`meets`): tags the outline never
 * reads, by which a sibling face finds stems, terminals and joints without the drawing.
 */

import type { CubicContour, CubicSegment, Point } from '../sfnt/types.ts';
import { add, dir, dot, mul, sub, unit } from './geometry.ts';

export interface Side {
  x: number;
  y: number;
  /** Direction of travel, degrees counter-clockwise from +x. */
  a: number;
  /** Handle tension arriving at this point and leaving it: a fraction of the way to where the tangents meet. */
  tin?: number;
  tout?: number;
  /**
   * The handles themselves, as steps to this point and from it, where a drawing lies between others (`blend` in a face): a font runs a
   * handle straight from one master to the next, which no angle and tension on the way would. A curve takes them only when both its ends
   * have one.
   */
  into?: Point;
  onto?: Point;
}

/**
 * What a stroke is in its letter, so a sibling face can find its strokes without reading the
 * drawing: the stems a serif face hangs serifs on, the bowls a mono face narrows.
 *
 *   stem       a straight upright: l, H, d's stem, the 1, !, the quotes
 *   bar        a straight level stroke: crossbars, arms, feet, the hyphen
 *   diagonal   a straight stroke at a slant: v, A, k's arm and leg, the slashes, < ^ *
 *   bowl       a curve round a counter, closed or open: o, d's and B's bowls, c, e, the 3's
 *   arch       a curve springing from a stem over a crown: n, m, r
 *   hook       a stem that turns into a curve: t, f, j, a's stem, g's descender, U, J, ?, @'s ring
 *   spine      an S: s, S, $, 2, ~
 *   tail       a stroke trailing from a bowl, a diagonal or a dot: y's, Q's, the comma's, the 6's
 *   dot        a square dot: i, j, . : ; ! ?
 *   curve      an open curve that is none of these: ( ), the brace's halves
 */
export type Role = 'stem' | 'bar' | 'diagonal' | 'bowl' | 'arch' | 'hook' | 'spine' | 'tail' | 'dot' | 'curve';

/**
 * What a rib meets: set on every open end, and on an inner rib that runs into another stroke.
 *
 *   free     nothing: a terminal, where a serif would go
 *   buried   the side or the inside of another stroke: its cut lies within that stroke, or
 *            flush along its edge, or along part of its end. A bar's end in a stem; a
 *            diagonal's cut along a bar (z, Z, 2, 4's foot, 7) or on part of a stem's top
 *            (M, N, 4's top); the side of d's bowl in its stem
 *   spring   the stem a curve leaves with the cut joint: n's arch, a's bowl, Q's tail, R's leg
 *   mitre    another stroke's end, on one cut they share whole: two ends meeting at a point
 *            (v, w, A, V, W, M's foot, < > ^, the brace's tip), or two ends of one width
 *            making one flat end (the 1's stem and flag). Both ends are mitres, each meeting
 *            the other
 *
 * Joints are not terminals: a buried, spring or mitre end is sharp unless the glyph says why
 * not, and only free ends round with the face's finish.
 */
export type Joint = 'free' | 'buried' | 'spring' | 'mitre';

/**
 * What a free end ends, so a serif face can tell a stem's foot from a hook's turn:
 *
 *   stem       an upright straight stroke: a stem, the stem of a hook, an arch's leg, a dot
 *   bar        a level straight stroke: an arm, a crossbar, the 3's waist
 *   diagonal   a slanted straight stroke: v's arms, A's feet, k's leg, the comma's tail
 *   curve      a curve: a terminal on a bowl, the turn of a hook, a tail, a parenthesis
 */
export type Terminal = 'stem' | 'bar' | 'diagonal' | 'curve';

export interface Rib {
  /** The point on the left of travel and the point on the right. */
  l: Side;
  r: Side;
  /** The span leaving this rib is straight on both sides. Structural: never set it from a parameter. */
  line?: boolean;
  /** At an open end: corner rounding 0…1 of half the end, for both corners or [left, right]. */
  round?: number | [number, number];
  /** What the rib meets; on a free end, what it ends; on a joined end, the index in its glyph of the stroke it meets. Tags: the outline never reads them. */
  joint?: Joint;
  terminal?: Terminal;
  meets?: number;
  /** The x it stands by when a drawing is stretched, where that is not its middle. The outline never reads it. */
  stands?: number;
}

export interface Stroke {
  ribs: Rib[];
  /** What the stroke is in its letter. A tag: the outline never reads it. */
  role?: Role;
  closed?: boolean;
  /** Default tension for every point. */
  t?: number;
  /** Default rounding for every open end. */
  round?: number;
  /** Balance curvature where curves meet (default on). */
  fair?: boolean;
  /**
   * Grade moves the ends across the stroke, as it moves every other rib, not along their cut.
   * For a circle, whose ends stand on its own extremes with their cut along its edge.
   */
  evenEnds?: boolean;
  /** Grade leaves it as it is: it is drawn where grade leaves what it stands on, as a serif is. */
  ungraded?: boolean;
  /** It belongs to its letter's other form, and lies out of sight in the ink of this one (GlyphDef.changes). A tag: the outline never reads it. */
  tucked?: boolean;
}

const DEFAULT_TENSION = 0.6;
/** How far fairing may lengthen or shorten a handle, as a factor either way. */
const FAIR_LIMIT = 1.2;
/**
 * The most of an end one corner may round: just short of half, so a fully round end keeps a
 * sliver of its cut and its two arcs never meet, however a font interpolates them.
 */
const ROOM = 0.46;

/** One side segment, held explicitly so it can be faired and trimmed. */
interface Seg {
  p0x: number;
  p0y: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  p1x: number;
  p1y: number;
  line: boolean;
}

const DEG2RAD = Math.PI / 180;

const tensionOut = (s: Stroke, p: Side) => p.tout ?? s.t ?? DEFAULT_TENSION;
const tensionIn = (s: Stroke, p: Side) => p.tin ?? s.t ?? DEFAULT_TENSION;

function span(s: Stroke, p: Side, q: Side, line: boolean): Seg {
  if (line) {
    return { p0x: p.x, p0y: p.y, c1x: p.x, c1y: p.y, c2x: q.x, c2y: q.y, p1x: q.x, p1y: q.y, line: true };
  }
  const wx = q.x - p.x;
  const wy = q.y - p.y;
  const chord = Math.sqrt(wx * wx + wy * wy);
  if (chord < 1e-9) {
    return { p0x: p.x, p0y: p.y, c1x: p.x, c1y: p.y, c2x: q.x, c2y: q.y, p1x: q.x, p1y: q.y, line: false };
  }
  if (p.onto && q.into) {
    return { p0x: p.x, p0y: p.y, c1x: p.x + p.onto.x, c1y: p.y + p.onto.y, c2x: q.x - q.into.x, c2y: q.y - q.into.y, p1x: q.x, p1y: q.y, line: false };
  }
  const a0 = p.a * DEG2RAD;
  const d0x = Math.cos(a0);
  const d0y = Math.sin(a0);
  const a1 = q.a * DEG2RAD;
  const d1x = Math.cos(a1);
  const d1y = Math.sin(a1);
  const ex = -d1x;
  const ey = -d1y;
  const den = d0x * ey - d0y * ex;
  const third = chord / 3;
  let sd = chord;
  let ud = chord;
  if (Math.abs(den) >= 1e-9) {
    const ds = Math.abs((wx * ey - wy * ex) / den);
    const du = Math.abs((wx * d0y - wy * d0x) / den);
    sd = Math.min(chord, Math.max(ds, third));
    ud = Math.min(chord, Math.max(du, third));
  }
  const t0 = tensionOut(s, p);
  const t1 = tensionIn(s, q);
  return {
    p0x: p.x,
    p0y: p.y,
    c1x: p.x + d0x * (sd * t0),
    c1y: p.y + d0y * (sd * t0),
    c2x: q.x - d1x * (ud * t1),
    c2y: q.y - d1y * (ud * t1),
    p1x: q.x,
    p1y: q.y,
    line: false,
  };
}

/** The segments of one side, one per span, in the direction of travel. */
function sideOf(s: Stroke, which: 'l' | 'r'): Seg[] {
  const R = s.ribs;
  const spans = s.closed ? R.length : R.length - 1;
  const out = new Array<Seg>(spans);
  for (let i = 0; i < spans; i++) {
    const r0 = R[i];
    const r1 = R[(i + 1) % R.length];
    out[i] = span(s, r0[which], r1[which], !!r0.line);
  }
  if (s.fair !== false) fair(out, !!s.closed);
  return out;
}

/** Where two curves meet at a point, lengthens the handle on the tighter side and shortens
 * the other until their curvatures agree. A point's direction is never moved, only its
 * handles' lengths, so extremes stay extremes and the point count never changes.
 */
let fairTotalScratch = new Float64Array(64);

function fair(segs: Seg[], closed: boolean): void {
  const n = segs.length;
  const joints = closed ? n : n - 1;
  if (joints <= 0) return;
  let hasCurveJoint = false;
  for (let j = 0; j < joints; j++) {
    if (!segs[j].line && !segs[(j + 1) % n].line) {
      hasCurveJoint = true;
      break;
    }
  }
  if (!hasCurveJoint) return;
  if (joints > fairTotalScratch.length) fairTotalScratch = new Float64Array(joints * 2);
  const total = fairTotalScratch;
  total.fill(1, 0, joints);
  const minLim = 1 / FAIR_LIMIT;
  for (let pass = 0; pass < 4; pass++) {
    for (let j = 0; j < joints; j++) {
      const A = segs[j];
      const B = segs[(j + 1) % n];
      if (A.line || B.line) continue;
      const ahx = A.p1x - A.c2x;
      const ahy = A.p1y - A.c2y;
      const al = Math.sqrt(ahx * ahx + ahy * ahy);
      if (al < 1e-9) continue;
      const amx = A.c2x - A.c1x;
      const amy = A.c2y - A.c1y;
      const ka = ((2 / 3) * (amx * ahy - amy * ahx)) / (al * al * al);
      if (Math.abs(ka) < 1e-7) continue;

      const bhx = B.c1x - B.p0x;
      const bhy = B.c1y - B.p0y;
      const bl = Math.sqrt(bhx * bhx + bhy * bhy);
      if (bl < 1e-9) continue;
      const bmx = B.c2x - B.c1x;
      const bmy = B.c2y - B.c1y;
      const kb = ((2 / 3) * (bhx * bmy - bhy * bmx)) / (bl * bl * bl);
      if (ka * kb <= 0 || Math.abs(kb) < 1e-7) continue;

      const ratio = Math.sqrt(Math.sqrt(Math.abs(ka) / Math.abs(kb)));
      let want = total[j] * ratio;
      if (want > FAIR_LIMIT) want = FAIR_LIMIT;
      else if (want < minLim) want = minLim;
      const s = want / total[j];
      total[j] = want;
      A.c2x = A.p1x - ahx * s;
      A.c2y = A.p1y - ahy * s;
      const invS = 1 / s;
      B.c1x = B.p0x + bhx * invS;
      B.c1y = B.p0y + bhy * invS;
    }
  }
}

const atX = (g: Seg, t: number): number => {
  if (g.line) return g.p0x + (g.p1x - g.p0x) * t;
  const u = 1 - t;
  return u * u * u * g.p0x + 3 * u * u * t * g.c1x + 3 * u * t * t * g.c2x + t * t * t * g.p1x;
};

const atY = (g: Seg, t: number): number => {
  if (g.line) return g.p0y + (g.p1y - g.p0y) * t;
  const u = 1 - t;
  return u * u * u * g.p0y + 3 * u * u * t * g.c1y + 3 * u * t * t * g.c2y + t * t * t * g.p1y;
};

/** The two halves of a segment at t, by de Casteljau. */
function split(g: Seg, t: number): [Seg, Seg] {
  if (g.line) {
    const mx = g.p0x + (g.p1x - g.p0x) * t;
    const my = g.p0y + (g.p1y - g.p0y) * t;
    return [
      { p0x: g.p0x, p0y: g.p0y, c1x: g.p0x, c1y: g.p0y, c2x: mx, c2y: my, p1x: mx, p1y: my, line: true },
      { p0x: mx, p0y: my, c1x: mx, c1y: my, c2x: g.p1x, c2y: g.p1y, p1x: g.p1x, p1y: g.p1y, line: true },
    ];
  }
  const ax = g.p0x + (g.c1x - g.p0x) * t;
  const ay = g.p0y + (g.c1y - g.p0y) * t;
  const bx = g.c1x + (g.c2x - g.c1x) * t;
  const by = g.c1y + (g.c2y - g.c1y) * t;
  const cx = g.c2x + (g.p1x - g.c2x) * t;
  const cy = g.c2y + (g.p1y - g.c2y) * t;
  const dx = ax + (bx - ax) * t;
  const dy = ay + (by - ay) * t;
  const ex = bx + (cx - bx) * t;
  const ey = by + (cy - by) * t;
  const mx = dx + (ex - dx) * t;
  const my = dy + (ey - dy) * t;
  return [
    { p0x: g.p0x, p0y: g.p0y, c1x: ax, c1y: ay, c2x: dx, c2y: dy, p1x: mx, p1y: my, line: false },
    { p0x: mx, p0y: my, c1x: ex, c1y: ey, c2x: cx, c2y: cy, p1x: g.p1x, p1y: g.p1y, line: false },
  ];
}

/** Unit tangent at t, falling back to the chord where a handle has collapsed. */
function tangent(g: Seg, t: number): Point {
  const e = 1e-4;
  const t1 = Math.min(1, t + e);
  const t0 = Math.max(0, t - e);
  let vx = atX(g, t1) - atX(g, t0);
  let vy = atY(g, t1) - atY(g, t0);
  let l = Math.hypot(vx, vy);
  if (l < 1e-12) {
    vx = g.p1x - g.p0x;
    vy = g.p1y - g.p0y;
    l = Math.hypot(vx, vy);
  }
  return l < 1e-12 ? { x: 0, y: 0 } : { x: vx / l, y: vy / l };
}

/**
 * The curve from p to q with a point of its own at t, as the sides of three ribs. The curve does
 * not change, so where one side of a stroke turns a corner the other can keep pace with a rib
 * and take no dent from it.
 */
export function through(p: Side, q: Side, t: number): [Side, Side, Side] {
  const whole = span({ ribs: [] }, p, q, false);
  const d = tangent(whole, t);
  const [g, h] = split(whole, t);
  const mid: Side = { x: g.p1x, y: g.p1y, a: Math.atan2(d.y, d.x) / DEG2RAD };
  const len = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);
  // A tension is a share of the handle a full one would have between the same two sides.
  const share = (s: Seg, a: Side, b: Side): [number, number] => {
    const f = span({ ribs: [] }, { ...a, tout: 1 }, { ...b, tin: 1 }, false);
    return [len(s.p0x, s.p0y, s.c1x, s.c1y) / len(f.p0x, f.p0y, f.c1x, f.c1y), len(s.p1x, s.p1y, s.c2x, s.c2y) / len(f.p1x, f.p1y, f.c2x, f.c2y)];
  };
  const [out, tin] = share(g, p, mid);
  const [tout, into] = share(h, mid, q);
  return [{ ...p, tout: out }, { ...mid, tin, tout }, { ...q, tin: into }];
}

/** The parameter a distance `reach` back from the end (or on from the start), measured as chord. */
function reachParam(g: Seg, reach: number, fromEnd: boolean): number {
  if (g.line) {
    const m = Math.min(1, reach / Math.max(1e-9, Math.hypot(g.p1x - g.p0x, g.p1y - g.p0y)));
    return fromEnd ? 1 - m : m;
  }
  const anchorX = fromEnd ? g.p1x : g.p0x;
  const anchorY = fromEnd ? g.p1y : g.p0y;
  let a = 0;
  let b = 1;
  for (let i = 0; i < 16; i++) {
    const m = (a + b) / 2;
    const t = fromEnd ? 1 - m : m;
    const u = 1 - t;
    const u2 = u * u;
    const t2 = t * t;
    const w0 = u2 * u;
    const w1 = 3 * u2 * t;
    const w2 = 3 * u * t2;
    const w3 = t2 * t;
    const px = w0 * g.p0x + w1 * g.c1x + w2 * g.c2x + w3 * g.p1x;
    const py = w0 * g.p0y + w1 * g.c1y + w2 * g.c2y + w3 * g.p1y;
    const dx = px - anchorX;
    const dy = py - anchorY;
    if (Math.sqrt(dx * dx + dy * dy) < reach) a = m;
    else b = m;
  }
  const m = (a + b) / 2;
  return fromEnd ? 1 - m : m;
}

const asSegment = (g: Seg): CubicSegment =>
  g.line
    ? { type: 'line', to: { x: g.p1x, y: g.p1y } }
    : { type: 'cubic', c1: { x: g.c1x, y: g.c1y }, c2: { x: g.c2x, y: g.c2y }, to: { x: g.p1x, y: g.p1y } };
const backward = (g: Seg): CubicSegment =>
  g.line
    ? { type: 'line', to: { x: g.p0x, y: g.p0y } }
    : { type: 'cubic', c1: { x: g.c2x, y: g.c2y }, c2: { x: g.c1x, y: g.c1y }, to: { x: g.p0x, y: g.p0y } };

function roundOf(s: Stroke, r: Rib, which: 0 | 1): number {
  const v = r.round ?? s.round ?? 0;
  return Math.max(0, Math.min(1, Array.isArray(v) ? v[which] : v));
}

/** A rounded corner: the turn it makes, how far each leg should give way, and how far it does. */
interface Corner {
  at: Point;
  u: Point;
  v: Point;
  /** Rounding, 0…1 of the room the corner has. */
  r: number;
  reach: number;
}

const turnOf = (c: Corner) => Math.acos(Math.max(-1, Math.min(1, dot(c.u, c.v))));

/** Tangent lengths for the two corners of one end, which share the end between them. */
function settle(pair: [Corner, Corner], legs: [number, number], cap: number): void {
  // Each corner gives way along its sides by its rounding times the room it has — nearly
  // half the end, or half its side if that is shorter — whatever its angle: a sharp corner gets a
  // tighter arc, a blunt one a wider, and every point moves in proportion to the rounding.
  pair.forEach((c, i) => {
    c.reach = turnOf(c) < 1e-6 ? 0 : c.r * Math.min(cap * ROOM, legs[i]);
  });
  const total = pair[0].reach + pair[1].reach;
  if (total > cap) for (const c of pair) c.reach *= cap / total;
}

/** A circular arc from `from`, leaving along u, to `to`, arriving along v; tiny collinear offset when sharp so cu2qu avoids exact coincident handles. */
function arc(c: Corner, from: Point, u: Point, to: Point, v: Point): CubicSegment {
  const turn = turnOf(c);
  if (c.reach <= 1e-9 || turn < 1e-6) {
    return { type: 'cubic', c1: add(from, mul(u, 0.05)), c2: sub(to, mul(v, 0.05)), to };
  }
  const h = (4 / 3) * Math.tan(turn / 4) * (c.reach / Math.tan(turn / 2));
  return { type: 'cubic', c1: add(from, mul(u, h)), c2: sub(to, mul(v, h)), to };
}

function openOutline(s: Stroke): CubicContour {
  const R = s.ribs;
  if (R.length < 2) throw new Error('an open stroke needs two ribs');
  const last = R.length - 1;
  const left = sideOf(s, 'l');
  const right = sideOf(s, 'r');
  const n = left.length;

  const rEndL = roundOf(s, R[last], 0);
  const rEndR = roundOf(s, R[last], 1);
  const rStartR = roundOf(s, R[0], 1);
  const rStartL = roundOf(s, R[0], 0);

  let reachEndL = 0;
  let reachEndR = 0;
  let reachStartR = 0;
  let reachStartL = 0;
  let capEnd: Point | null = null;
  let capStart: Point | null = null;
  let endL: Corner | null = null;
  let endR: Corner | null = null;
  let startR: Corner | null = null;
  let startL: Corner | null = null;

  const lEnd = left[n - 1];
  const rEnd = right[n - 1];
  const lFirst0 = left[0];
  const rFirst0 = right[0];
  const half = (g: Seg) => Math.sqrt((g.p1x - g.p0x) ** 2 + (g.p1y - g.p0y) ** 2) / 2;

  if (rEndL > 0 || rEndR > 0) {
    const dx = rEnd.p1x - lEnd.p1x;
    const dy = rEnd.p1y - lEnd.p1y;
    const lenEnd = Math.sqrt(dx * dx + dy * dy);
    capEnd = lenEnd < 1e-12 ? { x: 0, y: 0 } : { x: dx / lenEnd, y: dy / lenEnd };
    const corner = (x: number, y: number, u: Point, v: Point, r: number): Corner => ({ at: { x, y }, u, v, r, reach: 0 });
    endL = corner(lEnd.p1x, lEnd.p1y, tangent(lEnd, 1), capEnd, rEndL);
    endR = corner(rEnd.p1x, rEnd.p1y, capEnd, mul(tangent(rEnd, 1), -1), rEndR);
    settle([endL, endR], [half(lEnd), half(rEnd)], lenEnd);
    reachEndL = endL.reach;
    reachEndR = endR.reach;
  }

  if (rStartR > 0 || rStartL > 0) {
    const dx = lFirst0.p0x - rFirst0.p0x;
    const dy = lFirst0.p0y - rFirst0.p0y;
    const lenStart = Math.sqrt(dx * dx + dy * dy);
    capStart = lenStart < 1e-12 ? { x: 0, y: 0 } : { x: dx / lenStart, y: dy / lenStart };
    const corner = (x: number, y: number, u: Point, v: Point, r: number): Corner => ({ at: { x, y }, u, v, r, reach: 0 });
    startR = corner(rFirst0.p0x, rFirst0.p0y, mul(tangent(rFirst0, 0), -1), capStart, rStartR);
    startL = corner(lFirst0.p0x, lFirst0.p0y, capStart, tangent(lFirst0, 0), rStartL);
    settle([startR, startL], [half(rFirst0), half(lFirst0)], lenStart);
    reachStartR = startR.reach;
    reachStartL = startL.reach;
  }

  // Each corner gives way along its side's own curve, then turns on a circular arc.
  const trim = (g: Seg, reachEnd: number, reachStart: number): Seg => {
    let h = g;
    if (reachEnd > 1e-9) h = split(h, reachParam(h, reachEnd, true))[0];
    if (reachStart > 1e-9) h = split(h, reachParam(h, reachStart, false))[1];
    return h;
  };
  if (n === 1) {
    if (reachEndL > 1e-9 || reachStartL > 1e-9) left[0] = trim(left[0], reachEndL, reachStartL);
    if (reachEndR > 1e-9 || reachStartR > 1e-9) right[0] = trim(right[0], reachEndR, reachStartR);
  } else {
    if (reachEndL > 1e-9) left[n - 1] = trim(left[n - 1], reachEndL, 0);
    if (reachEndR > 1e-9) right[n - 1] = trim(right[n - 1], reachEndR, 0);
    if (reachStartL > 1e-9) left[0] = trim(left[0], 0, reachStartL);
    if (reachStartR > 1e-9) right[0] = trim(right[0], 0, reachStartR);
  }

  const lLast = left[n - 1];
  const rLast = right[n - 1];
  const lFirst = left[0];
  const rFirst = right[0];
  const lLastPt = { x: lLast.p1x, y: lLast.p1y };
  const rLastPt = { x: rLast.p1x, y: rLast.p1y };
  const lFirstPt = { x: lFirst.p0x, y: lFirst.p0y };
  const rFirstPt = { x: rFirst.p0x, y: rFirst.p0y };

  const capEndFrom = reachEndL > 1e-9 ? add(endL!.at, mul(capEnd!, reachEndL)) : lLastPt;
  const capEndTo = reachEndR > 1e-9 ? sub(endR!.at, mul(capEnd!, reachEndR)) : rLastPt;
  const capStartFrom = reachStartR > 1e-9 ? add(startR!.at, mul(capStart!, reachStartR)) : rFirstPt;
  const capStartTo = reachStartL > 1e-9 ? sub(startL!.at, mul(capStart!, reachStartL)) : lFirstPt;

  const segments = new Array<CubicSegment>(2 * n + 6);
  let si = 0;
  for (let i = 0; i < n; i++) segments[si++] = asSegment(left[i]);
  segments[si++] = reachEndL > 1e-9 ? arc(endL!, lLastPt, tangent(lLast, 1), capEndFrom, capEnd!) : { type: 'cubic', c1: lLastPt, c2: capEndFrom, to: capEndFrom };
  segments[si++] = { type: 'line', to: capEndTo };
  segments[si++] = reachEndR > 1e-9 ? arc(endR!, capEndTo, capEnd!, rLastPt, mul(tangent(rLast, 1), -1)) : { type: 'cubic', c1: capEndTo, c2: rLastPt, to: rLastPt };
  for (let i = n - 1; i >= 0; i--) segments[si++] = backward(right[i]);
  segments[si++] = reachStartR > 1e-9 ? arc(startR!, rFirstPt, mul(tangent(rFirst, 0), -1), capStartFrom, capStart!) : { type: 'cubic', c1: rFirstPt, c2: capStartFrom, to: capStartFrom };
  segments[si++] = { type: 'line', to: capStartTo };
  segments[si++] = reachStartL > 1e-9 ? arc(startL!, capStartTo, capStart!, lFirstPt, tangent(lFirst, 0)) : { type: 'cubic', c1: capStartTo, c2: lFirstPt, to: lFirstPt };
  return { start: lFirstPt, segments };
}

function closedOutline(s: Stroke): CubicContour[] {
  const ring = (segs: Seg[]): CubicContour => ({ start: { x: segs[0].p0x, y: segs[0].p0y }, segments: segs.map(asSegment) });
  const reverse = (segs: Seg[]): CubicContour => {
    const out = new Array<CubicSegment>(segs.length);
    for (let i = 0; i < segs.length; i++) out[i] = backward(segs[segs.length - 1 - i]);
    return { start: { x: segs[segs.length - 1].p1x, y: segs[segs.length - 1].p1y }, segments: out };
  };
  const left = sideOf(s, 'l');
  const right = sideOf(s, 'r');
  // On a counter-clockwise run the left side is the counter: the outer (right) side is
  // reversed to run clockwise. On a clockwise run, the inner.
  let area = 0;
  const R = s.ribs;
  const len = R.length;
  for (let i = 0; i < len; i++) {
    const a = R[i];
    const b = R[(i + 1) % len];
    area += ((a.l.x + a.r.x) * (b.l.y + b.r.y) - (a.l.y + a.r.y) * (b.l.x + b.r.x)) * 0.25;
  }
  return area > 0 ? [reverse(right), ring(left)] : [ring(left), reverse(right)];
}

export function outline(s: Stroke): CubicContour[] {
  return s.closed ? closedOutline(s) : [openOutline(s)];
}

interface BernsteinBasis {
  t: Float64Array;
  b0: Float64Array;
  b1: Float64Array;
  b2: Float64Array;
  b3: Float64Array;
}

const basisCache = new Map<number, BernsteinBasis>();

function basisFor(per: number): BernsteinBasis {
  let b = basisCache.get(per);
  if (b) return b;
  const len = per + 1;
  const t = new Float64Array(len);
  const b0 = new Float64Array(len);
  const b1 = new Float64Array(len);
  const b2 = new Float64Array(len);
  const b3 = new Float64Array(len);
  for (let k = 0; k <= per; k++) {
    const tk = k / per;
    const uk = 1 - tk;
    t[k] = tk;
    b0[k] = uk * uk * uk;
    b1[k] = 3 * uk * uk * tk;
    b2[k] = 3 * uk * tk * tk;
    b3[k] = tk * tk * tk;
  }
  b = { t, b0, b1, b2, b3 };
  basisCache.set(per, b);
  return b;
}

/**
 * Points along one side of a stroke as `outline` draws it, faired, before any end rounds: one
 * run of `per` + 1 points for each span, in the direction of travel. What a part measures its
 * own ink by, such as the neck where a curve leaves a stem.
 */
export function sidePoints(s: Stroke, which: 'l' | 'r', per = 16): Point[][] {
  const segs = sideOf(s, which);
  const basis = basisFor(per);
  const { t, b0, b1, b2, b3 } = basis;
  const out = new Array<Point[]>(segs.length);
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i];
    const pts = new Array<Point>(per + 1);
    if (g.line) {
      const dx = g.p1x - g.p0x;
      const dy = g.p1y - g.p0y;
      for (let k = 0; k <= per; k++) {
        const tk = t[k];
        pts[k] = { x: g.p0x + dx * tk, y: g.p0y + dy * tk };
      }
    } else {
      for (let k = 0; k <= per; k++) {
        pts[k] = {
          x: b0[k] * g.p0x + b1[k] * g.c1x + b2[k] * g.c2x + b3[k] * g.p1x,
          y: b0[k] * g.p0y + b1[k] * g.c1y + b2[k] * g.c2y + b3[k] * g.p1y,
        };
      }
    }
    out[i] = pts;
  }
  return out;
}

/** The midpoint of a rib and its mean direction: where the spine passes. */
export function centre(r: Rib): Side {
  const d = unit(add(dir(r.l.a), dir(r.r.a)));
  return { x: (r.l.x + r.r.x) / 2, y: (r.l.y + r.r.y) / 2, a: (Math.atan2(d.y, d.x) * 180) / Math.PI };
}

export function spine(s: Stroke): CubicSegment[] {
  const C = s.ribs.map(centre);
  const out: CubicSegment[] = [];
  const count = s.closed ? C.length : C.length - 1;
  for (let i = 0; i < count; i++) {
    const g = span({ ...s, fair: false }, C[i], C[(i + 1) % C.length], !!s.ribs[i].line);
    out.push(asSegment(g));
  }
  return out;
}
