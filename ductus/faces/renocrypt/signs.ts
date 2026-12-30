/**
 * Renocrypt's signs: the rest of Basic Latin. Math signs share the figures' tabular advance
 * and stand on one axis, so `12+34=46` aligns; brackets and bars share one extent. Where two
 * arms meet in a point (< > ^), each ends in a cut through the point, so they mitre exactly,
 * as 1's flag meets its stem. The signs drawn from a stem (& @ { } %) gain weight more slowly
 * than it, and their bodies widen as the weight rises, so heavy weights keep their counters.
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, flop, oval, ovalAt, rib, shift, stem, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { tick } from './letters.ts';
import { ballR, bowlEnd, bowlRight, bulb, crossing, disc, fair, loop, pipe, point, pointThin, serpentine } from './parts.ts';
import { heavier, type Metrics } from './space.ts';

const deg = (dy: number, dx: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
const body = (m: Metrics) => 2 * m.capStem + m.capCounter;
/** The math axis: the figures' middle, where + − = < > ~ centre. */
const axis = (m: Metrics) => m.cap * 0.47;
export { axis as mathAxis };
/** Horizontal and vertical strokes of the math signs: the hyphen's thin, a lighter stem. */
export const mThin = (m: Metrics) => m.thin * 1.08;
export const mStem = (m: Metrics) => m.stem * 0.9;
/** Half the drawn width of a math sign: a share of the tabular width. */
export const half = (m: Metrics) => m.tabular * 0.34;
/** Brackets, bars and slashes reach from here to here. */
const reach = (m: Metrics) => ({ top: m.asc + 24, bot: m.desc * 0.82 });
const inside = (m: Metrics) => ({ tl: m.ti, tr: m.t });

/** A straight arm, cut square at both ends, or cut through a given angle at its start. Both ends free until `ends` says otherwise. */
export function arm(x0: number, y0: number, x1: number, y1: number, w: number, startCut?: number): Stroke {
  const a = deg(y1 - y0, x1 - x0);
  const free = { joint: 'free', terminal: 'diagonal' } as const;
  const start: Rib = startCut === undefined ? rib(x0, y0, a, w, { round: 0, ...free }) : cut(x0, y0, a, w, startCut, { round: 0, ...free });
  return { role: 'diagonal', ribs: [{ ...start, line: true }, cut(x1, y1, a, w, a + 90, free)] };
}

// Math ————————————————————————————————————————————————————————————————————

function plus(m: Metrics, x0: number): Body {
  const cx = x0 + half(m);
  const h = half(m);
  const y = axis(m);
  return { strokes: [bar(cx - h, cx + h, y, mThin(m)), stem(cx - mStem(m) / 2, y - h, y + h, mStem(m))], x1: cx + h };
}

function minus(m: Metrics, x0: number): Body {
  const h = half(m);
  return { strokes: [bar(x0, x0 + 2 * h, axis(m), mThin(m))], x1: x0 + 2 * h };
}

/** ×: two 45° diagonals centred on the math axis, thinning at the crossing so Black stays crisp. */
function multiply(m: Metrics, x0: number): Body {
  const r = half(m) * 0.8;
  const cx = x0 + r;
  const y = axis(m);
  const w = heavier(m, mThin, 1.02, -0.06);
  const free = { joint: 'free' as const, terminal: 'diagonal' as const };
  const crossDiag = (dx: number, dy: number): Stroke => {
    const a = deg(dy, dx);
    const s: Stroke = {
      role: 'diagonal',
      ribs: [rib(cx - dx, y - dy, a, w, { line: true, ...free }), rib(cx + dx, y + dy, a, w, free)],
    };
    return crossing(s, y, w, pointThin(m, 0.9));
  };
  return { strokes: [crossDiag(r, r), crossDiag(r, -r)], x1: cx + r };
}

function equal(m: Metrics, x0: number): Body {
  const cx = x0 + half(m);
  const h = half(m);
  const gap = h * 0.36 + mThin(m) / 2;
  return { strokes: [bar(cx - h, cx + h, axis(m) + gap, mThin(m)), bar(cx - h, cx + h, axis(m) - gap, mThin(m))], x1: cx + h };
}

