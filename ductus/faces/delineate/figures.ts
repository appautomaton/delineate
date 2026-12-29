/** Delineate's figures, as tall as its capitals and set at their own widths; `.tnum` ones stand in one cell. */

import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { L, N, S, at, box, flag, foot, leg, ring, turned, wedge } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;
const SIDE = (m: Metrics) => m.q(27, 126, 38, 138);
const TH = (m: Metrics) => m.q(25, 102, 20, 50);
/** Where a curve leaves the page: the chisel's cut on the sans and a wedge on the serif, `x` its outer point; the ribs run on clockwise. */
const start = (m: Metrics, x: number, y: number, k = 1) => {
  const { q } = m, d = q(23, 98, 52, 106) * k, r = q(18, 74, 12, 52) * k;
  return N(S(x, y + r * 0.4, q(66, 64, 58, 54)), S(x + d, y - r * 0.6, q(66, 64, 84, 88)));
};
/** The same end at a figure's foot, where the curve has come round from the right. */
const finish = (m: Metrics, x: number, y: number) => {
  const { l, r } = start(m, 0, 0), { q } = m;
  return N(S(x, y - l.y, q(116, 118, 124, 128)), S(x + r.x, y - r.y, q(116, 118, 98, 94)));
};

const zero: Draw = (m) => {
  const W = m.q(514, 540, 500, 532);
  return { strokes: [ring(m, 0, W, -m.o, m.cap + m.o, SIDE(m), TH(m), m.q(0.62, 0.64, 0.58, 0.6), m.q(0.62, 0.66, 0.64, 0.7))], x1: W };
};
/** Its flag is a stroke of its own on the sans; on the serif it draws in, and the stem's slanted head takes its place. */
const one: Draw = (m) => {
  const { q, cap: H, f } = m, s = q(29, 125, 38, 130), x = q(176, 190, 92, 108), th = q(25, 110, 20, 60), y = H * q(0.8, 0.77, 0.86, 0.84), tt = m.z(14, 30), fall = 0.25;
  // The sans's flag runs into the head's own slab as the serif grows.
  const r = m.z(90, 106), xl = mix(0, x - r, f), xe = x + s * mix(0.02, 0.4, f), yl = H - fall * (s + r), ye = H - fall * s * 0.6;
  return { strokes: [
    { role: 'stem', ribs: [...flag({ ...m, r: q(0, 0, 90, 106), t: q(0, 0, 14, 30) }, x, x + s, H, fall * f, 1), ...foot(m, x, x + s, 1, 1, 0, 1.05)] },
    { role: 'bar', ribs: [L(S(xl, mix(y, yl, f), 20), S(xl, mix(y - th * 1.28, yl - tt, f), 20)), N(S(xe, mix(H, ye, f), 20), S(xe, mix(H - th * 1.36, ye - tt, f), 20))] },
  ], x1: x + s };
};
const two: Draw = (m) => {
  const { q, z, cap: H, o } = m, W = q(424, 516, 432, 464), up = H + o, B = SIDE(m), th = TH(m), xr = W * q(0.965, 0.975, 0.95, 0.95), wd = q(36, 158, 34, 96), k = q(0.61, 0.62, 0.58, 0.6);
  return { strokes: [{ role: 'spine', ribs: [
    start(m, q(8, 4, 8, 4), H * q(0.75, 0.735, 0.79, 0.775)),
    N(S(W * q(0.5, 0.49, 0.5, 0.49), up, 0, k), S(W * q(0.5, 0.485, 0.48, 0.45), up - th, 0, k)),
    N(S(xr, H * q(0.735, 0.725, 0.735, 0.725), 270, k, 0.6), S(xr - B, H * q(0.735, 0.72, 0.735, 0.72), 270, k, 0.6)),
    N(S(wd, 0, q(222, 220, 220, 216), 0.5), S(0, 0, q(224, 226, 222, 226), 0.5)),
  ] }, box(0, W, 0, q(25, 104, 40, 96)), wedge(m, W, q(25, 104, 40, 96), 1, 1, z(60, 86), z(66, 72))], x1: W };
};
const three: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(444, 516, 428, 474), up = H + o, B = SIDE(m), th = TH(m), W1 = W * q(0.94, 0.955, 0.92, 0.92), yw = H * q(0.505, 0.475, 0.515, 0.5), xw = W * q(0.4, 0.36, 0.36, 0.34), k = q(0.6, 0.61, 0.58, 0.58);
  return { strokes: [{ role: 'bowl', ribs: [
    start(m, q(18, 14, 14, 10), H * q(0.775, 0.76, 0.8, 0.79)),
    N(S(W * q(0.5, 0.49, 0.48, 0.47), up, 0, k), S(W * q(0.5, 0.49, 0.46, 0.44), up - th, 0, k)),
    N(S(W1, H * q(0.745, 0.735, 0.745, 0.74), 270, k), S(W1 - B * 0.96, H * q(0.745, 0.735, 0.745, 0.74), 270, k)),
    L(S(W * q(0.52, 0.5, 0.46, 0.44), yw, 180, k), S(W * q(0.5, 0.46, 0.44, 0.42), yw + th, 180, k)), N(S(xw, yw, 180), S(xw, yw + th, 180)),
  ] }, { role: 'bowl', ribs: [
    L(S(xw, yw + th, 0), S(xw, yw, 0)), N(S(W * q(0.52, 0.5, 0.46, 0.44), yw + th, 0, k), S(W * q(0.5, 0.46, 0.44, 0.42), yw, 0, k)),
    N(S(W, H * 0.265, 270, k), S(W - B, H * 0.262, 270, k)),
    N(S(W * q(0.5, 0.5, 0.47, 0.46), -o, 180, k), S(W * q(0.5, 0.49, 0.45, 0.42), -o + th, 180, k)),
    finish(m, q(4, 0, 2, 0), H * q(0.21, 0.225, 0.19, 0.2)),
  ] }], x1: W };
};
const four: Draw = (m) => {
  const { q, cap: H, f } = m, W = q(494, 556, 484, 516), s = q(28, 124, 38, 130), xs = W * q(0.735, 0.745, 0.74, 0.76) - s * 0.5, y = q(150, 132, 156, 146), th = q(25, 104, 22, 74), wd = q(34, 132, 26, 74), xt = xs + s - q(38, 172, 40, 128);
  // On the serif stem and leg share one slanted top.
  const top = (x: number) => H + f * 4 - f * m.z(0.36, 0.29) * (xs + s - x), xm = xs + s * 0.6;
  return { strokes: [
    { role: 'stem', ribs: [L(S(xs + s, top(xs + s), 270), S(xs, top(xs), 270)), ...foot(m, xs, xs + s, 0.9, 0.9)] },
    { role: 'diagonal', ribs: [L(S(xm, top(xm), 240), S(xt, top(xt), 240)), N(S(wd, y + th * 0.5, 240), S(0, y + th * 0.5, 240))] }, box(0, W, y, y + th),
  ], x1: W };
};
const five: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(442, 516, 420, 446), B = SIDE(m), th = TH(m), xn = q(34, 40, 40, 44), sn = q(26, 112, 20, 52), yn = H * q(0.47, 0.455, 0.49, 0.48), k = q(0.6, 0.62, 0.58, 0.6), top = H * q(0.625, 0.655, 0.635, 0.655);
  return { strokes: [
    { role: 'stem', ribs: [L(S(xn + sn + q(6, 8, 12, 16), H, 266), S(xn + q(6, 8, 12, 16), H, 266)), N(S(xn + sn - q(2, 8, 4, 10), yn, 266), S(xn - q(10, 10, 6, 8), yn, 266))] },
    box(xn + q(6, 8, 12, 16), W * q(0.93, 0.93, 0.92, 0.94), H - q(25, 102, 40, 96), H),
    { role: 'bowl', ribs: [
      N(S(xn + q(4, 34, 4, 16), yn + q(24, 92, 22, 60), 36), S(xn + sn - q(2, 8, 4, 10), yn, 40)),
      N(S(W * q(0.53, 0.53, 0.5, 0.5), top, 0, k), S(W * q(0.52, 0.51, 0.48, 0.46), top - th, 0, k)),
      N(S(W, H * q(0.31, 0.32, 0.315, 0.325), 270, k), S(W - B, H * q(0.31, 0.315, 0.315, 0.32), 270, k)),
      N(S(W * q(0.5, 0.5, 0.46, 0.45), -o, 180, k), S(W * q(0.5, 0.49, 0.44, 0.41), -o + th, 180, k)),
      finish(m, 0, H * q(0.205, 0.215, 0.185, 0.19)),
    ] },
  ], x1: W };
};
const six: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(464, 528, 460, 496), B = SIDE(m), top = H * q(0.615, 0.63, 0.61, 0.62), k = q(0.6, 0.62, 0.58, 0.58);
  return { strokes: [
    ring(m, 0, W, -o, top, B, TH(m) * q(1, 0.95, 1, 1)),
    { role: 'tail', ribs: [
      N(S(W * q(0.885, 0.76, 0.86, 0.84), H * q(0.785, 0.715, 0.93, 0.9), q(118, 118, 160, 158)), S(W * q(0.945, 0.96, 0.87, 0.86), H * q(0.812, 0.81, 0.965, 0.99), q(118, 118, 166, 168))),
      N(S(W * q(0.53, 0.54, 0.5, 0.52), mix(H + o - m.z(25, 102), H * m.z(0.84, 0.8), m.f), q(180, 180, 214, 216), k), S(W * q(0.53, 0.52, 0.44, 0.42), mix(H + o, H * m.z(0.87, 0.875), m.f), q(180, 180, 214, 216), k)),
      N(S(B, H * q(0.42, 0.4, 0.36, 0.36), 270, k), S(0, H * q(0.42, 0.42, 0.36, 0.36), 270, k)), N(S(B, H * 0.29, 270), S(0, H * 0.29, 270)),
    ] },
  ], x1: W };
};
const nine: Draw = (m) => { const d = six(m); return { strokes: turned(d.strokes, d.x1 / 2, m.cap / 2), x1: d.x1 }; };
const seven: Draw = (m) => {
  const { q, z, cap: H } = m, W = q(436, 540, 452, 492), th = q(25, 104, 40, 98), wt = q(36, 146, 40, 146), x = W * q(0.2, 0.17, 0.2, 0.2);
  return { strokes: [box(0, W, H - th, H), leg(W - wt, W, H - th, x, x + q(33, 142, 42, 156), 0), wedge(m, 0, H - th, -1, -1, z(54, 74), z(74, 82))], x1: W };
};
const eight: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(466, 530, 456, 508), i = W * q(0.055, 0.045, 0.06, 0.055), B = SIDE(m), th = TH(m), y1 = H * q(0.525, 0.505, 0.53, 0.52), y2 = y1 + th * q(0.96, 0.78, 0.9, 0.86);
  return { strokes: [ring(m, i, W - 2 * i, y2 - th, H + o, B * q(0.97, 0.94, 0.95, 0.88), th), ring(m, 0, W, -o, y1 + th * q(0, 0.1, 0, 0.05), B, th)], x1: W };
};

const LIST: [string, Draw][] = [['zero', zero], ['one', one], ['two', two], ['three', three], ['four', four], ['five', five], ['six', six], ['seven', seven], ['eight', eight], ['nine', nine]];
/** A slash across the zero, for where it could be an O. */
const slashed: Draw = (m) => {
  const d = zero(m), W = d.x1, w = m.q(26, 86, 22, 56), i = W * 0.27;
  return { strokes: [...d.strokes, leg(W - i - w / 2, W - i + w / 2, m.cap * 0.76, i - w / 2, i + w / 2, m.cap * 0.24)], x1: W };
};
export const FIGURES: Glyph<Metrics>[] = [
  ...LIST.map(([name, draw], i) => ({ name, unicode: 0x30 + i, draw: at(draw) })),
  { name: 'zero.zero', draw: at(slashed) },
  ...LIST.map(([name, draw]) => ({ name: `${name}.tnum`, draw: at(draw) })), { name: 'zero.tnum.zero', draw: at(slashed) },
];
