/**
 * Renocrypt's capitals, built as its lowercase is: H and O first, the rest from their stems,
 * bars, bowls and diagonals. Capital stems are a little heavier than lowercase ones and
 * capital counters wider; the cut joint, the terminals and the bent legs are the same.
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { crossing, diagW, fair, flatW, hookLeft, kick, kneed, loop, openRound, plate, pointThin, serpentine, tagged, toPoint, zigzag } from './parts.ts';
import { gradeShift, heavier, type Metrics } from './space.ts';

/** A capital's bars and straight horizontals: the face's capital bar (`capBar`), heavier than its thin as the weight rises. */
const cbar = (m: Metrics) => m.capBar;
export const capBowl = (m: Metrics) => m.capStem * (1.05 + 0.04 * m.flare);
/** The serif's straight slants, across, and the uprights a level pen's thin side would draw (the N's, the M's first, the U's last). */
const broad = (m: Metrics) => m.capStem * 1.03;
const fine = (m: Metrics) => m.thin * (1.46 + 0.04 * m.display);
const upright = (m: Metrics) => (m.flare ? fine(m) * 0.98 : m.capStem);
/**
 * The H's body, stem to stem: what every capital's width is a share of, held at every weight.
 * The shares are an inscription's, not a neo-grotesque's: rounds wide (O 1.25, G 1.19, C 1.17, D 1.12), what is stacked
 * narrow (B 0.90, S 0.88, P 0.86, E 0.77, F and L 0.73). It is most of what keeps the face from looking generic.
 */
const body = (m: Metrics) => 2 * m.capStem + m.capCounter;
export { body as capWidth };

// Stems and bars ———————————————————————————————————————————————————————————

function H(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + s + m.capCounter;
  return {
    strokes: [stem(x0, 0, m.cap, s), stem(x1, 0, m.cap, s), ends(bar(x0 + s / 2, x1 + s / 2, m.cap * 0.505, cbar(m)), ['buried', 0], ['buried', 1])],
    x1: x1 + s,
  };
}

function I(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.cap, m.capStem)], x1: x0 + m.capStem };
}

/** A stem and its arms, each a capital bar buried in the stem, reaching to x0 plus its length. */
export function arms(m: Metrics, x0: number, arm: { y: number; to: number }[], t = cbar(m)): Body {
  const s = m.capStem;
  return { strokes: [stem(x0, 0, m.cap, s), ...arm.map((a) => ends(bar(x0 + s / 2, x0 + a.to, a.y, t), ['buried', 0]))], x1: x0 + Math.max(...arm.map((a) => a.to)) };
}

/** The arms' heights: the top and foot flush with the capital, the middle with H's bar. */
export const armTop = (m: Metrics, t = cbar(m)) => m.cap - t / 2;
export const armMid = (m: Metrics) => m.cap * 0.505;
export const armFoot = (m: Metrics, t = cbar(m)) => t / 2;

/** E, narrow: 0.77 H, the foot its longest arm, the top a hundredth shorter, the middle 0.94 of the foot. */
function E(m: Metrics, x0: number): Body {
  const w = body(m) * 0.77;
  const t = heavier(m, cbar, 0.98, -0.06);
  return arms(
    m,
    x0,
    [
      { y: armTop(m, t), to: w * 0.89 },
      { y: armMid(m) + 14 * m.flare, to: w * (0.75 - 0.133 * m.flare) },
      { y: armFoot(m, t), to: w },
    ],
    t,
  );
}

/** F, 0.73 H: narrower than E, its middle arm shorter than its top as E's is. */
function F(m: Metrics, x0: number): Body {
  const w = body(m) * 0.73;
  return arms(m, x0, [
    { y: armTop(m), to: w },
    { y: armMid(m) - 15 * m.slab, to: w * (0.84 - 0.105 * m.flare) },
  ]);
}

/** L, 0.835 H, in step with F. */
function L(m: Metrics, x0: number): Body {
  return arms(m, x0, [{ y: armFoot(m), to: body(m) * 0.73 }]);
}

