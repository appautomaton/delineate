/** Delineate's punctuation, money, arithmetic and marks. Points are upright blocks on the sans and round on the serif, as the i's dot is. */

import { sidePoints, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import { flow } from '../../src/kit/flow.ts';
import type { Body, Derived, Glyph } from '../../src/kit/spacing.ts';
import { FIGURES } from './figures.ts';
import { serpentine } from './letters.ts';
import { L, N, S, at, box, dot, flipped, leg, quad, ring, shifted, turned } from './parts.ts';
import { mix, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;
const P = (m: Metrics) => m.q(38, 134, 52, 146);
const point = (m: Metrics, x: number, y: number, w = P(m)): Stroke => dot(x + w / 2, y + w / 2, w, w, m.f);
const TH = (m: Metrics) => m.q(26, 98, 26, 72);
const figure = (name: string, m: Metrics) => { const g = FIGURES.find((x) => x.name === name)!; return typeof g.draw === 'function' ? g.draw(m, 0) : { strokes: [], x1: 0 }; };
/** A figure or letter made smaller about the line, its stems kept near the text's. */
const scaled = (strokes: Stroke[], k: number, dx = 0, dy = 0): Stroke[] => strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.l, x: r.l.x * k + dx, y: r.l.y * k + dy }, r: { ...r.r, x: r.r.x * k + dx, y: r.r.y * k + dy } })) }));

// Points ———————————————————————————————————————————————————————————————————

/** The comma: a point with a tail that turns under it, cut by the chisel. */
const comma = (m: Metrics, x: number, y: number): Stroke[] => {
  const { q } = m, w = P(m);
  return [point(m, x, y), { role: 'tail', ribs: [
    N(S(x + w, y + w * mix(0.98, 0.5, m.f), 270), S(x + w * q(0.42, 0.42, 0.5, 0.45), y + w * mix(0.02, 0.4, m.f), 270)),
    N(S(x + w, y + q(-22, -40, 6, 14), 270, 0.6), S(x + w * q(0.42, 0.42, 0.62, 0.56), y + q(-22, -40, 6, 14), 270, 0.6)),
    N(S(x + w * q(0.36, 0.3, 0.12, 0.16), y - q(122, 142, 118, 124), 216), S(x + w * q(0.02, 0.06, -0.08, 0.02), y - q(94, 82, 98, 88), 216)),
  ] }];
};
const GAP = (m: Metrics) => m.q(48, 40, 46, 36);
const period: Draw = (m) => ({ strokes: [point(m, 0, m.f * -6)], x1: P(m) });
const comma_: Draw = (m) => ({ strokes: comma(m, 0, m.f * -6), x1: P(m) });
const colon: Draw = (m) => ({ strokes: [point(m, 0, m.f * -6), point(m, 0, m.xh - P(m) + m.f * 4)], x1: P(m) });
const semicolon: Draw = (m) => ({ strokes: [...comma(m, 0, m.f * -6), point(m, 0, m.xh - P(m) + m.f * 4)], x1: P(m) });
const ellipsis: Draw = (m) => { const w = P(m), d = w + m.q(120, 84, 116, 84); return { strokes: [0, 1, 2].map((i) => point(m, i * d, m.f * -6)), x1: 2 * d + w }; };
const periodcentered: Draw = (m) => ({ strokes: [point(m, 0, m.xh / 2 - P(m) / 2)], x1: P(m) });
const bullet: Draw = (m) => { const w = m.q(150, 230, 160, 230); return { strokes: [dot(w / 2, m.xh / 2 + 20, w, w, m.f)], x1: w }; };
const quotes = (n: number, y: (m: Metrics) => number): Draw => (m) => { const w = P(m) * 0.94, d = w + GAP(m); return { strokes: Array.from({ length: n }, (_, i) => scaled(comma(m, 0, 0), 0.94, i * d, y(m))).flat(), x1: (n - 1) * d + w }; };
const HIGH = (m: Metrics) => m.cap - P(m) * 0.94 + m.f * 6;
/** Straight quotes: a wedge of the chisel's, broad above. */
const straight = (n: number): Draw => (m) => { const a = m.q(32, 118, 38, 112), b = m.q(24, 84, 20, 56), d = a + GAP(m) * 1.3; return { strokes: Array.from({ length: n }, (_, i) => leg(i * d, i * d + a, m.cap, i * d + (a - b) / 2, i * d + (a + b) / 2, m.cap - 250)), x1: (n - 1) * d + a }; };
const exclam: Draw = (m) => { const w = P(m), a = m.q(36, 130, 42, 138), b = m.q(26, 92, 18, 56); return { strokes: [leg((w - a) / 2, (w + a) / 2, m.cap, (w - b) / 2, (w + b) / 2, 210), point(m, 0, m.f * -6)], x1: w }; };
const question: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(368, 428, 336, 372), B = q(27, 122, 36, 122), th = q(25, 100, 20, 50), k = q(0.61, 0.62, 0.58, 0.58), xc = W * q(0.5, 0.5, 0.48, 0.47), s = q(27, 118, 22, 60), w = P(m);
  return { strokes: [{ role: 'hook', ribs: [
    N(S(0, H * q(0.775, 0.765, 0.8, 0.8), q(66, 64, 58, 54)), S(q(24, 100, 46, 92), H * q(0.758, 0.7, 0.76, 0.715), q(66, 64, 84, 88))),
    N(S(W * 0.5, H + o, 0, k), S(W * q(0.5, 0.49, 0.46, 0.42), H + o - th, 0, k)),
    N(S(W, H * q(0.755, 0.75, 0.75, 0.745), 270, k), S(W - B, H * q(0.755, 0.745, 0.75, 0.745), 270, k)),
    N(S(W * q(0.7, 0.77, 0.7, 0.74), H * q(0.475, 0.45, 0.47, 0.455), 228, k), S(W * q(0.65, 0.565, 0.6, 0.5), H * q(0.505, 0.52, 0.505, 0.515), 230, k)),
    N(S(xc + s / 2, 210, 270), S(xc - s / 2, 210, 270)),
  ] }, point(m, xc - w / 2, m.f * -6)], x1: W };
};
/** Turned half round, about half a height or in its own place: ¡ and ¿ stand on the descender. */
const down = (draw: Draw, h?: (m: Metrics) => number): Draw => (m) => { const d = draw(m), c = d.x1, ys = d.strokes.flatMap((s) => [...sidePoints(s, 'l', 24), ...sidePoints(s, 'r', 24)].flat().map((p) => p.y)), H = h ? h(m) : Math.min(...ys) + Math.max(...ys); return { strokes: d.strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.l, x: c - r.l.x, y: H - r.l.y, a: r.l.a + 180 }, r: { ...r.r, x: c - r.r.x, y: H - r.r.y, a: r.r.a + 180 } })) })), x1: c }; };

