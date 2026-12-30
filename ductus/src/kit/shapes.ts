/**
 * The letter-maker's kit: shapes any face builds from, and the moves between letters.
 *
 *   S(x, y, a, tout?, tin?)     one side's point: where it is, its direction, its tensions
 *   rib(x, y, a, w, o?)         a rib across a stroke from its centre, direction and width
 *   cut(x, y, a, w, deg, o?)    an end rib whose points lie on a cut at angle deg
 *   stem(x, y0, y1, w)          a vertical stroke whose left edge is at x
 *   bar(x0, x1, y, w)           a horizontal stroke centred on y
 *   ends(stroke, start, end)    the stroke with what each end meets: free, or which stroke it is joined to
 *   Box, oval(...), ovalAt, …   an extent; a superellipse matched to a cubic's tension, and points on it,
 *                               by angle, by height, or by where it runs at a slant
 *   turn, flip, flop, shift     a drawing turned half round, mirrored across or up and down, moved
 *   turnInAdvance, flipInAdvance   a spaced glyph turned or mirrored within its own advance: u from n, b from d
 *   rightmost(strokes)          the furthest right any outline reaches
 */

import { outline, type Joint, type Rib, type Side, type Stroke, type Terminal } from '../glyph/stroke.ts';
import { add, dir, mul, normal, sub } from '../glyph/geometry.ts';
import type { Drawn } from '../face.ts';

export const S = (x: number, y: number, a: number, tout?: number, tin = tout): Side => ({ x, y, a, tin, tout });

export interface RibOptions {
  /** Bias −1…1: positive moves the width toward the left of travel. */
  b?: number;
  /** Lean, degrees: the left point moves ahead along travel and the right point back, as a nib held off square. */
  lean?: number;
  /** Tension in and out at both points; `tl` and `tr` set one side's, which `tin` and `tout` override. */
  t?: number;
  tl?: number;
  tr?: number;
  tin?: number;
  tout?: number;
  line?: boolean;
  round?: Rib['round'];
  joint?: Joint;
  terminal?: Terminal;
  meets?: number;
}

const sideOf = (p: { x: number; y: number }, a: number, o: RibOptions, t?: number): Side => ({
  x: p.x,
  y: p.y,
  a,
  tin: o.tin ?? t ?? o.t,
  tout: o.tout ?? t ?? o.t,
});

/** A joined end is sharp unless its glyph says otherwise: joints are not terminals. */
const sharp = (joint: Joint | undefined, round: Rib['round']): Rib['round'] => (round === undefined && joint && joint !== 'free' ? 0 : round);

const extras = (o: RibOptions): Partial<Rib> => ({
  ...(o.line ? { line: true } : {}),
  ...(sharp(o.joint, o.round) !== undefined ? { round: sharp(o.joint, o.round) } : {}),
  ...(o.joint ? { joint: o.joint } : {}),
  ...(o.terminal ? { terminal: o.terminal } : {}),
  ...(o.meets !== undefined ? { meets: o.meets } : {}),
});

export function rib(x: number, y: number, a: number, w: number, o: RibOptions = {}): Rib {
  const d = dir(a);
  const n = normal(d);
  const b = o.b ?? 0;
  const ahead = mul(d, (w / 2) * Math.tan(((o.lean ?? 0) * Math.PI) / 180));
  const c = { x, y };
  return {
    l: sideOf(add(add(c, mul(n, (w / 2) * (1 + b))), ahead), a, o, o.tl),
    r: sideOf(sub(sub(c, mul(n, (w / 2) * (1 - b))), ahead), a, o, o.tr),
    ...extras(o),
  };
}

/** An end whose two points lie on the line through (x, y) at angle `deg`, each w/2 off the line of travel. */
export function cut(x: number, y: number, a: number, w: number, deg: number, o: RibOptions = {}): Rib {
  const d = dir(a);
  const u = dir(deg);
  const across = u.x * normal(d).x + u.y * normal(d).y; // sine of the cut against travel
  const k = 1 / (Math.sign(across || 1) * Math.max(0.2, Math.abs(across)));
  const b = o.b ?? 0;
  const c = { x, y };
  return {
    l: sideOf(add(c, mul(u, (w / 2) * (1 + b) * k)), a, o, o.tl),
    r: sideOf(sub(c, mul(u, (w / 2) * (1 - b) * k)), a, o, o.tr),
    ...extras(o),
  };
}

