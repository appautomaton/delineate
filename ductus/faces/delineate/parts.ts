/**
 * What Delineate's letters are made of. Everything that ends, ends as a chisel leaves it: a serif is a flat slab with a cut
 * above it, a tall stem's head is one slanted cut, an open curve is cut across at one angle (38° from level), and a beak is
 * an upright cut flat below. At the sans end the slabs and beaks have no size and lie hidden in the strokes they stand on.
 *
 * Ribs are written left of travel first. Stems and legs travel down, so their right edge is written first.
 */

import type { Rib, Side, Stroke } from '../../src/glyph/stroke.ts';
import { flow } from '../../src/kit/flow.ts';
import type { Body, Draw } from '../../src/kit/spacing.ts';
import type { Metrics } from './space.ts';

/** A point on one side: where, heading which way, and how far its curves hold that heading. */
export const S = (x: number, y: number, a: number, tin = 0.6, tout = tin): Side => ({ x, y, a, tin, tout });
export const N = (l: Side, r: Side): Rib => ({ l, r });
/** The same, and the way to the next rib is straight. */
export const L = (l: Side, r: Side): Rib => ({ l, r, line: true });

/** A letter drawn with its left edge at 0, set where it is told. */
export const at = (draw: (m: Metrics) => Body): Draw<Metrics> => (m, x0) => {
  const d = draw(m);
  return { strokes: shifted(d.strokes, x0), x1: x0 + d.x1 };
};
export const shifted = (strokes: Stroke[], dx: number, dy = 0): Stroke[] =>
  strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.l, x: r.l.x + dx, y: r.l.y + dy }, r: { ...r.r, x: r.r.x + dx, y: r.r.y + dy } })) }));
/** Mirrored left to right about x = c / 2: the sides change places, for the travel is mirrored too. */
export const flipped = (strokes: Stroke[], c: number): Stroke[] =>
  strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.r, x: c - r.r.x, a: 180 - r.r.a }, r: { ...r.l, x: c - r.l.x, a: 180 - r.l.a } })) }));
/** Turned half round about (cx, cy). */
export const turned = (strokes: Stroke[], cx: number, cy: number): Stroke[] =>
  strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.l, x: 2 * cx - r.l.x, y: 2 * cy - r.l.y, a: r.l.a + 180 }, r: { ...r.r, x: 2 * cx - r.r.x, y: 2 * cy - r.r.y, a: r.r.a + 180 } })) }));

/** The same ribs travelled the other way. */
export const reversed = (ribs: Rib[]): Rib[] => {
  const back = (p: Side): Side => ({ x: p.x, y: p.y, a: p.a + 180, tin: p.tout, tout: p.tin });
  return [...ribs].reverse().map((r) => N(back(r.r), back(r.l)));
};

// Straight strokes —————————————————————————————————————————————————————————

