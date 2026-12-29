/**
 * AppAutomaton Sans lining figures (0..9): proportional by default
 * (stadium `0`, diagonal-beaked `1`, straight-spine `2`, wide-crossbar `4`,
 * plumb-stemmed `5`, straight-tangent-back `6` & `9`, straight-legged `7`), with tabular
 * alternates (`.tnum`, `tnum` OpenType feature) and a diagonal slashed zero (`zero`).
 */

import { through, type Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { diagonal, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { bodyW, byW, heavier, type Metrics } from './space.ts';

const fs = (m: Metrics) => heavier(m, (k) => k.capStem, 0.99, -0.02);
const side = (m: Metrics) => heavier(m, (k) => k.capBowl, 0.96, -0.01);
const thin = (m: Metrics) => heavier(m, (k) => k.capThin, 0.98, -0.01);
const fbar = (m: Metrics) => heavier(m, (k) => k.capBar, 0.97, -0.03);
const top = (m: Metrics) => m.cap + m.capO;
const bot = (m: Metrics) => -m.capO;
const inside = (m: Metrics) => ({ tl: m.ti, tr: m.t });

/** Stadium-shaped `0`: straight vertical side walls capped by semicircular arches. */
function zero(m: Metrics, x0: number): Body {
  const w = bodyW(m, 481, 496, 546);
  const x1 = x0 + w;
  const cx = x0 + w / 2;
  const sd = side(m);
  const th = thin(m);
  const y0 = bot(m);
  const y1 = top(m);
  const yLo = byW(m, 243, 247, 252);
  const yHi = byW(m, 467, 463, 458);
  const stroke: Stroke = {
    role: 'bowl',
    closed: true,
    ribs: [
      { l: S(cx, y0 + th, 0, m.ti + 0.06), r: S(cx, y0, 0, m.t + 0.01) },
      { l: S(x1 - sd, yLo, 90, m.ti - 0.01), r: S(x1, yLo, 90, m.t + 0.065), line: true },
      { l: S(x1 - sd, yHi, 90, m.ti - 0.01), r: S(x1, yHi, 90, m.t + 0.065) },
      { l: S(cx, y1 - th, 180, m.ti + 0.06), r: S(cx, y1, 180, m.t + 0.01) },
      { l: S(x0 + sd, yHi, 270, m.ti - 0.01), r: S(x0, yHi, 270, m.t + 0.065), line: true },
      { l: S(x0 + sd, yLo, 270, m.ti - 0.01), r: S(x0, yLo, 270, m.t + 0.065) },
    ],
  };
  return { strokes: [stroke], x1 };
}

/** Crisp diagonal slashed zero (`zero` feature): thinned interior slash keeping Bold counter open. */
function zeroSlash(m: Metrics, x0: number): Body {
  const z = zero(m, x0);
  const w = z.x1 - x0;
  const sd = side(m);
  const th = thin(m);
  const sw = heavier(m, (k) => k.capThin, 0.56, -0.16);
  const slash = ends(
    diagonal(x0 + sd * 0.85, bot(m) + th * 1.25, x0 + w - sd * 0.85, top(m) - th * 1.25, sw, { start: 'square', end: 'square' }),
    ['buried', 0],
    ['buried', 0],
  );
  return { strokes: [...z.strokes, slash], x1: z.x1 };
}

/** Proportional `1`: full cap-height stem with the angled left top flag cut plumb on the left. */
function one(m: Metrics, x0: number): Body {
  const w = bodyW(m, 253, 273, 339);
  const x1 = x0 + w;
  const s = fs(m);
  const xStem = x1 - s;
  const yLeftBot = byW(m, 514, 498, 442);
  const yMeetBot = byW(m, 636, 610, 548);
  const yLeftTop = m.cap - (yMeetBot - yLeftBot);
  const slope = (yMeetBot - yLeftBot) / (xStem - x0);
  const xBurR = xStem + s * 0.42;
  const yBurBot = yMeetBot + (xBurR - xStem) * slope;
  const a = (Math.atan2(m.cap - yLeftTop, xStem - x0) * 180) / Math.PI;
  const nose: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yLeftTop, a), r: S(x0, yLeftBot, a), line: true, joint: 'free', terminal: 'bar' },
      { l: S(xStem, m.cap, a), r: S(xBurR, yBurBot, a), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [stem(xStem, 0, m.cap, s), nose], x1 };
}