export function T(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = body(m) * 0.95;
  const t = heavier(m, cbar, 1, -0.08);
  return { strokes: [bar(x0, x0 + w, m.cap - t / 2, t), ends(stem(x0 + (w - s) / 2, 0, m.cap - t / 2, s), 'free', ['buried', 0])], x1: x0 + w };
}

// Rounds ———————————————————————————————————————————————————————————————————

const capBox = (m: Metrics, x0: number, w: number): Box => ({ x0, x1: x0 + w, y0: -m.capO, y1: m.cap + m.capO });
/** O is 1.21 H wide, near a circle: the rounds are wide and the stacked letters narrow, as in an inscription. */
const oWidth = (m: Metrics) => body(m) * 1.21;

export function O(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, oWidth(m));
  return { strokes: [loop(m, box, inset(box, capBowl(m), m.capThin))], x1: box.x1 };
}

/** C: c's logic at capital size, 1.12 H wide; its body, like c's, its box alone. */
export function C(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, body(m) * 1.12);
  return { strokes: [openRound(m, box, capBowl(m), m.capThin)], x1: box.x1 };
}

/**
 * G, 1.08 H: C's round, which comes up at its end into a stem that carries a level bar. The stem has no foot: its corner is where the
 * round ends. The bar's middle line keeps its height, so it thickens up and down alike.
 */
function G(m: Metrics, x0: number): Body {
  const w = body(m) * 1.08;
  const box = capBox(m, x0, w * 1.035);
  const sd = heavier(m, capBowl, 0.98, -0.04);
  const th = heavier(m, (k) => k.capThin, 1.0, 0.0);
  const top = openRound(m, box, sd, th, 'G');
  const s = heavier(m, (k) => k.capStem, 0.98, -0.05);
  const t = heavier(m, (k) => k.capThin, 0.98, -0.08);
  const yBar = m.cap * (0.44 - 0.008 * m.heavy - 0.022 * m.slab - 0.018 * m.flare) + t / 2;
  const [xs, x1] = [x0 + w - s, x0 + w];
  const yEnd = m.cap * (0.078 + 0.032 * m.flare);
  const round = fair(m, { role: 'bowl', ribs: [...top.ribs.slice(0, 4), { l: S(x1 - 1, yEnd + th * 1.22, 30), r: S(x1 - 1, yEnd, 30), round: 0, joint: 'buried', meets: 1 }] }, { free: { 1: [w * 0.04, 0], 3: [w * 0.05, 0] } });
  return {
    strokes: [round, ends(stem(xs, yEnd + th * 0.62, yBar, s, { bottom: 0, top: [0, m.round] }), ['buried', 0]), ends(m.flare ? bar(xs + s * 0.2, xs + s * 0.6, yBar - t, t * 0.5) : bar(x0 + w * 0.565, xs + s / 2, yBar - t / 2, t), 'free', ['buried', 1])],
    x1,
  };
}

/**
 * Q: the O, and under it a tail written in one wave: it leaves the round to the left, lies along below the line and lifts at its
 * end. The wave is a stroke of its own, and a short neck ties it to the round.
 */
function Q(m: Metrics, xo: number): Body {
  const o = O(m, xo);
  const cx = (xo + o.x1) / 2;
  const w = (o.x1 - xo) / 660;
  const X = (d: number) => cx + d * w;
  const t = heavier(m, (k) => k.capThin, 0.9, -0.22) * (1 + 0.5 * m.flare);
  const low = m.desc - 2;
  // The crest and the trough of the wave, by its middle line.
  const crest = -104 - 8 * m.heavy;
  // Heavy, its end comes less far, to stay within the letter's own width.
  const end = 272 - 5 * m.heavy;
  const wave = fair(m, {
    role: 'tail',
    ribs: [
      rib(X(-232), crest - 62, 38, t, { joint: 'free', terminal: 'curve' }),
      rib(X(-88), crest, 0, t * 0.98),
      rib(X(62), (crest + low + t / 2) / 2, 343, t),
      rib(X(206), low + t / 2, 0, t * 1.06),
      { l: S(X(end), -38, 88), r: S(X(end) + t * 0.98, -38, 88), joint: 'free', terminal: 'curve' },
    ],
  }, { hold: 1, free: { 1: [24, 0], 2: [16, 5], 3: [24, 0] }, together: Math.max(m.light, 0.5) });
  const nw = t * 0.92;
  const neck: Stroke = { role: 'diagonal', ribs: [rib(X(-4), m.capThin * 0.35, 226, nw, { line: true, round: 0, joint: 'buried', meets: 0 }), rib(X(-118), crest - t * 0.08, 226, nw, { round: 0, joint: 'buried', meets: 1 })] };
  return { strokes: [...o.strokes, wave, neck], x1: o.x1 };
}

