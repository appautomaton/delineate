/**
 * Renocrypt's letters made of two: æ œ Æ Œ ß, the f's ligatures, and ø Ø, an o and a stroke.
 *
 * Two letters that become one share a stroke. The a's stem is the e's side, the o and the e have one side between them, the
 * Œ's round comes home into the E's stem. Nothing is laid beside anything, so the join is as heavy as any other stroke, and
 * the white on both sides of it is a letter's own.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, flip, flop, oval, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Draw, Glyph } from '../../src/kit/spacing.ts';
import { arms, armFoot, armMid, armTop, capBowl, capWidth, O } from './capitals.ts';
import { aFoot, barLeft, barRight, belly, e, fiLig, flLig, o, roundW } from './letters.ts';
import { LEG, after, bowlEnd, bowlRight, diagW, fair, nWidth, pipe, plate, settled, small } from './parts.ts';
import { heavier, type Metrics } from './space.ts';

/** The e's width in æ and œ: narrower than alone, but not at Black, where its eye would close. */
const eyeW = (m: Metrics) => heavier(m, nWidth, 1.05, -0.015);

/** æ: the a's shoulder and belly on the left side of an e, both a little narrower than alone. */
function ae(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xs = x0 + roundW(m, 0.98) - s;
  const eye = e(m, xs, eyeW(m));
  const top = m.xh + m.o;
  const thin = heavier(m, (k) => k.thin, 0.98, -0.06);
  const xU = x0 + (xs - x0) * 0.04;
  const outer = oval(xU, xs + s, -m.o, top, m.t);
  const inner = oval(xU + m.bowl * 0.95, xs, -m.o + thin, top - thin, m.ti);
  const yTurn = m.xh * LEG;
  // The a's own shoulder, coming up inside the e's side from the belly's foot, so the a's white has a straight side to stand against.
  const foot = aFoot(m) * 0.84;
  const shoulder = fair(m, {
    role: 'arch',
    ribs: [
      { l: S(xs, foot, 90, 0.6), r: S(xs + s * 0.9, foot, 90, 0.6), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xs, yTurn + m.xh * 0.1 * (1 - m.light), 90, 0.68 - 0.04 * m.light), r: S(xs + s * 0.9, yTurn, 90, m.t) },
      { l: S(inner.cx + (xs - inner.cx) * 0.1 * (1 - m.light), top - thin, 180, m.ti, 0.68 - 0.04 * m.light), r: S(outer.cx, top, 180, m.t) },
      bowlEnd(m, inner, outer, { kind: 'a', at: [-1, 1], side: m.bowl * 0.95, innerLeft: true }),
    ],
  });
  return { strokes: [shoulder, ends(belly(m, x0, xs), ['buried', 2], ['spring', 2]), ...after(2, eye.strokes)], x1: eye.x1 };
}

/** The italic's æ: its one-storey a, whose stem is the e's side. */
export const aeWritten = settled((m, x0) => {
  const xs = x0 + heavier(m, nWidth, 1.02, -0.03) - m.stem;
  const eye = e(m, xs, eyeW(m));
  return { strokes: [...eye.strokes, bowlRight(m, x0, xs)], x1: eye.x1 };
});

/** œ: an o and an e with one side between them. */
function oe(m: Metrics, x0: number): Body {
  const w = roundW(m, 1.09);
  const round = o(m, x0, w);
  const eye = e(m, x0 + w - m.bowl, eyeW(m));
  return { strokes: [...round.strokes, ...after(1, eye.strokes)], x1: eye.x1 };
}

/** A stroke through a round, from under its left foot to over its right shoulder: thin, for it crosses a counter that is already there. */
function struck(m: Metrics, round: Body, x0: number, height: number, k: number): Body {
  const w = heavier(m, (q) => q.thin, 0.62, -0.24);
  const past = 34 + 6 * m.heavy;
  const wide = round.x1 - x0;
  const run = wide * k;
  const cx = (x0 + round.x1) / 2;
  return { strokes: [...round.strokes, diagonal(cx - run / 2, -past, cx + run / 2, height + past, w)], x1: round.x1 };
}
const oslash = (m: Metrics, x0: number) => struck(m, o(m, x0), x0, m.xh, 0.92);
const Oslash = (m: Metrics, x0: number) => struck(m, O(m, x0), x0, m.cap, 0.84);

