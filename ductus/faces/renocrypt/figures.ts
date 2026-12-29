/**
 * Renocrypt's figures: lining, as tall as the capitals. They are built from the capitals'
 * parts: 0 and 8 from O's loop; 2, 3, 5, 6 and 9 from the open bowls' terminals; 1, 4 and 7
 * from stems and diagonals that share their tops exactly. Each is a body a share of the
 * figure width `m.figure` wide, spaced like letters by default; `tnum` centres the same drawings in one advance, so they
 * align in tables and timecode and do not reflow while a weight animates.
 */

import { through, type Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { diagonal, fit, inset, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { bowlEnd, fair, loop } from './parts.ts';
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
/**
 * A small bowl's tension (3, 5, 6, 8, 9): rounder than the 0's. A curve half as tall at the 0's tension reads as a box with
 * its corners off.
 */
const small = (m: Metrics) => ({ t: m.t - 0.05, ti: m.ti - 0.045 });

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
 * 1: a stem and a straight flag, its upper edge running into the stem's top left corner, cut plumb at its tip.
 */
function oneDraw(m: Metrics, xNose: number, xStem: number, x1: number): Body {
  const s = fs(m);
  const a = 37 - 3 * m.heavy;
  const slope = Math.tan((37 * Math.PI) / 180) * (1 - 0.1 * m.heavy);
  const tall = heavier(m, fbar, 1.14, -0.08);
  const deep = s * 0.4;
  const yNose = m.cap - (xStem - xNose) * slope;
  const flag: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xNose, yNose, a), r: S(xNose, yNose - tall, a), line: true, joint: 'free', terminal: 'bar' },
      { l: S(xStem, m.cap, a), r: S(xStem + deep, m.cap - tall + deep * slope, a), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [stem(xStem, 0, m.cap, s, { top: [0, m.round] }), flag], x1 };
}

/** In a cell: the body is the full figure width, so the stem stands a little right of the middle, where the flag balances it. */
function oneInCell(m: Metrics, at: number): Body {
  const { x1, w } = span(m, at, 1);
  const s = fs(m);
  const xStem = at + w * 0.54 - s / 2;
  const xNose = xStem - w * (0.31 - 0.02 * m.heavy);
  return oneDraw(m, xNose, xStem, x1);
}

/** 1 by default: from its flag's tip to its stem. */
function one(m: Metrics, at: number): Body {
  const w = m.figure;
  const s = fs(m);
  const reach = w * (0.31 - 0.02 * m.heavy);
  const xStem = at + reach;
  return oneDraw(m, at, xStem, xStem + s);
}

/**
 * 2: a hook that runs into a straight diagonal, and a foot. The diagonal leaves the foot's left corner and stays straight for
 * half its way, so it takes its weight on both sides and has no belly; the hook gathers its turn out of it.
 */
function two(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.95);
  const sd = side(m) * 0.98;
  const th = thin(m);
  const t = fbar(m);
  const { outer, inner } = ovals(m, { x0: x0 + w * 0.02, x1: x1 - w * 0.015, y0: top(m) - m.cap * 0.66, y1: top(m) }, sd, th);
  const cy = m.cap * (0.72 - 0.01 * m.heavy);
  const wd = heavier(m, (k) => k.capStem, 0.95, -0.12);
  // It runs straight to 0.44 of the capital, at the slant from which the hook, all turning one way, can take it over.
  const x1r = x1 - w * 0.015;
  const reach = (deg: number) => {
    const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    return { cos, sin, run: (m.cap * 0.44 - t + (cos * wd) / 2) / sin };
  };
  const past = (deg: number) => {
    const { cos, run } = reach(deg);
    const from = x0 + cos * run + (Math.sin((deg * Math.PI) / 180) * wd) / 2;
    return (Math.atan2(cy - m.cap * 0.44, x1r - sd / 2 - from) * 180) / Math.PI - deg - 0.4 * (90 - deg);
  };
  const a = fit(0, 30, 55, (deg) => -past(deg));
  const { run } = reach(a);
  const u = { x: Math.cos((a * Math.PI) / 180), y: Math.sin((a * Math.PI) / 180) };
  // The diagonal's upper edge, from the foot's corner, and its lower one a stroke's width below.
  const y0 = t;
  const up = (d: number) => S(x0 + u.x * d, y0 + u.y * d, a, 0.4, 0.5);
  const low = (d: number) => S(x0 + u.x * d + u.y * wd, y0 + u.y * d - u.x * wd, a, 0.4, 0.5);
  const toFoot = (y0 - u.x * wd - t * 0.9) / u.y;
  const spine = fair(
    m,
    {
      role: 'spine',
      ribs: [
        { l: up(0), r: low(-toFoot), line: true, round: 0, joint: 'buried', meets: 1 },
        { l: up(run), r: low(run) },
        { l: S(x1r - sd, cy, 90, 0.6, 0.72), r: S(x1r, cy, 90, 0.6, 0.72) },
        { l: S(inner.cx, top(m) - th, 180, m.ti), r: S(outer.cx, top(m), 180, m.t) },
        bowlEnd(m, inner, outer, { kind: 'figure', at: [-1, 1], side: sd, innerLeft: true }),
      ],
    },
    { free: { 2: [m.cap * 0.04, 0], 3: [w * 0.04, 0] } },
  );
  return { strokes: [spine, bar(x0, x1, t / 2, t)], x1 };
}

