/**
 * Renocrypt's figures: lining, as tall as the capitals. They are built from the capitals'
 * parts: 0 and 8 from O's loop; 2, 3, 5, 6 and 9 from the open bowls' terminals; 1, 4 and 7
 * from stems and diagonals that share their tops exactly. Each is a body a share of the
 * figure width `m.figure` wide; spacing.ts centres them in one tabular advance, so they align
 * in tables and timecode and do not reflow while a weight animates.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { diagonal, inset, loop, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { bowlEnd } from './parts.ts';
import { gradeShift, heavier, type Metrics } from './space.ts';

const fs = (m: Metrics) => heavier(m, (k) => k.capStem, 0.96, -0.04);
const side = (m: Metrics) => heavier(m, (k) => k.capStem, 1.0, -0.05);
const thin = (m: Metrics) => heavier(m, (k) => k.capThin, 0.98, -0.05);
const fbar = (m: Metrics) => heavier(m, (k) => k.capThin, 1.0, -0.06);
const top = (m: Metrics) => m.cap + m.capO;
const bot = (m: Metrics) => -m.capO;
/** A figure's body: `k` of the figure width, from x0. */
const span = (m: Metrics, x0: number, k: number) => {
  const w = m.figure * k;
  return { x0, x1: x0 + w, w };
};
const inside = (m: Metrics) => ({ tl: m.ti, tr: m.t });

function zero(m: Metrics, at: number): Body {
  const { x0, x1 } = span(m, at, 1);
  const box: Box = { x0, x1, y0: bot(m), y1: top(m) };
  return { strokes: [loop(m, box, inset(box, side(m), thin(m)))], x1 };
}

/** Dotted zero (`zero` feature): 0 with a centred square/rounded point sized to stay crisp inside the counter at Black. */
function zeroDot(m: Metrics, at: number): Body {
  const z = zero(m, at);
  const cx = (at + z.x1) / 2;
  const cy = m.cap / 2;
  const sz = heavier(m, (k) => k.point, 0.86, -0.3);
  const dot: Stroke = {
    role: 'dot',
    ribs: [
      rib(cx - sz / 2, cy, 0, sz, { line: true, joint: 'free', terminal: 'stem' }),
      rib(cx + sz / 2, cy, 0, sz, { joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [...z.strokes, dot], x1: z.x1 };
}

/**
 * 1: its body is the full figure width so its stem stands just right of the cell's optical
 * centre, counterbalanced by a curved neo-grotesque bracketed nose on the left. At Thin, both
 * upper and lower nose edges sweep upward into the stem so the flag keeps hairline proportion
 * instead of filling into a solid wedge; at Regular through Black, the underside lands flat.
 */
function oneDraw(m: Metrics, xNose: number, xStem: number, x1: number): Body {
  const s = fs(m);
  const yTipTop = m.cap * (0.838 - 0.032 * m.heavy);
  const tNose = heavier(m, fbar, 0.92, -0.04);
  const yTipBot = yTipTop - tNose;
  const yJoinBot = yTipBot + 58 * m.light;
  const aJoinBot = 30 * m.light;
  const nose: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xNose, yTipTop, 0, 0.6), r: S(xNose, yTipBot, 0, 0.55), joint: 'free', terminal: 'bar' },
      { l: S(xStem + s * 0.08, m.cap, 85, 0.52), r: S(xStem + s * 0.45, yJoinBot, aJoinBot, 0.52), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [stem(xStem, 0, m.cap, s, { top: [0, m.round] }), nose], x1 };
}

function one(m: Metrics, at: number): Body {
  const { x1, w } = span(m, at, 1);
  const s = fs(m);
  const xStem = at + w * 0.54 - s / 2;
  const xNose = xStem - w * (0.31 - 0.02 * m.heavy);
  return oneDraw(m, xNose, xStem, x1);
}

/** Proportional 1 (`pnum`): exact same stem and bracketed nose, measured tightly from nose tip to stem edge. */
function onePnum(m: Metrics, at: number): Body {
  const w = m.figure;
  const s = fs(m);
  const reach = w * (0.31 - 0.02 * m.heavy);
  const xStem = at + reach;
  return oneDraw(m, at, xStem, xStem + s);
}

/**
 * 2: a hook over a sweeping S-spine to the foot. The spine lands on the foot
 * bar, its outer side rising all but plumb from the bar's corner and its inner side close behind, so
 * no weight pools in the foot, and the upper bowl turns at 0.725 of the cap height.
 */
function two(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.95);
  const sd = side(m) * 0.98;
  const th = thin(m);
  const t = fbar(m);
  const { outer, inner } = ovals(m, { x0: x0 + w * 0.01, x1, y0: bot(m), y1: top(m) }, sd, th);
  const cy = m.cap * (0.725 - 0.02 * m.heavy);
  const wd = heavier(m, (k) => k.capStem, 0.94, -0.07);
  const aMid = 35 - 3 * m.heavy;
  const sp = rib(x0 + w * 0.51, m.cap * (0.44 - 0.005 * m.heavy), aMid, wd, { lean: -aMid * 0.35 });
  const ankleIn = heavier(m, side, 0.74, 0.02);
  const spine: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      {
        l: S(x0, t * 0.96, 86, 0.5),
        r: S(x0 + ankleIn, t * 0.92, 62, 0.5),
        round: 0,
        joint: 'buried',
        meets: 1,
      },
      // Each side keeps its own slant here, the upper one flatter, so the counter has the height to turn round in.
      { l: { ...sp.l, a: aMid - 8 - 4 * m.heavy, tin: 0.66, tout: 0.62 }, r: { ...sp.r, a: aMid + 2, tin: 0.62, tout: 0.66 } },
      { l: S(x1 - sd, cy, 90, 0.6, m.ti), r: S(x1, cy, 90, 0.58, m.t) },
      { l: S(inner.cx, top(m) - th, 180, m.ti), r: S(outer.cx, top(m), 180, m.t) },
      bowlEnd(m, inner, outer, { at: [-1, 1], side: sd, innerLeft: true }),
    ],
  };
  return { strokes: [spine, bar(x0, x1, t / 2, t)], x1 };
}