/** D, wide: 1.09 H, a stem and a plate as tall as the capital, its right side the O's. */
function D(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + body(m) * 1.09;
  const t = heavier(m, (k) => k.capThin, 1.02, 0.02);
  return { strokes: [stem(x0, 0, m.cap, s), ends(plate(m, x0 + s / 2, 0, m.cap, x1, t, capBowl(m), 0.62, 0.7), ['buried', 0], ['buried', 0])], x1 };
}

/**
 * Where the lower bar of a bowl on a stem is centred (P, R): by its centre, not its foot, so as the
 * bar thickens it grows into both counters and the bowl stays open. P's stands at 0.448 of the
 * capital, Geist's, falling by 0.03 to Black, as Helvetica's, Geist's and SF's fall; R's 0.02
 * higher, as every reference's is, to leave its leg room.
 */
const bowlBar = (m: Metrics, at: number) => m.cap * (at - 0.03 * m.heavy);
const plateBar = (m: Metrics) => heavier(m, (k) => k.capThin, 1.01, 0.01);

/** P, narrow: 0.86 H, its bowl as wide as R's. */
function P(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = plateBar(m);
  const x1 = x0 + body(m) * 0.86;
  return { strokes: [stem(x0, 0, m.cap, s), ends(plate(m, x0 + s / 2, bowlBar(m, 0.445) - t / 2, m.cap, x1, t, heavier(m, capBowl, 0.95, -0.04), 0.64, 0.88), ['buried', 0], ['buried', 0])], x1 };
}

/**
 * B, narrow: 0.90 H, two plates sharing the middle bar, the upper 0.93 of the lower's width. Because three horizontal bars stack inside the capital height, B's
 * bars run at the capital thin (and lighter at the shared waist) so B matches G, R and O in density.
 */
function B(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = heavier(m, (k) => k.capThin, 0.96, -0.06);
  const yMid = m.cap * (0.525 - 0.015 * m.heavy);
  const xUp = x0 + body(m) * 0.9 * 0.87;
  const xLo = x0 + body(m) * 0.9;
  return {
    strokes: [
      stem(x0, 0, m.cap, s),
      ends(plate(m, x0 + s / 2, yMid - t * 0.46, m.cap, xUp, t, heavier(m, capBowl, 0.91, -0.05), 0.65, 0.86), ['buried', 0], ['buried', 0]),
      ends(plate(m, x0 + s / 2, 0, yMid + t * 0.46, xLo, t, heavier(m, capBowl, 0.96, -0.05), 0.65, 0.86), ['buried', 0], ['buried', 0]),
    ],
    x1: xLo,
  };
}

/** R: P's bowl on the stem, and the bent leg: it leaves the bowl's lower bar level, falls to a straight and runs off along the line. */
export function R(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = plateBar(m);
  const yBowl = bowlBar(m, 0.495) - t / 2;
  const bowl = ends(plate(m, x0 + s / 2, yBowl, m.cap, x0 + body(m) * (0.86 - 0.045 * m.flare), t, heavier(m, capBowl, 0.95, -0.04), 0.64, 0.88), ['buried', 0], ['buried', 0]);
  const wide = body(m) * 1.005;
  const from = rib(x0 + wide * 0.4, yBowl + t * 0.5, 356, t * 0.98, { round: 0, joint: 'buried', meets: 1 });
  // The sans's italic sets it a little further out.
  const out = 15 * m.italic * (1 - m.flare);
  const leg = kick(m, from, { a: { x: x0 + wide * (0.655 - 0.022 * m.flare) + out, y: m.cap * 0.31 }, b: { x: x0 + wide * (0.75 - 0.052 * m.flare) + out, y: m.cap * 0.137 }, w: heavier(m, (k) => k.capStem, 0.98, -0.06), end: x0 + wide + out });
  return { strokes: [stem(x0, 0, m.cap, s), bowl, leg], x1: x0 + wide - 0.034 * wide };
}

