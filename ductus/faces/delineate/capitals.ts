/** Delineate's capitals. Widths are the old, uneven ones: E, F, L, P and S narrow, C, D, G, O and Q wide and round. */

import type { Stroke } from '../../src/glyph/stroke.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { serpentine } from './letters.ts';
import { CUT, L, N, S, at, box, cross, crown, foot, hidden, into, leg, pillar, quad, ring, slab, sliced, wedge } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;
/** The same place with a capital's serifs, for legs. */
const wide = (m: Metrics): Metrics => ({ ...m, r: m.r * m.K, K: 1 });
/** Level widths of a capital's thick and thin legs, and of its thin stems. */
export const THICK = (m: Metrics) => m.q(33, 140, 44, 162);
export const THIN = (m: Metrics) => m.q(32, 132, 24, 66);
const SLIM = (m: Metrics) => m.q(29, 122, 25, 62);
export const TH = (m: Metrics) => m.q(25, 106, 20, 48);

/** A bowl that leaves a stem level, turns, and comes back to it: from xs out to W, between y0 and y1, level as far as xc above and xd below. */
export function lobe(m: Metrics, xs: number, W: number, y0: number, y1: number, xc: number, B = m.Side, th = m.Bar, xd = xc): Stroke {
  const { q } = m, k = q(0.61, 0.61, 0.58, 0.58), ki = q(0.61, 0.63, 0.6, 0.65), ym = (y0 + y1) / 2;
  return { role: 'bowl', ribs: [
    L(S(xs, y1, 0), S(xs, y1 - th, 0)), N(S(xc, y1, 0, 0.6, k), S(xc, y1 - th, 0, 0.6, ki)), N(S(W, ym, 270, k), S(W - B, ym, 270, ki)),
    L(S(xd, y0, 180, k, 0.6), S(xd, y0 + th, 180, ki, 0.6)), N(S(xs, y0, 180), S(xs, y0 + th, 180)),
  ] };
}