// Dashes and brackets ——————————————————————————————————————————————————————

const dash = (w: (m: Metrics) => number, up = 0): Draw => (m) => { const t = m.q(24, 100, 26, 80), y = m.xh * 0.5 + up * (m.cap - m.xh) * 0.5; return { strokes: [box(0, w(m), y - t / 2, y + t / 2)], x1: w(m) }; };
const HY = (m: Metrics) => m.q(262, 292, 236, 268), EN = (m: Metrics) => m.q(500, 520, 500, 520), EM = (m: Metrics) => m.q(820, 840, 820, 840);
const lifted = (draw: Draw, k = 0.5): Draw => (m) => { const d = draw(m); return { strokes: shifted(d.strokes, 0, (m.cap - m.xh) * k), x1: d.x1 }; };
const paren: Draw = (m) => {
  const { q } = m, W = q(156, 192, 156, 214), B = q(27, 112, 36, 106), e = q(24, 82, 14, 34), y0 = -166, y1 = 736, ym = (y0 + y1) / 2;
  return { strokes: [{ role: 'curve', ribs: [N(S(W, y1, 236, 0.56), S(W - e * 1.16, y1, 236, 0.56)), N(S(B, ym, 270, 0.6), S(0, ym, 270, 0.6)), N(S(W, y0, 304, 0.56), S(W - e * 1.16, y0, 304, 0.56))] }], x1: W };
};
const bracket: Draw = (m) => { const s = m.q(27, 112, 30, 96), W = m.q(150, 210, 150, 200), t = m.q(24, 84, 22, 52); return { strokes: [box(0, s, -166, 736), box(0, W, 736 - t, 736), box(0, W, -166, -166 + t)], x1: W }; };
const brace: Draw = (m) => {
  const s = m.q(26, 104, 30, 92), W = m.q(190, 262, 190, 250), t = m.q(24, 84, 20, 50), x = W * 0.36, ym = 285;
  const upper = [L(S(W, 736 - t, 180), S(W, 736, 180)), N(S(x + s + 60, 736 - t, 180), S(x + s + 40, 736, 180)), L(S(x + s, 620, 270), S(x, 630, 270)), N(S(x + s, ym + 120, 270), S(x, ym + 120, 270)), N(S(s * 0.5, ym - t / 2, 180), S(0, ym + t / 2, 180))];
  // The lower half is the upper one seen in the middle line, where left and right of travel change places.
  const seen = (p: (typeof upper)[0]['l']) => ({ ...p, y: 2 * ym - p.y, a: -p.a });
  return { strokes: [{ role: 'curve', ribs: upper }, { role: 'curve', ribs: upper.map((r) => ({ ...r, l: seen(r.r), r: seen(r.l) })) }], x1: W };
};
const slash: Draw = (m) => { const W = m.q(372, 420, 372, 420), w = m.q(27, 108, 26, 78); return { strokes: [leg(W - w, W, 736, 0, w, -120)], x1: W }; };
const bar: Draw = (m) => { const w = m.q(26, 104, 28, 90); return { strokes: [box(0, w, -200, 780)], x1: w }; };
const underscore: Draw = (m) => ({ strokes: [box(0, 500, -120, -120 + m.q(24, 84, 24, 60))], x1: 500 });
/** ‹: two straight cuts to a point. */
const chevron = (m: Metrics, x: number): Stroke[] => { const { q } = m, W = q(136, 190, 140, 196), h = q(168, 184, 168, 184), w = q(34, 112, 30, 98), y = m.xh * 0.5; return [leg(x + W - w, x + W, y + h, x, x + w, y - 0.5), leg(x, x + w, y + 0.5, x + W - w, x + W, y - h)]; };
const guil = (n: number): Draw => (m) => { const W = m.q(136, 190, 140, 196), d = m.q(132, 176, 132, 176); return { strokes: Array.from({ length: n }, (_, i) => chevron(m, i * d)).flat(), x1: W + (n - 1) * d }; };