/** Architectural `2`: narrower upper arch, horizontal left cut, straight 45° lower diagonal spine. */
function two(m: Metrics, x0: number): Body {
  const w = bodyW(m, 484, 499, 550);
  const x1 = x0 + w;
  const sd = side(m);
  const th = thin(m);
  const t = heavier(m, fbar, 0.99, -0.02);
  const xArchR = x1 - bodyW(m, 41, 41, 36);
  const xArchL = x0 + bodyW(m, 2, 2, 2);
  const cxTop = (xArchL + xArchR) / 2;
  const yRight = byW(m, 510, 503, 492);
  const yLeftTurn = byW(m, 497, 496, 481);
  const yLeftCut = byW(m, 461, 449, 438);
  const xDiagIn = x0 + bodyW(m, 107, 153, 260);
  const xKneeOut = x0 + bodyW(m, 238, 240, 264);
  const yKneeOut = byW(m, 276, 297, 349);
  const xKneeIn = x0 + bodyW(m, 281, 303, 362);
  const yKneeIn = byW(m, 232, 235, 238);
  const aDiag = (Math.atan2(yKneeOut - t, xKneeOut - x0) * 180) / Math.PI;
  const aIn = (Math.atan2(yKneeIn - t * 0.92, xKneeIn - xDiagIn) * 180) / Math.PI;
  const spine: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(x0, t, aDiag, 0.5), r: S(xDiagIn, t * 0.92, aIn, 0.5), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xKneeOut, yKneeOut, aDiag, 0.56, 0.52), r: S(xKneeIn, yKneeIn, aIn, 0.56, 0.52) },
      { l: S(xArchR - sd, yRight, 90, m.ti, 0.74), r: S(xArchR, yRight, 90, m.t, 0.74) },
      { l: S(cxTop, top(m) - th, 180, m.ti), r: S(cxTop, top(m), 180, m.t) },
      { l: S(xArchL + sd, yLeftTurn, 270, m.ti), r: S(xArchL, yLeftTurn, 270, m.t), line: true },
      { l: S(xArchL + sd, yLeftCut, 270, m.ti), r: S(xArchL, yLeftCut, 270, m.t), joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [spine, bar(x0, x1, t / 2, t)], x1 };
}

function three(m: Metrics, x0: number): Body {
  const w = bodyW(m, 490, 505, 563);
  const x1 = x0 + w;
  const sd = side(m);
  const th = thin(m);
  const tm = heavier(m, (k) => k.capThin, 0.97, -0.04);
  const yMid = byW(m, 367.5, 367, 363.5);
  const xM = x0 + bodyW(m, 140, 137, 166);
  const up: Box = { x0: x0 + bodyW(m, 19, 19, 12), x1: x1 - bodyW(m, 23, 23, 23), y0: yMid - tm / 2, y1: top(m) };
  const lo: Box = { x0, x1, y0: bot(m), y1: yMid + tm / 2 };
  const U = ovals(m, up, sd * 0.96, th);
  const L = ovals(m, lo, sd, th);
  const xIn = x0 + bodyW(m, 256, 263, 302);
  const xOut = x0 + bodyW(m, 358, 383, 448);
  const yWaistOut = byW(m, 372, 373, 377);
  const yUpCut = byW(m, 540, 528, 510) + (m.ap - 0.35) * 30;
  const yLoCut = byW(m, 176, 188, 208) - (m.ap - 0.35) * 30;
  const upper: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      rib(xM, yMid, 0, tm, { ...inside(m), line: true, joint: 'free', terminal: 'bar' }),
      { l: S(xIn, yMid + tm / 2, 0, m.ti, 0.56), r: S(xOut, yWaistOut, 20, m.t, 0.56) },
      rib(up.x1 - (sd * 0.96) / 2, byW(m, 530, 525, 514), 90, sd * 0.96, inside(m)),
      { l: S(U.inner.cx, top(m) - th, 180, m.ti, m.ti + 0.04), r: S(U.outer.cx, top(m), 180, m.t, m.t + 0.06) },
      { l: S(up.x0 + sd * 0.96, yUpCut, 262, 0.56), r: S(up.x0, yUpCut, 266, 0.58), joint: 'free', terminal: 'curve' },
    ],
  };
  const lower: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(lo.x0 + sd, yLoCut, 278, 0.56), r: S(lo.x0, yLoCut, 276, 0.58), joint: 'free', terminal: 'curve' },
      { l: S(L.inner.cx, bot(m) + th, 0, m.ti + 0.04, m.ti), r: S(L.outer.cx, bot(m), 0, m.t + 0.06, m.t) },
      rib(lo.x1 - sd / 2, byW(m, 194, 197, 208), 90, sd, inside(m)),
      { l: S(xIn, yMid - tm / 2, 180, 0.56, m.ti), r: S(xOut, yWaistOut, 160, 0.56, m.t) },
      rib(xM, yMid, 180, tm, { ...inside(m), joint: 'free', terminal: 'bar' }),
    ],
  };
  return { strokes: [upper, lower], x1 };
}