/** <: two arms whose level cuts meet at the point, so they mitre there exactly. */
function less(m: Metrics, x0: number): Body {
  const cx = x0 + half(m);
  const h = half(m);
  const y = axis(m);
  const w = m.stem * 0.84;
  const rise = h * 0.8;
  const tip = across(w, 2 * h, rise);
  const xt = cx - h + tip / 2;
  return { strokes: [ends(arm(xt, y, cx + h, y + rise, w, 0), ['mitre', 1]), ends(arm(xt, y, cx + h, y - rise, w, 0), ['mitre', 0])], x1: cx + h };
}

/** ~: one smooth wave about the math axis, cut plumb at both ends as Helvetica Neue's and Geist's. */
function asciitilde(m: Metrics, x0: number): Body {
  const h = m.tabular * 0.39;
  const cx = x0 + h;
  const amp = h * 0.28;
  const y = axis(m);
  const w = heavier(m, mThin, 1.06, -0.14);
  const aEnd = 48;
  // Pass wEnd scaled by cos(aEnd) so the plumb cut's vertical height stays strictly 1.08·w.
  const wEnd = w * 1.08 * Math.cos((aEnd * Math.PI) / 180);
  const t = { t: 0.62 };
  const end = { ...t, round: m.round * 0.6, joint: 'free' as const, terminal: 'curve' as const };
  const wave: Stroke = {
    role: 'spine',
    ribs: [
      cut(cx - h, y - amp * 0.55, aEnd, wEnd, 90, end),
      rib(cx - h * 0.42, y + amp, 0, w, { tin: 0.62, tout: 0.95 }),
      rib(cx, y, -32, w * 1.08, { t: 0.35 }),
      rib(cx + h * 0.42, y - amp, 0, w, { tin: 0.95, tout: 0.62 }),
      cut(cx + h, y + amp * 0.55, aEnd, wEnd, 90, end),
    ],
  };
  return { strokes: [fair(m, wave, { free: { 1: [h * 0.1, 0], 2: [0, 6], 3: [h * 0.1, 0] } })], x1: cx + h };
}

/** ←: chevron head mitred on a level cut at the tip, with a horizontal shaft on the math axis. */
export function arrowleft(m: Metrics, x0: number): Body {
  const y = axis(m);
  const W = body(m) * 1.24;
  const t = mThin(m);
  const w = heavier(m, (k) => k.stem, 0.84, -0.14);
  const d = m.cap * 0.29;
  const tip = across(w, d, d);
  const xt = x0 + tip / 2;
  return {
    strokes: [
      ends(arm(xt, y, xt + d, y + d, w, 0), ['mitre', 1]),
      ends(arm(xt, y, xt + d, y - d, w, 0), ['mitre', 0]),
      ends(bar(xt + w * 0.4, x0 + W, y, t), ['buried', 0]),
    ],
    x1: x0 + W,
  };
}

// Marks ———————————————————————————————————————————————————————————————————

/** ^: two arms meeting under a point at the capital height, cut plumb through it. */
function asciicircum(m: Metrics, x0: number): Body {
  const h = half(m) * 0.92;
  const cx = x0 + h;
  const w = m.stem * 0.82;
  const yFoot = m.cap * 0.44;
  const dx = h;
  const dy = m.cap - yFoot;
  const v = (w * Math.hypot(dx, dy)) / dx;
  const yA = m.cap - v / 2;
  const leg = (s: 1 | -1, other: number): Stroke => {
    const a = deg(yFoot - yA, s * dx);
    return {
      role: 'diagonal',
      ribs: [{ ...cut(cx, yA, a, w, 90, { round: 0, joint: 'mitre', meets: other }), line: true }, cut(cx + s * dx, yFoot, a, w, 0, { joint: 'free', terminal: 'diagonal' })],
    };
  };
  return { strokes: [leg(-1, 1), leg(1, 0)], x1: cx + h };
}

function grave(m: Metrics, x0: number): Body {
  const w = m.stem * 0.86;
  const len = (m.asc - m.xh) * 0.62;
  const dx = len * 0.62;
  const yTop = m.asc - 6;
  return { strokes: [arm(x0 + w / 2, yTop, x0 + w / 2 + dx, yTop - len, w)], x1: x0 + w + dx };
}

/** ": two of the quote's marks, closer than the space around them, so they read as one sign. */
function quotedbl(m: Metrics, x0: number): Body {
  const first = tick(m, x0);
  const second = tick(m, x0 + first.mid + m.markGap);
  return { strokes: [first.stroke, second.stroke], x1: x0 + first.mid + m.markGap + second.w };
}