// Arithmetic ———————————————————————————————————————————————————————————————

const SPAN = 480, MID = 330;
const plus: Draw = (m) => { const t = TH(m); return { strokes: [box(0, SPAN, MID - t / 2, MID + t / 2), box(SPAN / 2 - t / 2, SPAN / 2 + t / 2, MID - SPAN / 2, MID + SPAN / 2)], x1: SPAN }; };
const minus: Draw = (m) => { const t = TH(m); return { strokes: [box(0, SPAN, MID - t / 2, MID + t / 2)], x1: SPAN }; };
const multiply: Draw = (m) => { const t = TH(m) * 1.41, h = 186, c = SPAN / 2; return { strokes: [leg(c - h - t / 2, c - h + t / 2, MID + h, c + h - t / 2, c + h + t / 2, MID - h), leg(c + h - t / 2, c + h + t / 2, MID + h, c - h - t / 2, c - h + t / 2, MID - h)], x1: SPAN }; };
const divide: Draw = (m) => { const w = P(m) * 0.92; return { strokes: [...minus(m).strokes, point(m, SPAN / 2 - w / 2, MID + 118, w), point(m, SPAN / 2 - w / 2, MID - 118 - w, w)], x1: SPAN }; };
const equal: Draw = (m) => { const t = TH(m), g = m.q(76, 62, 76, 66); return { strokes: [box(0, SPAN, MID + g, MID + g + t), box(0, SPAN, MID - g - t, MID - g)], x1: SPAN }; };
const less: Draw = (m) => { const t = TH(m), h = 226, d = t * 1.1; return { strokes: [quad([SPAN, MID + h - d], [SPAN, MID + h], [0, MID - d * 0.5], [0, MID + d * 0.5]), quad([0, MID + d * 0.5], [0, MID - d * 0.5], [SPAN, MID - h + d], [SPAN, MID - h])], x1: SPAN }; };
const plusminus: Draw = (m) => { const t = TH(m); return { strokes: [...shifted(plus(m).strokes, 0, 66), box(0, SPAN, 0, t)], x1: SPAN }; };
const tilde: Draw = (m) => {
  const t = TH(m), W = SPAN, h = m.q(60, 40, 60, 50), k = 0.6;
  return { strokes: [{ role: 'spine', ribs: [N(S(0, MID - h * 0.7 + t * 0.2, 62, k), S(t * 0.86, MID - h * 0.7 - t * 0.34, 62, k)), N(S(W * 0.27, MID + h + t / 2, 0, k), S(W * 0.29, MID + h - t / 2, 0, k)), N(S(W * 0.71, MID - h + t / 2, 0, k), S(W * 0.73, MID - h - t / 2, 0, k)), N(S(W - t * 0.86, MID + h * 0.7 + t * 0.34, 62, k), S(W, MID + h * 0.7 - t * 0.2, 62, k))] }], x1: W };
};
const caret: Draw = (m) => { const w = TH(m) * 1.15, c = 210, h = 700, l = 380; return { strokes: [leg(c - w / 2, c + w / 2, h, 0, w, l), leg(c - w / 2, c + w / 2, h, 2 * c - w, 2 * c, l)], x1: 2 * c }; };
const degree: Draw = (m) => { const W = m.q(236, 300, 236, 286); return { strokes: [ring(m, 0, W, m.cap + m.o - W, m.cap + m.o, m.q(24, 78, 28, 72), m.q(24, 74, 20, 44))], x1: W }; };
const asterisk: Draw = (m) => {
  const w = m.q(26, 86, 24, 72), n = m.q(18, 56, 12, 36), R = 162, c = 160, y = m.cap - 156;
  return { strokes: [0, 1, 2, 3, 4].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 5, [ux, uy] = [Math.cos(a), Math.sin(a)], q = (r: number, h: number): [number, number] => [c + ux * r - uy * h, y + uy * r + ux * h]; return quad(q(R, -w / 2), q(R, w / 2), q(0, -n / 2), q(0, n / 2)); }), x1: 2 * c };
};
const percent: Draw = (m) => {
  const W = m.q(286, 350, 282, 336), h = 0.52 * m.cap, sd = m.q(25, 92, 32, 96), th = m.q(24, 82, 18, 42), T = m.q(700, 838, 700, 800), w = m.q(27, 98, 22, 56);
  return { strokes: [ring(m, 0, W, m.cap + m.o - h, m.cap + m.o, sd, th), ring(m, T - W, W, -m.o, h - m.o, sd, th), leg(T * 0.8 - w / 2, T * 0.8 + w / 2, m.cap, T * 0.2 - w / 2, T * 0.2 + w / 2, 0)], x1: T };
};
const numbersign: Draw = (m) => { const W = m.q(540, 620, 540, 600), t = m.q(24, 86, 22, 60), w = m.q(26, 90, 24, 66), H = m.cap, up = (x: number) => leg(x + 60 - w / 2, x + 60 + w / 2, H, x - 20 - w / 2, x - 20 + w / 2, 0); return { strokes: [up(W * 0.27), up(W * 0.66), box(24, W, H * 0.64 - t / 2, H * 0.64 + t / 2), box(0, W - 24, H * 0.34 - t / 2, H * 0.34 + t / 2)], x1: W }; };