/**
 * Wide-crossbar `4`: wide flat apex (`68/106/191u` at `y=710`), crisp inner triangle, and generous right crossbar overhang.
 */
function four(m: Metrics, x0: number): Body {
  const w = bodyW(m, 598, 605, 652);
  const x1 = x0 + w;
  const s = heavier(m, (k) => k.capStem, 0.97, -0.02);
  const t = heavier(m, fbar, 0.94, -0.05);
  const xStemR = x0 + bodyW(m, 436, 454, 515);
  const xStemL = xStemR - s;
  const yBar = byW(m, 259, 261, 261);
  const xTopL = x0 + bodyW(m, 368, 348, 324);
  const xInTri = x0 + bodyW(m, 93, 128, 174);
  const yBarTop = yBar + t / 2;
  const yDiagOut = yBarTop;
  const yInTop = byW(m, 636, 598, 562);
  const mIn = (yInTop - yBarTop) / (xStemL - xInTri);
  const yBurIn = yBar - t * 0.28;
  const xBurIn = xInTri - (yBarTop - yBurIn) / mIn;
  const xBurTopR = xStemL + (m.cap - yInTop) / mIn;
  const a = (Math.atan2(m.cap - yDiagOut, xTopL - x0) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yDiagOut, a), r: S(xBurIn, yBurIn, a), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xTopL, m.cap, a), r: S(xBurTopR, m.cap, a), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [stem(xStemL, 0, m.cap, s), diag, bar(x0, x1, yBar, t)], x1 };
}

/** Plumb-stemmed `5`: full-width lower horizontal cut, clean waist & belly. */
function five(m: Metrics, x0: number): Body {
  const w = bodyW(m, 483, 498, 555);
  const x1 = x0 + w;
  const s = heavier(m, (k) => k.capStem, 0.95, -0.03);
  const sd = heavier(m, (k) => k.capBowl, 0.96, 0.005);
  const thTop = heavier(m, (k) => k.capThin, 0.98, -0.08);
  const thBot = heavier(m, (k) => k.capThin, 0.98, -0.005);
  const t = heavier(m, (k) => k.capBar, 0.975, -0.075);
  const xStem = x0 + bodyW(m, 35, 35, 34);
  const yStemBot = byW(m, 364, 342, 326);
  const yStemJoin = byW(m, 424, 422, 440);
  const yB = byW(m, 464, 468, 490);
  const yBelly = byW(m, 226, 228, 246);
  const cxTopOut = x0 + bodyW(m, 253, 271, 327);
  const cxTopIn = x0 + bodyW(m, 242, 249, 278);
  const cxBot = x0 + bodyW(m, 242, 249, 278);
  const apShift = (m.ap - 0.35) * 30;
  const yCut = byW(m, 187, 196, 219) - apShift;
  const xCutOut = x0 + apShift * 0.12;
  const cutW = heavier(m, (k) => k.capBowl, 0.955, 0.015);
  const aOut = 95 - 3.5 * m.heavy;
  const aIn = 100 - 4 * m.heavy;
  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xStem + s * 0.52, yStemJoin - 14 + 4 * m.heavy, 34, 0.54, 0.54), r: S(xStem + s - 0.5, yStemBot, 42, 0.56, 0.54), round: 0, joint: 'buried', meets: 0 },
      { l: S(cxTopOut, yB, 0, 0.58, m.t + 0.02), r: S(cxTopIn, yB - thTop, 0, 0.56, m.ti + 0.02) },
      { l: S(x1, yBelly, 270, m.t + 0.02), r: S(x1 - sd, yBelly, 270, m.ti + 0.02) },
      { l: S(cxBot, bot(m), 180, m.t + 0.02, m.t + 0.04), r: S(cxBot, bot(m) + thBot, 180, m.ti + 0.02, m.ti + 0.03) },
      { l: S(xCutOut, yCut, aOut, 0.58), r: S(xCutOut + cutW, yCut, aIn, 0.56), joint: 'free', terminal: 'curve' },
    ],
  };
  return {
    strokes: [
      stem(xStem, yStemBot, m.cap, s),
      ends(bar(xStem + s * 0.3, x1 - bodyW(m, 27, 27, 27), m.cap - t / 2, t), ['buried', 0]),
      bowl,
    ],
    x1,
  };
}