/** S, narrow: 0.88 H, s at capital size, its spine at 18°, 3° flatter at Black. */
function Sc(m: Metrics, x0: number): Body {
  const w = body(m) * 0.88;
  const stroke = serpentine(
    m,
    { x0, x1: x0 + w, y0: -m.capO, y1: m.cap + m.capO },
    heavier(m, capBowl, m.flare ? 0.88 : 0.91, -0.02),
    heavier(m, (k) => k.capThin, 0.96, -0.05),
    heavier(m, (k) => k.capStem, m.flare ? 1.1 : 0.9, m.flare ? -0.05 : -0.16),
    { spine: 18 - 3 * m.heavy, waist: 0.522 - 0.03 * m.flare - 0.005 * m.heavy, upper: 0.925 + 0.045 * m.flare },
  );
  return { strokes: [stroke], x1: x0 + w };
}

/** U: one stroke down the left, round the bottom, and up the right. */
function U(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const sr = upright(m);
  const xr = x0 + 2 * s + m.capCounter - sr;
  const cx = (x0 + xr + sr) / 2 + (s - sr) * 0.12;
  const turn = (xr + sr - s - x0) * 0.5;
  const inside = { tl: m.ti, tr: m.t };
  const stroke: Stroke = {
    role: 'hook',
    ribs: [
      rib(x0 + s / 2, m.cap, 270, s, { ...inside, line: true, joint: 'free', terminal: 'stem' }),
      rib(x0 + s / 2, turn, 270, s, inside),
      rib(cx, -m.capO + m.capThin / 2, 0, m.capThin, inside),
      rib(xr + sr / 2, turn, 90, sr, { ...inside, line: true }),
      rib(xr + sr / 2, m.cap, 90, sr, { ...inside, joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [stroke], x1: xr + sr };
}

/** J: a stem that goes on below the line and hooks left there, as the j does. Its body is the stem; the hook hangs out under what stands before it. */
function J(m: Metrics, x0: number): Body {
  const s = m.capStem;
  return { strokes: [hookLeft(m, { xs: x0, s, top: m.cap, bot: m.desc - 2, reach: 208, th: heavier(m, (k) => k.capThin, 0.98, -0.08) })], x1: x0 + s };
}

// Diagonals ————————————————————————————————————————————————————————————————

/** Body of a diagonal capital, from the H's. */
const capDiag = (m: Metrics, k: number) => body(m) * k;

/** A: v turned over, its diagonals thinning toward the apex as v's do toward their point, and a bar. */
function A(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.95) * 1.06;
  const pt = pointThin(m, 0.95);
  const body = capDiag(m, 1.18);
  const cx = x0 + body / 2;
  const hw = across(wd, body / 2, m.cap);
  // The feet are free though cut sharp; the apex is a mitred point.
  const plain = [
    kneed(toPoint(ends(diagonal(x0 + hw / 2, 0, cx, m.cap, wd, { start: 0, end: 0 }), 'free', ['mitre', 1]), 1, pt), true, false),
    kneed(toPoint(ends(diagonal(cx, m.cap, x0 + body - hw / 2, 0, wd, { start: 0, end: 0 }), ['mitre', 0], 'free'), 0, pt), false, true),
  ];
  const [A, B] = [broad(m), fine(m)];
  const f = flatW(m, A * 0.96) / 2;
  const peak = x0 + body * 0.497;
  const [left, right] = m.flare ? tagged(zigzag([{ y: 0, l: x0, r: x0 }, { y: m.cap + 13, l: peak - f, r: peak + f }, { y: 0, l: x0 + body, r: x0 + body }], [B, A]), plain) : plain;
  const yBar = m.cap * (0.305 + 0.068 * m.slab + 0.096 * m.flare);
  const inset = (body / 2) * (yBar / m.cap);
  return { strokes: [left, right, ends(bar(x0 + inset + hw * 0.4, x0 + body - inset - hw * 0.4, yBar, cbar(m) * 0.95, { left: 0, right: 0 }), ['buried', 0], ['buried', 1])], x1: x0 + body };
}

function V(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.95) * 1.06;
  const pt = pointThin(m, 0.95);
  const body = capDiag(m, 1.18);
  const cx = x0 + body / 2;
  const hw = across(wd, body / 2, m.cap);
  const strokes = [
    kneed(toPoint(ends(diagonal(x0 + hw / 2, m.cap, cx, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt), true, false),
    kneed(toPoint(ends(diagonal(cx, 0, x0 + body - hw / 2, m.cap, wd, { start: 0 }), ['mitre', 0]), 0, pt), false, true),
  ];
  if (!m.flare) return { strokes, x1: x0 + body };
  const f = flatW(m, broad(m)) / 2;
  const foot = x0 + body * 0.504;
  return { strokes: tagged(zigzag([{ y: m.cap, l: x0, r: x0 }, { y: 0, l: foot - f, r: foot + f }, { y: m.cap, l: x0 + body, r: x0 + body }], [broad(m), fine(m)]), strokes), x1: x0 + body };
}

function W(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.88) * 1.06;
  const pt = pointThin(m, 0.88);
  const body = capDiag(m, 1.62);
  const q = body / 4;
  const hw = across(wd, q, m.cap);
  const mid = x0 + body / 2;
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  const strokes = [
    kneed(toPoint(ends(diagonal(x0 + hw / 2, m.cap, x0 + q, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt), true, false),
    kneed(both(ends(diagonal(x0 + q, 0, mid, m.cap, wd, { start: 0, end: [m.round, 0] }), ['mitre', 0], ['mitre', 2])), false, false),
    kneed(both(ends(diagonal(mid, m.cap, x0 + 3 * q, 0, wd, { start: [0, m.round], end: 0 }), ['mitre', 1], ['mitre', 3])), false, false),
    kneed(toPoint(ends(diagonal(x0 + 3 * q, 0, x0 + body - hw / 2, m.cap, wd, { start: 0 }), ['mitre', 2]), 0, pt), false, true),
  ];
  if (!m.flare) return { strokes, x1: x0 + body };
  const [A, B] = [broad(m) * 0.97, fine(m)];
  const f = flatW(m, A) / 2;
  const at = (k: number, y: number) => ({ y, l: x0 + body * k - f, r: x0 + body * k + f });
  return { strokes: tagged(zigzag([{ y: m.cap, l: x0, r: x0 }, at(0.265, 0), at(0.5, m.cap), at(0.74, 0), { y: m.cap, l: x0 + body, r: x0 + body }], [A, B, A, B]), strokes), x1: x0 + body };
}

/** X: two diagonals crossing at the middle, each thinning there as at a point. */
function X(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.94) * 1.06;
  const body = capDiag(m, 1.16);
  const hw = across(wd, body, m.cap);
  if (m.flare) {
    const line = (xt: number, xb: number, w: number): Stroke => {
      const s = diagonal(xt, m.cap, xb, 0, w);
      const at = (y: number, x: number, t: Rib): Rib => ({ ...t, l: { ...t.l, x: x + w / 2, y }, r: { ...t.r, x: x - w / 2, y } });
      return { ...s, ribs: [{ ...at(m.cap, xt, s.ribs[0]), line: true }, { ...at(m.cap / 2, (xt + xb) / 2, { l: s.ribs[0].l, r: s.ribs[0].r }), line: true }, at(0, xb, s.ribs[1])] };
    };
    const [A, B] = [broad(m), fine(m)];
    return { strokes: [line(x0 + A / 2 + body * 0.02, x0 + body - A / 2, A), line(x0 + body - B / 2 - body * 0.05, x0 + B / 2 + body * 0.03, B)], x1: x0 + body };
  }
  const cross = (s: Stroke) => crossing(s, m.cap / 2, wd, pointThin(m, 0.94));
  return {
    strokes: [cross(diagonal(x0 + hw / 2, m.cap, x0 + body - hw / 2, 0, wd)), cross(diagonal(x0 + body - hw / 2, m.cap, x0 + hw / 2, 0, wd))],
    x1: x0 + body,
  };
}

function Y(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.94) * 1.06;
  const s = m.capStem;
  const body = capDiag(m, 1.14);
  const cx = x0 + body / 2;
  const yFork = m.cap * 0.42;
  const hw = across(wd, body / 2, m.cap - yFork);
  if (m.flare) {
    // Each arm's outer side comes down to the stem's own.
    const line = (xt: number, side: 1 | -1, w: number): Stroke => {
      const outer = cx + (side * s) / 2;
      const way = (Math.atan2(yFork - m.cap, outer - xt) * 180) / Math.PI;
      const pair = (x: number, y: number): Rib => { const [lo, hi] = side < 0 ? [x, x + w] : [x - w, x]; return { l: S(hi, y, way), r: S(lo, y, way) }; };
      return { role: 'diagonal', ribs: [{ ...pair(xt, m.cap), line: true, joint: 'free', terminal: 'diagonal' }, { ...pair(outer, yFork), round: 0, joint: 'buried', meets: 2 }] };
    };
    return { strokes: [line(x0, -1, broad(m) * 1.09), line(x0 + body, 1, fine(m)), ends(stem(cx - s / 2, 0, yFork + s * 0.12, s), 'free', ['buried', 0])], x1: x0 + body };
  }
  return {
    // The arms thin toward the point they share, as v's do.
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.cap, cx, yFork, wd, { end: 'square' }), 'free', ['buried', 2]), 1, pointThin(m, 0.94)),
      toPoint(ends(diagonal(x0 + body - hw / 2, m.cap, cx, yFork, wd, { end: 'square' }), 'free', ['buried', 2]), 1, pointThin(m, 0.94)),
      ends(stem(cx - s / 2, 0, yFork + s * 0.3, s), 'free', ['buried', 0]),
    ],
    x1: x0 + body,
  };
}

