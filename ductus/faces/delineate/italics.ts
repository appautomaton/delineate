/**
 * The small letters as the italic writes them, drawn upright and leant afterwards (index.ts).
 *
 * On the sans they are the roman's own, calm and only leant. As the serifs grow the hand comes into them: a stem is entered
 * on a slanted edge and has no slab under it, an arch springs low out of its stem, and the last stroke of a letter turns up
 * out of the line and is cut off. Two letters cannot
 * grow into their written forms and go over to them early, as the roman's g does (change.ts): the a, which has one storey, and
 * the f, which goes down below the line.
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import type { Body } from '../../src/kit/spacing.ts';
import { changing } from './change.ts';
import { ae, aeWritten } from './joined.ts';
import { a, armEnd, crossbar, overhead, under } from './letters.ts';
import { L, N, S, TALL, bowl, cross, dot, flag, flipped, foot, into, leg, reversed, ring, slab, sliced, turned } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;

const ENTRY = (m: Metrics) => m.q(0, 0, 0.42, 0.36);
/** A stem entered on the pen's edge and cut level at y. */
const down = (m: Metrics, xl: number, top: number, slope: number, y = 0, Lf = 1): Stroke => ({ role: 'stem', ribs: [...flag(m, xl, xl + m.s, top, slope, Lf), N(S(xl + m.s, y, 270), S(xl, y, 270))] });
/** The last stroke's way out: level on the sans; on the serif it turns up from the line to the right, tapers, and is cut across. */
function exit(m: Metrics, xl: number, xr: number, k = 1): Rib[] {
  // Between the two it is a foot that turns to the right along the line: the tip dips before it rises.
  const { q, z, o, f } = m, s = xr - xl, dip = 4 * f * (1 - f);
  return [
    N(S(xr, q(120, 130, 108, 138), 270, 0.6), S(xl, q(120, 130, 114, 134), 270, 0.6)),
    N(S(xr + q(0, 0, 30, 34) * k, q(50, 56, -o + 25, -o + 56), 270 + 90 * f), S(xl + s * q(0, 0, 0.9, 0.74) + q(0, 0, 24, 14), q(50, 56, -o, -o), 270 + 90 * f)),
    N(S(xr + q(0, 0, 106, 98) * k, q(0, 0, 53, 77) - dip * z(14, 12), 270 + 140 * f), S(mix(xl, xr + m.z(123, 120) * k, f), q(0, 0, 38, 54) - dip * z(28, 39), 270 + 140 * f)),
  ];
}
/** The head of a last stem, which nothing enters: cut on the slant, up to the right. */
const headed = (m: Metrics, xl: number): Rib => L(S(xl + m.s, m.xh + m.q(0, 0, 8, 12), 270), S(xl, m.xh - m.q(0, 0, 8, 26), 270));
/** The arch: the roman's on the sans; on the serif it leaves the stem low and climbs to a shoulder near the far side. */
function arch(m: Metrics, xl: number, c = m.c): Rib[] {
  const { q, s, xh, o } = m, up = xh + o, X = (t: number) => xl + s + c * t, xr = xl + s + c;
  return [
    N(S(xl + s * 0.5, q(409, 348, 238, 186), q(54, 55, 60, 60)), S(xl + s * q(1, 1, 0.5, 0.88), q(260, 200, 200, 164), q(90, 90, 65, 66))),
    N(S(xl + s, q(429, 430, 268, 284), q(52, 54, 60, 60), 0.5, 0.62), S(xl + s, q(318, 291, 222, 176), q(90, 90, 62, 74), 0.5, 0.6)),
    N(S(X(q(0.55, 0.7, 0.78, 0.98)), up, 0, q(0.6, 0.6, 0.62, 0.62), q(0.68, 0.68, 0.64, 0.62)), S(X(q(0.51, 0.54, 0.75, 0.745)), up - q(24, 98, 23, 74), 0, q(0.6, 0.62, 0.6, 0.6), q(0.68, 0.7, 0.68, 0.74))),
    L(S(xr + s, xh * q(0.62, 0.6, 0.68, 0.7), 270, q(0.68, 0.68, 0.64, 0.62)), S(xr, xh * q(0.62, 0.58, 0.7, 0.72), 270, q(0.68, 0.7, 0.66, 0.7))),
  ];
}