/**
 * 3: two bowls, the upper 0.91× the lower's width, meeting smoothly at a crisp waist bar at
 * 0.42 of the width; both outer waist approaches carve a clean horizontal V-indent on the right.
 */
function three(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.96);
  const sd = side(m) * 0.98;
  const th = thin(m);
  const tm = heavier(m, (k) => k.capThin, 0.88, -0.1);
  const yMid = m.cap * (0.535 - 0.012 * m.heavy);
  const xM = x0 + w * (0.42 + 0.02 * m.heavy);
  const up: Box = { x0: x0 + w * 0.045, x1: x1 - w * 0.045, y0: yMid - tm / 2, y1: top(m) };
  const lo: Box = { x0, x1, y0: bot(m), y1: yMid + tm / 2 };
  const U = ovals(m, up, sd * 0.95, th);
  const full = ovals(m, { x0: up.x0, x1: up.x1, y0: m.cap * 0.14, y1: top(m) }, sd * 0.95, th);
  const L = ovals(m, lo, sd, th);
  const xIn = xM + w * 0.07;
  const xOut = xM + w * 0.295;
  const upper: Stroke = {
    role: 'bowl',
    ribs: [
      rib(xM, yMid, 0, tm, { ...inside(m), line: true, joint: 'free', terminal: 'bar' }),
      { l: S(xIn, yMid + tm / 2, 0, m.ti, 0.54), r: S(xOut, yMid - tm * 0.36, 17, m.t, 0.5) },
      rib(up.x1 - (sd * 0.95) / 2, (up.y0 + up.y1) / 2 + m.cap * 0.01, 90, sd * 0.95, inside(m)),
      { l: S(U.inner.cx, top(m) - th, 180, m.ti), r: S(U.outer.cx, top(m), 180, m.t) },
      bowlEnd(m, full.inner, full.outer, { at: [-1, 1], side: sd * 0.95, innerLeft: true }),
    ],
  };
  const lower: Stroke = {
    role: 'bowl',
    ribs: [
      bowlEnd(m, L.inner, L.outer, { at: [-1, -1], side: sd, innerLeft: true }),
      { l: S(L.inner.cx, bot(m) + th, 0, m.ti), r: S(L.outer.cx, bot(m), 0, m.t) },
      rib(lo.x1 - sd / 2, (lo.y0 + lo.y1) / 2 - m.cap * 0.01, 90, sd, inside(m)),
      { l: S(xIn, yMid - tm / 2, 180, 0.54, m.ti), r: S(xOut, yMid + tm * 0.36, 163, 0.5, m.t) },
      rib(xM, yMid, 180, tm, { ...inside(m), joint: 'free', terminal: 'bar' }),
    ],
  };
  return { strokes: [upper, lower], x1 };
}

