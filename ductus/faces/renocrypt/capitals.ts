/**
 * Renocrypt's capitals, built as its lowercase is: H and O first, the rest from their stems,
 * bars, bowls and diagonals. Capital stems are a little heavier than lowercase ones and
 * capital counters wider; the cut joint, the terminals and the square dots are the same.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, oval, ovalAt, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { crossing, curl, diagW, fair, footed, loop, openRound, plate, pointThin, serpentine, toPoint } from './parts.ts';
import { gradeShift, heavier, type Metrics } from './space.ts';

/** A capital's bars and straight horizontals: the face's capital bar (`capBar`), heavier than its thin as the weight rises. */
const cbar = (m: Metrics) => m.capBar;
export const capBowl = (m: Metrics) => m.capStem * 1.05;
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
      { y: armTop(m, t), to: w * 0.99 },
      { y: armMid(m), to: w * 0.94 },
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
    { y: armMid(m), to: (w * 0.94) / 0.99 },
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
/** O is 1.25 H wide, near a circle: the rounds are wide and the stacked letters narrow, as in an inscription. */
const oWidth = (m: Metrics) => body(m) * 1.25;

export function O(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, oWidth(m));
  return { strokes: [loop(m, box, inset(box, capBowl(m), m.capThin))], x1: box.x1 };
}

/** C: c's logic at capital size, 1.17 H wide; its body, like c's, its box alone. */
export function C(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, body(m) * 1.17);
  return { strokes: [openRound(m, box, capBowl(m), m.capThin)], x1: box.x1 };
}

/**
 * G, 1.19 H: C's round, running up into a chin: a plumb stem that stands on the line and carries a level bar. The bar's middle
 * line keeps its height, so it thickens up and down alike, and the upper end opens with weight to stay clear of it. The round
 * meets the chin as the `a`'s bowl meets its stem, by a bowl's neck (`footed`).
 */
function G(m: Metrics, x0: number): Body {
  const w = body(m) * 1.19;
  const box = capBox(m, x0, w);
  const sd = heavier(m, capBowl, 0.98, -0.04);
  const th = heavier(m, (k) => k.capThin, 1.0, 0.0);
  const top = openRound(m, box, sd, th, 'a');
  const s = heavier(m, (k) => k.capStem, 0.98, -0.05);
  const t = heavier(m, (k) => k.capThin, 1.0, -0.08);
  const yBar = m.cap * (0.455 - 0.012 * m.heavy) + t / 2;
  const xs = box.x1 - s;
  // The round runs up into a chin that stands on the line.
  // Heavy, its counter comes to the chin higher, or it would have no height to turn up in.
  const round = fair(m, footed(m, { role: 'bowl', ribs: top.ribs.slice(0, 4) }, xs, m.cap * (0.24 - 0.01 * m.heavy), m.stem * 0.8, m.cap * 0.07 * m.heavy), { free: { 3: [w * 0.05, 0] } });
  return {
    strokes: [ends(round, undefined, ['spring', 1]), stem(xs, 0, yBar, s), ends(bar(box.x0 + w * 0.53, xs + s / 2, yBar - t / 2, t), 'free', ['buried', 1])],
    x1: box.x1,
  };
}

/**
 * Q: an O crossed at five o'clock by a straight tail, as Geist's and SF's are: an even stroke
 * as heavy as the capital thin (0.86 of the stem at Regular, thinning with weight as theirs
 * do), running down at 52° from inside the counter, where it is cut level at 0.30 of the
 * capital, to a level cut 0.1 of it below the baseline. A tail that crosses its bowl meets no
 * counter at a joint, so it keeps no neck: it is free at both ends.
 */
function Q(m: Metrics, xo: number): Body {
  const o = O(m, xo);
  const box = capBox(m, xo, oWidth(m));
  const p = ovalAt(oval(box.x0, box.x1, box.y0, box.y1, m.t), -66);
  const a = -52;
  const run = (y: number) => p.x + (p.y - y) / Math.tan((-a * Math.PI) / 180);
  const top = m.cap * 0.3 + 6 * m.heavy;
  const foot = -m.cap * 0.1 + 10 * m.heavy;
  const tail: Stroke = {
    role: 'tail',
    ribs: [cut(run(top), top, a, m.capThin, 0, { line: true, joint: 'free', terminal: 'diagonal' }), cut(run(foot), foot, a, m.capThin, 0, { joint: 'free', terminal: 'diagonal' })],
  };
  return { strokes: [...o.strokes, tail], x1: o.x1 };
}