/**
 * 3: two bowls, the upper the smaller, meeting in a bar at the waist. Outside, both run in nearly level and far, so a deep notch
 * parts them on the right; inside, the bar runs on into each counter before it turns.
 */
function three(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.97);
  const sd = side(m) * 0.98;
  const sdU = sd * 0.96;
  const th = thin(m);
  const tm = heavier(m, (k) => k.capThin, 0.9, -0.12);
  const yMid = m.cap * (0.53 - 0.004 * m.heavy);
  const xM = x0 + w * 0.36;
  const up: Box = { x0: x0 + w * 0.035, x1: x1 - w * 0.055, y0: yMid - tm / 2, y1: top(m) };
  const lo: Box = { x0, x1, y0: bot(m), y1: yMid + tm / 2 };
  const U = ovals(m, up, sdU, th);
  const full = ovals(m, { x0: up.x0, x1: up.x1, y0: top(m) - m.cap * 0.6, y1: top(m) }, sdU, th);
  const L = ovals(m, lo, sd, th);
  const xIn = x0 + w * (0.5 - 0.02 * m.heavy);
  // At Thin the two bowls leave the bar as one line.
  const deep = 1 - m.light;
  const xOut = x0 + w * (0.5 + 0.08 * deep);
  const dip = tm * (0.5 - 0.22 * deep);
  const { t, ti } = small(m);
  const upper = fair(
    m,
    {
      role: 'bowl',
      ribs: [
        rib(xM, yMid, 0, tm, { ...inside(m), line: true, joint: 'free', terminal: 'bar' }),
        { l: S(xIn, yMid + tm / 2, 0, ti), r: S(xOut, yMid - dip, 9 * deep, t) },
        rib(up.x1 - sdU / 2, (yMid + tm / 2 + top(m) - th) / 2, 90, sdU, { tl: ti, tr: t }),
        { l: S(U.inner.cx, top(m) - th, 180, m.ti, ti), r: S(U.outer.cx, top(m), 180, m.t, t) },
        bowlEnd(m, full.inner, full.outer, { kind: 'figure', at: [-1, 1], side: sdU, innerLeft: true }),
      ],
    },
    { free: { 2: [m.cap * 0.02, 0], 3: [w * 0.04, 0] } },
  );
  const lower = fair(
    m,
    {
      role: 'bowl',
      ribs: [
        bowlEnd(m, L.inner, L.outer, { kind: 'figure', at: [-1, -1], side: sd, innerLeft: true }),
        { l: S(L.inner.cx, bot(m) + th, 0, ti, m.ti), r: S(L.outer.cx, bot(m), 0, t, m.t) },
        rib(lo.x1 - sd / 2, (yMid - tm / 2 + bot(m) + th) / 2, 90, sd, { tl: ti, tr: t }),
        { l: S(xIn, yMid - tm / 2, 180, ti), r: S(xOut, yMid + dip, 180 - 9 * deep, t) },
        rib(xM, yMid, 180, tm, { ...inside(m), joint: 'free', terminal: 'bar' }),
      ],
    },
    { free: { 1: [w * 0.04, 0], 2: [m.cap * 0.02, 0] } },
  );
  // The lower bowl's last span, back along the bar, is straight.
  lower.ribs[3].line = true;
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
  const yB = m.cap * (0.625 + 0.02 * m.heavy);
  // The stem's foot all but keeps its height as the weight rises, a little below the bowl's inner crown, so a notch parts them.
  const yIn = m.cap * (0.43 - 0.03 * m.heavy + 0.03 * m.light);
  const yOut = yIn + heavier(m, thin, 0.66, -0.12);
  const box: Box = { x0, x1, y0: bot(m), y1: yB };
  const { outer, inner } = ovals(m, box, sd, th);
  const xStemInOut = xBot + s + ((xTop - xBot) * (yOut - yIn)) / (m.cap * 0.53);
  const bowl = fair(
    m,
    {
    role: 'bowl',
    ribs: [
      {
        l: S(xStemInOut - s * 0.45, yOut, 54, 0.5, 0.52),
        r: S(xBot + s - 1, yIn, 50 - 4 * m.heavy, 0.5, 0.52),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      { l: S(outer.cx + s * 0.1, yB, 0, small(m).t, 0.6), r: S(inner.cx + s * 0.06, yB - th, 0, small(m).ti, 0.6) },
      { l: S(x1, (box.y0 + box.y1) / 2, 270, small(m).t), r: S(x1 - sd, (box.y0 + box.y1) / 2, 270, small(m).ti) },
      { l: S(outer.cx, bot(m), 180, m.t, small(m).t), r: S(inner.cx, bot(m) + th, 180, m.ti, small(m).ti) },
      bowlEnd(m, inner, outer, { kind: 'figure', at: [-1, -1], side: sd, cw: true, innerLeft: false }),
    ],
  },
    { free: { 0: [0, 6], 1: [w * 0.06, 0], 2: [m.cap * 0.03, 0], 3: [w * 0.05, 0] } },
  );
  const leftStem = ends(diagonal(xBot + s / 2, yIn, xTop + s / 2, m.cap, s, { start: 0, end: 0 }), 'free', 'free');
  return { strokes: [leftStem, ends(bar(xTop + s * 0.2, x1 - w * 0.03, m.cap - t / 2, t), ['buried', 0]), bowl], x1 };
}