/**
 * Geometric `6` (and rotated `9`): circular lower bowl +
 * PURE STRAIGHT TANGENT DIAGONAL BACK cut horizontally at capHeight = 710.
 */
/** Straight-backed `6`: the back runs straight, then turns through the foot; the bowl springs from inside it. */
function six(m: Metrics, x0: number): Body {
  const w = bodyW(m, 495, 510, 562);
  const x1 = x0 + w;
  const sd = side(m);
  const th = thin(m);
  const yL = byW(m, 464, 468, 479);
  const cy = byW(m, 227, 230, 245);
  const cxBot = x0 + w / 2;
  const cxTop = x0 + bodyW(m, 261, 278, 326);
  const xTopL = x0 + bodyW(m, 294, 281, 266);
  const xTopR = x0 + bodyW(m, 372, 396, 450);
  const xTanOut = x0 + bodyW(m, 98, 112, 118);
  const yTanOut = byW(m, 458, 482, 516);
  const xTanIn = x0 + bodyW(m, 156, 189, 247);
  const yTanIn = byW(m, 434, 447, 452);
  const aOut = (Math.atan2(yTanOut - m.cap, xTanOut - xTopL) * 180) / Math.PI;
  const aIn = (Math.atan2(yTanIn - m.cap, xTanIn - xTopR) * 180) / Math.PI;
  const back: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      { l: S(xTopR, m.cap, aIn), r: S(xTopL, m.cap, aOut), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTanIn, yTanIn, aIn, 0.5), r: S(xTanOut, yTanOut, aOut, 0.58) },
      { l: S(x0 + sd, cy, 270, 0.6, 0.72), r: S(x0, cy, 270, 0.6, 0.74) },
      { l: S(cxBot, bot(m) + th, 0, 0.6), r: S(cxBot, bot(m), 0, 0.6), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  // The bowl's foot runs on along the back's own curve, so no seam shows where the two overlap.
  const [footOut, onOut] = through(S(cxBot, bot(m), 180, 0.6), S(x0, cy, 90, 0.6), 0.12);
  const [footIn, onIn] = through(S(cxBot, bot(m) + th, 180, 0.6), S(x0 + sd, cy, 90, 0.6), 0.12);
  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(x0 + sd * 0.24, cy + 8, 84, 0.6), r: S(x0 + sd, cy, 90, 0.6), round: 0, joint: 'buried', meets: 1 },
      { l: S(cxTop, yL, 0, 0.6), r: S(cxBot, yL - th, 0, 0.6) },
      { l: S(x1, cy, 270, 0.6), r: S(x1 - sd, cy, 270, 0.6) },
      { l: { ...footOut, tin: 0.6 }, r: { ...footIn, tin: 0.6 } },
      { l: onOut, r: onIn, round: 0, joint: 'buried', meets: 1 },
    ],
  };
  return { strokes: [bowl, back], x1 };
}