/** D, wide: 1.12 H, a stem and a plate as tall as the capital, its right side the O's. */
function D(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + body(m) * 1.12;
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
  const xUp = x0 + body(m) * 0.9 * 0.93;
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

/**
 * R: P's bowl on the stem, and a leg that kicks. It leaves the bowl's lower bar well inside it and steepens on the way to a
 * foot past the bowl's edge, 0.99 H from the stem, taking weight as it goes: it is 0.84 as wide where it leaves.
 */
export function R(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = plateBar(m);
  const yBowl = bowlBar(m, 0.465) - t / 2;
  const bowl = ends(plate(m, x0 + s / 2, yBowl, m.cap, x0 + body(m) * 0.86, t, heavier(m, capBowl, 0.95, -0.04), 0.64, 0.88), ['buried', 0], ['buried', 0]);
  const xFoot = x0 + body(m) * 0.99;
  const wl = heavier(m, (k) => k.capStem, 1.0, -0.06);
  const hw = wl / Math.sin((66 * Math.PI) / 180);
  const xt = x0 + body(m) * (0.38 - 0.05 * m.heavy);
  const lt = (wl * 0.84) / Math.sin((52 * Math.PI) / 180);
  const yt = yBowl + t * 0.6;
  // Each side leaves a little flatter than the way it has to go, and lands steeper: the leg bends one way at every weight.
  const way = (Math.atan2(-yt, xFoot - hw / 2 - xt - lt / 2) * 180) / Math.PI;
  const kick: Stroke = {
    role: 'diagonal',
    fair: false,
    ribs: [
      { l: S(xt + lt, yt, way + 3, 0.5), r: S(xt, yt, way + 3, 0.5), round: 0, joint: 'buried', meets: 1 },
      { l: S(xFoot, 0, way - 10, 0.5), r: S(xFoot - hw, 0, way - 10, 0.5), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stem(x0, 0, m.cap, s), bowl, kick], x1: xFoot };
}

/** S, narrow: 0.88 H, s at capital size, its spine at 18°, 3° flatter at Black. */
function Sc(m: Metrics, x0: number): Body {
  const w = body(m) * 0.88;
  const stroke = serpentine(
    m,
    { x0, x1: x0 + w, y0: -m.capO, y1: m.cap + m.capO },
    heavier(m, capBowl, 0.91, -0.02),
    heavier(m, (k) => k.capThin, 0.96, -0.05),
    heavier(m, (k) => k.capStem, 0.9, -0.16),
    { spine: 18 - 3 * m.heavy, waist: 0.522 - 0.005 * m.heavy, upper: 0.925 },
  );
  return { strokes: [stroke], x1: x0 + w };
}

/** U: one stroke down the left, round the bottom, and up the right. */
function U(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xr = x0 + s + m.capCounter;
  const cx = (x0 + xr + s) / 2;
  const turn = (xr - x0) * 0.5;
  const inside = { tl: m.ti, tr: m.t };
  const stroke: Stroke = {
    role: 'hook',
    ribs: [
      rib(x0 + s / 2, m.cap, 270, s, { ...inside, line: true, joint: 'free', terminal: 'stem' }),
      rib(x0 + s / 2, turn, 270, s, inside),
      rib(cx, -m.capO + m.capThin / 2, 0, m.capThin, inside),
      rib(xr + s / 2, turn, 90, s, { ...inside, line: true }),
      rib(xr + s / 2, m.cap, 90, s, { ...inside, joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [stroke], x1: xr + s };
}

/**
 * J: a stem that curls left under its whole width into a bowl's end, as g's tail does: at θ,
 * cut level, not a flat foot. The curl is U's left half, turning where U's does; its counter is
 * 0.58 of H's, so a curl as heavy as the stem keeps one at Black. The J is 0.73 H wide at Regular
 * and 0.86 at Black, as Helvetica's and SF's widen with weight.
 */
function J(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xs = x0 + s + m.capCounter * 0.58;
  return { strokes: [curl(m, { x0, xs, top: m.cap, cy: (s + m.capCounter) * 0.5, bot: -m.capO, stem: s, thin: m.capThin })], x1: xs + s };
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
  const left = toPoint(ends(diagonal(x0 + hw / 2, 0, cx, m.cap, wd, { start: 0, end: 0 }), 'free', ['mitre', 1]), 1, pt);
  const right = toPoint(ends(diagonal(cx, m.cap, x0 + body - hw / 2, 0, wd, { start: 0, end: 0 }), ['mitre', 0], 'free'), 0, pt);
  const yBar = m.cap * 0.27;
  const inset = (body / 2) * (yBar / m.cap);
  return { strokes: [left, right, ends(bar(x0 + inset + hw * 0.4, x0 + body - inset - hw * 0.4, yBar, cbar(m) * 0.95, { left: 0, right: 0 }), ['buried', 0], ['buried', 1])], x1: x0 + body };
}

function V(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.95) * 1.06;
  const pt = pointThin(m, 0.95);
  const body = capDiag(m, 1.18);
  const cx = x0 + body / 2;
  const hw = across(wd, body / 2, m.cap);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.cap, cx, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      toPoint(ends(diagonal(cx, 0, x0 + body - hw / 2, m.cap, wd, { start: 0 }), ['mitre', 0]), 0, pt),
    ],
    x1: x0 + body,
  };
}

function W(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.88) * 1.06;
  const pt = pointThin(m, 0.88);
  const body = capDiag(m, 1.62);
  const q = body / 4;
  const hw = across(wd, q, m.cap);
  const mid = x0 + body / 2;
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.cap, x0 + q, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      both(ends(diagonal(x0 + q, 0, mid, m.cap, wd, { start: 0, end: [m.round, 0] }), ['mitre', 0], ['mitre', 2])),
      both(ends(diagonal(mid, m.cap, x0 + 3 * q, 0, wd, { start: [0, m.round], end: 0 }), ['mitre', 1], ['mitre', 3])),
      toPoint(ends(diagonal(x0 + 3 * q, 0, x0 + body - hw / 2, m.cap, wd, { start: 0 }), ['mitre', 2]), 0, pt),
    ],
    x1: x0 + body,
  };
}