/** K: a stem, an arm, and the bent leg, which leaves the arm where it is nearest the stem's middle. */
function K(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = m.flare ? fine(m) * 0.86 : diagW(m, 0.94) * 1.06;
  const wide = body(m) * 0.985;
  const join = m.cap * 0.39;
  const armTop = x0 + wide * 0.93;
  const hw = across(wd, armTop - x0 - s, m.cap - join);
  const arm = ends(diagonal(armTop - hw / 2, m.cap, x0 + s / 2, join - s * 0.25, wd, { end: 'square' }), 'free', ['buried', 0]);
  const th = heavier(m, (k) => k.capThin, 0.96, -0.1);
  // It begins on the arm's own middle line.
  const y = m.cap * 0.545;
  const foot = join - s * 0.25;
  const from = rib(x0 + s / 2 + ((armTop - hw / 2 - x0 - s / 2) * (y - foot)) / (m.cap - foot) + hw * 0.1, y, 350, th, { round: 0, joint: 'buried', meets: 1 });
  // The sans's italic sets it a little further out.
  const out = 15 * m.italic * (1 - m.flare);
  const leg = kick(m, from, { a: { x: x0 + wide * 0.645 + out, y: m.cap * 0.32 }, b: { x: x0 + wide * 0.738 + out, y: m.cap * 0.137 }, w: heavier(m, (k) => k.capStem, 0.98, -0.06), end: x0 + wide + out });
  return { strokes: [stem(x0, 0, m.cap, s), arm, leg], x1: x0 + wide - 18 };
}