const A: Draw = (m) => {
  const { q, cap: H, f } = m, M = wide(m), W = q(590, 632, 566, 590), wl = THIN(m), wr = THICK(m), pt = q(34, 138, 40, 112), cx = W * q(0.5, 0.5, 0.49, 0.475), top = H + q(0, 0, 11, 12), fall = f * m.z(16, 42);
  const kl = (cx - pt / 2) / top, kr = (cx + pt / 2 - W) / top, y = q(196, 168, 224, 200), th = TH(m);
  const mid = (yy: number): [number, number] => [kl * yy + wl / 2, W + kr * yy - wr / 2];
  // The apex is one cut, falling to the left on the serif.
  return { strokes: [
    { role: 'diagonal', ribs: [L(S(cx + pt / 2 - 0.5, top, 250), S(cx - pt / 2 - kl * fall, top - fall, 250)), N(S(wl, 0, 250), S(0, 0, 250))] },
    { role: 'diagonal', ribs: [L(S(cx + pt / 2, top, 290), S(cx - pt / 2 - kl * fall, top - fall, 290)), N(S(W, 0, 290), S(W - wr, 0, 290))] },
    box(mid(y + th / 2)[0], mid(y + th / 2)[1], y, y + th),
    ...slab(M, 0, 1, 0, wl, kl, 0.62, 0.74, (cx + pt / 2 - wl) / top), ...slab(M, 0, 1, W - wr, W, (cx - pt / 2 - W + wr) / top, 0.6, 0.62, kr),
  ], x1: W };
};
const B: Draw = (m) => {
  const { q, cap: H, S: s } = m, W = q(526, 546, 498, 524), W1 = W * q(0.93, 0.935, 0.92, 0.925), th = TH(m), yw = H * q(0.49, 0.46, 0.51, 0.495), B2 = m.Side * q(0.98, 0.98, 1, 1);
  return { strokes: [pillar(m, 0, s, [1, 0], [1, 0]), lobe(m, s / 2, W1, yw, H, W1 - q(196, 208, 176, 178), B2 * 0.97, th, W1 - q(220, 236, 226, 232)), lobe(m, s / 2, W, 0, yw + th, W - q(232, 246, 248, 256), B2, th, W - q(208, 218, 190, 190))], x1: W };
};
/** The upper end of C and G: the chisel's cut on the sans; on the serif the arc comes over level into an upright beak standing a step above it. */
function open(m: Metrics, W: number): { ribs: ReturnType<typeof N>[]; beak: Stroke } {
  const { q, z, cap: H, o, f } = m, up = H + o, x0 = W * q(0.944, 0.83, 0.898, 0.857), w = q(0, 0, 20, 40);
  const xi = x0, yi = H * q(0.749, 0.66, 0.71, 0.668), xo = mix(W * 0.987, x0, f), yo = mix(H * z(0.773, 0.771), z(694, 688), f);
  return {
    ribs: [
      N(S(xi, yi, q(117, 118, 106, 107)), S(xo, yo, q(117, 118, 180, 180), 0.6, q(0.6, 0.6, 0.5, 0.5))),
      N(S(W * q(0.51, 0.52, 0.53, 0.53), up - TH(m), 180, q(0.6, 0.6, 0.62, 0.62), q(0.6, 0.62, 0.62, 0.66)), S(W * q(0.51, 0.52, 0.52, 0.525), up, 180, q(0.6, 0.6, 0.5, 0.5), 0.58)),
      N(S(m.Side, H * 0.5, 270, q(0.6, 0.64, 0.68, 0.76)), S(0, H * 0.5, 270, 0.58)),
    ],
    beak: hidden(box(xi - 0.5, xi - 0.5 + w, yi, mix(yi, z(705, 706), f) + 0.5)),
  };
}
/** The C's own curve, `W` wide: the euro is this and two bars. */
export const curveC = (m: Metrics, W: number): Stroke[] => {
  const { q, cap: H, o } = m, head = open(m, W);
  return [{ role: 'bowl', ribs: [...head.ribs,
    N(S(W * q(0.51, 0.54, 0.56, 0.58), -o + q(24, 106, 28, 74), 0, q(0.6, 0.62, 0.62, 0.66), 0.62), S(W * q(0.51, 0.52, 0.525, 0.53), -o, 0, 0.58)),
    N(S(W * q(0.948, 0.832, 0.95, 0.9), H * q(0.262, 0.349, 0.265, 0.283), q(64, 63, 62, 58)), S(W * q(0.99, 0.995, 0.995, 1), H * q(0.238, 0.238, 0.265, 0.283), q(64, 63, 64, 62))),
  ] }, head.beak];
};
const C: Draw = (m) => { const W = m.q(523, 623, 628, 650); return { strokes: curveC(m, W), x1: W }; };
const G: Draw = (m) => {
  const { q, cap: H, o } = m, M = wide(m), W = q(540, 632, 624, 654), head = open(m, W * q(0.985, 0.985, 0.95, 0.94)), s = q(28, 124, 38, 138), xs = W - s - q(0, 0, 6, 10), y = H * q(0.47, 0.42, 0.43, 0.44), th = TH(m);
  return { strokes: [{ role: 'bowl', ribs: [...head.ribs,
    N(S(W * q(0.51, 0.53, 0.54, 0.55), -o + q(25, 106, 25, 64), 0, q(0.6, 0.62, 0.62, 0.66), 0.62), S(W * q(0.51, 0.52, 0.52, 0.52), -o, 0, 0.58, 0.62)),
    N(S(xs + s * q(0, 0, 0.3, 0.3), H * q(0.31, 0.31, 0.19, 0.2), q(90, 90, 60, 58)), S(xs + s * q(1, 1, 0.55, 0.55), H * q(0.3, 0.3, 0.13, 0.1), q(90, 90, 50, 46))),
  ] }, head.beak,
  // On the sans the curve runs up into the stem, with no foot; on the serif the stem comes down to a point beside it.
  { role: 'stem', ribs: [L(S(xs + s, y, 270), S(xs, y, 270)), N(S(xs + s, H * q(0.29, 0.29, 0, 0), 270), S(xs, H * q(0.3, 0.3, 0.057, 0.131), 270))] },
  box(mix(W * m.z(0.55, 0.56), xs, m.f), xs + s * 0.5, y - th, y), ...slab(M, y, -1, xs, xs + s, 0, 1.45, 0.72)], x1: W };
};
const D: Draw = (m) => {
  const { q, cap: H, S: s } = m, W = q(530, 586, 560, 568);
  return { strokes: [pillar(m, 0, s, [1, 0], [1, 0]), lobe(m, s / 2, W, 0, H, W * q(0.4, 0.42, 0.42, 0.44), m.Side, TH(m))], x1: W };
};