/**
 * ß: a long s that turns over into the 3's two bowls. The stem goes up, over a crown as round as the n's, down and in to a
 * waist; the lower bowl, the wider, leaves the waist and ends as an s does, clear of the stem. `foot` is where the stem stands.
 */
function sharpS(m: Metrics, x0: number, foot = 0): Body {
  const s = m.stem;
  // Heavy, it widens and its bowls slim, or three uprights would leave no white between them; so the italic's is as wide as the roman's.
  const w = heavier(m, nWidth, 1.1 + 0.1 * m.italic, 0.06);
  const x1 = x0 + w;
  const [top, bot] = [m.asc + m.o, -m.o];
  const sd = heavier(m, (k) => k.bowl, 0.94, -0.2);
  const sdU = sd * 0.95;
  const th = heavier(m, (k) => k.thin, 0.96, -0.12);
  const tm = heavier(m, (k) => k.thin, 0.86, -0.17);
  const yMid = m.asc * (0.475 - 0.006 * m.heavy);
  const xU = x1 - w * 0.075;
  const deep = 1 - m.light;
  const dip = tm * (0.5 - 0.22 * deep);
  const xM = x0 + s + (w - s) * (0.3 - 0.07 * m.heavy);
  const xIn = x0 + s + (w - s) * (0.46 - 0.13 * m.heavy);
  const xOut = x0 + s + (w - s) * (0.48 + (0.06 - 0.06 * m.heavy) * deep);
  const { t, ti } = small(m);
  const cx = (x0 + xU) / 2;
  const cxi = (x0 + s + xU - sdU) / 2;
  const turn = top - (xU - x0) * 0.47;
  const upper = fair(
    m,
    {
      role: 'hook',
      ribs: [
        rib(x0 + s / 2, foot, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
        { l: S(x0, turn, 90, m.t), r: S(x0 + s, turn, 90, m.ti) },
        { l: S(cx, top, 0, m.t), r: S(cxi, top - th, 0, m.ti) },
        { l: S(xU, (yMid + top) / 2 + 6, 270, t), r: S(xU - sdU, (yMid + tm / 2 + top - th) / 2, 270, ti) },
        { l: S(xOut, yMid - dip, 180 + 9 * deep, t), r: S(xIn, yMid + tm / 2, 180, ti), line: true },
        rib(xM, yMid, 180, tm, { joint: 'free', terminal: 'bar' }),
      ],
    },
    { free: { 2: [w * 0.05, 0], 3: [m.asc * 0.015, 0] } },
  );
  const lo: Box = { x0: x0 + s + 22 - 6 * m.heavy, x1, y0: bot, y1: yMid + tm / 2 };
  const L = ovals(m, lo, sd, th);
  const lower = fair(
    m,
    {
      role: 'bowl',
      ribs: [
        bowlEnd(m, L.inner, L.outer, { kind: 'figure', at: [-1, -1], side: sd, innerLeft: true }),
        { l: S(L.inner.cx, bot + th, 0, ti, m.ti), r: S(L.outer.cx, bot, 0, t, m.t) },
        rib(x1 - sd / 2, (yMid - tm / 2 + bot + th) / 2, 90, sd, { tl: ti, tr: t }),
        { l: S(xIn, yMid - tm / 2, 180, ti), r: S(xOut, yMid + dip, 180 - 9 * deep, t) },
        rib(xM, yMid, 180, tm, { joint: 'free', terminal: 'bar' }),
      ],
    },
    { free: { 1: [w * 0.05, 0], 2: [m.asc * 0.02, 0] } },
  );
  lower.ribs[3].line = true;
  return { strokes: [upper, lower], x1 };
}

/** The italic's ß: its long s hangs below the line, as its f does. */
export const sharpSWritten = settled((m, x0) => sharpS(m, x0, m.desc));

/** Æ: an E whose stem an A leans on. The A's bar runs into the stem, a little higher than alone, for its white is half as wide. */
function AE(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.95) * 1.06;
  const s = m.capStem;
  const xE = x0 + heavier(m, capWidth, 0.7, 0.09);
  const w = capWidth(m) * 0.72;
  const t = heavier(m, (k) => k.capBar, 0.98, -0.06);
  const E = arms(m, xE, [{ y: armTop(m, t), to: w * 0.99 }, { y: armMid(m), to: w * 0.94 }, { y: armFoot(m, t), to: w }], t);
  const hw = across(wd, xE + s - x0, m.cap);
  const leg = ends(diagonal(x0 + hw / 2, 0, xE + s - hw / 2, m.cap, wd, { end: 0 }), 'free', ['buried', 0]);
  const yBar = m.cap * (0.29 + 0.045 * m.heavy);
  const at = (yBar / m.cap) * (xE + s - hw - x0);
  return { strokes: [...E.strokes, leg, ends(bar(x0 + at + hw * 0.5, xE + s / 2, yBar, m.capBar * 0.95, { left: 0, right: 0 }), ['buried', 4], ['buried', 0])], x1: E.x1 };
}