/** A stem, both ends free stem ends unless `ends` says otherwise. */
export const stem = (x: number, y0: number, y1: number, w: number, round?: { bottom?: Rib['round']; top?: Rib['round'] }): Stroke => ({
  role: 'stem',
  ribs: [
    rib(x + w / 2, y0, 90, w, { line: true, round: round?.bottom, joint: 'free', terminal: 'stem' }),
    rib(x + w / 2, y1, 90, w, { round: round?.top, joint: 'free', terminal: 'stem' }),
  ],
});

/** A bar, both ends free bar ends unless `ends` says otherwise. */
export const bar = (x0: number, x1: number, y: number, w: number, round?: { left?: Rib['round']; right?: Rib['round'] }): Stroke => ({
  role: 'bar',
  ribs: [
    rib(x0, y, 0, w, { line: true, round: round?.left, joint: 'free', terminal: 'bar' }),
    rib(x1, y, 0, w, { round: round?.right, joint: 'free', terminal: 'bar' }),
  ],
});

/**
 * What one end meets: free, keeping what it ends or saying it (['free', 'curve']), or joined to
 * the stroke at an index of its glyph (['buried', 0]).
 */
export type End = 'free' | readonly ['free', Terminal] | readonly [Exclude<Joint, 'free'>, number];

/**
 * Tags a rib with what it meets: a joined end loses its terminal, gains the stroke it meets,
 * and turns sharp unless it already says how it rounds.
 */
export function meet(r: Rib, e: End): Rib {
  if (e === 'free') return { ...r, joint: 'free' };
  const { terminal: _, meets: __, ...rest } = r;
  return e[0] === 'free' ? { ...rest, joint: 'free', terminal: e[1] } : { ...rest, joint: e[0], meets: e[1], round: sharp(e[0], r.round) };
}

/** The stroke with what its first and last ribs meet; an end not given keeps its own. A joined end turns sharp unless it rounds already. */
export function ends(s: Stroke, start?: End, end?: End): Stroke {
  const last = s.ribs.length - 1;
  const at = (r: Rib, e: End | undefined): Rib => (e ? meet(r, e) : r);
  return { ...s, ribs: s.ribs.map((r, i) => (i === 0 ? at(r, start) : i === last ? at(r, end) : r)) };
}

/** An extent: a bowl's outer contour, its counter, a letter's body. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** A superellipse whose quarter matches a cubic of tension t drawn between its extremes. */
export interface Oval {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  t: number;
}

export const oval = (x0: number, x1: number, y0: number, y1: number, t: number): Oval => ({
  cx: (x0 + x1) / 2,
  cy: (y0 + y1) / 2,
  rx: (x1 - x0) / 2,
  ry: (y1 - y0) / 2,
  t,
});

const exponent = (t: number) => -1 / Math.log2((4 + 3 * t) / 8); // where a cubic of tension t crosses the diagonal

/** The point at parametric angle deg, and the direction of travel there, counter-clockwise. */
export function ovalAt(o: Oval, deg: number): { x: number; y: number; a: number } {
  const n = exponent(o.t);
  const p = (th: number) => {
    const c = Math.cos(th);
    const s = Math.sin(th);
    return { x: o.cx + o.rx * Math.sign(c) * Math.abs(c) ** (2 / n), y: o.cy + o.ry * Math.sign(s) * Math.abs(s) ** (2 / n) };
  };
  const th = (deg * Math.PI) / 180;
  const e = 1e-4;
  const q0 = p(th - e);
  const q1 = p(th + e);
  return { ...p(th), a: (Math.atan2(q1.y - q0.y, q1.x - q0.x) * 180) / Math.PI };
}

/** Where a level line at y crosses the oval on its right half (side 1) or left (−1), as a parametric angle. */
export function ovalDegAtY(o: Oval, y: number, side: 1 | -1): number {
  const n = exponent(o.t);
  const v = Math.max(-1, Math.min(1, (y - o.cy) / o.ry));
  const s = Math.sign(v) * Math.abs(v) ** (n / 2);
  const th = Math.asin(s);
  return ((side === 1 ? th : Math.PI - th) * 180) / Math.PI;
}