/** An arm out of a stem to x, its end a wedge, or two, on the serif. */
const arm = (m: Metrics, x0: number, x: number, y: number, dirs: (1 | -1)[], long: number, deep: number): Stroke[] => {
  const th = TH(m);
  return [box(x0, x, y, y + th), ...dirs.map((d) => wedge(m, x, d > 0 ? y + th : y, 1, d, long, deep))];
};
export const E: Draw = (m) => {
  const { q, z, cap: H, S: s } = m, W = q(457, 518, 486, 528), th = TH(m), ym = H * q(0.5, 0.485, 0.505, 0.5) - th * 0.42;
  return { strokes: [pillar(m, 0, s, [1, 0], [1, 0]), ...arm(m, s / 2, W * q(0.965, 0.96, 0.9, 0.89), H - th, [-1], z(84, 118), z(120, 142)), ...arm(m, s / 2, W * q(0.92, 0.9, 0.74, 0.72), ym, [1, -1], z(70, 96), z(74, 84)), ...arm(m, s / 2, W, 0, [1], z(92, 134), z(140, 170))], x1: W };
};
const F: Draw = (m) => {
  const { q, z, cap: H, S: s } = m, W = q(448, 456, 470, 486), th = TH(m), ym = H * q(0.475, 0.455, 0.47, 0.46) - th * 0.4;
  return { strokes: [pillar(m, 0, s, [1, 0]), ...arm(m, s / 2, W, H - th, [-1], z(84, 118), z(126, 150)), ...arm(m, s / 2, W * q(0.93, 0.93, 0.78, 0.8), ym, [1, -1], z(70, 96), z(74, 84))], x1: W };
};
const H_: Draw = (m) => {
  const { q, cap: H, S: s } = m, W = q(518, 580, 584, 604), th = TH(m), y = H * q(0.51, 0.505, 0.51, 0.51) - th / 2;
  return { strokes: [pillar(m, 0), pillar(m, W - s), box(s / 2, W - s / 2, y, y + th)], x1: W };
};
const I: Draw = (m) => ({ strokes: [pillar(m, 0)], x1: m.S });
const J: Draw = (m) => {
  const { q, S: s, o } = m, W = q(322, 368, 290, 330), xl = W - s, th = q(25, 106, 22, 54), cx = q(0.5, 0.48, 0.44, 0.45) * W, w = q(27, 118, 40, 92), y = q(168, 178, 118, 112);
  return { strokes: [{ role: 'hook', ribs: [...crown(m, xl, W), N(S(W, q(190, 210, 190, 200), 270, 0.62), S(xl, q(190, 220, 200, 210), 270, 0.62)),
    N(S(cx, -o, 180, 0.62), S(cx, -o + th, 180, 0.62)), N(S(0, y - q(6, 14, 0, 0), 90, 0.62), S(w, y, 90, 0.62))] }], x1: W };
};
const K: Draw = (m) => {
  const { q, cap: H, S: s } = m, M = wide(m), W = q(530, 612, 560, 586), wa = q(41, 166, 28, 78), wl = q(38, 162, 50, 182), xa = W - q(12, 14, 46, 44), yj = q(230, 200, 240, 214);
  const aim: [number, number] = [s * 0.5, yj], top: [number, number] = [xa - wa / 2, H], lean = (top[0] - aim[0]) / (H - yj), from = q(0.34, 0.34, 0.3, 0.3);
  const join: [number, number] = [mix(aim[0], top[0], from), mix(yj, H, from)], lk = (join[0] - (W - wl / 2)) / join[1];
  const u = cross([W - wl, 0], [W - wl + lk, 1], aim, top), v = cross([W, 0], [W + lk, 1], aim, top);
  return { strokes: [pillar(m, 0, s, [1, 0.8], [1, 0.8]), into(xa - wa, xa, H, aim[0], aim[1], aim[0]), { role: 'diagonal', ribs: [L(S(v[0], v[1], 300), S(u[0], u[1], 300)), N(S(W, 0, 300), S(W - wl, 0, 300))] },
    ...slab(M, H, -1, xa - wa, xa, lean, 0.86, 0.62), ...slab(M, 0, 1, W - wl, W, lk, 0.5, 0.52)], x1: W };
};
const L_: Draw = (m) => {
  const { q, z, S: s } = m, W = q(436, 446, 482, 522);
  return { strokes: [pillar(m, 0, s, [1, 1], [1, 0]), ...arm(m, s / 2, W, 0, [1], z(92, 134), z(150, 180))], x1: W };
};
const M_: Draw = (m) => {
  const { q, cap: H } = m, W = q(604, 676, 704, 732), sl = SLIM(m), sr = q(29, 122, 38, 146), wl = q(34, 128, 46, 160), wr = q(32, 120, 24, 60), pt = q(32, 116, 26, 54), cx = W * q(0.5, 0.5, 0.5, 0.505), y0 = q(0, 0, -11, -16);
  return { strokes: [pillar(m, 0, sl, [0.9, 0]), pillar(m, W - sr, sr, [0, 1]), sliced(m, 0, wl, H, cx - pt / 2, cx + pt / 2, y0, [cx - pt / 2, y0]), sliced(m, W - wr, W, H, cx - pt / 2, cx + pt / 2, y0, [cx - pt / 2, y0])], x1: W };
};
const N_: Draw = (m) => {
  const { q, cap: H } = m, W = q(534, 562, 584, 598), s = SLIM(m), wd = q(36, 150, 48, 172), y0 = q(0, 0, -9, -12);
  // Its point is cut on the slant like V's, and the stem with it.
  const xl = mix(W - m.z(36, 150), W - m.z(40, 84), m.f), cut = (x: number) => y0 + m.f * CUT * (x - xl), end = foot(m, W - s, W, 0, 0, cut(W));
  return { strokes: [pillar(m, 0, s, [0.9, 0]), { role: 'stem', ribs: [...crown(m, W - s, W), ...end.slice(0, 3), N(S(W, cut(W), 270), S(W - s, cut(W - s), 270))] }, { role: 'diagonal', ribs: [L(S(wd, H, 300), S(0, H, 300)), N(S(W, cut(W), 300), S(xl, y0, 300))] }], x1: W };
};
const roundO = (m: Metrics): [Stroke, number] => {
  const W = m.q(558, 672, 696, 726);
  return [ring(m, 0, W, -m.o, m.cap + m.o, m.Side, TH(m), m.q(0.59, 0.6, 0.565, 0.57), m.q(0.6, 0.63, 0.63, 0.68)), W];
};
export const O: Draw = (m) => { const [r, x1] = roundO(m); return { strokes: [r], x1 }; };
const P: Draw = (m) => {
  const { q, cap: H, S: s } = m, W = q(498, 530, 488, 500), y = H * q(0.43, 0.395, 0.44, 0.415);
  return { strokes: [pillar(m, 0, s, [1, 0]), lobe(m, s / 2, W, y, H, W - q(212, 226, 206, 212), m.Side, TH(m))], x1: W };
};
/**
 * The tail is one stroke of the chisel at its own angle, 38°, from under the ring to below the line, cut level: the same
 * gesture in the sans and the serif. Where it starts the chisel bites: its top edge falls away from the ring and leaves a notch.
 */
