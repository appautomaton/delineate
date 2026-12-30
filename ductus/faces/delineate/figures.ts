/** Delineate's figures, as tall as its capitals and set at their own widths; `.tnum` ones stand in one cell. */

import { through, type Rib } from '../../src/glyph/stroke.ts';
import { flow } from '../../src/kit/flow.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { L, N, S, at, box, flag, foot, leg, ring, turned, wedge } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;
const RAD = Math.PI / 180;
const SIDE = (m: Metrics) => m.q(27, 126, 41, 144);
const TH = (m: Metrics) => m.q(25, 102, 20, 50);
/** Where a curve leaves the page: the chisel's cut on the sans and a wedge on the serif, `x` its outer point; the ribs run on clockwise. */
const start = (m: Metrics, x: number, y: number, k = 1) => {
  const { q } = m, d = q(23, 98, 44, 92) * k, r = q(18, 74, 14, 50) * k;
  return N(S(x, y + r * 0.4, q(74, 71, 64, 61)), S(x + d, y - r * 0.6, q(74, 71, 84, 86)));
};
/** How 3 and 5 leave: on the sans round the foot to the same cut, `y` high; on the serif they run out level on the line, as 9 does. The foot, then the end. */
const leave = (m: Metrics, W: number, y: number): [Rib, Rib] => {
  const { q, z, cap: H, o, f } = m, th = TH(m), k = q(0.6, 0.61, 0.58, 0.58), d = z(23, 98), h = z(18, 74);
  return [
    N(S(W * q(0.5, 0.5, 0.63, 0.64), mix(-o, H * z(0.075, 0.066), f), q(180, 180, 209, 209), k), S(W * q(0.5, 0.49, 0.57, 0.55), mix(th - o, H * z(0.095, 0.142), f), q(180, 180, 209, 209), k)),
    N(S(W * q(0.004, 0, 0.1, 0.11), mix(y - h * 0.4, H * z(0.014, 0.01), f), q(106, 109, 172, 170)), S(mix(d, W * z(0.085, 0.115), f), mix(y + h * 0.6, H * z(0.06, 0.125), f), q(106, 109, 166, 158))),
  ];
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
/** 2: over the crown, round the shoulder and down one long bend that opens as it falls and runs in along the base. */
const two: Draw = (m) => {
  const { q, z, cap: H, o } = m, W = q(430, 520, 436, 468), up = H + o, B = SIDE(m), th = TH(m), xr = W * q(0.965, 0.965, 0.955, 0.95), bar = q(25, 104, 40, 96), k = q(0.61, 0.62, 0.58, 0.6);
  // How the bend arrives: its slope there and how thick it still is.
  const a = q(36.5, 36, 38, 40), t = B * q(0.96, 0.84, 0.8, 0.7), wd = (t - bar * 0.5 * Math.cos(a * RAD)) / Math.sin(a * RAD), ye = H * q(0.7, 0.695, 0.71, 0.705);
  const s = flow({ role: 'spine', ribs: [
    start(m, q(10, 6, 8, 4), H * q(0.72, 0.705, 0.765, 0.75)),
    N(S(W * 0.5, up, 0, k), S(W * q(0.5, 0.49, 0.48, 0.46), up - th, 0, k)),
    N(S(xr, ye, 270, k), S(xr - B, ye + H * 0.006, 270, k)),
    N(S(wd, bar * 0.5, 180 + a), S(0, bar - 0.5, 180 + a)),
  ] }, { hold: 0.6, free: { 1: [W * 0.05, 0], 2: [H * 0.04, 0] } });
  return { strokes: [s, box(0, W, 0, bar), wedge(m, W, bar, 1, 1, z(60, 86), z(66, 72))], x1: W };
};
const three: Draw = (m) => {
  const { q, z, cap: H, o, f } = m, W = q(444, 516, 428, 474), up = H + o, B = SIDE(m), th = TH(m), W1 = W * q(0.94, 0.955, 0.92, 0.92), yw = H * q(0.505, 0.475, 0.515, 0.5), xw = W * q(0.4, 0.36, 0.36, 0.34), k = q(0.6, 0.61, 0.58, 0.58);
  const upper = flow({ role: 'bowl', ribs: [
    start(m, q(22, 16, 18, 14), H * q(0.755, 0.74, 0.785, 0.775)),
    N(S(W * q(0.5, 0.49, 0.48, 0.47), up, 0, k), S(W * q(0.5, 0.49, 0.46, 0.44), up - th, 0, k)),
    N(S(W1, H * q(0.745, 0.735, 0.745, 0.74), 270, k), S(W1 - B * 0.96, H * q(0.745, 0.735, 0.745, 0.74), 270, k)),
    L(S(W * q(0.52, 0.5, 0.46, 0.44), yw, 180, k), S(W * q(0.5, 0.46, 0.44, 0.42), yw + th, 180, k)), N(S(xw, yw, 180), S(xw, yw + th, 180)),
  ] }, { free: { 1: [W * 0.05, 0], 2: [H * 0.02, 0] } });
  const lower = flow({ role: 'bowl', ribs: [
    L(S(xw, yw + th, 0), S(xw, yw, 0)), N(S(W * q(0.52, 0.5, 0.46, 0.44), yw + th, 0, k), S(W * q(0.5, 0.46, 0.44, 0.42), yw, 0, k)),
    N(S(W, H * q(0.265, 0.265, 0.335, 0.335), 270, k), S(W - B, H * q(0.262, 0.262, 0.325, 0.32), 270, k)),
    ...leave(m, W, H * z(0.235, 0.25)),
  ] }, { free: { 2: [H * 0.02, 0], 3: [W * 0.05, 4 * f] } });
  return { strokes: [upper, lower], x1: W };
};
const four: Draw = (m) => {
  const { q, cap: H, f } = m, W = q(494, 556, 484, 516), s = q(28, 124, 38, 130), xs = W * q(0.735, 0.745, 0.74, 0.76) - s * 0.5, y = q(164, 142, 168, 156), th = q(25, 104, 22, 74), wd = q(34, 132, 26, 74), xt = xs + s - q(38, 172, 40, 128);
  // On the serif stem and leg share one slanted top.
  const top = (x: number) => H + f * 4 - f * m.z(0.36, 0.29) * (xs + s - x), xm = xs + s * 0.6;
  return { strokes: [
    { role: 'stem', ribs: [L(S(xs + s, top(xs + s), 270), S(xs, top(xs), 270)), ...foot(m, xs, xs + s, 0.9, 0.9)] },
    { role: 'diagonal', ribs: [L(S(xm, top(xm), 240), S(xt, top(xt), 240)), N(S(wd, y + th * 0.5, 240), S(0, y + th - 0.5, 240))] }, box(0, W, y, y + th),
  ], x1: W };
};
const five: Draw = (m) => {
  const { q, z, cap: H, f } = m, W = q(442, 516, 420, 446), B = SIDE(m), th = TH(m), xn = q(34, 40, 40, 44), sn = q(26, 112, 20, 52), yn = H * q(0.47, 0.455, 0.49, 0.48), k = q(0.6, 0.62, 0.58, 0.6), top = H * q(0.625, 0.655, 0.635, 0.655);
  return { strokes: [
    { role: 'stem', ribs: [L(S(xn + sn + q(6, 8, 12, 16), H, 266), S(xn + q(6, 8, 12, 16), H, 266)), N(S(xn + sn - q(2, 8, 4, 10), yn, 266), S(xn - q(10, 10, 6, 8), yn, 266))] },
    box(xn + q(6, 8, 12, 16), W * q(0.93, 0.93, 0.92, 0.94), H - q(25, 102, 40, 96), H),
    flow({ role: 'bowl', ribs: [
      N(S(xn + q(4, 34, 4, 16), yn + q(24, 92, 22, 60), 38), S(xn + sn - q(2, 8, 4, 10), yn, 42)),
      N(S(W * q(0.53, 0.53, 0.5, 0.5), top, 0, k), S(W * q(0.52, 0.51, 0.48, 0.46), top - th, 0, k)),
      N(S(W, H * q(0.31, 0.32, 0.38, 0.385), 270, k), S(W - B, H * q(0.31, 0.315, 0.375, 0.37), 270, k)),
      ...leave(m, W, H * z(0.235, 0.245)),
    ] }, { free: { 1: [W * 0.05, 0], 2: [H * 0.02, 0], 3: [W * 0.05, 4 * f] } }),
  ], x1: W };
};
/**
 * 6: one line, a spiral. From the end over the crown, down a back that is widest above the bowl's middle, under the foot and round a
 * bowl `loop` of the cap height tall, which runs home inside the back. Its curves are solved as one, so that no bend jumps where the back
 * becomes the bowl, and then it is cut near the foot into two strokes, for a stroke may not cross itself. On the serif the line does not
 * come over: it ends at its crown, opening into the wedge that 2, 3 and 5 end in.
 */
const spiral = (m: Metrics, loop: number): Body => {
  const { q, z, cap: H, o, f } = m, W = q(464, 528, 460, 496), B = SIDE(m), th = TH(m), up = H + o, top = H * loop, ty = th * q(1, 0.92, 1, 1), k = q(0.6, 0.62, 0.58, 0.58), ki = q(0.6, 0.63, 0.6, 0.62);
  const yi = (top - ty + th - o) / 2, home = yi + H * q(0.075, 0.005, 0.085, 0.055), deep = q(0.06, 0.5, 0.12, 0.5);
  const all = flow({ role: 'bowl', ribs: [
    N(S(W * q(0.9, 0.785, 0.9, 0.875), H * q(0.77, 0.715, 0.94, 0.875), q(108, 105, 166, 158)), S(W * q(0.945, 0.965, 0.885, 0.87), H * q(0.795, 0.81, 0.985, 0.99), q(108, 105, 172, 170))),
    N(S(W * q(0.51, 0.5, 0.52, 0.52), mix(up - th, H * z(0.925, 0.875), f), q(180, 180, 202, 204), ki), S(W * q(0.51, 0.5, 0.46, 0.43), mix(up, H * z(0.945, 0.95), f), q(180, 180, 202, 202), k)),
    N(S(B, home, 270, ki), S(0, H * q(0.41, 0.49, 0.42, 0.43), 270, k)),
    N(S(W * q(0.51, 0.51, 0.5, 0.5), th - o, 0, ki), S(W * q(0.51, 0.51, 0.5, 0.5), -o, 0, k)),
    N(S(W - B, yi, 90, ki), S(W, (top - o) / 2, 90, k)),
    N(S(W * q(0.52, 0.52, 0.51, 0.5), top - ty, 180, ki), S(W * q(0.53, 0.56, 0.54, 0.56), top, 180, k)),
    N(S(B, home, 270, ki), S(B * deep, home - H * z(0.09, 0.07) * f, q(269, 262, 268, 262), k)),
  ] }, { free: { 1: [W * 0.05, 4], 3: [W * 0.03, 0], 4: [H * 0.02, 0], 5: [W * 0.04, 0] }, after: { l: { 2: 5 } }, together: 1 - m.w });
  const [back, foot] = [all.ribs[2], all.ribs[3]], [, onL, footL] = through(back.l, foot.l, 0.86), [, onR, footR] = through(back.r, foot.r, 0.86);
  return { strokes: [{ ...all, role: 'tail', ribs: all.ribs.slice(0, 4) }, { ...all, ribs: [N(onL, onR), N(footL, footR), ...all.ribs.slice(4)] }], x1: W };
};
const six: Draw = (m) => spiral(m, 0.655);
/** 9: a 6 turned half round, its bowl a little smaller, for a bowl on top looks larger than the same bowl below. */
const nine: Draw = (m) => { const d = spiral(m, 0.642); return { strokes: turned(d.strokes, d.x1 / 2, m.cap / 2), x1: d.x1 }; };
const seven: Draw = (m) => {
  const { q, z, cap: H } = m, W = q(436, 540, 446, 484), th = q(25, 104, 28, 74), wt = q(36, 146, 36, 130), x = W * q(0.2, 0.17, 0.2, 0.2);
  return { strokes: [box(0, W, H - th, H), leg(W - wt, W, H - th, x, x + q(33, 142, 37, 136), 0), wedge(m, 0, H - th, -1, -1, z(48, 70), z(72, 84))], x1: W };
};
/**
 * 8: one line that crosses itself at the waist, so that both bowls share a stroke there and are not two rings, one set on the other. It
 * is solved whole, then cut at the crown and the foot into the two strokes that cross. The sans runs level through the waist, so that its
 * two counters stay round. On the serif the lines cross at a slant: the one from the upper left is thick, as an S's spine is, and the
 * other is thin.
 */
const eight: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(462, 530, 456, 508), i = W * q(0.045, 0.045, 0.06, 0.055), B = SIDE(m), b = B * q(0.97, 0.94, 0.92, 0.84), th = TH(m), cx = W / 2, k = q(0.6, 0.61, 0.58, 0.58), ki = q(0.61, 0.63, 0.6, 0.64);
  const yw = H * q(0.525, 0.515, 0.525, 0.515), yu = mix(yw, H, 0.535), yl = yw * q(0.49, 0.475, 0.465, 0.465);
  /** The waist, `t` thick, where the line heads `a`. */
  const waist = (a: number, t: number): Rib => { const [x, y] = [(Math.sin(a * RAD) * t) / 2, (Math.cos(a * RAD) * t) / 2], kw = q(0.53, 0.5, 0.58, 0.58); return N(S(cx - x, yw + y, a, kw), S(cx + x, yw - y, a, kw)); };
  const { ribs: r } = flow({ closed: true, ribs: [
    N(S(cx, H + o - th, 180, ki), S(cx, H + o, 180, k)), N(S(i + b, yu, 270, ki), S(i, yu, 270, k)), waist(q(360, 360, 332, 332), q(26, 100, 36, 122)), N(S(W, yl, 270, k), S(W - B, yl, 270, ki)),
    N(S(cx, -o, 180, k), S(cx, th - o, 180, ki)), N(S(0, yl, 90, k), S(B, yl, 90, ki)), waist(q(0, 0, 26, 30), q(26, 100, 18, 44)), N(S(W - i - b, yu, 90, ki), S(W - i, yu, 90, k)),
  ] }, { hold: 12, free: { 0: [W * 0.05, 0], 1: [H * 0.02, 0], 3: [H * 0.02, 0], 4: [W * 0.05, 0], 5: [H * 0.02, 0], 7: [H * 0.02, 0] } });
  // Each stroke begins a little before its cut, inside the end of the other.
  const from = (p: Rib, c: Rib): Rib[] => { const [, l, cl] = through(p.l, c.l, 0.86), [, x, cr] = through(p.r, c.r, 0.86); return [N(l, x), N(cl, cr)]; };
  return { strokes: [[...from(r[7], r[0]), ...r.slice(1, 5)], [...from(r[3], r[4]), ...r.slice(5), r[0]]].map((ribs) => ({ role: 'spine' as const, fair: false, ribs })), x1: W };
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