export const box = (xl: number, xr: number, y0: number, y1: number): Stroke => ({ ribs: [L(S(xl, y1, 0), S(xl, y0, 0)), N(S(xr, y1, 0), S(xr, y0, 0))], role: 'bar' });
/** A stroke with no size on the sans: grade, which moves a stroke's sides apart, leaves it alone. */
export const hidden = (s: Stroke): Stroke => ({ ...s, ungraded: true });
/** A straight leg from its top edge [xl, xr] at y1 to its foot at y0. */
export const leg = (xl1: number, xr1: number, y1: number, xl0: number, xr0: number, y0: number): Stroke => {
  const a = (Math.atan2(y0 - y1, xl0 - xl1) * 180) / Math.PI;
  return { ribs: [L(S(xr1, y1, a), S(xl1, y1, a)), N(S(xr0, y0, a), S(xl0, y0, a))], role: 'diagonal' };
};
/** A leg that comes down to the left into a stem at x: cut plumb there, inside it, so nothing shows on its far side. */
export const into = (xl: number, xr: number, y1: number, ax: number, ay: number, x: number): Stroke => {
  const w = xr - xl, cx = (xl + xr) / 2, k = (y1 - ay) / (cx - ax), y = (at: number) => ay + (x - at) * k, a = (Math.atan2(ay - y1, ax - cx) * 180) / Math.PI;
  return { ribs: [L(S(xr, y1, a), S(xl, y1, a)), N(S(x, y(ax + w / 2), a), S(x, y(ax - w / 2), a))], role: 'diagonal' };
};
/** The chisel's slant: every point it leaves on the serif rises to the right by this. */
export const CUT = 0.4;
/** A leg whose ends are cut along the chisel's slant: `top` and `end` are places each cut goes through. On the sans the cuts are level. */
export const sliced = (m: Metrics, xl1: number, xr1: number, y1: number, xl0: number, xr0: number, y0: number, end?: [number, number], top?: [number, number]): Stroke => {
  const a = (Math.atan2(y0 - y1, xl0 - xl1) * 180) / Math.PI, k = m.f * CUT;
  const on = (x1: number, x0: number, p: [number, number]) => cross([x1, y1], [x0, y0], p, [p[0] + 1, p[1] + k]);
  const [l1, r1] = top ? [on(xl1, xl0, top), on(xr1, xr0, top)] : [[xl1, y1], [xr1, y1]], [l0, r0] = end ? [on(xl1, xl0, end), on(xr1, xr0, end)] : [[xl0, y0], [xr0, y0]];
  return { ribs: [L(S(r1[0], r1[1], a), S(l1[0], l1[1], a)), N(S(r0[0], r0[1], a), S(l0[0], l0[1], a))], role: 'diagonal' };
};
/**
 * How f and j end, travelling in from the tip: `s` is the stem. The hook comes over, turns back in, and is cut on the slant; a little
 * on the sans, right round on the serif. j's is f's turned half round.
 */