/** M, 1.29 H, widening to 1.33 at Black as Geist's and Helvetica's do: plumb stems, and diagonals meeting at the baseline. */
export function M(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = diagW(m, 0.88) * 1.06;
  const inner = heavier(m, body, 1.29, 0.04) - 2 * s + 40 * m.light;
  const x1 = x0 + s + inner;
  const cx = x0 + s + inner / 2;
  // Each diagonal is cut level with its stem's top, its outer edge inside the stem's, further the heavier: it leaves the stem steeply.
  const far = 8 + 60 * m.heavy;
  const hw = across(wd, cx - x0 - far, m.cap);
  const sl = upright(m);
  const slants = [
      toPoint(ends(diagonal(x0 + far + hw / 2, m.cap, cx, 0, wd, { start: 0, end: 0 }), ['buried', 0], ['mitre', 3]), 1, pointThin(m, 0.88)),
      toPoint(ends(diagonal(cx, 0, x1 + s - far - hw / 2, m.cap, wd, { start: 0, end: 0 }), ['mitre', 2], ['buried', 1]), 0, pointThin(m, 0.88)),
  ].map((d, i) => kneed(d, i === 0, i === 1));
  const f = flatW(m, broad(m)) / 2;
  const mid = x0 + (x1 + s - x0) * 0.459;
  const drawn = m.flare ? tagged(zigzag([{ y: m.cap, l: x0 + 28, r: x0 + 28 }, { y: 0, l: mid - f, r: mid + f }, { y: m.cap, l: x1 + s - 64, r: x1 + s - 64 }], [broad(m), fine(m)]), slants) : slants;
  return { strokes: [stem(x0, 0, m.cap, sl), stem(x1, 0, m.cap, s), ...drawn], x1: x1 + s };
}