/**
 * *: five inward-tapering arms from the centre, cut square at their outer tips. Tapering toward
 * the hub preserves sharp white V-notches between the arms even at Black 900.
 */
function asterisk(m: Metrics, x0: number): Body {
  const L = m.cap * 0.225 + 24 * m.heavy;
  const wOut = heavier(m, (k) => k.stem, 0.84, -0.14);
  const wIn = heavier(m, (k) => k.stem, 0.46, -0.18);
  const cx = x0 + L * 0.96;
  const cy = m.cap + m.capO - L * 0.96;
  const arms = [90, 18, -54, -126, 162].map((a, i) => {
    const r = (a * Math.PI) / 180;
    const tx = cx + L * Math.cos(r);
    const ty = cy + L * Math.sin(r);
    const stroke: Stroke = {
      role: 'diagonal',
      ribs: [
        rib(cx, cy, a, wIn, { line: true, round: 0, joint: 'buried', meets: i === 0 ? 1 : 0 }),
        cut(tx, ty, a, wOut, a + 90, { joint: 'free', terminal: 'diagonal' }),
      ],
    };
    return stroke;
  });
  return { strokes: arms, x1: cx + L * 0.96 };
}

function underscore(m: Metrics, x0: number): Body {
  const len = m.tabular * 0.86;
  return { strokes: [bar(x0, x0 + len, m.desc * 0.6, mThin(m))], x1: x0 + len };
}

// Bars, slashes, brackets ——————————————————————————————————————————————————

function barGlyph(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const s = m.stem * 0.92;
  return { strokes: [stem(x0, bot, top, s)], x1: x0 + s };
}

function slash(m: Metrics, xl: number): Body {
  const top = m.asc;
  const bot = m.desc * 0.6;
  const w = m.stem * 0.9;
  const dx = (top - bot) * 0.34;
  const acr = across(w, dx, top - bot);
  const x0 = xl + acr / 2;
  return { strokes: [diagonal(x0, bot, x0 + dx, top, w)], x1: x0 + dx + acr / 2 };
}

function bracketleft(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const s = m.stem * 0.96;
  const t = m.thin;
  // Heavy, the arms lengthen, so they stay arms rather than square blocks.
  const len = s + m.counter * 0.3 + 50 * m.heavy;
  return {
    strokes: [stem(x0, bot, top, s), ends(bar(x0 + s / 2, x0 + len, top - t / 2, t), ['buried', 0]), ends(bar(x0 + s / 2, x0 + len, bot + t / 2, t), ['buried', 0])],
    x1: x0 + len,
  };
}

/** (: one curve, full in the middle, its ends cut level. */
function parenleft(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const s = m.stem * 0.98;
  const e = s * 0.8;
  const depth = s * 0.3 + m.counter * 0.36;
  const xEnd = x0 + s / 2 + depth;
  const mid = (top + bot) / 2;
  const t = { t: 0.6 };
  return {
    strokes: [{ role: 'curve', ribs: [cut(xEnd, top, 232, e, 0, { ...t, joint: 'free', terminal: 'curve' }), rib(x0 + s / 2, mid, 270, s, t), cut(xEnd, bot, 308, e, 0, { ...t, joint: 'free', terminal: 'curve' })] }],
    x1: xEnd + e * 0.6,
  };
}

/**
 * {: two halves, each with a generous curved horizontal arm into a taut stem that sweeps out
 * into a crisp central beak. Keeping the beak slim and the arms generous prevents the brace
 * from turning into a boxy bracket at Thin or a chunky anvil at Black.
 */
function braceleft(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const mid = (top + bot) / 2;
  const s = heavier(m, (k) => k.stem, 0.88, -0.14);
  const t = heavier(m, (k) => k.thin, 0.96, -0.1);
  const beak = 62 + s * 0.34 + 14 * m.light - 6 * m.heavy;
  const r = 64 + m.stem * 0.16 - 18 * m.heavy;
  const xS = x0 + beak + s / 2;
  const xR = xS + s / 2 + r + 38 + s * 0.1;
  const h = heavier(m, (k) => k.thin, 0.68, -0.14) + 4;
  const lap = 3 + m.stem * 0.01;
  const upper: Stroke = {
    role: 'curve',
    ribs: [
      rib(xR, top - t / 2, 180, t, { line: true, joint: 'free', terminal: 'bar' }),
      rib(xS + s / 2 + r * 0.65, top - t / 2, 180, t),
      rib(xS, top - t - r, 270, s, { line: true }),
      rib(xS, mid - lap + h + beak * 0.82 + s * 0.24, 270, s),
      { l: S(x0, mid - lap, 180, 0.58), r: S(x0, mid - lap + h, 180, 0.58), round: [0, m.round], joint: 'mitre', meets: 1 },
    ],
  };
  const lower = ends(flop({ strokes: [upper], advance: 0 }, mid).strokes[0], undefined, ['mitre', 0]);
  return { strokes: [upper, lower], x1: xR };
}