/** X: two diagonals crossing at the middle, each thinning there as at a point. */
function X(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.94) * 1.06;
  const body = capDiag(m, 1.16);
  const hw = across(wd, body, m.cap);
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

function K(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = diagW(m, 0.94) * 1.06;
  const reach = body(m) - s + 60 * m.light;
  const join = m.cap * 0.36;
  const armTop = x0 + s + reach;
  const hw = across(wd, reach, m.cap - join);
  const armX = armTop - hw / 2;
  const at = 0.44;
  const lx = x0 + s / 2 + (armX - x0 - s / 2) * at;
  const ly = join + (m.cap - join) * at - wd * 0.12;
  const footX = armTop + hw * 0.04 - hw / 2;
  const a0 = (Math.atan2(-ly, footX - lx) * 180) / Math.PI;
  const legW0 = heavier(m, () => wd, 0.88, -0.1);
  const leg: Stroke = { role: 'diagonal', ribs: [rib(lx, ly, a0, legW0, { line: true, round: 0, joint: 'buried', meets: 1 }), cut(footX, 0, a0, wd * 1.01, 0, { joint: 'free', terminal: 'diagonal' })] };
  return { strokes: [stem(x0, 0, m.cap, s), ends(diagonal(armX, m.cap, x0 + s / 2, join, wd, { end: 'square' }), 'free', ['buried', 0]), leg], x1: armTop };
}

/** M, 1.29 H, widening to 1.33 at Black as Geist's and Helvetica's do: plumb stems, and diagonals meeting at the baseline. */
export function M(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = diagW(m, 0.88) * 1.06;
  const inner = heavier(m, body, 1.29, 0.04) - 2 * s + 40 * m.light;
  const x1 = x0 + s + inner;
  const cx = x0 + s + inner / 2;
  // Each diagonal is cut level with its stem's top, its outer edge on the stem's outer edge.
  const hw = across(wd, cx - x0, m.cap);
  return {
    strokes: [
      stem(x0, 0, m.cap, s),
      stem(x1, 0, m.cap, s),
      toPoint(ends(diagonal(x0 + hw / 2, m.cap, cx, 0, wd, { start: 0, end: 0 }), ['buried', 0], ['mitre', 3]), 1, pointThin(m, 0.88)),
      toPoint(ends(diagonal(cx, 0, x1 + s - hw / 2, m.cap, wd, { start: 0, end: 0 }), ['mitre', 2], ['buried', 1]), 0, pointThin(m, 0.88)),
    ],
    x1: x1 + s,
  };
}

function N(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const wd = diagW(m, 0.9) * 1.06;
  const x1 = x0 + body(m) * 1.04 - s;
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
  const c = across(w0, body - w0, m.cap - t);
  const dx = body - c;
  const a = (Math.atan2(-dy, -dx) * 180) / Math.PI;
  const g = (gradeShift(m) * Math.hypot(dx, dy)) / dy;
  const inBar = (t * 0.5 * dx) / dy;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x1 - g, yHi, a), r: S(x1 - c - g + inBar, yHi + t * 0.5, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + c + g - inBar, yLo - t * 0.5, a), r: S(x0 + g, yLo, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [
      diag,
      bar(x0 + body * 0.04, x1, m.cap - t / 2, t, { right: [m.round, 0] }),
      bar(x0, x1, t / 2, t, { left: [0, m.round] }),
    ],
    x1,
  };
}

const CAPS: Record<string, (m: Metrics, x0: number) => Body> = { A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S: Sc, T, U, V, W, X, Y, Z };

/** The capitals, in the font's order. */
export const CAPITALS: Glyph<Metrics>[] = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: CAPS[ch] }));