/** Œ: the left half of an O come home into an E's stem, its crown and foot level with the arms. */
function OE(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const half = heavier(m, capWidth, 0.79, 0.01);
  const xE = x0 + half - s;
  const w = capWidth(m) * 0.71;
  const t = heavier(m, (k) => k.capBar, 0.98, -0.06);
  const E = arms(m, xE, [{ y: armTop(m, t), to: w * 0.99 }, { y: armMid(m), to: w * 0.94 }, { y: armFoot(m, t), to: w }], t);
  const th = heavier(m, (k) => k.capThin, 1.02, 0.02);
  const right = plate(m, xE + s / 2, 0, m.cap, xE + s / 2 + half - s / 2, th, capBowl(m), 0.72, 0.8);
  const round = flip({ strokes: [ends(right, ['buried', 0], ['buried', 0])], advance: 0 }, xE + s / 2).strokes[0];
  return { strokes: [...E.strokes, round], x1: E.x1 };
}

/** An f before another letter of its ligature: its hook stops short of the next stem, and its bar runs on into it. */
function before(m: Metrics, xBar: number, next: Draw<Metrics>, hang: boolean): Body {
  const xs = xBar + barLeft(m) + (hang ? 12 : 0);
  const gap = m.counter * 0.5 + m.stem * 0.24 + 34;
  const thin = heavier(m, (k) => k.thin, 0.96, -0.1);
  const base = -m.o;
  const hook = pipe(m, { xs, base, top: hang ? m.asc - m.desc * 0.98 : m.asc, reach: gap * 0.74, thin });
  const f = flop({ strokes: [hook], advance: 0 }, m.asc / 2).strokes[0];
  // The next letter's bar starts at this stem, so the two bars are one.
  const second = next(m, xs + m.stem + gap - barLeft(m) - (hang ? 12 : 0));
  const joined = ends(bar(xBar + (hang ? 12 : 0), xs + m.stem * 1.5 + gap, m.xh - m.bar / 2, m.bar, { right: 0 }), 'free', ['buried', 2]);
  return { strokes: [f, joined, ...after(2, second.strokes)], x1: second.x1 };
}
export const beforeUpright = (next: Draw<Metrics>): Draw<Metrics> => (m, x0) => before(m, x0, next, false);
export const beforeHung = (next: Draw<Metrics>): Draw<Metrics> => (m, x0) => before(m, x0, next, true);

const f2: Draw<Metrics> = (m, x0) => {
  const xs = x0 + barLeft(m);
  const barEnd = xs + m.stem + barRight;
  const head = flop({ strokes: [pipe(m, { xs, base: -m.o, top: m.asc, reach: barRight + 5 })], advance: 0 }, m.asc / 2).strokes[0];
  return { strokes: [head, bar(x0, barEnd, m.xh - m.bar / 2, m.bar)], x1: barEnd + 5 };
};

const cp = (ch: string) => ch.codePointAt(0);
export const JOINED: Glyph<Metrics>[] = [
  { name: 'germandbls', unicode: cp('ß'), draw: settled((m, x0) => sharpS(m, x0)) },
  { name: 'ae', unicode: cp('æ'), draw: settled(ae) },
  { name: 'oe', unicode: cp('œ'), draw: settled(oe) },
  { name: 'oslash', unicode: cp('ø'), draw: oslash },
  { name: 'f_f', draw: beforeUpright(f2) },
  { name: 'f_f_i', draw: beforeUpright(fiLig) },
  { name: 'f_f_l', draw: beforeUpright(flLig) },
  { name: 'AE', unicode: cp('Æ'), draw: AE },
  { name: 'OE', unicode: cp('Œ'), draw: OE },
  { name: 'Oslash', unicode: cp('Ø'), draw: Oslash },
];