/**
 * 6: one curve, a spiral. From the end over the crown, down a back that stands before it turns, under the foot and round a bowl
 * `loop` of the cap height tall, which runs home inside the back. It is solved as one and then cut at the foot into two strokes,
 * the back and the bowl, for a stroke may not cross itself. The bowl leaves the back low, so a notch parts them as an arch
 * leaves a stem; at Thin the two run together as one line.
 */
function sixDraw(m: Metrics, at: number, loop: number, k: number): Body {
  const { x0, x1, w } = span(m, at, k);
  const sd = side(m) * 0.97;
  const th = thin(m);
  const thLoop = heavier(m, (q) => q.capThin, 0.94, -0.12);
  const box: Box = { x0, x1, y0: bot(m), y1: m.cap * loop };
  const { outer: loO, inner: loI } = ovals(m, box, sd, thLoop);
  const big: Box = { x0: x0 + w * 0.02, x1: x1 - w * 0.01, y0: top(m) - m.cap * 0.6, y1: top(m) };
  const { outer, inner } = ovals(m, big, sd, th);
  const { t, ti } = small(m);
  const yMid = (box.y0 + box.y1) / 2;
  const yIn = (bot(m) + th + box.y1 - thLoop) / 2;
  const deep = 1 - m.light;
  // How far inside the back the bowl's outer edge comes home: half the back, reached in a straight run from none at Thin.
  const within = side(m.light ? m.at(400) : m) * 0.485;
  // Where the bowl runs home. Outside, the back is at its widest higher up, but for Thin, whose two sides keep pace.
  const yHome = yIn + m.cap * 0.07 * m.light;
  const yOut = yIn + m.cap * (0.07 + 0.07 * deep);
  const spiral = fair(
    m,
    {
      role: 'bowl',
      ribs: [
        bowlEnd(m, inner, outer, { kind: 'figure', at: [1, 1], side: sd, innerLeft: true }),
        { l: S(inner.cx + w * 0.01, top(m) - th, 180, 0.62, ti), r: S(outer.cx + w * 0.01, top(m), 180, 0.62, t) },
        { l: S(x0 + sd, yHome, 270, ti, 0.62 + 0.14 * deep), r: S(x0, yOut, 270, 0.64, 0.64) },
        { l: S(loI.cx, bot(m) + th, 0, ti), r: S(loO.cx, bot(m), 0, t) },
        { l: S(x1 - sd, yIn, 90, ti), r: S(x1, yMid, 90, t) },
        { l: S(loI.cx + sd * 0.04, box.y1 - thLoop, 180, ti), r: S(loO.cx + sd * 0.2, box.y1, 180, 0.56, t) },
        { l: S(x0 + sd, yHome, 270, ti), r: S(x0 + within * deep, yHome, 270 - 10 * deep, 0.56), round: 0, joint: 'buried', meets: 0 },
      ],
    },
    { free: { 1: [w * 0.03, 0], 3: [w * 0.03, 0], 4: [m.cap * 0.02, 0], 5: [w * 0.04, 0] }, after: { l: { 2: 5 } } },
  );
  // The bowl starts a little before the foot, on the back's own curve, so no seam shows where they part.
  const [flank, foot] = [spiral.ribs[2], spiral.ribs[3]];
  const [, onL, footL] = through(flank.l, foot.l, 0.86);
  const [, onR, footR] = through(flank.r, foot.r, 0.86);
  const back: Stroke = { ...spiral, role: 'tail', ribs: [...spiral.ribs.slice(0, 3), { ...foot, round: 0, joint: 'buried', meets: 1 }] };
  const bowl: Stroke = { ...spiral, ribs: [{ l: onL, r: onR, round: 0, joint: 'buried', meets: 0 }, { l: footL, r: footR }, ...spiral.ribs.slice(4)] };
  return { strokes: [back, bowl], x1 };
}