// Symbols —————————————————————————————————————————————————————————————————

/** #: two leaning stems and two bars, as wide as a figure. */
function numbersign(m: Metrics, x0: number): Body {
  // Its bars reach across 0.8 of the tabular width, the stems at 0.26 and 0.54 of it in from their left.
  const F = m.tabular;
  const h = m.cap * 0.92;
  const lean = h * 0.12;
  const w = m.stem * 0.86;
  const t = mThin(m);
  const xa = x0 + F * 0.26;
  const xb = x0 + F * 0.54;
  const yLo = h * 0.32;
  const yHi = h * 0.66;
  const v = (x: number) => diagonal(x - lean / 2, 0, x + lean / 2, h, w);
  return { strokes: [v(xa), v(xb), bar(x0 + F * 0.02, x0 + F * 0.8, yHi, t), bar(x0, x0 + F * 0.78, yLo, t)], x1: x0 + F * 0.8 };
}

/** $: an S a little under the capitals, and one bar through it from well above to well below. */
function dollar(m: Metrics, x0: number): Body {
  const w = m.tabular * (0.84 + 0.04 * m.heavy);
  const sStroke = serpentine(
    m,
    { x0, x1: x0 + w, y0: -m.capO, y1: m.cap * 0.965 },
    heavier(m, (k) => k.capStem * 0.96, 0.9, -0.05),
    heavier(m, (k) => k.capThin, 0.93, -0.1),
    heavier(m, (k) => k.capStem, 0.86, -0.18),
    { spine: 18 - 3 * m.heavy, waist: 0.522 - 0.005 * m.heavy, upper: 0.925 },
  );
  const v = heavier(m, (k) => k.capStem, 0.65, -0.06);
  return { strokes: [sStroke, stem(x0 + w * 0.506 - v / 2, -m.cap * 0.16, m.cap * 1.103, v)], x1: x0 + w };
}

/** %: two tall noughts, the upper hung under the capitals' height and the lower on the line, and a thin steep slash between them. */
function percent(m: Metrics, x0: number): Body {
  const rh = m.cap * 0.594;
  const rw = m.cap * 0.392 + 58 * m.heavy;
  const W = rw * 2 + m.cap * 0.245 - 20 * m.heavy;
  const side = heavier(m, (k) => k.stem, 0.84, -0.06);
  const rThin = heavier(m, (k) => k.thin, 0.76, -0.16);
  const ring = (bx: number, by: number): Stroke => {
    const box: Box = { x0: bx, x1: bx + rw, y0: by, y1: by + rh };
    return loop(m, box, inset(box, side, rThin));
  };
  const w = heavier(m, (k) => k.stem, 0.62, -0.17);
  return {
    strokes: [ring(x0, m.cap * 0.965 - rh), ring(x0 + W - rw, -m.capO), diagonal(x0 + W * 0.258, 0, x0 + W * 0.735, m.cap * 0.95, w)],
    x1: x0 + W,
  };
}