/**
 * 4: the diagonal shares the stem's top, flush with its left edge, and lands flush on the
 * bar's upper-left corner, leaving a crisp triangular counter and vertical left bar end.
 */
function four(m: Metrics, at: number): Body {
  const { x0, x1 } = span(m, at, 0.98);
  const s = fs(m);
  const t = heavier(m, fbar, 0.98, -0.04);
  const xs = x0 + heavier(m, (k) => k.figure * 0.98, 0.67, 0.03);
  const yBar = m.cap * (0.275 - 0.025 * m.heavy);
  const c = heavier(m, fs, 1.0, -0.08);
  const xStemL = xs - s / 2;
  const yLo = yBar + t / 2 + gradeShift(m) * 0.25;
  const dy = m.cap - yLo;
  const dx = xStemL - x0;
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  const g = (gradeShift(m) * Math.hypot(dx, dy)) / dy;
  const inBar = (t * 0.5 * dx) / dy;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0 + g, yLo, a), r: S(x0 + c + g - inBar, yLo - t * 0.5, a), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xStemL, m.cap, a), r: S(xStemL + c, m.cap, a), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [stem(xStemL, 0, m.cap, s, { top: [0, m.round] }), diag, bar(x0, x1, yBar, t, { left: [0, m.round] })], x1 };
}

/**
 * 5: a gently inclined upper stem landing flush into the bowl's waist at 0.455 of the cap height,
 * with the lower bowl crowning at 0.605 (0.585 at Black) so the upper stem breathes cleanly.
 */
function five(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.96);
  const s = fs(m) * 0.96;
  const sd = side(m) * 0.99;
  const th = thin(m) * 0.97;
  const t = fbar(m);
  const xBot = x0 + w * 0.055;
  const xTop = x0 + w * 0.115;
  const yB = m.cap * (0.605 - 0.02 * m.heavy);
  const yIn = m.cap * (0.47 - 0.03 * m.heavy);
  const yOut = yIn + heavier(m, thin, 0.86, -0.14);
  const box: Box = { x0, x1, y0: bot(m), y1: yB };
  const { outer, inner } = ovals(m, box, sd, th);
  const xStemInOut = xBot + s + ((xTop - xBot) * (yOut - yIn)) / (m.cap * 0.53);
  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      {
        l: S(xStemInOut - s * 0.45, yOut, 36, 0.54, 0.52),
        r: S(xBot + s - 1, yIn, 32, 0.54, 0.52),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      { l: S(outer.cx + s * 0.12, yB, 0, 0.56, 0.58), r: S(inner.cx + s * 0.04, yB - th, 0, 0.55, 0.58) },
      { l: S(x1, (box.y0 + box.y1) / 2, 270, m.t), r: S(x1 - sd, (box.y0 + box.y1) / 2, 270, m.ti) },
      { l: S(outer.cx, bot(m), 180, m.t), r: S(inner.cx, bot(m) + th, 180, m.ti) },
      bowlEnd(m, inner, outer, { at: [-1, -1], side: sd, cw: true, innerLeft: false }),
    ],
  };
  const leftStem = ends(diagonal(xBot + s / 2, yIn, xTop + s / 2, m.cap, s, { start: 0, end: 0 }), 'free', 'free');
  return { strokes: [leftStem, ends(bar(xTop + s * 0.2, x1 - w * 0.03, m.cap - t / 2, t), ['buried', 0]), bowl], x1 };
}