// Money ————————————————————————————————————————————————————————————————————

const dollar: Draw = (m) => { const W = m.q(474, 556, 440, 474), w = m.q(24, 92, 18, 46), c = W * 0.5; return { strokes: [...serpentine(m, W, m.cap, 1), box(c - w / 2, c + w / 2, -96, 796)], x1: W }; };
const cent: Draw = (m) => {
  const { q, xh, o } = m, W = q(388, 456, 396, 424), up = xh + o, B = q(27, 120, 37, 116), w = q(24, 86, 18, 44), c = W * 0.53;
  return { strokes: [{ role: 'bowl', ribs: [
    N(S(W * q(0.935, 0.79, 0.86, 0.72), xh * q(0.75, 0.645, 0.755, 0.68), q(119, 121, 98, 92)), S(W * q(0.988, 0.988, 0.965, 0.955), xh * q(0.782, 0.8, 0.83, 0.865), q(119, 121, 128, 133))),
    N(S(W * 0.55, up - q(24, 94, 20, 52), 180, 0.63), S(W * 0.53, up, 180, 0.61)), N(S(B, xh * 0.5, 270, 0.65), S(0, xh * 0.5, 270, 0.6)), N(S(W * 0.56, -o + q(24, 94, 34, 86), 0, 0.58), S(W * 0.53, -o, 0, 0.57)),
    N(S(W * q(0.935, 0.79, 0.955, 0.93), xh * q(0.25, 0.355, 0.28, 0.32), q(62, 60, 64, 64)), S(W * q(0.99, 0.995, 0.995, 1.005), xh * q(0.222, 0.205, 0.28, 0.32), q(62, 61, 64, 66))),
  ] }, box(c - w / 2, c + w / 2, -90, xh + 90)], x1: W };
};
const sterling: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(464, 540, 452, 490), s = q(28, 124, 38, 130), th = q(25, 102, 20, 50), x = W * 0.2;
  return { strokes: [{ role: 'hook', ribs: [
    N(S(W * q(0.84, 0.75, 0.8, 0.72), H * q(0.77, 0.7, 0.755, 0.7), q(120, 122, 98, 92)), S(W * q(0.9, 0.95, 0.93, 0.95), H * q(0.795, 0.79, 0.81, 0.82), q(120, 122, 128, 133))),
    N(S(W * 0.56, H + o - th, 180, 0.6), S(W * 0.55, H + o, 180, 0.6)), L(S(x + s, H * 0.7, 270, 0.6), S(x, H * 0.7, 270, 0.6)), N(S(x + s, H * 0.24, 270, 0.6), S(x, H * 0.24, 270, 0.6)), N(S(x * 0.4 + s * 0.6, 0, 236), S(0, 0, 236)),
  ] }, box(0, W, 0, q(25, 104, 24, 70)), box(0, W * 0.72, H * 0.43 - th * 0.45, H * 0.43 + th * 0.45)], x1: W };
};
const euro: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(494, 590, 500, 540), x = W * 0.12, w = W - x, up = H + o, B = q(28, 126, 38, 136), th = q(25, 102, 20, 50), t = q(23, 78, 20, 44);
  return { strokes: [{ role: 'bowl', ribs: [
    N(S(x + w * q(0.944, 0.83, 0.9, 0.83), H * q(0.77, 0.69, 0.77, 0.73), q(122, 124, 104, 98)), S(x + w, H * q(0.795, 0.795, 0.82, 0.83), q(122, 124, 128, 132))),
    N(S(x + w * 0.56, up - th, 180, 0.62), S(x + w * 0.55, up, 180, 0.6)), N(S(x + B, H * 0.5, 270, 0.64), S(x, H * 0.5, 270, 0.6)), N(S(x + w * 0.57, -o + th, 0, 0.62), S(x + w * 0.55, -o, 0, 0.6)),
    N(S(x + w * q(0.944, 0.83, 0.94, 0.9), H * q(0.23, 0.31, 0.24, 0.27), q(58, 56, 60, 58)), S(x + w, H * q(0.205, 0.205, 0.24, 0.27), q(58, 56, 62, 62))),
  ] }, box(0, W * 0.76, H * 0.575 - t / 2, H * 0.575 + t / 2), box(0, W * 0.72, H * 0.425 - t / 2, H * 0.425 + t / 2)], x1: W };
};
const yen: Draw = (m) => { const W = m.q(500, 588, 500, 530), s = m.q(28, 124, 36, 130), wl = m.q(33, 138, 42, 146), wr = m.q(32, 132, 24, 62), c = W / 2, y = 290, t = m.q(23, 74, 20, 42), H = m.cap; return { strokes: [leg(0, wl, H, c - s / 2, c - s / 2 + Math.min(wl, s), y), leg(W - wr, W, H, c + s / 2 - Math.min(wr, s), c + s / 2, y), box(c - s / 2, c + s / 2, 0, y + 30), box(W * 0.12, W * 0.88, 246 - t / 2, 246 + t / 2), box(W * 0.12, W * 0.88, 120 - t / 2, 120 + t / 2)], x1: W }; };

