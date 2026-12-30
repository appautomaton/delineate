/** Letters made of two: æ œ ß and their capitals, and the o's with a stroke across them. */

import type { Stroke } from '../../src/glyph/stroke.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { E, O, TH, THIN, lobe } from './capitals.ts';
import { a, e, o } from './letters.ts';
import { L, N, S, at, bowl, box, flipped, foot, leg, pillar, shifted, slab } from './parts.ts';
import type { Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;

/** a's arm runs down into the side of the e, which stands where its stem would. */
export const ae: Draw = (m) => {
  const { q, s, xh } = m, xl = q(326, 314, 296, 270) - 8, [arm, bowl] = a(m).strokes, right = e(m), y = xh * 0.46;
  const top = arm.ribs.slice(0, 3), head: Stroke = { ...arm, ribs: [...top, N(S(xl + 8 + s, y, 270), S(xl + 8, y, 270))] };
  return { strokes: [head, bowl, ...shifted(right.strokes, xl)], x1: xl + right.x1 };
};
/** The italic's: the written a, whose stem is the e's side. */
export const aeWritten: Draw = (m) => {
  const W = m.q(398, 481, 376, 414), xs = W - m.s, right = e(m);
  return { strokes: [bowl(m, xs, -m.o + 4, m.xh + m.o), box(xs, W, m.xh * 0.3, m.xh * 0.72), ...shifted(right.strokes, xs)], x1: xs + right.x1 };
};
const oe: Draw = (m) => {
  const l = o(m), r = e(m), dx = l.x1 - m.q(27, 122, 37, 119);
  return { strokes: [...l.strokes, ...shifted(r.strokes, dx)], x1: dx + r.x1 };
};
const across = (body: Draw, H: (m: Metrics) => number, w: (m: Metrics) => number): Draw => (m) => {
  const d = body(m), W = d.x1, h = H(m), t = w(m), out = 34;
  return { strokes: [...d.strokes, leg(W * 0.86 - t / 2, W * 0.86 + t / 2, h + out, W * 0.14 - t / 2, W * 0.14 + t / 2, -out)], x1: W };
};
const oslash = across(o, (m) => m.xh, (m) => m.q(27, 92, 22, 54));
const Oslash = across(O, (m) => m.cap, (m) => m.q(28, 98, 23, 58));

const AE: Draw = (m) => {
  const { q, cap: H } = m, M = { ...m, r: m.r * m.K, K: 1 }, w = THIN(m), th = TH(m), xe = q(330, 330, 340, 350), y = q(196, 168, 224, 200), xt = xe - q(24, 40, 20, 30), k = (0 - xt) / H, right = E(m);
  const [, ...arms] = right.strokes;
  return { strokes: [leg(xt, xt + w, H, 0, w, 0), box((xt * (y + th / 2)) / H + w / 2, xe + m.S / 2, y, y + th), box(xt, xe + m.S, H - th, H), ...slab(M, 0, 1, 0, w, -k, 0.62, 0.74),
    pillar(m, xe, m.S, [0, 0], [1, 0]), ...shifted(arms, xe)], x1: xe + right.x1 };
};
/** The round of the O comes home into the E's stem, as a D's does into its own, turned about. */
const OE: Draw = (m) => {
  const w = m.q(436, 500, 470, 482), xe = w - m.S, right = E(m), [, ...arms] = right.strokes;
  return { strokes: [...flipped([lobe(m, m.S / 2, w, 0, m.cap, w * m.q(0.3, 0.33, 0.3, 0.32), m.Side, TH(m))], w), pillar(m, xe, m.S, [0, 0], [0, 0]), ...shifted(arms, xe)], x1: xe + right.x1 };
};

/** ß: a tall stem that turns over at the ascender and comes down as a 3. */
const germandbls: Draw = (m) => {
  const { q, s, xh, asc, o } = m, W = q(400, 478, 408, 446), W1 = W * q(0.9, 0.93, 0.9, 0.91), up = asc + 6, B = q(27, 120, 37, 118), th = q(24, 94, 20, 50), yw = q(392, 372, 396, 384), xw = s + q(96, 40, 90, 50), k = q(0.6, 0.62, 0.59, 0.6);
  return { strokes: [
    { role: 'hook', ribs: [L(S(0, 420, 90), S(s, 420, 90)), N(S(0, asc * 0.74, 90, k), S(s, asc * 0.74, 90, k)), N(S(W1 * 0.5, up, 0, k), S((s + W1 - B) / 2, up - th, 0, k)), N(S(W1, asc * 0.775, 270, k), S(W1 - B * 0.95, asc * 0.775, 270, k)), L(S(xw + q(60, 60, 60, 50), yw, 180, k), S(xw + q(50, 40, 50, 36), yw + th, 180, k)), N(S(xw, yw, 180), S(xw, yw + th, 180))] },
    { role: 'stem', ribs: [L(S(s, 470, 270), S(0, 470, 270)), ...foot(m, 0, s, 1, 0.5)] },
    { role: 'bowl', ribs: [L(S(xw, yw + th, 0), S(xw, yw, 0)), N(S(xw + q(60, 60, 60, 50), yw + th, 0, k), S(xw + q(50, 40, 50, 36), yw, 0, k)), N(S(W, yw * 0.54, 270, k), S(W - B, yw * 0.53, 270, k)), N(S(W * q(0.6, 0.6, 0.58, 0.58), -o, 180, k), S(W * q(0.6, 0.58, 0.57, 0.55), -o + th, 180, k)), N(S(xw - q(6, 10, 6, 6), xh * 0.05, q(152, 152, 150, 146)), S(xw + q(6, 34, 6, 16), xh * 0.05 + th * 0.92, q(152, 152, 150, 146)))] },
  ], x1: W };
};

const LIST: [string, number, Draw][] = [['ae', 0xe6, ae], ['oe', 0x153, oe], ['germandbls', 0xdf, germandbls], ['oslash', 0xf8, oslash], ['AE', 0xc6, AE], ['OE', 0x152, OE], ['Oslash', 0xd8, Oslash]];
export const JOINED: Glyph<Metrics>[] = LIST.map(([name, unicode, draw]) => ({ name, unicode, draw: at(draw) }));