/** Pure straight-legged `7` (zero S-curve). */
function seven(m: Metrics, x0: number): Body {
  const w = bodyW(m, 483, 498, 540);
  const x1 = x0 + w;
  const t = heavier(m, (k) => k.capBar, 0.98, 0.0);
  const xBotL = x0 + bodyW(m, 40, 40, 40);
  const xBotR = x0 + bodyW(m, 112, 146, 226);
  const xInTop = x0 + bodyW(m, 412, 396, 350);
  const yBarBot = m.cap - t;
  const mIn = yBarBot / (xInTop - xBotL);
  const dyBur = t * 0.42;
  const xInBur = xInTop + dyBur / mIn;
  const a = (Math.atan2(-yBarBot, xBotR - x1) * 180) / Math.PI;
  const legS: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x1, yBarBot, a), r: S(xInBur, yBarBot + dyBur, a), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xBotR, 0, a), r: S(xBotL, 0, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [bar(x0, x1, m.cap - t / 2, t), legS], x1 };
}

function eightBowl(m: Metrics, o: Box, i: Box, waistTop: boolean): Stroke {
  const cxo = (o.x0 + o.x1) / 2;
  const cxi = (i.x0 + i.x1) / 2;
  const cyo = o.y0 + (o.y1 - o.y0) * (waistTop ? 0.50 : 0.50);
  const cyi = (i.y0 + i.y1) / 2;
  const tCap = m.t + 0.065;
  const tiCap = m.ti + 0.045;
  const tWaist = m.t - 0.095;
  const tiWaist = m.ti - 0.02;
  return {
    role: 'bowl',
    closed: true,
    ribs: [
      { l: S(cxi, i.y0, 0, waistTop ? tiCap : tiWaist), r: S(cxo, o.y0, 0, waistTop ? tCap : tWaist) },
      { l: S(i.x1, cyi, 90, waistTop ? m.ti : tiWaist, waistTop ? tiWaist : m.ti), r: S(o.x1, cyo, 90, waistTop ? m.t + 0.02 : tWaist, waistTop ? tWaist : m.t + 0.02) },
      { l: S(cxi, i.y1, 180, waistTop ? tiWaist : tiCap), r: S(cxo, o.y1, 180, waistTop ? tWaist : tCap) },
      { l: S(i.x0, cyi, 270, waistTop ? tiWaist : m.ti, waistTop ? m.ti : tiWaist), r: S(o.x0, cyo, 270, waistTop ? tWaist : m.t + 0.02, waistTop ? m.t + 0.02 : tWaist) },
    ],
  };
}

function eight(m: Metrics, x0: number): Body {
  const w = bodyW(m, 495, 510, 562);
  const x1 = x0 + w;
  const sd = heavier(m, (k) => k.capBowl, 0.985, -0.005);
  const sdU = heavier(m, (k) => k.capBowl, 0.96, -0.005);
  const th = heavier(m, (k) => k.capThin, 0.96, -0.10);
  const waist = heavier(m, (k) => k.capThin, 0.96, -0.12);
  const yW = byW(m, 366, 366, 364);
  const upInset = bodyW(m, 14, 14, 12);
  const lo: Box = { x0, x1, y0: bot(m), y1: yW + waist / 2 };
  const loIn: Box = { x0: lo.x0 + sd, x1: lo.x1 - sd, y0: lo.y0 + th, y1: yW - waist / 2 };
  const up: Box = { x0: x0 + upInset, x1: x1 - upInset, y0: yW - waist / 2, y1: top(m) };
  const upIn: Box = { x0: up.x0 + sdU, x1: up.x1 - sdU, y0: yW + waist / 2, y1: up.y1 - th };
  return { strokes: [eightBowl(m, lo, loIn, true), eightBowl(m, up, upIn, false)], x1 };
}

export const FIGURES: Glyph<Metrics>[] = [
  ...Object.entries({ zero, one, two, three, four, five, six, seven, eight }).map(([name, draw], i) => ({
    name,
    unicode: 0x30 + i,
    draw,
  })),
  { name: 'nine', unicode: 0x39, draw: { from: 'six', move: 'turn', cy: (m) => m.cap / 2 } },
  { name: 'zero.zero', draw: zeroSlash },
  { name: 'zero.tnum', draw: zero },
  { name: 'zero.tnum.zero', draw: zeroSlash },
  ...Object.entries({ one, two, three, four, five, six, seven, eight }).map(([name, draw]) => ({ name: `${name}.tnum`, draw })),
  { name: 'nine.tnum', draw: { from: 'six.tnum', move: 'turn', cy: (m) => m.cap / 2 } },
];