// & @ © ® ™ —————————————————————————————————————————————————————————————

const rad = Math.PI / 180;
/** A rib by its middle: `w` thick across travel, its edge along `cut` where that is not square to it. */
const pen = (x: number, y: number, a: number, w: number, cut = a + 90): Rib => {
  const [c, s] = [Math.cos(cut * rad), Math.sin(cut * rad)], h = w / 2 / Math.abs(Math.sin((cut - a) * rad));
  return N(S(x + c * h, y + s * h, a), S(x - c * h, y - s * h, a));
};
/** The ampersand in one line: from its arm, cut on the slant, round the lower bowl, up across, over the loop and down the straight leg to the line. */
const ampersand: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(588, 676, 600, 664), B = q(27, 120, 38, 128), th = q(25, 100, 20, 50), leg = q(28, 122, 42, 142);
  const xl = W * q(0.135, 0.105, 0.135, 0.115), xr = W * q(0.655, 0.685, 0.65, 0.655), yl = H * q(0.8, 0.795, 0.8, 0.8), y = H * 0.59;
  // The leg's lean is the loop's to give: the one at which it leaves the loop's side without a bend.
  let lean = 40, hw = 0, xs = 0;
  for (let i = 0; i < 12; i++) { hw = leg / Math.cos(lean * rad); xs = xl + B * 0.46 + (yl - y) * Math.tan((lean / 2 + 1.5) * rad); lean = Math.atan((W - hw / 2 - xs) / y) / rad; }
  const down = 270 + lean;
  const s = flow({ role: 'hook', ribs: [
    pen(W * q(0.9, 0.865, 0.89, 0.86), H * q(0.455, 0.45, 0.45, 0.445), 256, q(27, 114, 20, 54), q(318, 318, 326, 326)), pen(W * 0.4, -o + th / 2, 180, th), pen(B / 2, H * q(0.232, 0.24, 0.23, 0.238), 90, B),
    pen(W * q(0.37, 0.4, 0.37, 0.385), H * 0.535, 36, q(26, 104, 21, 58)), pen(xr - B * 0.46, H * q(0.795, 0.79, 0.795, 0.795), 90, B * 0.92), pen((xl + xr) / 2, H + o - th / 2, 180, th), pen(xl + B * 0.46, yl, 270, B * 0.92),
    { ...pen(xs, y, down, leg), line: true }, N(S(W, 0, down), S(W - hw, 0, down)),
  ] }, { hold: 0.15, free: { 1: [40, 0], 2: [30, 0], 3: [30, 14], 4: [24, 0], 5: [24, 0] }, together: 0.5 });
  // Two strokes, for one would cross itself: they lap at the top of the loop.
  return { strokes: [{ ...s, ribs: s.ribs.slice(0, 6) }, { ...s, ribs: s.ribs.slice(5) }], x1: W };
};
/** The ampersand as the word it comes from, et (`ss02`): an open E whose foot runs up into a t, the bar of one the bar of the other. */
const et: Draw = (m) => {
  const { q, cap: H, o } = m, W = q(590, 690, 580, 660), B = q(28, 124, 38, 132), th = q(25, 100, 20, 50), xt = W * q(0.755, 0.745, 0.75, 0.745), s = q(28, 120, 36, 118), y = H * q(0.5, 0.485, 0.505, 0.495), bar = q(24, 90, 20, 48), xw = W * 0.36, top = H * q(0.76, 0.77, 0.76, 0.77), knee = H * 0.27;
  const tip = pen(W * q(0.545, 0.5, 0.53, 0.475), H * q(0.84, 0.815, 0.825, 0.8), 122, q(27, 112, 34, 84), q(218, 218, 232, 232));
  const upper = flow({ role: 'bowl', ribs: [{ ...tip, l: { ...tip.l, a: q(120, 116, 106, 92) } }, pen(W * 0.335, H + o - th / 2, 180, th), pen(W * 0.045 + B * 0.47, H * 0.755, 270, B * 0.94), pen(xw, y + bar / 2, 0, bar)] }, { hold: 0.15, free: { 1: [30, 0], 2: [24, 0] }, together: 0.4 });
  const lower = flow({ role: 'hook', ribs: [pen(xw, y + bar / 2, 180, bar), pen(B / 2, H * 0.25, 270, B), pen(W * 0.37, -o + th / 2, 0, th), pen(xt, knee, 90, s)] }, { hold: 0.15, free: { 1: [24, 0], 2: [40, 0] }, together: 0.4 });
  return { strokes: [upper, lower, { role: 'stem', ribs: [L(S(xt + s / 2, top, 270), S(xt - s / 2, top - s * q(0.21, 0.21, 0.24, 0.24), 270)), N(S(xt + s / 2, knee, 270), S(xt - s / 2, knee, 270))] }, box(xw - 10, W, y, y + bar)], x1: W };
};
const at_: Draw = (m) => {
  const { q } = m, W = q(840, 900, 840, 880), y0 = -150, y1 = 716, B = q(24, 74, 28, 76), t = q(23, 66, 18, 40), k = 0.58, cx = W / 2, cy = (y0 + y1) / 2, r = q(250, 290, 250, 280), xi = cx - r * 0.56, s = q(24, 84, 28, 84), xs = xi + r * 1.06;
  return { strokes: [{ role: 'hook', ribs: [
    N(S(W * 0.72, y0 + q(70, 118, 70, 100), 206, k), S(W * 0.745, y0 + q(48, 56, 52, 62), 206, k)), N(S(cx, y0 + t, 180, k), S(cx, y0, 180, k)), N(S(B, cy, 90, k), S(0, cy, 90, k)), N(S(cx, y1 - t, 0, k), S(cx, y1, 0, k)), N(S(W - B, cy + 30, 270, k), S(W, cy + 30, 270, k)),
    N(S(W * 0.82, cy - 176 + t, 180, k), S(W * 0.82, cy - 176, 180, k)), N(S(xs + s, cy - 84, 90, k), S(xs, cy - 84, 90, k)), N(S(xs + s, cy + 168, 90), S(xs, cy + 168, 90)),
  ].map((b) => ({ ...b, l: b.r, r: b.l })).map((b) => b) }, ring(m, xi, r * 1.06 + s * 0.5, cy - 176, cy + 176, q(24, 82, 30, 84), t)], x1: W };
};
const disc = (m: Metrics): [Stroke, number] => { const W = 760, t = m.q(22, 54, 20, 40); return [ring(m, 0, W, -30, 730, t, t, 0.555, 0.555), W]; };
const copyright: Draw = (m) => {
  const [r, W] = disc(m), { q } = m, w = q(300, 330, 300, 320), h = 400, x = (W - w) / 2, y = 150, B = q(24, 84, 30, 84), t = q(23, 70, 18, 40), k = 0.6;
  return { strokes: [r, { role: 'bowl', ribs: [N(S(x + w * 0.88, y + h * q(0.74, 0.68, 0.74, 0.7), 124), S(x + w * 0.98, y + h * q(0.8, 0.82, 0.82, 0.84), 124)), N(S(x + w * 0.55, y + h - t, 180, k), S(x + w * 0.54, y + h, 180, k)), N(S(x + B, y + h / 2, 270, k), S(x, y + h / 2, 270, k)), N(S(x + w * 0.55, y + t, 0, k), S(x + w * 0.54, y, 0, k)), N(S(x + w * 0.88, y + h * q(0.26, 0.32, 0.26, 0.3), 56), S(x + w * 0.98, y + h * q(0.2, 0.18, 0.18, 0.16), 56))] }], x1: W };
};
/** A small capital R or M for ® and ™, plain at both ends. */
const smallR = (m: Metrics, x: number, y: number, h: number): Stroke[] => { const s = m.q(24, 82, 28, 82), t = m.q(22, 64, 18, 38), w = h * 0.66, ym = y + h * 0.46; return [box(x, x + s, y, y + h), { role: 'bowl', ribs: [L(S(x, y + h, 0), S(x, y + h - t, 0)), N(S(x + w * 0.5, y + h, 0), S(x + w * 0.5, y + h - t, 0)), N(S(x + w, (y + h + ym) / 2, 270), S(x + w - s, (y + h + ym) / 2, 270)), L(S(x + w * 0.5, ym, 180), S(x + w * 0.5, ym + t, 180)), N(S(x, ym, 180), S(x, ym + t, 180))] }, leg(x + w * 0.4, x + w * 0.4 + s * 1.15, ym + t / 2, x + w * 1.04 - s * 1.15, x + w * 1.04, y)]; };
const registered: Draw = (m) => { const [r, W] = disc(m); return { strokes: [r, ...smallR(m, W / 2 - 122, 156, 390)], x1: W }; };
const trademark: Draw = (m) => { const s = m.q(22, 66, 24, 66), t = m.q(22, 58, 18, 36), h = 300, y = m.cap - h, x = 330, w = 330, n = m.q(24, 66, 20, 56); return { strokes: [box(0, 270, m.cap - t, m.cap), box(135 - s / 2, 135 + s / 2, y, m.cap), box(x, x + s, y, m.cap), box(x + w - s, x + w, y, m.cap), leg(x, x + n * 1.1, m.cap, x + w / 2 - n / 2, x + w / 2 + n / 2, y), leg(x + w - n * 1.1, x + w, m.cap, x + w / 2 - n / 2, x + w / 2 + n / 2, y)], x1: x + w }; };
/** An S said twice round an eye: each half comes over its own crown and down the spine, turns round the eye's far side and goes home into the other's spine. */
const section: Draw = (m) => {
  const { q } = m, W = q(384, 440, 380, 404), y0 = -112, y1 = m.cap + m.o, h = y1 - y0, c = (y0 + y1) / 2, B = q(26, 98, 35, 96), a = q(23, 80, 18, 42), T = q(26, 94, 40, 106);
  const half = flow({ role: 'spine', ribs: [
    pen(W * q(0.86, 0.81, 0.85, 0.82), c + h * q(0.375, 0.355, 0.37, 0.36), 122, q(26, 92, 30, 78), q(212, 212, 226, 226)), pen(W * 0.5, y1 - a / 2, 180, a), pen(W * 0.09 + B / 2, c + h * 0.325, 270, B), pen(W * 0.5, c + h * 0.158, 329, T),
    pen(W - B * 0.5, c + h * 0.008, 270, B), pen(W * 0.64, c - h * 0.178, 212, q(20, 52, 18, 40)),
  ] }, { hold: 0.15, free: { 1: [16, 0], 2: [16, 0], 3: [16, 8], 4: [16, 0] }, together: 0.4 });
  return { strokes: [half, ...turned([half], W / 2, c)], x1: W };
};
const paragraph: Draw = (m) => {
  const s = m.q(26, 100, 28, 90), W = m.q(430, 540, 430, 520), H = m.cap, x = W - 2 * s - m.q(70, 56, 70, 56), y = H * 0.42;
  return { strokes: [box(W - s, W, -120, H), box(x, x + s, -120, H), box(x, W, H - m.q(24, 84, 22, 52), H), { role: 'bowl', ribs: [L(S(x + s * 0.5, y, 180), S(x + s * 0.5, H, 180)), { ...N(S(0, y, 180), S(0, H, 180)), round: 1 }], ungraded: true }], x1: W };
};
const arrow = (dir: 1 | -1): Draw => (m) => { const t = TH(m) * 0.9, W = 640, y = m.xh * 0.52, h = 178, w = t * 1.42, s: Stroke[] = [box(0, W - w * 0.7, y - t / 2, y + t / 2), leg(W - h - w, W - h, y + h, W - w, W, y - 0.5), leg(W - w, W, y + 0.5, W - h - w, W - h, y - h)]; return { strokes: dir > 0 ? s : flipped(s, W), x1: W }; };
const arrowV = (dir: 1 | -1): Draw => (m) => { const t = TH(m) * 0.9, H = m.cap, h = 190, w = t * 1.42, c = h + w / 2, y = (v: number) => (dir > 0 ? v : H - v), up: Stroke[] = [box(c - t / 2, c + t / 2, Math.min(y(0), y(H - w * 0.7)), Math.max(y(0), y(H - w * 0.7)))]; const a = dir > 0 ? [leg(c - w / 2, c + w / 2, H, c - h - w / 2, c - h + w / 2, H - h), leg(c - w / 2, c + w / 2, H, c + h - w / 2, c + h + w / 2, H - h)] : [leg(c - h - w / 2, c - h + w / 2, h, c - w / 2, c + w / 2, 0), leg(c + h - w / 2, c + h + w / 2, h, c - w / 2, c + w / 2, 0)]; return { strokes: [...up, ...a], x1: 2 * c }; };