/**
 * 6: an outer hook from the upper-right terminal down the continuous left spine into a lower
 * bowl standing at 0.60 of the cap height (0.58 at Black), keeping the upper mouth open and the
 * crotch notch crisp, as Helvetica Neue's and Geist's 6 and 9 do.
 */
function six(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.96);
  const sd = side(m) * 0.97;
  const th = thin(m);
  const thLoop = heavier(m, (k) => k.capThin, 0.92, -0.08);
  const yL = m.cap * (0.6 - 0.02 * m.heavy);
  const yMidOut = (bot(m) + yL) / 2;
  const yMidIn = (bot(m) + th + yL - thLoop) / 2;
  const ySpineOut = m.cap * (0.39 - 0.01 * m.heavy);
  const yCrotch = m.cap * (0.48 - 0.02 * m.heavy);
  const loopBox: Box = { x0, x1, y0: bot(m), y1: yL };
  const big: Box = { x0: x0 + w * 0.02, x1: x1 - w * 0.005, y0: m.cap * 0.14, y1: top(m) };
  const { outer: loO, inner: loI } = ovals(m, loopBox, sd, thLoop);
  const { outer, inner } = ovals(m, big, sd, th);
  const loopStroke: Stroke = {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(loI.cx, bot(m) + th, 0, m.ti), r: S(loO.cx, bot(m), 0, m.t) },
      { l: S(x1 - sd, yMidIn, 90, m.ti), r: S(x1, yMidOut, 90, m.t) },
      {
        l: S(loI.cx + sd * 0.04, yL - thLoop, 180, m.ti),
        r: S(loO.cx + sd * 0.1, yL, 180, m.t, 0.56),
      },
      {
        l: S(x0 + sd, yMidIn, 270, m.ti),
        r: S(x0 + sd * 0.36, yMidOut, 270, 0.56, m.t),
      },
    ],
  };
  const rise: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      {
        l: S(loO.cx, bot(m), 180, m.t),
        r: S(loI.cx - sd * 0.18, bot(m) + th * 0.88, 180, 0.66),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      {
        l: S(x0, ySpineOut, 90, m.t * 1.06, m.t * 0.94),
        r: S(x0 + sd, yCrotch, 86, 0.68, m.ti * 1.02),
      },
      {
        l: S(outer.cx, top(m), 0, m.t * 1.02, m.t * 0.98),
        r: S(inner.cx, top(m) - th, 0, m.ti * 1.04, m.ti * 0.96),
      },
      bowlEnd(m, inner, outer, { kind: 'loop', at: [1, 1], side: sd, cw: true, innerLeft: false }),
    ],
  };
  return { strokes: [loopStroke, rise], x1 };
}