const Q: Draw = (m) => {
  const [r, W] = roundO(m), { q, o } = m, y1 = q(6, 44, 8, 22), y0 = q(-150, -160, -164, -170), run = (y1 - y0) / Math.tan((38 * Math.PI) / 180), w = q(42, 184, 66, 176), x = W * q(0.56, 0.375, 0.54, 0.43);
  return { strokes: [r, quad([x + w + q(26, 50, 34, 58), -o - q(9, 12, 9, 14)], [x, y1], [x + w + run, y0], [x + run, y0])], x1: W };
};
/**
 * Its leg is one long stroke out of the corner where the bowl comes home to the stem, with the same bite under the bowl as
 * the Q's: the leg's top edge falls away from it, so that the two are cut apart and not run together.
 */
const R: Draw = (m) => {
  const { q, cap: H, S: s } = m, M = wide(m), W = q(530, 576, 576, 622), W1 = q(486, 528, 480, 496), y = H * q(0.45, 0.42, 0.465, 0.445), th = TH(m), wl = q(40, 166, 54, 190), xt = s + q(50, 14, 56, 20), bite = q(15, 28, 17, 26), out = q(26, 44, 34, 58);
  const lk = (xt - (W - wl)) / (y + th * 0.6);
  return { strokes: [pillar(m, 0, s, [1, 0], [1, 0.62]), lobe(m, s / 2, W1, y, H, W1 - q(196, 210, 188, 192), m.Side, th), quad([xt + wl + out, y - bite], [xt, y + th * 0.6], [W, 0], [W - wl, 0]), ...slab(M, 0, 1, W - wl, W, lk, 0, 0.7, (xt + wl + out - W) / (y - bite))], x1: W };
};
const S_: Draw = (m) => { const W = m.q(503, 592, 448, 484); return { strokes: serpentine(m, W, m.cap, 1), x1: W }; };
const T: Draw = (m) => {
  const { q, z, cap: H, S: s } = m, W = q(500, 540, 584, 636), th = TH(m), x = (W - s) / 2;
  return { strokes: [pillar(m, x, s, [0, 0]), box(0, W, H - th, H), wedge(m, 0, H - th, -1, -1, z(84, 118), z(130, 158)), wedge(m, W, H - th, 1, -1, z(84, 118), z(130, 158))], x1: W };
};
const U: Draw = (m) => {
  const { q, S: s, o } = m, W = q(510, 572, 566, 584), sr = SLIM(m), y = q(210, 226, 220, 226), th = q(25, 106, 25, 64), cx = W * q(0.5, 0.5, 0.52, 0.525), k = q(0.62, 0.62, 0.6, 0.6), ki = q(0.62, 0.64, 0.64, 0.68);
  const up = [...crown(m, W - sr, W, 0.9, 0.9)].reverse().map((r) => ({ ...r, l: { ...r.r, a: r.r.a + 180, tin: r.r.tout, tout: r.r.tin }, r: { ...r.l, a: r.l.a + 180, tin: r.l.tout, tout: r.l.tin }, line: true }));
  return { strokes: [{ role: 'hook', ribs: [...crown(m, 0, s), N(S(s, y, 270, ki), S(0, y, 270, k)), N(S((s + W - sr) / 2, -o + th, 0, ki), S(cx, -o, 0, k)), L(S(W - sr, y, 90, ki), S(W, y, 90, k)), up[0], N(up[1].l, up[1].r), up[2], up[3]] }], x1: W };
};
const vee = (m: Metrics, x: number, W: number, wl: number, wr: number, pt: number, y0: number, lean: number, Rl = 0.62, Rr = 0.66): Stroke[] => {
  const M = wide(m), H = m.cap, cx = x + W * lean, k = (a: number, b: number) => (a - b) / (H - y0);
  return [sliced(m, x, x + wl, H, cx - pt / 2, cx + pt / 2, y0, [cx - pt / 2, y0]), sliced(m, x + W - wr, x + W, H, cx - pt / 2, cx + pt / 2, y0, [cx - pt / 2, y0]), ...slab(M, H, -1, x, x + wl, k(x, cx - pt / 2), Rl, Rl, k(x + wl, cx + pt / 2)), ...slab(M, H, -1, x + W - wr, x + W, k(x + W - wr, cx - pt / 2), Rr, Rr, k(x + W, cx + pt / 2))];
};
const V: Draw = (m) => { const W = m.q(552, 606, 572, 594); return { strokes: vee(m, 0, W, THICK(m), THIN(m), m.q(34, 138, 26, 64), m.q(0, 0, -11, -13), m.q(0.5, 0.5, 0.515, 0.525)), x1: W }; };
const W_: Draw = (m) => {
  const { q, cap: H } = m, M = wide(m), W = q(826, 900, 868, 900), wl = THICK(m) * q(1, 0.93, 1, 0.95), wr = THIN(m) * q(1, 0.95, 1, 1), pt = q(33, 124, 26, 62), y0 = q(0, 0, -11, -13), half = W * q(0.5, 0.5, 0.505, 0.51), a = half * q(0.52, 0.53, 0.54, 0.55), b = half + (W - half) * q(0.48, 0.47, 0.5, 0.51), mid = q(32, 108, 28, 70), top = H + q(0, 0, 9, 12);
  const k = (p: number, r: number) => (p - r) / (H - y0), A: [number, number] = [a - pt / 2, y0], B: [number, number] = [b - pt / 2, y0], apex: [number, number] = [half - mid / 2 + q(32, 114, 42, 152), top];
  return { strokes: [sliced(m, 0, wl, H, a - pt / 2, a + pt / 2, y0, A), sliced(m, half - mid / 2, half + mid / 2, top, a - pt / 2, a + pt / 2, y0, A, apex), sliced(m, half - mid / 2, apex[0], top, b - pt / 2, b + pt / 2, y0, B, apex), sliced(m, W - wr, W, H, b - pt / 2, b + pt / 2, y0, B),
    ...slab(M, H, -1, 0, wl, k(0, a - pt / 2), 0.62, 0.62, k(wl, a + pt / 2)), ...slab(M, H, -1, W - wr, W, k(W - wr, b - pt / 2), 0.66, 0.66, k(W, b + pt / 2))], x1: W };
};
const X: Draw = (m) => {
  const { q, cap: H } = m, M = wide(m), W = q(572, 636, 580, 602), wt = THICK(m) * 1.06, wn = THIN(m) * 1.06, i = q(14, 14, 16, 16), lt = (W - wt - i) / H, ln = (W - wn - i) / H;
  return { strokes: [leg(i, i + wt, H, W - wt, W, 0), leg(W - i - wn, W - i, H, 0, wn, 0), ...slab(M, H, -1, i, i + wt, -lt, 0.58, 0.5), ...slab(M, H, -1, W - i - wn, W - i, ln, 0.6, 0.62), ...slab(M, 0, 1, W - wt, W, -lt, 0.5, 0.6), ...slab(M, 0, 1, 0, wn, ln, 0.62, 0.6)], x1: W };
};
const Y: Draw = (m) => {
  const { q, cap: H, S: s } = m, M = wide(m), W = q(550, 640, 548, 566), wl = THICK(m) * 1.02, wr = THIN(m) * 1.02, cx = W * q(0.5, 0.5, 0.505, 0.51), y = H * q(0.4, 0.385, 0.42, 0.41), k = (a: number, b: number) => (a - b) / (H - y);
  return { strokes: [{ role: 'stem', ribs: [L(S(cx + s / 2, y + q(10, 40, 10, 30), 270), S(cx - s / 2, y + q(10, 40, 10, 30), 270)), ...foot(m, cx - s / 2, cx + s / 2, 1, 1, 0, m.K)] },
    leg(0, wl, H, cx - s / 2, cx - s / 2 + Math.min(wl, s), y), leg(W - wr, W, H, cx + s / 2 - Math.min(wr, s), cx + s / 2, y), ...slab(M, H, -1, 0, wl, k(0, cx - s / 2), 0.62, 0.62, k(wl, cx - s / 2 + Math.min(wl, s))), ...slab(M, H, -1, W - wr, W, k(W - wr, cx + s / 2 - Math.min(wr, s)), 0.66, 0.66, k(W, cx + s / 2))], x1: W };
};
const Z: Draw = (m) => {
  const { q, z, cap: H } = m, W = q(500, 552, 526, 560), th = TH(m), wd = q(38, 164, 52, 184), T = q(12, 10, 24, 22);
  return { strokes: [box(T, W - 6, H - th, H), box(0, W, 0, th), leg(W - 6 - wd, W - 6, H - th, 0, wd, th), wedge(m, T, H - th, -1, -1, z(84, 118), z(126, 150)), wedge(m, W, th, 1, 1, z(88, 126), z(138, 166))], x1: W };
};

const LIST: Record<string, Draw> = { A, B, C, D, E, F, G, H: H_, I, J, K, L: L_, M: M_, N: N_, O, P, Q, R, S: S_, T, U, V, W: W_, X, Y, Z };
export const CAPITALS: Glyph<Metrics>[] = Object.entries(LIST).map(([name, draw]) => ({ name, unicode: name.charCodeAt(0), draw: at(draw) }));