const upright = (m: Metrics, top: number, slope: number): Body => {
  const xr = m.s + m.c;
  return { strokes: [down(m, 0, top, slope), { role: 'arch', ribs: [...arch(m, 0), ...exit(m, xr, xr + m.s)] }], x1: xr + m.s };
};
const n: Draw = (m) => upright(m, m.xh, ENTRY(m));
const h: Draw = (m) => upright(m, m.asc, TALL(m));
const mm: Draw = (m) => {
  const c = m.c * m.q(0.93, 0.92, 0.95, 0.955), x1 = m.s + c, x2 = 2 * x1;
  return { strokes: [
    down(m, 0, m.xh, ENTRY(m)),
    { role: 'arch', ribs: [...arch(m, 0, c), N(S(x1 + m.s, 0, 270), S(x1, 0, 270))] },
    { role: 'arch', ribs: [...arch(m, x1, c), ...exit(m, x2, x2 + m.s)] },
  ], x1: x2 + m.s };
};
const u: Draw = (m) => {
  const { s, c, xh } = m, xr = s + c, W = xr + s, curve = reversed(turned([{ ribs: arch(m, 0) }], W / 2, xh / 2)[0].ribs);
  return { strokes: [{ role: 'arch', ribs: [...flag(m, 0, s, xh, ENTRY(m)), ...curve] }, { role: 'stem', ribs: [headed(m, xr), ...exit(m, xr, W)] }], x1: W };
};
const r: Draw = (m) => {
  const { q, z, s, xh, o } = m, W = q(218, 280, 254, 316), up = xh + o, th = q(24, 92, 22, 62), X = (t: number) => s + (W - s) * t;
  // It leaves the stem higher than n's arch does, for it has less room to turn in.
  return { strokes: [down(m, 0, xh, ENTRY(m)), { role: 'arch', ribs: [
    N(S(s * 0.5, q(409, 348, 340, 262), q(54, 55, 56, 56)), S(s * q(1, 1, 0.5, 0.8), q(260, 200, 306, 236), q(90, 90, 58, 62))),
    N(S(s, q(429, 430, 362, 336), q(52, 54, 54, 54), 0.5, 0.62), S(s, q(318, 291, 334, 272), q(90, 90, 56, 60), 0.5, 0.6)),
    N(S(X(q(0.68, 0.72, 0.66, 0.68)), up, 0, 0.6, q(0.6, 0.6, 0.62, 0.62)), S(X(q(0.68, 0.7, 0.6, 0.48)), up - th, 0, 0.6)),
    armEnd(m, W, up, th, xh * z(0.755, 0.71), z(42, 80)),
  ] }], x1: W };
};

const i: Draw = (m) => {
  const { q, s, f } = m;
  return { strokes: [dotless(m).strokes[0], ...dot(s / 2 - f * 2, q(655, 641, 622, 625), q(s + 4, s + 4, 52, 132), q(90, 118, 52, 132), f)], x1: s };
};
const dotless: Draw = (m) => ({ strokes: [{ role: 'stem', ribs: [...flag(m, 0, m.s, m.xh, ENTRY(m)), ...exit(m, 0, m.s)] }], x1: m.s });
const l: Draw = (m) => ({ strokes: [{ role: 'stem', ribs: [...flag(m, 0, m.s, m.asc, TALL(m)), ...exit(m, 0, m.s)] }], x1: m.s });

const BOWL = (m: Metrics) => m.q(398, 481, 376, 414);
/** d, and the written a, which is a d cut down to the small letters' height. */
const bowled = (m: Metrics, head: (xs: number) => Rib[]): Body => {
  const W = BOWL(m), xs = W - m.s;
  return { strokes: [{ role: 'stem', ribs: [...head(xs), ...exit(m, xs, W)] }, bowl(m, xs, -m.o + 4, m.xh + m.o)], x1: W };
};
const d: Draw = (m) => bowled(m, (xs) => flag(m, xs, xs + m.s, m.asc, TALL(m)));
const aWritten: Draw = (m) => bowled(m, (xs) => [headed(m, xs)]);
const q_: Draw = (m) => {
  const { xh } = m, W = BOWL(m), xs = W - m.s;
  return { strokes: [{ role: 'stem', ribs: [headed(m, xs), ...foot(m, xs, W, 0.7, 0.9, m.desc)] }, bowl(m, xs, -m.o + 4, xh + m.o)], x1: W };
};
const b: Draw = (m) => {
  const { q, s } = m, W = BOWL(m);
  return { strokes: [{ role: 'stem', ribs: [...flag(m, 0, s, m.asc, TALL(m)), N(S(s, q(0, 0, 24, 58), 270), S(0, 0, 270))] }, ...flipped([bowl(m, W - s, -m.o + 4, m.xh + m.o)], W)], x1: W };
};
const p: Draw = (m) => {
  const W = BOWL(m);
  return { strokes: [{ role: 'stem', ribs: [...flag(m, 0, m.s, m.xh, ENTRY(m)), ...foot(m, 0, m.s, 0.8, 0.8, m.desc)] }, ...flipped([bowl(m, W - m.s, -m.o + 4, m.xh + m.o)], W)], x1: W };
};
/** One storey at both ends: q with its stem run round into a hook, thinning as the serif grows. */
const g: Draw = (m) => {
  const { q, s, xh } = m, W = BOWL(m), xl = W - s, a = q(24, 94, 21, 56), y0 = q(-206, -206, -224, -226);
  return { strokes: [{ role: 'hook', ribs: [
    headed(m, xl), N(S(W, q(-62, -40, -50, -44), 270), S(xl, q(-66, -40, -56, -52), 270)),
    N(S(W * q(0.49, 0.5, 0.45, 0.45), y0, 180, 0.62), S(W * q(0.49, 0.5, 0.45, 0.46), y0 + a, 180, 0.62)), N(S(q(18, 14, -10, -18), q(-36, -52, -96, -92), 97), S(q(45, 132, 40, 92), q(-32, -40, -104, -106), 97)),
  ] }, bowl(m, xl, -m.o + q(4, 5, 4, 4), xh + m.o)], x1: W };
};