// Small figures and fractions ——————————————————————————————————————————————

/** A figure at 0.6 of its size, drawn from a heavier place so that its strokes hold beside full ones. */
const small = (name: string, y: number): Draw => (m) => { const d = figure(name, m); return { strokes: scaled(d.strokes, 0.6, 0, y), x1: d.x1 * 0.6 }; };
const fraction = (a: string, b: string): Draw => (m) => { const u = figure(a, m), v = figure(b, m), g = 40, w = m.q(26, 92, 22, 58), x = u.x1 * 0.6 + g, X = x + 210; return { strokes: [...scaled(u.strokes, 0.6, 0, m.cap * 0.4), leg(x + 230 - w / 2, x + 230 + w / 2, m.cap, x - 30 - w / 2, x - 30 + w / 2, 0), ...scaled(v.strokes, 0.6, X, 0)], x1: X + v.x1 * 0.6 }; };
const ordinal = (letter: 'a' | 'o'): Draw => (m) => { const W = 270, h = 330, y = m.cap - h, B = m.q(23, 74, 28, 74), t = m.q(22, 60, 18, 36), u: Stroke[] = [box(0, letter === 'a' ? W + B * 0.5 : W, y - 70 - t, y - 70)]; return { strokes: letter === 'o' ? [ring(m, 0, W, y, m.cap + 8, B, t), ...u] : [ring(m, 0, W - B * 0.3, y, m.cap + 8, B, t), box(W - B * 0.5, W + B * 0.5, y, m.cap), ...u], x1: letter === 'a' ? W + B * 0.5 : W }; };