/** One closed bowl of 8: tauter on its waist-facing shoulders so the two bowls weave cleanly instead of carving deep snowman clefts. */
function eightBowl(m: Metrics, o: Box, i: Box, waistTop: boolean): Stroke {
  const cxo = (o.x0 + o.x1) / 2;
  const cxi = (i.x0 + i.x1) / 2;
  const cyo = o.y0 + (o.y1 - o.y0) * (waistTop ? 0.52 : 0.48);
  const cyi = (i.y0 + i.y1) / 2;
  const tw = m.t + 0.075;
  const tiw = m.ti + 0.03;
  // Counter-clockwise from bottom: left of travel is counter (`i`), right is outer (`o`).
  return {
    role: 'bowl',
    closed: true,
    ribs: [
      { l: S(cxi, i.y0, 0, waistTop ? m.ti : tiw), r: S(cxo, o.y0, 0, waistTop ? m.t : tw) },
      { l: S(i.x1, cyi, 90, waistTop ? tiw : m.ti, waistTop ? m.ti : tiw), r: S(o.x1, cyo, 90, waistTop ? tw : m.t, waistTop ? m.t : tw) },
      { l: S(cxi, i.y1, 180, waistTop ? tiw : m.ti), r: S(cxo, o.y1, 180, waistTop ? tw : m.t) },
      { l: S(i.x0, cyi, 270, waistTop ? m.ti : tiw, waistTop ? tiw : m.ti), r: S(o.x0, cyo, 270, waistTop ? m.t : tw, waistTop ? tw : m.t) },
    ],
  };
}

/** 8: two woven bowls sharing one thinned waist strip at 0.535 of the cap height, the upper 0.905× wider. */
function eight(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.97);
  const sd = side(m) * 0.96;
  const sdU = sd * 0.93;
  const th = thin(m);
  const waist = heavier(m, (k) => k.capThin, 0.9, -0.14);
  const yW = m.cap * (0.535 - 0.015 * m.heavy);
  const lo: Box = { x0, x1, y0: bot(m), y1: yW + waist / 2 };
  const loIn: Box = { x0: lo.x0 + sd, x1: lo.x1 - sd, y0: lo.y0 + th, y1: yW - waist / 2 };
  const up: Box = { x0: x0 + w * 0.048, x1: x1 - w * 0.048, y0: yW - waist / 2, y1: top(m) };
  const upIn: Box = { x0: up.x0 + sdU, x1: up.x1 - sdU, y0: yW + waist / 2, y1: up.y1 - th };
  return { strokes: [eightBowl(m, lo, loIn, true), eightBowl(m, up, upIn, false)], x1 };
}

/**
 * 7: a full top bar with a plumb right edge from `m.cap` to `m.cap - t`, and a single-span curved
 * stem from `(x1, m.cap - t)` at 228° down to a nearly vertical foot at `y = 0`, as Geist's and
 * Helvetica Neue's 7 are drawn.
 */
function seven(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.93);
  const t = fbar(m);
  const wd = fs(m) * 0.98;
  const xFoot = x0 + w * 0.24;
  const cTop = wd * (1.28 - 0.05 * m.heavy);
  const stemStroke: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      {
        l: S(x1, m.cap - t, 228, 0.48, 0.46),
        r: S(x1 - cTop, m.cap - t + 2, 225, 0.48, 0.5),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      {
        l: S(xFoot + wd * 1.02, 0, 267, 0.54),
        r: S(xFoot, 0, 266, 0.54),
        joint: 'free',
        terminal: 'stem',
      },
    ],
  };
  return { strokes: [bar(x0, x1, m.cap - t / 2, t), stemStroke], x1 };
}

/** Tabular figures (default) plus unencoded dotted-zero (`zero`) and proportional (`pnum`) alternates. */
export const FIGURES: Glyph<Metrics>[] = [
  ...Object.entries({ zero, one, two, three, four, five, six, seven, eight }).map(([name, draw], i) => ({ name, unicode: 0x30 + i, draw })),
  { name: 'nine', unicode: 0x39, draw: { from: 'six', move: 'turn', cy: (m) => m.cap / 2 } },
  { name: 'zero.zero', draw: zeroDot },
  { name: 'zero.pnum', draw: zero },
  { name: 'zero.pnum.zero', draw: zeroDot },
  { name: 'one.pnum', draw: onePnum },
  ...Object.entries({ two, three, four, five, six, seven, eight }).map(([name, draw]) => ({ name: `${name}.pnum`, draw })),
  { name: 'nine.pnum', draw: { from: 'six.pnum', move: 'turn', cy: (m) => m.cap / 2 } },
];