/** The f of the sans, which stands on the line. The serif's (`fWritten`) goes down past it into j's hook. */
const f_: Draw = (m) => ({ strokes: [{ role: 'hook', ribs: [...overhead(m), N(S(m.s, 0, 270), S(0, 0, 270))] }, crossbar(m)], x1: m.q(146, 240, 150, 210) });
const fWritten: Draw = (m) => ({ strokes: [{ role: 'hook', ribs: [...overhead(m), ...under(m)] }, crossbar(m)], x1: m.q(146, 240, 150, 210) });
const j: Draw = (m) => ({ strokes: [{ role: 'hook', ribs: [...flag(m, 0, m.s, m.xh, ENTRY(m)), ...under(m)] }, ...i(m).strokes.slice(1)], x1: m.s });

const THICK = (m: Metrics) => m.q(29, 134, 36, 128), THIN = (m: Metrics) => m.q(28, 124, 21, 58);
/** v's two legs: on the serif the first is entered on a half slab, and the last is only cut. */
const v: Draw = (m) => {
  const { q, xh } = m, W = q(400, 445, 362, 386), wl = THICK(m), wr = THIN(m), pt = q(30, 132, 24, 60), y0 = q(0, 0, -8, -10), cx = W * q(0.5, 0.5, 0.47, 0.49), k = (a: number, e: number) => (a - e) / (xh - y0), [xl, xr] = [cx - pt / 2, cx + pt / 2];
  return { strokes: [sliced(m, 0, wl, xh, xl, xr, y0, [xl, y0]), sliced(m, W - wr, W, xh, xl, xr, y0, [xl, y0]), ...slab(m, xh, -1, 0, wl, k(0, xl), 1, 0, k(wl, xr)), ...slab(m, xh, -1, W - wr, W, k(W - wr, xl), 0.9, 0.3, k(W, xr))], x1: W };
};
const w: Draw = (m) => {
  const { q, xh } = m, W = q(626, 710, 566, 604), half = W * 0.5, wl = THICK(m) * q(1, 0.9, 1, 0.94), wr = THIN(m) * q(1, 0.92, 1, 1), pt = q(30, 118, 24, 56), y0 = q(0, 0, -8, -10), a = half * q(0.52, 0.53, 0.5, 0.53), e = half + (W - half) * q(0.48, 0.47, 0.46, 0.5), top = q(xh, xh, xh + 8, xh + 10), mid = q(28, 100, 22, 56), k = (p: number, z: number) => (p - z) / (xh - y0);
  const A: [number, number] = [a - pt / 2, y0], E: [number, number] = [e - pt / 2, y0], apex: [number, number] = [half - mid / 2 + q(28, 104, 34, 118), top];
  return { strokes: [sliced(m, 0, wl, xh, a - pt / 2, a + pt / 2, y0, A), sliced(m, half - mid / 2, half + mid / 2, top, a - pt / 2, a + pt / 2, y0, A, apex), sliced(m, half - mid / 2, apex[0], top, e - pt / 2, e + pt / 2, y0, E, apex), sliced(m, W - wr, W, xh, e - pt / 2, e + pt / 2, y0, E),
    ...slab(m, xh, -1, 0, wl, k(0, a - pt / 2), 1, 0, k(wl, a + pt / 2)), ...slab(m, xh, -1, W - wr, W, k(W - wr, e - pt / 2), 0.9, 0.3, k(W, e + pt / 2))], x1: W };
};
const y: Draw = (m) => {
  const { q, xh } = m, W = q(418, 452, 372, 396), wl = THICK(m), wr = THIN(m) * q(1, 1.02, 1, 1.05), pt = q(29, 126, 24, 60), cx = W * q(0.5, 0.5, 0.49, 0.51), y0 = q(0, 0, -8, -10), D = q(-198, -197, -226, -228), cut = Math.tan((22 * Math.PI) / 180), k = (a: number, e: number) => (a - e) / (xh - y0);
  const lo = cross([W, xh], [cx + pt / 2, y0], [0, D], [1, D]), hi = cross([W - wr, xh], [cx + pt / 2 - wr, y0], lo, [lo[0] - 1, lo[1] + cut]);
  return { strokes: [leg(0, wl, xh, cx - pt / 2, cx + pt / 2, y0), { role: 'diagonal', ribs: [L(S(W, xh, 250), S(W - wr, xh, 250)), N(S(lo[0], lo[1], 250), S(hi[0], hi[1], 250))] },
    ...slab(m, xh, -1, 0, wl, k(0, cx - pt / 2), 1, 0, k(wl, cx + pt / 2)), ...slab(m, xh, -1, W - wr, W, k(W - wr, cx + pt / 2 - wr), 0.9, 0.3, k(W, cx + pt / 2))], x1: W };
};
const x: Draw = (m) => {
  const { q, xh } = m, W = q(400, 482, 384, 412), wt = THICK(m) * q(1.06, 1.06, 1, 1.02), wn = THIN(m) * q(1.08, 1.06, 1, 1), e = 8, lt = (W - wt - e) / xh, ln = (W - wn - e) / xh;
  return { strokes: [leg(e, e + wt, xh, W - wt, W, 0), leg(W - e - wn, W - e, xh, 0, wn, 0), ...slab(m, xh, -1, e, e + wt, -lt, 0.9, 0), ...slab(m, xh, -1, W - e - wn, W - e, ln, 0, 0.7), ...slab(m, 0, 1, W - wt, W, -lt, 0, 0.9), ...slab(m, 0, 1, 0, wn, ln, 0.7, 0)], x1: W };
};
const k: Draw = (m) => {
  const { q, s, xh } = m, W = q(394, 484, 368, 398), wa = q(37, 152, 25, 70), wl = q(34, 150, 40, 146), xa = W - q(8, 10, 26, 26), yj = q(170, 150, 172, 150);
  const aim: [number, number] = [s * 0.5, yj], top: [number, number] = [xa - wa / 2, xh], from = q(0.4, 0.36, 0.34, 0.34), join: [number, number] = [mix(aim[0], top[0], from), mix(yj, xh, from)], lk = (join[0] - (W - wl / 2)) / join[1];
  const A = cross([W - wl, 0], [W - wl + lk, 1], aim, top), B = cross([W, 0], [W + lk, 1], aim, top);
  return { strokes: [down(m, 0, m.asc, TALL(m)), into(xa - wa, xa, xh, aim[0], aim[1], aim[0]), { role: 'diagonal', ribs: [L(S(B[0], B[1], 300), S(A[0], A[1], 300)), N(S(W, 0, 300), S(W - wl, 0, 300))] },
    ...slab(m, xh, -1, xa - wa, xa, (top[0] - aim[0]) / (xh - yj), 0, 0.72), ...slab(m, 0, 1, W - wl, W, lk, 0, 0.85)], x1: W };
};
const o: Draw = (m) => { const W = m.q(424, 500, 398, 430); return { strokes: [ring(m, 0, W, -m.o, m.xh + m.o, m.q(m.side, m.side, m.arc, m.arc), m.q(24, 98, 19, 48))], x1: W }; };

/** Each in both its forms; beside them, the straight part of a stem in each, where the other's strokes can lie (change.ts). */
const CHANGING: Record<string, Draw> = {
  a: changing(a, aWritten, (s) => [s[0].ribs[2], s[0].ribs[3]], (s) => [s[0].ribs[0], s[0].ribs[1]]),
  ae: changing(ae, aeWritten, (s) => [s[0].ribs[2], s[0].ribs[3]], (s) => [s[1].ribs[0], s[1].ribs[1]]),
  f: changing(f_, fWritten, (s) => [s[0].ribs[3], s[0].ribs[4]], (s) => [s[0].ribs[3], s[0].ribs[4]]),
};
export const ITALICS: Record<string, Draw> = { ...CHANGING, b, d, dotlessi: dotless, g, h, i, j, k, l, m: mm, n, o, p, q: q_, r, u, v, w, x, y, 'a.ss01': aWritten };