function N(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = diagW(m, 0.9) * 1.06;
  const x1 = x0 + body(m) * 1.04 - s;
  const u = upright(m);
  if (m.flare) {
    const [A, xe] = [broad(m), x1 + s];
    const a = (Math.atan2(-m.cap, xe - A - x0 - 12) * 180) / Math.PI;
    return {
      strokes: [stem(x0, 0, m.cap, u), stem(xe - u, 0, m.cap, u), { role: 'diagonal', ribs: [{ l: S(x0 + 12 + A, m.cap, a), r: S(x0 + 12, m.cap, a), line: true, joint: 'buried', meets: 0, round: 0 }, { l: S(xe, 0, a), r: S(xe - A, 0, a), joint: 'buried', meets: 1, round: 0 }] }],
      x1: xe,
    };
  }
  return {
    // The diagonal is cut level with the stems' top and foot, flush with their outer edges.
    strokes: [
      stem(x0, 0, m.cap, s),
      stem(x1, 0, m.cap, s),
      ends(diagonal(x0 + across(wd, x1 - x0, m.cap) / 2, m.cap, x1 + s - across(wd, x1 - x0, m.cap) / 2, 0, wd, { start: 0, end: 0 }), ['buried', 0], ['buried', 1]),
    ],
    x1: x1 + s,
  };
}

function Z(m: Metrics, x0: number): Body {
  const body = capDiag(m, 0.92);
  const x1 = x0 + body;
  const w0 = heavier(m, (k) => diagW(k, 0.96) * 1.06, 1, -0.08);
  const t = cbar(m);
  const yHi = m.cap - t - gradeShift(m) * 0.25;
  const yLo = t + gradeShift(m) * 0.25;
  const dy = yHi - yLo;
  // The diagonal stands a little steeper than from corner to corner.
  const inset = body * 0.045;
  const c = across(w0, body - w0, m.cap - t);
  const dx = body - c - inset;
  const a = (Math.atan2(-dy, -dx) * 180) / Math.PI;
  const g = (gradeShift(m) * Math.hypot(dx, dy)) / dy;
  const inBar = (t * 0.5 * dx) / dy;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x1 - inset - g, yHi, a), r: S(x1 - inset - c - g + inBar, yHi + t * 0.5, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + c + g - inBar, yLo - t * 0.5, a), r: S(x0 + g, yLo, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [
      diag,
      bar(x0 + body * (0.025 - 0.03 * m.heavy), x1 - inset, m.cap - t / 2, t, { right: [m.round, 0] }),
      bar(x0, x1, t / 2, t, { left: [0, m.round] }),
    ],
    x1,
  };
}

const CAPS: Record<string, (m: Metrics, x0: number) => Body> = { A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S: Sc, T, U, V, W, X, Y, Z };

/** The capitals, in the font's order. */
export const CAPITALS: Glyph<Metrics>[] = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: CAPS[ch] }));