/**
 * Where the oval runs `theta` degrees off vertical, in the quarter `at` names (x and y each 1
 * or −1 from its centre), as a parametric angle. On |x/rx|ⁿ + |y/ry|ⁿ = 1 the contour runs
 * (rx/ry)·(Y/X)ⁿ⁻¹ across for each unit up, so the point is found in closed form and moves
 * smoothly with θ.
 */
export function ovalDegAtSlant(o: Oval, theta: number, at: readonly [number, number]): number {
  const n = exponent(o.t);
  const q = ((Math.tan((theta * Math.PI) / 180) * o.ry) / o.rx) ** (1 / (n - 1));
  const X = (1 + q ** n) ** (-1 / n);
  const deg = (Math.atan2((q * X) ** (n / 2), X ** (n / 2)) * 180) / Math.PI;
  return at[0] > 0 ? (at[1] > 0 ? deg : -deg) : at[1] > 0 ? 180 - deg : 180 + deg;
}

/** How far short of its horizontal extreme (as a share of rx) a superellipse of tension `t` stops where its contour runs `theta` degrees off vertical. */
export function ovalSlantShortfall(t: number, rx: number, ry: number, theta: number): number {
  if (theta <= 0) return 0;
  const n = exponent(t);
  const q = ((Math.tan((theta * Math.PI) / 180) * ry) / rx) ** (1 / (n - 1));
  return 1 - (1 + q ** n) ** (-1 / n);
}

/** A side moved by `f`, its handles with it. */
const carried = (f: (s: Side) => Side, s: Side): Side => {
  const to = f(s);
  const by = (v: { x: number; y: number }) => {
    const end = f({ ...s, x: s.x + v.x, y: s.y + v.y });
    return { x: end.x - to.x, y: end.y - to.y };
  };
  return { ...to, ...(s.into ? { into: by(s.into) } : {}), ...(s.onto ? { onto: by(s.onto) } : {}) };
};
const mapSides = (d: Drawn, f: (s: Side) => Side, swap = false): Drawn => ({
  advance: d.advance,
  strokes: d.strokes.map((s) => ({
    ...s,
    ribs: s.ribs.map((r) => {
      const l = carried(f, r.l);
      const rr = carried(f, r.r);
      if (!swap) return { ...r, l, r: rr };
      return { ...r, l: rr, r: l, round: Array.isArray(r.round) ? [r.round[1], r.round[0]] : r.round };
    }),
  })),
});

/** Turned half round about (cx, cy): u from n. */
export const turn = (d: Drawn, cx: number, cy: number): Drawn => mapSides(d, (s) => ({ ...s, x: 2 * cx - s.x, y: 2 * cy - s.y, a: s.a + 180 }));

/** Mirrored about the vertical line at x: b from d. Mirroring swaps the left of travel with the right. */
export const flip = (d: Drawn, x: number): Drawn => mapSides(d, (s) => ({ ...s, x: 2 * x - s.x, a: 180 - s.a }), true);

/** Mirrored about the horizontal line at y: f from t. */
export const flop = (d: Drawn, y: number): Drawn => mapSides(d, (s) => ({ ...s, y: 2 * y - s.y, a: -s.a }), true);

/** Turned half round about the middle of its advance and the height cy: u from n, 9 from 6. */
export const turnInAdvance = (d: Drawn, cy: number): Drawn => turn(d, d.advance / 2, cy);

/** Mirrored about the middle of its advance: b from d, > from <. */
export const flipInAdvance = (d: Drawn): Drawn => flip(d, d.advance / 2);

export const shift = (d: Drawn, dx: number, dy = 0): Drawn => mapSides(d, (s) => ({ ...s, x: s.x + dx, y: s.y + dy }));

export function rightmost(strokes: Stroke[]): number {
  let x = -Infinity;
  for (const c of strokes.flatMap(outline)) for (const s of c.segments) x = Math.max(x, s.to.x);
  return x;
}