/** ?: a hook taller than the capitals that sweeps back to its neck and ends there on a corner, over a round point. */
function question(m: Metrics, x0: number): Body {
  const W = heavier(m, body, 0.77, 0.06);
  const x1 = x0 + W;
  const s = heavier(m, (k) => k.capStem, 0.84, -0.12);
  const sd = heavier(m, (k) => k.capStem, 0.96, -0.12);
  const th = heavier(m, (k) => k.capThin, 0.92, -0.14);
  const top = m.cap * 1.081;
  const { outer, inner } = ovals(m, { x0, x1, y0: top - m.cap * 0.62, y1: top }, sd, th);
  const xl = x0 + W * (0.36 + 0.06 * m.light - 0.05 * m.heavy);
  const corner = m.cap * (0.555 + 0.035 * m.heavy);
  const hook: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { l: S(xl, corner, 25, 0.5), r: S(xl, corner - s * 1.06, 27, 0.5), joint: 'free', terminal: 'curve', round: 0 },
      rib(x1 - sd / 2, m.cap * (0.8 + 0.01 * m.heavy), 90, sd, inside(m)),
      { l: S(inner.cx, top - th, 180, m.ti), r: S(outer.cx, top, 180, m.t) },
      bowlEnd(m, inner, outer, { kind: 'bowl', at: [-1, 1], side: sd, innerLeft: true }),
    ],
  };
  const neck = stem(xl, m.cap * (0.25 + 0.055 * m.heavy), corner - s * 0.32, s);
  return { strokes: [fair(m, hook, { free: { 1: [m.cap * 0.05, 0], 2: [W * 0.05, 0] } }), ends(neck, 'free', ['buried', 0]), point(m, xl + s / 2, 0)], x1 };
}


/**
 * &: one pen from the foot at the right, up its leg at 45°, over a small loop, down through the leg and round a lower bowl twice as
 * wide, and up to an arm that stands open as high as the x-height's middle. In the slab the arm ends sooner, under a bar.
 */
function ampersand(m: Metrics, x0: number): Body {
  const W = body(m) * 0.94 + 24 + 40 * m.heavy;
  const top = m.cap + m.capO;
  const side = heavier(m, (k) => k.capStem, 0.9, -0.08);
  const low = heavier(m, (k) => k.capStem, 0.96, -0.02);
  const th = heavier(m, (k) => k.capThin, 0.95, -0.14);
  const leg = heavier(m, (k) => k.capStem, 0.9, -0.1);
  const thread = heavier(m, (k) => k.capThin, 0.9, -0.12);
  const arm = heavier(m, (k) => k.capStem, 0.86, -0.12);
  const X = { x: x0 + W * (0.312 + 0.024 * m.heavy), y: m.cap * 0.528 };
  const foot = m.flare ? x0 + W * 0.845 : x0 + W - (leg * Math.SQRT2) / 2;
  const [l0, l1] = [x0 + W * 0.108, x0 + W * (0.682 + 0.03 * m.heavy)];
  const [cx, yLoop] = [(l0 + l1) / 2 + W * 0.012, m.cap * (0.79 - 0.03 * m.heavy)];
  const right: Rib = { ...rib(l1 - side / 2, yLoop, 270, side, { tl: m.t, tr: m.ti }), round: 0, joint: 'buried' };
  // The leg is straight to the line from where the thread has crossed it.
  const straight = { x: m.flare ? foot - m.cap * 0.2 : X.x + W * 0.05, y: 0 };
  straight.y = foot - straight.x;
  // The serif's leg runs on along the line and up to a blade, and its arm goes over into a ball.
  const R = ballR(m, 1.05);
  const [bx, by] = [x0 + W * 0.915, m.cap * 0.59];
  const down: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      m.flare ? { l: S(x0 + W, m.cap * 0.27, 266, 0.9), r: S(x0 + W - m.stem * 0.36, m.cap * 0.27, 262, 0.9), joint: 'free', terminal: 'diagonal' } : cut(foot, 0, 135, leg, 0, { joint: 'free', terminal: 'diagonal' }),
      rib(straight.x, straight.y, 135, leg, { tl: m.ti, tr: m.t }),
      rib(l0 + side / 2, yLoop + m.cap * 0.01, 90, side, { tl: m.ti, tr: m.t }),
      { l: S(cx, top, 0, m.t), r: S(cx, top - th, 0, m.ti) },
      { ...right, meets: 1 },
    ],
  };
  const yb = m.cap * 0.222;
  // Where the bowl's far side crosses the leg, and where the arm ends.
  const Y = { x: x0 + W * (0.752 - 0.012 * m.heavy - 0.09 * m.flare), y: m.cap * (0.225 + 0.075 * m.flare) };
  const end = { x: x0 + W * (0.93 - 0.05 * m.heavy - 0.035 * m.slab), y: m.cap * (0.553 - 0.095 * m.slab) };
  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { ...right, meets: 0 },
      rib(X.x, X.y, 209, thread, { ...inside(m), tin: 0.6, tout: 0.6 }),
      rib(x0 + low / 2, yb, 270, low, { tl: m.ti, tr: m.t }),
      { l: S(x0 + W * 0.385, -m.capO + th, 0, m.ti), r: S(x0 + W * 0.375, -m.capO, 0, m.t) },
      rib(Y.x, Y.y, 52 + 8 * m.flare, m.flare ? thread * 1.7 : (thread + arm) / 2, { ...inside(m), tin: 0.6, tout: 0.6 }),
      cut(end.x, end.y, 79 - 4 * m.slab, arm, m.slab ? 0 : -11, { ...inside(m), joint: 'free', terminal: 'curve' }),
    ],
  };
  // The arm's bar: in the sans a sliver inside the arm.
  const t = m.serif * 0.86;
  const over: Stroke = { role: 'bar', fair: false, ungraded: true, ribs: (m.slab ? [end.x - arm * 0.5 - 0.115 * W, x0 + W - 1] : m.flare ? [bx - 9, bx + 9] : [end.x - arm * 0.2, end.x + arm * 0.1]).map((x) => rib(x, m.slab ? end.y + t / 2 - 2 : m.flare ? by : end.y - arm * 0.5, 0, m.slab ? t : t * 0.3, { round: 0, joint: 'free', terminal: 'bar', line: true })) };
  const slide = { 1: [W * 0.02, 6], 2: [m.cap * 0.03, 0], 3: [W * 0.04, 0], 4: [W * 0.02, 6] } as const;
  const round = m.flare ? fair(m, { ...bowl, ribs: bowl.ribs.slice(0, 5) }, { free: { 1: slide[1], 2: slide[2], 3: slide[3] } }) : fair(m, bowl, { free: slide });
  if (m.flare) {
    const y = round.ribs[4];
    round.ribs.splice(4, 1, { ...y, l: { ...y.l, tout: 0.6 }, r: { ...y.r, tout: 0.6 } }, bulb(S(bx + R, by, 270, 0.7), S(bx - R * (0.3 - 0.6 * m.light), by - R * (0.55 + 0.25 * m.light), 350 + 30 * m.light, 0.6)));
  }
  return { strokes: [fair(m, down, { free: { 2: [m.cap * 0.03, 0], 3: [W * 0.03, 0] } }), round, over, m.flare ? { ...disc(bx, by, 2 * R), role: 'curve' } : { ...disc(end.x, end.y - arm * 0.45, 11 + arm * 0.1), role: 'curve' }], x1: x0 + W };
}