export const tip = (m: Metrics, turn = false): [Rib, Rib] => {
  const { q, s } = m, over = q(510, 510, 518, 522);
  const p = (x: number, y: number, a: number) => (turn ? S(s - x, over - y, a) : S(x, y, a));
  const inner = [p(q(136, 208, 168, 196), q(680, 607, 652, 634), q(138, 134, 52, 60)), p(q(124, 194, 178, 204), q(689, 618, 682, 664), q(160, 158, 90, 90))];
  const outer = [p(q(150, 246, 186, 248), q(697, 678, 630, 598), q(138, 134, 50, 50)), p(q(129, 207, 206, 276), q(711, 706, 684, 668), q(160, 158, 90, 90))];
  return turn ? [N(outer[0], inner[0]), N(outer[1], inner[1])] : [N(inner[0], outer[0]), N(inner[1], outer[1])];
};
/** Any four corners: right of the top, left of the top, right of the foot, left of the foot. */
export const quad = (p: [number, number], u: [number, number], v: [number, number], n: [number, number]): Stroke => {
  const a = (Math.atan2(v[1] + n[1] - p[1] - u[1], v[0] + n[0] - p[0] - u[0]) * 180) / Math.PI;
  return { ribs: [L(S(p[0], p[1], a), S(u[0], u[1], a)), N(S(v[0], v[1], a), S(n[0], n[1], a))], role: 'bar' };
};
/** Where the line through a and b crosses the line through c and d. */
export const cross = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): [number, number] => {
  const [rx, ry, sx, sy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / (rx * sy - ry * sx);
  return [a[0] + rx * t, a[1] + ry * t];
};

/**
 * The serif on a leg's end at height y: `up` 1 at a foot and -1 at a head. `lean` is how far the leg moves sideways for each
 * unit up, and `leanR` its right edge where the leg narrows; L and R how much of the full reach each side takes. Where the leg closes on the slab there is no room for a cut, and
 * the corner stays plain.
 */
export function slab(m: Metrics, y: number, up: 1 | -1, xl: number, xr: number, lean = 0, Lf = 1, R = 1, leanR = lean): Stroke[] {
  const { t, r, a, b } = m;
  const y1 = y + up * t, y2 = y + up * (t + b), d1 = lean * up * t, d2 = lean * up * (t + b), e1 = leanR * up * t, e2 = leanR * up * (t + b);
  const flat = box(xl - r * Lf, xr + r * R, Math.min(y, y1), Math.max(y, y1));
  const [hi, lo] = up > 0 ? [y2, y1] : [y1, y2];
  const room = (toward: number) => Math.max(0, 1 - 2.6 * Math.max(0, toward));
  const near: [number, number] = [xl + d1 - a * Lf * room(-lean * up), xr + e1 + a * R * room(leanR * up)], far: [number, number] = [xl + d2, xr + e2];
  const [top, foot] = up > 0 ? [far, near] : [near, far];
  return [hidden(flat), { ungraded: true, ribs: [L(S(top[1], hi, 270), S(top[0], hi, 270)), N(S(foot[1], lo, 270), S(foot[0], lo, 270))], role: 'stem' }];
}

/** How deep a slab and its cut are. On the sans, where neither shows, they keep a little room along the stem: points on one spot cross when grade moves them. */
const depths = (m: Metrics): [number, number] => [m.t + 4 * (1 - m.f), m.b + 4 * (1 - m.f)];
/** A stem's foot, travelling down to y: the stem breaks, a cut leaves it, and a flat slab with plumb ends. */
export function foot(m: Metrics, xl: number, xr: number, Lf = 1, R = 1, y = 0, k = 1): Rib[] {
  const { a, f } = m, [t, b] = depths(m), r = m.r * k;
  const go = (reach: number, sign: number, d: number) => 270 + (reach > 0 ? sign * d * f : 0);
  return [
    N(S(xr, y + b + t, go(R, 1, 30)), S(xl, y + b + t, go(Lf, -1, 30))),
    L(S(xr + a * R, y + t, go(R, 1, 52)), S(xl - a * Lf, y + t, go(Lf, -1, 52))),
    L(S(xr + r * R, y + t, 270), S(xl - r * Lf, y + t, 270)),
    N(S(xr + r * R, y, 270), S(xl - r * Lf, y, 270)),
  ];
}
/** A small letter's head, travelling down: a flag to the left, its top falling to it by `slope`. */
export function flag(m: Metrics, xl: number, xr: number, top: number, slope: number, Lf = 0.94): Rib[] {
  const { r, a, f } = m, [t, b] = depths(m), drop = (xr - xl + r * Lf) * slope, y = top - drop - t;
  return [
    L(S(xr, top, 270), S(xl - r * Lf, top - drop, 270)),
    L(S(xr, y, 270), S(xl - r * Lf, y, 270)),
    N(S(xr, y - 0.5, 270), S(xl - a * Lf, y - 0.5, 270 + 52 * f)),
    L(S(xr, y - b, 270), S(xl, y - b, 270 + 30 * f)),
  ];
}
/** A capital's head: a slab to each side. */
export function crown(m: Metrics, xl: number, xr: number, Lf = 1, R = 1, y = m.cap): Rib[] {
  const { a, f } = m, [t, b] = depths(m), r = m.r * m.K;
  const go = (reach: number, sign: number, d: number) => 270 + (reach > 0 ? sign * d * f : 0);
  return [
    L(S(xr + r * R, y, 270), S(xl - r * Lf, y, 270)),
    L(S(xr + r * R, y - t, 270), S(xl - r * Lf, y - t, 270)),
    N(S(xr + a * R, y - t - 0.5, go(R, -1, 52)), S(xl - a * Lf, y - t - 0.5, go(Lf, 1, 52))),
    L(S(xr, y - t - b, go(R, -1, 30)), S(xl, y - t - b, go(Lf, 1, 30))),
  ];
}
/** How far a tall stem's head falls, and a short one's: the t's cut, given to every tall letter. */
export const TALL = (m: Metrics) => m.q(0.21, 0.21, 0.17, 0.19);
export const SHORT = (m: Metrics) => m.q(0, 0, 0.05, 0.05);
export const stem = (m: Metrics, xl: number, top: number, slope: number, Lf = 1, R = 1, y = 0): Stroke => ({ ribs: [...flag(m, xl, xl + m.s, top, slope), ...foot(m, xl, xl + m.s, Lf, R, y)], role: 'stem' });
/** A capital's stem, `w` wide, its slabs' reach to the left and right at the head and at the foot. */
export const pillar = (m: Metrics, xl: number, w = m.S, head: [number, number] = [1, 1], base: [number, number] = [1, 1]): Stroke => ({ ribs: [...crown(m, xl, xl + w, ...head), ...foot(m, xl, xl + w, ...base, 0, m.K)], role: 'stem' });

/**
 * A dot: an upright block on the sans and a round one on the serif. A block's corners can only be rounded nearly to a circle, so a true
 * one lies in it, and the block draws in behind that as it rounds.
 */
export const dot = (cx: number, cy: number, w: number, h: number, round: number): Stroke[] => {
  const k = 1 - 0.06 * round, j = 0.94 + 0.06 * round, [x, y, u, v] = [(w / 2) * k, (h / 2) * k, (w / 2) * j, (h / 2) * j];
  // The circle's ends are chords 10 units tall that lie on it, for an end of no size would fold. `t` is an arc's handle.
  const e = 5, lean = Math.asin(e / v), dx = u * Math.cos(lean), a = 90 - (lean * 180) / Math.PI, arc = Math.PI / 2 - lean, t = ((4 / 3) * Math.tan(arc / 4)) / Math.tan(arc / 2);
  return [
    { ribs: [L(S(cx + x, cy + y, 270), S(cx - x, cy + y, 270)), N(S(cx + x, cy - y, 270), S(cx - x, cy - y, 270))], round, role: 'dot', ungraded: true },
    { ribs: [N(S(cx - dx, cy + e, a, t), S(cx - dx, cy - e, -a, t)), N(S(cx, cy + v, 0, t), S(cx, cy - v, 0, t)), N(S(cx + dx, cy + e, -a, t), S(cx + dx, cy - e, a, t))], round: 0, fair: false, role: 'dot', evenEnds: true, ungraded: true },
  ];
};

/** The tilde's wave, `W` wide and `t` thick about (x, y): it rises and falls by `h`, and is cut square at both ends. */
export const wave = (x: number, y: number, W: number, h: number, t: number): Stroke => {
  const pen = (px: number, py: number, a: number): Rib => { const [nx, ny] = [-Math.sin((a * Math.PI) / 180) * t / 2, Math.cos((a * Math.PI) / 180) * t / 2]; return N(S(px + nx, py + ny, a), S(px - nx, py - ny, a)); };
  return flow({ role: 'spine', ribs: [pen(x - W / 2 + t * 0.42, y - h * 0.62, 58), pen(x - W * 0.235, y + h, 0), pen(x, y, -34), pen(x + W * 0.235, y - h, 0), pen(x + W / 2 - t * 0.42, y + h * 0.62, 58)] }, { hold: 0.5, free: { 1: [W * 0.05, 0], 2: [0, 14], 3: [W * 0.05, 0] }, together: 0.6 });
};

// Curves ———————————————————————————————————————————————————————————————————

/** A closed round: `sx` its sides, `sy` its top and foot; its counter runs squarer than its outside. */
export function ring(m: Metrics, x0: number, W: number, y0: number, y1: number, sx: number, sy: number, k = m.q(0.6, 0.615, 0.575, 0.575), ki = m.q(0.61, 0.64, 0.64, 0.69)): Stroke {
  const cx = x0 + W / 2, cy = (y0 + y1) / 2;
  const p = (x: number, y: number, a: number, ix: number, iy: number) => N(S(ix, iy, a, ki), S(x, y, a, k));
  return { closed: true, role: 'bowl', ribs: [p(cx, y1, 180, cx, y1 - sy), p(x0, cy, 270, x0 + sx, cy), p(cx, y0, 0, cx, y0 + sy), p(x0 + W, cy, 90, x0 + W - sx, cy)] };
}
/**
 * A small bowl standing against a stem whose near edge is at xs, its far side at 0: a whole round inside, its outside running
 * into the stem's edge above and below.
 */
export function bowl(m: Metrics, xs: number, y0: number, y1: number): Stroke {
  const { q, side: B } = m, a = q(24, 94, 20, 56), mid = (y0 + y1) / 2, k = q(0.58, 0.58, 0.58, 0.58), ki = q(0.58, 0.6, 0.64, 0.68);
  const cx = xs * q(0.52, 0.55, 0.53, 0.55), ci = (B + xs) / 2, d = q(61, 63, 60, 66), e = m.s * 0.4;
  // Both ends run on into the stem, so that their cuts lie across it and grade has something to slide them along.
  return { role: 'bowl', ribs: [
    L(S(xs + e, mid + 6, 180), S(xs + 3 + e, y1 - d - e * 0.78, 142)), N(S(xs, mid + 6, 90, ki), S(xs + 3, y1 - d, 142)), N(S(ci, y1 - a, 180, ki), S(cx, y1, 180, k)), N(S(B, mid, 270, ki), S(0, mid, 270, k)),
    N(S(ci, y0 + a, 0, ki), S(cx, y0, 0, k)), L(S(xs, mid - 6, 90, ki), S(xs + 3, y0 + d, 38)), N(S(xs + e, mid - 6, 0), S(xs + 3 + e, y0 + d + e * 0.78, 38)),
  ] };
}
/** The arch that springs from a stem at xl and comes down as another, `c` of white between; to its shoulder, without the leg. */
export function arch(m: Metrics, xl: number, c = m.c, s = m.s): Rib[] {
  const { q, xh, o } = m, up = xh + o, X = (t: number) => xl + s + c * t, xr = xl + s + c;
  return [
    N(S(xl + s * 0.5, q(409, 348, 360, 294), q(54, 55, 52, 52)), S(q(xl + s, xl + s, xl + s * 0.5, xl + s * 0.5), q(260, 200, 329, 216), q(90, 90, 54, 56))),
    N(S(xl + s, q(429, 430, 382, 374), q(52, 54, 52, 52), 0.5, 0.62), S(xl + s, q(318, 291, 352, 308), q(90, 90, 54, 56), 0.5, 0.6)),
    N(S(X(q(0.55, 0.7, 0.72, 0.94)), up, 0, q(0.6, 0.6, 0.66, 0.66), q(0.68, 0.68, 0.68, 0.64)), S(X(q(0.51, 0.54, 0.62, 0.66)), up - q(24, 98, 23, 80), 0, q(0.6, 0.62, 0.66, 0.66), q(0.68, 0.7, 0.7, 0.78))),
    L(S(xr + s, xh * q(0.62, 0.6, 0.64, 0.68), 270, q(0.68, 0.68, 0.68, 0.64)), S(xr, xh * q(0.62, 0.58, 0.65, 0.69), 270, q(0.68, 0.7, 0.68, 0.72))),
  ];
}
/** One wedge under an arm's end, as a chisel leaves it: `x` the arm's end, `y` its inner edge, dx and dy which way it points. */
export function wedge(m: Metrics, x: number, y: number, dx: 1 | -1, dy: 1 | -1, long: number, deep: number, tip = 0.16): Stroke {
  const f = m.f, l = long * f, d = deep * f, y2 = y + dy * d, y1 = y - dy * 2 * f;
  const [xa, xb, xc, xd] = [x - dx * l, x, x - dx * l * tip, x];
  const lo = Math.min(y1, y2) === y1, right = dx > 0;
  // Four corners: along the arm from far to its end, and at the wedge's tip.
  const armL = right ? xa : xb, armR = right ? xb : xa, tipL = right ? xc : xd, tipR = right ? xd : xc;
  return hidden(lo ? quad([tipR, y2], [tipL, y2], [armR, y1], [armL, y1]) : quad([armR, y1], [armL, y1], [tipR, y2], [tipL, y2]));
}
