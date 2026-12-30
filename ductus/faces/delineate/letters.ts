/** Delineate's small letters: n and o first, the rest from their stems, arches and bowls. */

import { through, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import { flow } from '../../src/kit/flow.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { changing } from './change.ts';
import { L, N, S, SHORT, TALL, arch, at, bowl, box, cross, dot, flag, flipped, foot, hidden, into, leg, reversed, ring, slab, sliced, stem, tip, turned, wedge } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;

// Arches ———————————————————————————————————————————————————————————————————

const upright = (m: Metrics, top: number, slope: number): Body => {
  const xr = m.s + m.c;
  return { strokes: [stem(m, 0, top, slope, 1, 0.94), { ribs: [...arch(m, 0), ...foot(m, xr, xr + m.s, 0.94, 1)], role: 'arch' }], x1: xr + m.s };
};
const n: Draw = (m) => upright(m, m.xh, SHORT(m));
const h: Draw = (m) => upright(m, m.asc, TALL(m));
/** Two arches, each a little narrower than n's. */
const mm: Draw = (m) => {
  const c = m.c * m.q(0.93, 0.92, 0.91, 0.9), x1 = m.s + c, x2 = 2 * x1, k = m.q(1, 1, 0.94, 0.74);
  return { strokes: [
    stem(m, 0, m.xh, SHORT(m), 1, k),
    { ribs: [...arch(m, 0, c), ...foot(m, x1, x1 + m.s, k, k)], role: 'arch' },
    { ribs: [...arch(m, x1, c), ...foot(m, x2, x2 + m.s, k, 1)], role: 'arch' },
  ], x1: x2 + m.s };
};
/** How the r's arm ends at x: on the sans it falls a little and is cut like f's; on the serif it comes right down to y, a beak `w` wide. */
export const armEnd = (m: Metrics, x: number, up: number, th: number, y: number, w: number): Rib => {
  const { q, z, f } = m, a = q(-28, -30, -90, -90);
  return N(S(x, mix(up - z(16, 13), y, f * f), a), S(x - mix(z(8, 20), w, f), mix(up - th - z(12, 8), y, f * f), a));
};
const r: Draw = (m) => {
  const { q, z, s, xh, o } = m, W = q(218, 280, 262, 322), up = xh + o, th = q(24, 92, 22, 62);
  const [a, b] = arch(m, 0, q(230, 200, 250, 210));
  const X = (t: number) => s + (W - s) * t;
  return { strokes: [stem(m, 0, xh, SHORT(m)), { ribs: [a, b,
    N(S(X(q(0.68, 0.72, 0.62, 0.62)), up, 0, 0.6, q(0.6, 0.6, 0.62, 0.62)), S(X(q(0.68, 0.7, 0.55, 0.4)), up - th, 0, 0.6)),
    armEnd(m, W, up, th, xh * z(0.745, 0.7), z(44, 84)),
  ], role: 'arch' }], x1: W };
};
/** n turned half round on the sans; on the serif its two stems each keep a flag, and only the last has a foot. */
const u: Draw = (m) => {
  const { s, c, xh } = m, xr = s + c, W = xr + s;
  const curve = reversed(turned([{ ribs: arch(m, 0) }], W / 2, xh / 2)[0].ribs);
  return { strokes: [{ ribs: [...flag(m, 0, s, xh, SHORT(m)), ...curve], role: 'arch' }, { ribs: [...flag(m, xr, W, xh, SHORT(m)), ...foot(m, xr, W, 0, 1)], role: 'stem' }], x1: W };
};

// Rounds ———————————————————————————————————————————————————————————————————

export const o: Draw = (m) => {
  const W = m.q(424, 500, 444, 474);
  return { strokes: [ring(m, 0, W, -m.o, m.xh + m.o, m.arc * m.q(1, 1.016, 1, 1), m.q(24, 98, 19, 46))], x1: W };
};
const BOWL = (m: Metrics) => m.q(398, 481, 432, 470);
const d: Draw = (m) => {
  const W = BOWL(m), xs = W - m.s;
  return { strokes: [{ ribs: [...flag(m, xs, W, m.asc, TALL(m)), ...foot(m, xs, W, 0, 1)], role: 'stem' }, bowl(m, xs, -m.o + 4, m.xh + m.o)], x1: W };
};
const q_: Draw = (m) => {
  const { q, xh } = m, W = BOWL(m), xs = W - m.s;
  // Its head is cut the other way on the serif: a spur that rises to the right.
  return { strokes: [{ ribs: [L(S(W, xh + q(0, 0, 6, 10), 270), S(xs, xh - q(0, 0, 10, 34), 270)), ...foot(m, xs, W, 1, 1, m.desc)], role: 'stem' }, bowl(m, xs, -m.o + 4, xh + m.o)], x1: W };
};
const b: Draw = (m) => {
  const { q, s } = m, W = BOWL(m);
  return { strokes: [{ ribs: [...flag(m, 0, s, m.asc, TALL(m)), N(S(s, q(0, 0, 22, 54), 270), S(0, 0, 270))], role: 'stem' }, ...flipped([bowl(m, W - s, -m.o + 4, m.xh + m.o)], W)], x1: W };
};
const p: Draw = (m) => {
  const W = BOWL(m);
  return { strokes: [stem(m, 0, m.xh, SHORT(m), 1, 1, m.desc), ...flipped([bowl(m, W - m.s, -m.o + 4, m.xh + m.o)], W)], x1: W };
};
/** How far e's bar climbs, rise over run: level on the sans, 7° on the serif. */
const CLIMB = 0.12;
export const e: Draw = (m) => {
  const { q, xh, o, f } = m, W = q(420, 480, 404, 428), up = xh + o, B = m.arc * q(1, 1.016, 0.98, 0.98), R = q(26, 116, 26, 100), g = CLIMB * f;
  const yb = xh * q(0.52, 0.432, 0.56, 0.56) + g * W * 0.36, bar = q(29, 88, 18, 44), ci = (B + W - R) / 2;
  const xl = B * 0.5, y = (x: number) => yb - g * (W - x);
  return { strokes: [{ role: 'bowl', ribs: [
    N(S(W - R, y(W - R), 90, q(0.68, 0.7, 0.7, 0.78)), S(W, yb, 90, q(0.64, 0.64, 0.6, 0.6))),
    N(S(ci, up - q(24, 94, 19, 44), 180, q(0.62, 0.68, 0.66, 0.74), q(0.62, 0.66, 0.66, 0.74)), S(W * q(0.5, 0.5, 0.52, 0.53), up, 180, q(0.61, 0.62, 0.59, 0.58))),
    N(S(B, xh * 0.5, 270, q(0.62, 0.66, 0.66, 0.72)), S(0, xh * q(0.5, 0.5, 0.49, 0.49), 270, q(0.61, 0.62, 0.59, 0.58))),
    N(S(W * q(0.515, 0.55, 0.58, 0.63), -o + q(24, 98, 34, 88), 0, 0.58), S(W * q(0.51, 0.52, 0.52, 0.53), -o, 0, 0.57)),
    N(S(W * q(0.94, 0.802, 0.955, 0.935), xh * q(0.275, 0.378, 0.3, 0.345), q(62, 60, 66, 66)), S(W * q(0.99, 1, 0.995, 1.01), xh * q(0.245, 0.225, 0.3, 0.345), q(62, 61, 66, 68))),
  ] }, { role: 'bar', ribs: [L(S(xl, y(xl) + bar, 0), S(xl, y(xl), 0)), N(S(W - R * 0.5, y(W - R * 0.5) + bar, 0), S(W - R * 0.01, y(W - R * 0.01), 0))] }], x1: W };
};
/** The sans ends both ways on the chisel's cut; the serif's head is a wedge, cut as a's is, and its foot thins out level. */
export const c: Draw = (m) => {
  const { q, xh, o } = m, W = q(388, 460, 400, 430), up = xh + o, B = m.arc;
  return { strokes: [{ role: 'bowl', ribs: [
    N(S(W * q(0.935, 0.79, 0.86, 0.72), xh * q(0.75, 0.645, 0.755, 0.68), q(119, 121, 98, 92)), S(W * q(0.988, 0.988, 0.965, 0.955), xh * q(0.782, 0.8, 0.83, 0.865), q(119, 121, 128, 133))),
    N(S(W * q(0.52, 0.55, 0.55, 0.56), up - q(24, 94, 20, 52), 180, 0.62, q(0.62, 0.64, 0.66, 0.74)), S(W * q(0.52, 0.53, 0.53, 0.53), up, 180, q(0.61, 0.62, 0.6, 0.6))),
    N(S(B, xh * 0.5, 270, q(0.62, 0.64, 0.66, 0.72)), S(0, xh * q(0.5, 0.5, 0.49, 0.49), 270, q(0.61, 0.62, 0.59, 0.58))),
    N(S(W * q(0.53, 0.56, 0.58, 0.62), -o + q(24, 94, 34, 86), 0, 0.58), S(W * q(0.52, 0.53, 0.52, 0.53), -o, 0, 0.57)),
    N(S(W * q(0.935, 0.79, 0.955, 0.93), xh * q(0.25, 0.355, 0.28, 0.32), q(62, 60, 64, 64)), S(W * q(0.99, 0.995, 0.995, 1.005), xh * q(0.222, 0.205, 0.28, 0.32), q(62, 61, 64, 66))),
  ] }], x1: W };
};

// Bowls with a stem of their own ———————————————————————————————————————————

export const a: Draw = (m) => {
  const { q, z, xh, o, s, f } = m, xl = q(326, 314, 296, 270), xR = xl + s, up = xh + o;
  // The stem ends on the line and turns to the right, cut plumb: in a plain tail on the sans, in half a serif on the serif.
  const e = z(92, 30), th = z(22, 88), reach = xR + m.z(58, 70) * 0.8, t = m.z(17, 37);
  const sans = [[xR, th + z(44, 24), 270, xl, z(88, 118), 270], [xR + e * 0.13, th + e * 0.09, 318, xl + z(9, 14), z(28, 34), 306], [xR + e * 0.62, th - 6, 360, xl + z(52, 78), -6, 360], [xR + e, th - 6, 360, xR + e, -6, 360]];
  const deep = { a: m.z(24, 40) * 0.8, b: m.z(32, 50) };
  const serif = [[xR, t + deep.b, 300, xl, z(88, 118), 270], [xR + deep.a, t, 322, xl, z(28, 34), 270], [xR + deep.a + 10, t, 360, xl, 0, 360], [reach, t, 360, reach, 0, 360]];
  const end = sans.map((p, i) => { const v = p.map((x, j) => mix(x, serif[i][j], f)); return N(S(v[0], v[1], v[2]), S(v[3], v[4], v[5])); });
  const yj = xh * q(0.615, 0.625, 0.605, 0.61), tj = q(22, 76, 19, 40);
  return { strokes: [
    { role: 'hook', ribs: [
      N(S(q(20, 14, 14, 4), xh * q(0.7, 0.69, 0.81, 0.825), q(82, 82, 57, 52)), S(q(47, 134, 48, 88), xh * q(0.692, 0.67, 0.735, 0.665), q(82, 82, 84, 88))),
      N(S(xR * q(0.52, 0.52, 0.55, 0.57), up, 0, 0.6, q(0.68, 0.66, 0.64, 0.62)), S(xR * q(0.53, 0.52, 0.52, 0.52), up - q(24, 90, 20, 54), 0, q(0.66, 0.66, 0.62, 0.64), q(0.68, 0.7, 0.68, 0.76))),
      L(S(xR, xh * q(0.69, 0.67, 0.69, 0.71), 270, q(0.68, 0.66, 0.64, 0.62)), S(xl, xh * q(0.69, 0.64, 0.69, 0.71), 270, q(0.68, 0.7, 0.68, 0.72))),
      ...end,
    ] },
    { role: 'bowl', ribs: [
      N(S(xl + s * 0.5, yj - tj + 10, 192), S(xl + s * 0.5, yj + 10, 192)),
      N(S(xl, yj - tj, q(192, 192, 194, 197), 0.5, q(0.74, 0.66, 0.64, 0.64)), S(xl, yj, q(192, 191, 192, 194), 0.5, q(0.72, 0.68, 0.66, 0.66))),
      N(S(q(27, 122, 38, 114), xh * q(0.285, 0.29, 0.275, 0.29), 270, q(0.7, 0.68, 0.68, 0.7), q(0.6, 0.62, 0.68, 0.7)), S(0, xh * q(0.285, 0.285, 0.27, 0.27), 270, q(0.7, 0.68, 0.66, 0.66), q(0.6, 0.6, 0.66, 0.66))),
      N(S(xl * q(0.45, 0.66, 0.5, 0.62), -o + q(24, 84, 32, 72), 0), S(xl * q(0.45, 0.5, 0.45, 0.47), -o, 0, 0.58)),
      L(S(xl + q(0, 0, s * 0.3, s * 0.3), xh * q(0.35, 0.38, 0.23, 0.31), q(90, 90, 52, 50)), S(xl + q(4, 5, s * 0.3, s * 0.3), xh * q(0.155, 0.125, 0.16, 0.195), q(46, 46, 46, 42))),
      N(S(xl + s * q(0.4, 0.4, 0.5, 0.5), xh * q(0.35, 0.38, 0.23, 0.31) + s * q(0, 0, 0.25, 0.24), q(0, 0, 52, 50)), S(xl + q(4, 5, 0, 0) + s * q(0.4, 0.4, 0.5, 0.5), xh * q(0.155, 0.125, 0.16, 0.195) + s * q(0.41, 0.41, 0.2, 0.18), q(46, 46, 46, 42))),
    ] },
  ], x1: xR + q(20, 14, 0, 0) };
};
/** The sans's g: q with its stem run round into a hook. */
const g: Draw = (m) => {
  const s = m.w * 95 + 27, W = 398 + 83 * m.w, xl = W - s, th = 24 + 70 * m.w, z = (a: number, b: number) => mix(a, b, m.w), k = { ...m, f: 0, q: (a: number, b: number) => mix(a, b, m.w), side: z(27, 122) } as Metrics;
  return { strokes: [{ role: 'hook', ribs: [
    L(S(W, m.xh, 270), S(xl, m.xh, 270)), N(S(W, z(-62, -40), 270), S(xl, z(-66, -40), 270)),
    N(S(W * z(0.49, 0.5), -206, 180, 0.62), S(W * z(0.49, 0.5), -206 + th, 180, 0.62)), N(S(z(18, 14), z(-36, -52), 97), S(z(45, 132), z(-32, -40), 97)),
  ] }, bowl(k, xl, -8, m.xh + m.o)], x1: W };
};
/**
 * The serif's g: two storeys and an ear shaped as a sail. It takes over early (change.ts) and is the same however far the serifs have grown. The link, the shelf and
 * the loop are one line, solved as one: out of the bowl's foot, round to the left, along the shelf, under it and home into the link. It is
 * cut in two under the loop, for a stroke may not cross itself. The ear grows out of the bowl, thin at its root, and is cut plumb.
 */
const gSerif: Draw = (m) => {
  const v = (a: number, b: number) => mix(a, b, m.w), up = m.xh + m.o, xh = m.xh;
  const W = v(398, 424), lo = v(140, 122), B = v(38, 128), th = v(19, 45), y = v(12, 30), T = v(42, 92), R = W + v(20, 30), Lx = v(-14, -22), foot = -221, low = v(20, 42);
  const all = flow({ role: 'tail', ribs: [
    N(S(W * 0.4, lo + th * 0.45, 194), S(W * v(0.27, 0.25), lo + v(34, 62), 212)),
    N(S(v(66, 104), mix(lo, y, 0.5), 270), S(v(30, 4), mix(lo, y, 0.56), 270)),
    N(S(W * 0.52, y, -3), S(W * 0.48, y - T, -3)),
    N(S(R, v(-84, -78), 270), S(R - v(23, 48), v(-104, -112), 270)),
    N(S(W * 0.48, foot, 180), S(W * 0.48, foot + low, 180)),
    N(S(Lx, v(-122, -124), 90), S(Lx + v(31, 72), v(-120, -122), 90)),
    N(S(W * 0.2, y - T * 0.42, 34), S(W * 0.36, y - T * 0.72, 16)),
  ] }, { free: { 1: [14, 0], 2: [W * 0.06, 4], 3: [12, 0], 4: [W * 0.05, 0], 5: [12, 0] } });
  const [side, under] = [all.ribs[3], all.ribs[4]], [, onL, endL] = through(side.l, under.l, 0.8), [, onR, endR] = through(side.r, under.r, 0.8);
  const xe = W + v(58, 64), top = xh + v(40, 56);
  return { strokes: [ring(m, 0, W, lo, up, B, th, 0.575, v(0.62, 0.66)), { ...all, ribs: all.ribs.slice(0, 5) }, { ...all, ribs: [N(onL, onR), N(endL, endR), ...all.ribs.slice(5)] }, { role: 'tail', ribs: [
    N(S(W * v(0.84, 0.8), xh * v(0.87, 0.9), 46, 0.6), S(W * v(0.89, 0.88), xh * v(0.83, 0.8), 40, 0.6)), N(S(xe, top, 4, 0.7), S(xe, top - v(42, 104), 10, 0.62)),
  ] }], x1: W };
};

// Stems, hooks —————————————————————————————————————————————————————————————

const l: Draw = (m) => ({ strokes: [stem(m, 0, m.asc, TALL(m))], x1: m.s });
const dotless: Draw = (m) => ({ strokes: [stem(m, 0, m.xh, SHORT(m))], x1: m.s });
/** The dot over i and j: an upright block a stem wide whose top is the ascender's, or a round one. */
const over = (m: Metrics): Stroke[] => {
  const { q, s, f } = m;
  return dot(s / 2 - f * 3, q(655, 641, 622, 625), q(s + 4, s + 4, 54, 141), q(90, 118, 54, 141), f);
};
const i: Draw = (m) => ({ strokes: [...dotless(m).strokes, ...over(m)], x1: m.s });
/** The hook at a stem's foot: f's, turned half round. */
export const under = (m: Metrics): Rib[] => {
  const { q, s } = m, th = q(24, 94, 21, 52), y0 = q(-206, -206, -226, -226), [end, mid] = tip(m, true);
  return [
    N(S(s, q(-86, -46, -72, -38), 270, 0.62), S(0, q(-100, -60, -92, -68), 270, 0.62)),
    N(S(s - q(100, 160, 124, 164), y0, 180, 0.62), S(s - q(104, 176, 128, 166), y0 + th, 180, 0.62)), mid, end,
  ];
};
/** The hook over a stem's head, travelling in from its tip. */
export const overhead = (m: Metrics): Rib[] => {
  const { q, s } = m, top = q(716, 716, 744, 748), th = q(24, 94, 21, 52);
  return [
    ...tip(m), N(S(q(104, 176, 128, 166), top - th, 180, 0.62, q(0.66, 0.68, 0.64, 0.66)), S(q(100, 160, 124, 164), top, 180, 0.62, q(0.66, 0.66, 0.62, 0.62))),
    L(S(s, q(610, 570, 610, 590), 270, q(0.66, 0.68, 0.64, 0.66)), S(0, q(596, 556, 590, 560), 270, q(0.66, 0.66, 0.62, 0.62))),
  ];
};
/** The f's bar. */
export const crossbar = (m: Metrics): Stroke => box(m.q(-108, -84, -56, -54), m.q(142, 238, 142, 196), m.xh - m.bar, m.xh);
const j: Draw = (m) => ({ strokes: [{ role: 'hook', ribs: [...flag(m, 0, m.s, m.xh, SHORT(m)), ...under(m)] }, ...over(m)], x1: m.s });
const f_: Draw = (m) => ({ strokes: [{ role: 'hook', ribs: [...overhead(m), ...foot(m, 0, m.s)] }, crossbar(m)], x1: m.q(146, 240, 150, 210) });
const t: Draw = (m) => {
  const { q, s, xh, o, bar } = m, xl = -q(97, 104, 62, 56), xR = s + q(118, 115, 138, 134), top = q(686, 686, 574, 592);
  return { strokes: [{ role: 'hook', ribs: [
    N(S(s, top, 270), S(q(0, 0, s - 10, s - 24), q(top - 5, top - 26, top, top), q(270, 270, 238, 238))),
    L(S(s, xh, 270), S(q(0, 0, -34, -44), xh, q(270, 270, 210, 214))),
    L(S(s, xh - bar, 270), S(0, xh - bar, 270)),
    N(S(s, q(84, 142, 110, 140), 270), S(0, q(90, 132, 116, 134), 270)),
    N(S(q(s + 62, s + 74, s + 50, s + 54), q(16, 92, -o + 28, -o + 64), 0, q(0.6, 0.6, 0.66, 0.68), 0.6), S(q(s + 52, s + 40, s + 26, s + 4), q(-6, -6, -o, -o), 0)),
    N(S(xR - q(0, 0, 8, 10), q(16, 92, 52, 84), q(0, 0, 40, 38)), S(xR + q(0, 0, 0, 8), q(-6, -6, 40, 58), q(0, 0, 40, 42))),
  ] }, box(xl, xR - q(6, 6, 16, 6), xh - bar, xh)], x1: xR - q(6, 6, 16, 6) };
};

// Diagonals ————————————————————————————————————————————————————————————————

/** Level widths of a thick leg and of a thin one. */
const THICK = (m: Metrics) => m.q(29, 134, 38, 138);
const THIN = (m: Metrics) => m.q(28, 124, 22, 62);
/** Two legs to a point `pt` wide, cut on the slant on the serif and flat on the sans. */
function vee(m: Metrics, x0: number, W: number, H: number, wl: number, wr: number, pt: number, y0: number, lean = 0.5): Stroke[] {
  const cx = x0 + W * lean, k = (a: number, b: number) => (a - b) / (H - y0);
  const xl = cx - pt / 2, xr = cx + pt / 2;
  return [sliced(m, x0, x0 + wl, H, xl, xr, y0, [xl, y0]), sliced(m, x0 + W - wr, x0 + W, H, xl, xr, y0, [xl, y0]), ...slab(m, H, -1, x0, x0 + wl, k(x0, xl), 0.72, 0.72, k(x0 + wl, xr)), ...slab(m, H, -1, x0 + W - wr, x0 + W, k(x0 + W - wr, xl), 0.72, 0.74, k(x0 + W, xr))];
}
const v: Draw = (m) => {
  const W = m.q(400, 445, 400, 424);
  return { strokes: vee(m, 0, W, m.xh, THICK(m), THIN(m), m.q(30, 132, 24, 60), m.q(0, 0, -8, -10), m.q(0.5, 0.5, 0.52, 0.535)), x1: W };
};
const w: Draw = (m) => {
  const { q, xh } = m, W = q(626, 710, 610, 650), half = W * q(0.5, 0.5, 0.505, 0.51), wl = THICK(m) * q(1, 0.9, 1, 0.92), wr = THIN(m) * q(1, 0.92, 1, 1), pt = q(30, 118, 24, 58), y0 = q(0, 0, -8, -10);
  const a = half * q(0.52, 0.53, 0.54, 0.56), b = half + (W - half) * q(0.48, 0.47, 0.5, 0.52), top = q(xh, xh, xh + 10, xh + 14), mid = q(28, 100, 24, 60);
  const K = (p: number, r: number) => (p - r) / (xh - y0), A: [number, number] = [a - pt / 2, y0], B: [number, number] = [b - pt / 2, y0], apex: [number, number] = [half - mid / 2 + q(28, 104, 36, 128), top];
  return { strokes: [
    sliced(m, 0, wl, xh, a - pt / 2, a + pt / 2, y0, A), sliced(m, half - mid / 2, half + mid / 2, top, a - pt / 2, a + pt / 2, y0, A, apex),
    sliced(m, half - mid / 2, apex[0], top, b - pt / 2, b + pt / 2, y0, B, apex), sliced(m, W - wr, W, xh, b - pt / 2, b + pt / 2, y0, B),
    ...slab(m, xh, -1, 0, wl, K(0, a - pt / 2), 0.72, 0.6, K(wl, a + pt / 2)), ...slab(m, xh, -1, W - wr, W, K(W - wr, b - pt / 2), 0.6, 0.74, K(W, b + pt / 2)),
  ], x1: W };
};
const x: Draw = (m) => {
  const { q, xh } = m, W = q(400, 482, 416, 446), wt = THICK(m) * q(1.06, 1.06, 1, 1.02), wn = THIN(m) * q(1.08, 1.06, 1, 1), i = q(8, 8, 8, 8);
  const lt = (W - wt - i) / xh, ln = (W - wn - i) / xh;
  return { strokes: [
    leg(i, i + wt, xh, W - wt, W, 0), leg(W - i - wn, W - i, xh, 0, wn, 0),
    ...slab(m, xh, -1, i, i + wt, -lt, 0.66, 0.5), ...slab(m, xh, -1, W - i - wn, W - i, ln, 0.56, 0.7), ...slab(m, 0, 1, W - wt, W, -lt, 0.5, 0.7), ...slab(m, 0, 1, 0, wn, ln, 0.7, 0.56),
  ], x1: W };
};
/** v, its thin leg run on below the line and cut across, in both: no hook. */
const y: Draw = (m) => {
  const { q, xh } = m, W = q(418, 452, 404, 430), wl = THICK(m), wr = THIN(m) * q(1, 1.02, 1, 1.05), pt = q(29, 126, 24, 62), cx = W * q(0.5, 0.5, 0.52, 0.53), y0 = q(0, 0, -8, -10), D = q(-198, -197, -226, -228);
  // The tail follows the thin leg's own two edges, and is cut at the chisel's angle.
  const R: [number, number][] = [[W, xh], [cx + pt / 2, y0]], Lx: [number, number][] = [[W - wr, xh], [cx + pt / 2 - wr, y0]], cut = Math.tan((22 * Math.PI) / 180);
  const lo = cross(R[0], R[1], [0, D], [1, D]), hi = cross(Lx[0], Lx[1], lo, [lo[0] - 1, lo[1] + cut]);
  return { strokes: [
    leg(0, wl, xh, cx - pt / 2, cx + pt / 2, y0), { role: 'diagonal', ribs: [L(S(W, xh, 250), S(W - wr, xh, 250)), N(S(lo[0], lo[1], 250), S(hi[0], hi[1], 250))] },
    ...slab(m, xh, -1, 0, wl, (0 - cx + pt / 2) / (xh - y0), 0.72, 0.72, (wl - cx - pt / 2) / (xh - y0)), ...slab(m, xh, -1, W - wr, W, (W - cx - pt / 2) / (xh - y0), 0.72, 0.74),
  ], x1: W };
};
const k: Draw = (m) => {
  const { q, s, xh } = m, W = q(394, 484, 398, 428), wa = q(37, 152, 26, 74), wl = q(34, 150, 44, 158), xa = W - q(8, 10, 34, 34), yj = q(170, 150, 172, 150);
  // The arm runs into the stem at yj; the leg starts on the arm's own middle line.
  const aim: [number, number] = [s * 0.5, yj], topC: [number, number] = [xa - wa / 2, xh], lean = (topC[0] - aim[0]) / (xh - yj);
  const x0 = W - wl, x1 = W, from = q(0.4, 0.36, 0.36, 0.36), join: [number, number] = [mix(aim[0], topC[0], from), mix(yj, xh, from)], lk = (join[0] - (x0 + x1) / 2) / join[1];
  const A = cross([x0, 0], [x0 + lk, 1], aim, topC), B = cross([x1, 0], [x1 + lk, 1], aim, topC);
  return { strokes: [
    stem(m, 0, m.asc, TALL(m), 1, 0.7), into(xa - wa, xa, xh, aim[0], aim[1], aim[0]),
    { role: 'diagonal', ribs: [L(S(B[0], B[1], 300), S(A[0], A[1], 300)), N(S(x1, 0, 300), S(x0, 0, 300))] },
    ...slab(m, xh, -1, xa - wa, xa, lean, 0.8, 0.72), ...slab(m, 0, 1, x0, x1, lk, 0.5, 0.62),
  ], x1: W };
};
const z: Draw = (m) => {
  const { q, xh } = m, W = q(330, 420, 368, 408), th = q(24, 92, 19, 46), wd = q(36, 156, 48, 156), T = q(8, 6, 16, 14);
  return { strokes: [
    box(T, W - 4, xh - th, xh), box(0, W, 0, th), leg(W - 4 - wd, W - 4, xh - th, 0, wd, th),
    wedge(m, T, xh - th, -1, -1, q(0, 0, 62, 88), q(0, 0, 78, 90)), wedge(m, W, th, 1, 1, q(0, 0, 66, 96), q(0, 0, 84, 96)),
  ], x1: W };
};

// The S's —————————————————————————————————————————————————————————————————

/** s and S: `H` high and W wide. On the serif both ends are upright beaks standing a step past the curve. */
export function serpentine(m: Metrics, W: number, H: number, big = 0): Stroke[] {
  const { q, z, o, f } = m, up = H + o, B = big ? q(28, 126, 34, 108) : q(26, 116, m.arc * 0.8, m.arc * 0.68), T = big ? q(29, 130, 42, 150) : q(27, 118, m.arc * 0.98, m.arc * 0.95), a = big ? q(25, 104, 20, 50) : q(24, 96, 20, 48);
  const x2 = big ? q(20, 14, 14, 10) : q(18, 12, 10, 6), y2 = H * q(0.735, 0.725, 0.74, 0.735), y4 = H * q(0.27, 0.28, 0.265, 0.27), A = big ? q(343, 343, 333, 331) : q(345, 346, 337, 337), rad = Math.PI / 180;
  const nx = (-Math.sin(A * rad) * T) / 2, ny = (Math.cos(A * rad) * T) / 2, cx = W * q(0.5, 0.5, 0.49, 0.48), cy = H * 0.505, K = big ? q(0.68, 0.7, 0.69, 0.7) : q(0.65, 0.67, 0.68, 0.69), kn = big ? 0.66 : 0.63;
  const xt = W * (big ? q(0.885, 0.79, 0.88, 0.86) : q(0.87, 0.745, 0.86, 0.83)), yt = H * (big ? q(0.8, 0.735, 0.7, 0.69) : q(0.8, 0.688, 0.7, 0.69)), xl = W * (big ? q(0.055, 0.18, 0.045, 0.06) : q(0.066, 0.215, 0.055, 0.075)), yl = H * (big ? q(0.215, 0.3, 0.3, 0.32) : q(0.228, 0.345, 0.31, 0.34));
  const bw = q(0, 0, big ? 22 : 19, big ? 46 : 32);
  // On the serif the counters turn into the spine higher up and lower down than the outside does, for a turn with no room is a corner.
  const turn = H * (big ? q(0, 0, 0.035, 0.05) : q(0, 0, 0.03, 0.05)), kt = q(0.6, 0.6, 0.66, big ? 0.68 : 0.62);
  const tx = mix(W * z(0.93, 0.965), xt, f), ty = mix(H * (big ? z(0.832, 0.85) : z(0.836, 0.842)), H - z(9, 13), f), lx = mix(big ? -2 : 0, xl, f), ly = mix(H * 0.19, z(9, 13), f);
  return [{ role: 'spine', ribs: [
    N(S(xt, yt, q(122, 122, 108, 108)), S(tx, ty, q(122, 122, 180, 180), 0.6, q(0.6, 0.6, 0.45, 0.45))),
    N(S(cx + W * 0.01, up - a, 180, kt, 0.6), S(cx - W * 0.005, up, 180, q(0.6, 0.6, 0.45, 0.45), 0.6)),
    N(S(x2 + B, y2 + turn, 270, 0.6, q(0.6, 0.62, 0.66, big ? 0.68 : 0.62)), S(x2, y2 - 6, 270, K)),
    N(S(cx + nx, cy + ny, A, kn), S(cx - nx, cy - ny, A, kn)),
    N(S(W, y4 + 6, 270, K), S(W - B, y4 - turn, 270, kt, 0.6)),
    N(S(cx + W * 0.005, -o, 180, 0.6, q(0.6, 0.6, 0.45, 0.45)), S(cx - W * 0.005, -o + a, 180, 0.6, kt)),
    N(S(lx, ly, q(124, 124, 180, 180), q(0.6, 0.6, 0.45, 0.45)), S(xl, yl, q(124, 124, 108, 108))),
  ] }, hidden(box(xt - 0.5, xt - 0.5 + bw, yt, mix(yt, H, f) + 0.5)), hidden(box(xl - bw + 0.5, xl + 0.5, mix(yl, 0, f) - 0.5, yl))];
}
const s: Draw = (m) => {
  const W = m.q(361, 446, 336, 360);
  return { strokes: serpentine(m, W, m.xh), x1: W };
};

const LIST: [string, number, Draw][] = [
  ['a', 0x61, a], ['b', 0x62, b], ['c', 0x63, c], ['d', 0x64, d], ['e', 0x65, e], ['f', 0x66, f_], ['g', 0x67, changing(g, gSerif, (s) => [s[0].ribs[0], s[0].ribs[1]], (s) => [s[0].ribs[1], s[0].ribs[1]])], ['h', 0x68, h], ['i', 0x69, i], ['j', 0x6a, j], ['k', 0x6b, k], ['l', 0x6c, l], ['m', 0x6d, mm],
  ['n', 0x6e, n], ['o', 0x6f, o], ['p', 0x70, p], ['q', 0x71, q_], ['r', 0x72, r], ['s', 0x73, s], ['t', 0x74, t], ['u', 0x75, u], ['v', 0x76, v], ['w', 0x77, w], ['x', 0x78, x], ['y', 0x79, y], ['z', 0x7a, z],
  ['dotlessi', 0x131, dotless],
];
/** The a of one storey (`ss01`): d with its stem cut down to the small letters' height. */
const aRound: Draw = (m) => {
  const W = BOWL(m), xs = W - m.s;
  return { strokes: [{ ribs: [...flag(m, xs, W, m.xh, SHORT(m), 0), ...foot(m, xs, W, 0, 1)], role: 'stem' }, bowl(m, xs, -m.o + 4, m.xh + m.o)], x1: W };
};

export const LETTERS: Glyph<Metrics>[] = [...LIST.map(([name, unicode, draw]) => ({ name, unicode, draw: at(draw) })), { name: 'a.ss01', draw: at(aRound) }];