/**
 * ampersand.ss01 ("Et" ampersand): a refined modernist Swiss Et ligature (Tschichold / Neue Haas
 * convention). An open rounded cursive E shares its middle tongue with an integrated asymmetric
 * lowercase t whose bent pipe sweeps cleanly right along the baseline — never a symmetrical "+".
 */
export function ampersandEt(m: Metrics, x0: number): Body {
  const W = body(m) * 1.16 + 48 * m.heavy;
  const sd = heavier(m, (k) => k.capStem, 0.95, -0.15);
  const sdU = sd * 0.92;
  const th = heavier(m, (k) => k.capThin, 0.92, -0.15);
  const tm = heavier(m, (k) => k.capThin, 0.86, -0.15);
  const top = m.cap + m.capO;
  // It runs on into the t's foot, so it stands on the line as that does.
  const bot = 0;
  const yMid = m.cap * (0.525 - 0.015 * m.heavy);
  const sT = heavier(m, (k) => k.capStem, 0.9, -0.16);
  const xT = x0 + W * (0.66 - 0.01 * m.heavy);
  // Keep E's upper hood well left of t's stem (`0.56W` vs `0.66W`) and t's top at `0.65 cap` so
  // generous open white separates the upper terminal from t even at wght=900, APRT=0.
  const up: Box = { x0: x0 + W * 0.04, x1: x0 + W * 0.56, y0: yMid - tm / 2, y1: top };
  const U = ovals(m, up, sdU, th);
  const fullU = ovals(m, { x0: up.x0, x1: up.x1, y0: m.cap * 0.14, y1: top }, sdU, th);
  const xWaist = x0 + W * 0.39;
  // Upper hood of E: unobstructed upper-right bowlEnd sweeping over crown and into waist.
  const upper: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      bowlEnd(m, fullU.inner, fullU.outer, { at: [1, 1], side: sdU, innerLeft: true }),
      { l: S(U.inner.cx, top - th, 180, m.ti), r: S(U.outer.cx, top, 180, m.t) },
      { l: S(up.x0 + sdU, (up.y0 + up.y1) / 2, 270, m.ti), r: S(up.x0, (up.y0 + up.y1) / 2, 270, m.t) },
      { l: S(xWaist - W * 0.08, yMid + tm / 2, 0, 0.56, m.ti), r: S(xWaist - W * 0.12, yMid - tm * 0.34, 15, 0.54, m.t) },
      rib(xWaist, yMid, 0, tm, { ...inside(m), round: 0, joint: 'buried', meets: 1 }),
    ],
  };
  const turn = m.cap * 0.12 + sT * 0.5;
  // The E's lower bowl runs on along the line until the t's foot has finished its turn, so the two stand on one level.
  const lo: Box = { x0, x1: xT + sT * 0.5, y0: bot, y1: yMid + tm / 2 };
  const L = ovals(m, lo, sd, th);
  const lower: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      rib(xWaist, yMid, 180, tm, { ...inside(m), round: 0, joint: 'buried', meets: 3 }),
      { l: S(xWaist - W * 0.08, yMid - tm / 2, 180, m.ti, 0.56), r: S(xWaist - W * 0.14, yMid + tm * 0.34, 195, m.t, 0.54) },
      { l: S(lo.x0 + sd, (lo.y0 + lo.y1) / 2, 270, m.ti), r: S(lo.x0, (lo.y0 + lo.y1) / 2, 270, m.t) },
      { l: S(L.inner.cx, bot + th, 0, m.ti), r: S(L.outer.cx, bot, 0, m.t) },
      { l: S(xT + turn, th, 0, 0.52), r: S(xT + turn, 0, 0, 0.52), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  // Asymmetric lowercase t: rises cleanly to 0.65 cap and bends right along baseline.
  const reach = x0 + W - (xT + sT);
  const tHook = pipe(m, { xs: xT, base: 0, top: m.cap * 0.65, reach, stem: sT, thin: th, turn });
  // Shared waist bar bridging E's tongue seamlessly through t's stem as t's crossbar.
  const cross = ends(bar(xWaist - W * 0.04, x0 + W * 0.96, yMid, tm), ['buried', 1], 'free');
  return { strokes: [upper, lower, tHook, cross], x1: x0 + W };
}