const six = (m: Metrics, at: number): Body => sixDraw(m, at, 0.645, 0.97);

/** 9: a 6 turned half round, its bowl a little smaller, for a bowl on top looks larger than the same bowl below. */
function nine(m: Metrics, at: number): Body {
  const d = sixDraw(m, 0, 0.632, 0.965);
  const { strokes } = turn({ strokes: d.strokes, advance: 0 }, d.x1 / 2, m.cap / 2);
  return { strokes: shift({ strokes, advance: 0 }, at).strokes, x1: at + d.x1 };
}

/** 8: a smaller bowl over a larger, both round, sharing one thin waist a little above the middle, so it stands on its lower bowl. */
function eight(m: Metrics, at: number): Body {
  const { x0, x1, w } = span(m, at, 0.98);
  const sd = side(m) * 0.96;
  const sdU = sd * 0.94;
  const th = thin(m);
  const waist = heavier(m, (k) => k.capThin, 0.94, -0.14);
  const yW = m.cap * (0.54 - 0.015 * m.heavy);
  const pen = { ...m, ...small(m) };
  const lo: Box = { x0, x1, y0: bot(m), y1: yW + waist / 2 };
  const loIn: Box = { x0: lo.x0 + sd, x1: lo.x1 - sd, y0: lo.y0 + th, y1: yW - waist / 2 };
  const up: Box = { x0: x0 + w * 0.05, x1: x1 - w * 0.05, y0: yW - waist / 2, y1: top(m) };
  const upIn: Box = { x0: up.x0 + sdU, x1: up.x1 - sdU, y0: yW + waist / 2, y1: up.y1 - th };
  return { strokes: [loop(pen, lo, loIn), loop(pen, up, upIn)], x1 };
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
        l: S(x1, m.cap - t, 232, 0.5, 0.46),
        r: S(x1 - cTop, m.cap - t + 2, 231, 0.5, 0.5),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      {
        l: S(xFoot + wd * 1.02, 0, 263, 0.5),
        r: S(xFoot, 0, 262, 0.5),
        joint: 'free',
        terminal: 'stem',
      },
    ],
  };
  return { strokes: [bar(x0, x1, m.cap - t / 2, t), stemStroke], x1 };
}

const DRAWN = { zero, one, two, three, four, five, six, seven, eight, nine };

/** Proportional figures by default, each as wide as it is; `tnum` sets the same drawings in one cell; `zero` dots the 0. */
export const FIGURES: Glyph<Metrics>[] = [
  ...Object.entries(DRAWN).map(([name, draw], i) => ({ name, unicode: 0x30 + i, draw })),
  { name: 'zero.zero', draw: zeroDot },
  ...Object.entries({ ...DRAWN, one: oneInCell }).map(([name, draw]) => ({ name: `${name}.tnum`, draw })),
  { name: 'zero.tnum.zero', draw: zeroDot },
];