const flip = (from: string): Derived<Metrics> => ({ from, move: 'flip' });
const LIST: [string, number | undefined, Draw | Derived<Metrics>][] = [
  ['space', 0x20, () => ({ strokes: [], x1: 0 })], ['nbspace', 0xa0, () => ({ strokes: [], x1: 0 })],
  ['period', 0x2e, period], ['comma', 0x2c, comma_], ['colon', 0x3a, colon], ['semicolon', 0x3b, semicolon], ['ellipsis', 0x2026, ellipsis], ['periodcentered', 0xb7, periodcentered], ['bullet', 0x2022, bullet],
  ['quoteright', 0x2019, quotes(1, HIGH)], ['quotedblright', 0x201d, quotes(2, HIGH)], ['quoteleft', 0x2018, down(quotes(1, HIGH))], ['quotedblleft', 0x201c, down(quotes(2, HIGH))], ['quotesinglbase', 0x201a, quotes(1, () => 0)], ['quotedblbase', 0x201e, quotes(2, () => 0)],
  ['quotesingle', 0x27, straight(1)], ['quotedbl', 0x22, straight(2)], ['exclam', 0x21, exclam], ['question', 0x3f, question], ['exclamdown', 0xa1, down(exclam, (m) => m.xh)], ['questiondown', 0xbf, down(question, (m) => m.xh)],
  ['hyphen', 0x2d, dash(HY)], ['endash', 0x2013, dash(EN)], ['emdash', 0x2014, dash(EM)], ['hyphen.case', undefined, dash(HY, 1)], ['endash.case', undefined, dash(EN, 1)], ['emdash.case', undefined, dash(EM, 1)],
  ['parenleft', 0x28, paren], ['parenright', 0x29, flip('parenleft')], ['bracketleft', 0x5b, bracket], ['bracketright', 0x5d, flip('bracketleft')], ['braceleft', 0x7b, brace], ['braceright', 0x7d, flip('braceleft')],
  ['parenleft.case', undefined, lifted(paren, 0.31)], ['parenright.case', undefined, flip('parenleft.case')], ['bracketleft.case', undefined, lifted(bracket, 0.31)], ['bracketright.case', undefined, flip('bracketleft.case')], ['braceleft.case', undefined, lifted(brace, 0.31)], ['braceright.case', undefined, flip('braceleft.case')],
  ['guilsinglleft.case', undefined, lifted(guil(1))], ['guilsinglright.case', undefined, flip('guilsinglleft.case')], ['guillemotleft.case', undefined, lifted(guil(2))], ['guillemotright.case', undefined, flip('guillemotleft.case')], ['periodcentered.case', undefined, lifted(periodcentered)],
  ['slash', 0x2f, slash], ['backslash', 0x5c, flip('slash')], ['bar', 0x7c, bar], ['underscore', 0x5f, underscore],
  ['guilsinglleft', 0x2039, guil(1)], ['guilsinglright', 0x203a, flip('guilsinglleft')], ['guillemotleft', 0xab, guil(2)], ['guillemotright', 0xbb, flip('guillemotleft')],
  ['plus', 0x2b, plus], ['minus', 0x2212, minus], ['multiply', 0xd7, multiply], ['divide', 0xf7, divide], ['equal', 0x3d, equal], ['less', 0x3c, less], ['greater', 0x3e, flip('less')], ['plusminus', 0xb1, plusminus], ['asciitilde', 0x7e, tilde], ['asciicircum', 0x5e, caret],
  ['degree', 0xb0, degree], ['asterisk', 0x2a, asterisk], ['percent', 0x25, percent], ['numbersign', 0x23, numbersign],
  ['dollar', 0x24, dollar], ['cent', 0xa2, cent], ['sterling', 0xa3, sterling], ['Euro', 0x20ac, euro], ['yen', 0xa5, yen],
  ['ampersand', 0x26, ampersand], ['ampersand.ss02', undefined, et], ['at', 0x40, at_], ['copyright', 0xa9, copyright], ['registered', 0xae, registered], ['trademark', 0x2122, trademark], ['section', 0xa7, section], ['paragraph', 0xb6, paragraph],
  ['arrowleft', 0x2190, arrow(-1)], ['arrowright', 0x2192, arrow(1)], ['arrowup', 0x2191, arrowV(1)], ['arrowdown', 0x2193, arrowV(-1)],
  ['onesuperior', 0xb9, small('one', 280)], ['twosuperior', 0xb2, small('two', 280)], ['threesuperior', 0xb3, small('three', 280)], ['onehalf', 0xbd, fraction('one', 'two')], ['onequarter', 0xbc, fraction('one', 'four')], ['threequarters', 0xbe, fraction('three', 'four')], ['ordfeminine', 0xaa, ordinal('a')], ['ordmasculine', 0xba, ordinal('o')],
];
export const SIGNS: Glyph<Metrics>[] = LIST.map(([name, unicode, draw]) => ({ name, ...(unicode === undefined ? {} : { unicode }), draw: typeof draw === 'function' ? at(draw) : draw }));