/**
 * @: a taut single-storey a cradled in an open ring that wraps cleanly under the baseline to
 * -40°. Heavy, both ring and inner a slim down while the body widens so the inner counter and
 * right turn channel stay crisp and open through Black 900.
 */
function at(m: Metrics, x0: number): Body {
  const yb = m.desc * 0.4 - 12 * m.heavy;
  const yt = m.cap + m.capO;
  const width = (k: Metrics) => (k.cap + k.capO - k.desc * 0.4 + 12 * k.heavy) * 0.99 + 112 * k.heavy;
  const W = width(m);
  const x1 = x0 + W;
  const sd = heavier(m, (k) => k.stem, 0.86, -0.22);
  const th = heavier(m, (k) => k.thin, 0.86, -0.2);
  const R: Box = { x0, x1, y0: yb, y1: yt };
  const { outer, inner } = ovals(m, R, sd, th);
  const cy = (yb + yt) / 2;
  const hA = m.xh * (0.76 - 0.04 * m.heavy);
  const yA = cy - hA / 2 + m.cap * 0.03;
  const sA = heavier(m, (k) => k.stem, 0.86, -0.24);
  const thA = heavier(m, (k) => k.thin, 0.86, -0.22);
  const xa0 = x0 + heavier(m, width, 0.255, -0.02);
  const xs = x0 + heavier(m, width, 0.605, -0.025);
  const bowl = bowlRight(m, xa0, xs, { xh: hA, stem: sA, side: sA * 1.02, thin: thA });
  const a: Stroke = { ...bowl, ribs: bowl.ribs.map((r) => ({ ...r, l: { ...r.l, y: r.l.y + yA }, r: { ...r.r, y: r.r.y + yA } })) };
  const uw = heavier(m, (k) => k.thin, 0.82, -0.2);
  const tail = ovalAt(oval(x0 + sd / 2, x1 - sd / 2, yb + th / 2, yt - th / 2, (m.t + m.ti) / 2), -42);
  const xu = (xs + sA / 2 + x1 - sd / 2) / 2;
  const gap = x1 - sd - xs - sA;
  const ring: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xs + sA / 2, yA + hA + m.o, 270, sA, { ...inside(m), line: true, joint: 'free', terminal: 'stem' }),
      rib(xs + sA / 2, yA - m.o + uw + gap * 0.5, 270, sA, inside(m)),
      rib(xu, yA - m.o + uw / 2, 0, uw, inside(m)),
      rib(x1 - sd / 2, cy, 90, sd, inside(m)),
      { l: S(inner.cx, yt - th, 180, m.ti), r: S(outer.cx, yt, 180, m.t) },
      { l: S(x0 + sd, cy, 270, m.ti), r: S(x0, cy, 270, m.t) },
      { l: S(inner.cx, yb + th, 0, m.ti), r: S(outer.cx, yb, 0, m.t) },
      cut(tail.x, tail.y, tail.a, (sd + th) / 2, tail.a + 75, { ...inside(m), joint: 'free', terminal: 'curve' }),
    ],
  };
  return { strokes: [a, fair(m, ring)], x1 };
}

/** Shifts a bracket vertically onto 0.50 cap height for all-caps (`case`) setting. */
const raisedSign = (draw: (m: Metrics, x0: number) => Body) => (m: Metrics, x0: number): Body => {
  const { top, bot } = reach(m);
  const dy = m.cap * 0.5 - (top + bot) / 2;
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy).strokes, x1: b.x1 };
};

// The glyphs ————————————————————————————————————————————————————————————————

const BODIES: Record<string, (m: Metrics, x0: number) => Body> = {
  quotedbl, numbersign, dollar, percent, ampersand, 'ampersand.ss01': ampersandEt,
  parenleft, 'parenleft.case': raisedSign(parenleft),
  asterisk, plus, minus, multiply, slash, less, equal, question, at,
  bracketleft, 'bracketleft.case': raisedSign(bracketleft),
  asciicircum, underscore, grave,
  braceleft, 'braceleft.case': raisedSign(braceleft),
  bar: barGlyph, asciitilde, arrowleft,
};
/** > \ ] ) } → are < / [ ( { ← mirrored within their advance. */
const DRAWN: Record<string, Glyph<Metrics>['draw']> = {
  ...BODIES,
  greater: { from: 'less', move: 'flip' },
  backslash: { from: 'slash', move: 'flip' },
  bracketright: { from: 'bracketleft', move: 'flip' },
  'bracketright.case': { from: 'bracketleft.case', move: 'flip' },
  parenright: { from: 'parenleft', move: 'flip' },
  'parenright.case': { from: 'parenleft.case', move: 'flip' },
  braceright: { from: 'braceleft', move: 'flip' },
  'braceright.case': { from: 'braceleft.case', move: 'flip' },
  arrowright: { from: 'arrowleft', move: 'flip' },
};

const ORDER: [name: string, ch?: string][] = [
  ['quotedbl', '"'],
  ['numbersign', '#'],
  ['dollar', '$'],
  ['percent', '%'],
  ['ampersand', '&'],
  ['ampersand.ss01'],
  ['parenleft', '('],
  ['parenright', ')'],
  ['parenleft.case'],
  ['parenright.case'],
  ['asterisk', '*'],
  ['plus', '+'],
  ['minus', '−'],
  ['multiply', '×'],
  ['slash', '/'],
  ['less', '<'],
  ['equal', '='],
  ['greater', '>'],
  ['question', '?'],
  ['at', '@'],
  ['bracketleft', '['],
  ['backslash', '\\'],
  ['bracketright', ']'],
  ['bracketleft.case'],
  ['bracketright.case'],
  ['asciicircum', '^'],
  ['underscore', '_'],
  ['grave', '`'],
  ['braceleft', '{'],
  ['bar', '|'],
  ['braceright', '}'],
  ['braceleft.case'],
  ['braceright.case'],
  ['asciitilde', '~'],
  ['arrowleft', '←'],
  ['arrowright', '→'],
];

/** The signs and unencoded sign alternates, in the font's order. */
export const SIGNS: Glyph<Metrics>[] = ORDER.map(([name, ch]) => ({ name, ...(ch ? { unicode: ch.codePointAt(0) } : {}), draw: DRAWN[name] }));
