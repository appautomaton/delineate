/**
 * AppAutomaton Sans capitals (`A..Z`, `AE`, `OE`, `Oslash`): wide architectural
 * geometric-grotesque proportions across 300–700.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, rib, stem, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, loop } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { diagW, openRound, pointThin, flatS, toPoint, widePlate } from './parts.ts';
import { bodyW, byW, heavier, type Metrics } from './space.ts';

const cbar = (m: Metrics) => m.capBar;
const body = (m: Metrics) => m.capBody;
const capBox = (m: Metrics, x0: number, w: number): Box => ({ x0, x1: x0 + w, y0: -m.capO, y1: m.cap + m.capO });

// Stems and bars ———————————————————————————————————————————————————————————

function H(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + s + m.capCounter;
  return {
    strokes: [
      stem(x0, 0, m.cap, s),
      stem(x1, 0, m.cap, s),
      ends(bar(x0 + s / 2, x1 + s / 2, byW(m, 366, 366, 365), cbar(m)), ['buried', 0], ['buried', 1]),
    ],
    x1: x1 + s,
  };
}

function I(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.cap, m.capStem)], x1: x0 + m.capStem };
}

function arms(m: Metrics, x0: number, list: { y: number; to: number }[], t = cbar(m)): Body {
  const s = m.capStem;
  return {
    strokes: [stem(x0, 0, m.cap, s), ...list.map((a) => ends(bar(x0 + s / 2, x0 + a.to, a.y, t), ['buried', 0]))],
    x1: x0 + Math.max(...list.map((a) => a.to)),
  };
}

const armTop = (m: Metrics, t = cbar(m)) => m.cap - t / 2;
const armFoot = (_m: Metrics, t = cbar(_m)) => t / 2;

function E(m: Metrics, x0: number): Body {
  const w = bodyW(m, 532, 547, 586);
  const wTop = bodyW(m, 495, 510, 552);
  const wMid = bodyW(m, 325, 340, 395);
  const t = heavier(m, cbar, 0.99, -0.02);
  return arms(
    m,
    x0,
    [
      { y: armTop(m, t), to: wTop },
      { y: byW(m, 377.5, 377, 370.5), to: wMid },
      { y: armFoot(m, t), to: w },
    ],
    t,
  );
}

function F(m: Metrics, x0: number): Body {
  const w = bodyW(m, 524, 539, 583);
  const wMid = bodyW(m, 337, 352, 404);
  const t = heavier(m, cbar, 0.99, -0.02);
  return arms(
    m,
    x0,
    [
      { y: armTop(m, t), to: w },
      { y: byW(m, 378, 376.5, 360.5), to: wMid },
    ],
    t,
  );
}

function L(m: Metrics, x0: number): Body {
  return arms(m, x0, [{ y: armFoot(m), to: bodyW(m, 512, 527, 550) }]);
}

function T(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = bodyW(m, 644, 643, 655);
  const t = heavier(m, cbar, 0.99, -0.01);
  return {
    strokes: [bar(x0, x0 + w, m.cap - t / 2, t), ends(stem(x0 + (w - s) / 2, 0, m.cap - t / 2, s), 'free', ['buried', 0])],
    x1: x0 + w,
  };
}

// Rounds ———————————————————————————————————————————————————————————————————

function O(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, m.OBody);
  return { strokes: [loop(m, box, inset(box, m.capBowl, m.capThin))], x1: box.x1 };
}

/** Broad circular `C`: steep near-vertical terminals and full right shoulders. */
function C(m: Metrics, x0: number): Body {
  const w = bodyW(m, 584, 594, 626);
  const x1 = x0 + w;
  const y0 = -m.capO;
  const y1 = m.cap + m.capO;
  const cy = (y0 + y1) / 2;
  const cx = x0 + bodyW(m, 305, 309, 328);
  const sd = heavier(m, (k) => k.capBowl, 1.01, 0.005);
  const th = heavier(m, (k) => k.capThin, 1.01, 0.005);
  const termW = heavier(m, (k) => k.capBowl, 0.955, -0.005);
  const apShift = (m.ap - 0.35) * 44;
  const yUp = byW(m, 517, 503, 482) + apShift;
  const yLo = byW(m, 195, 209, 228) - apShift;
  const xTerm = x1 - apShift * 0.12;
  const aUpOut = 102 - 7 * m.heavy;
  const aUpIn = 112 - 7 * m.heavy;
  const aLoOut = 78 + 7 * m.heavy;
  const aLoIn = 68 + 7 * m.heavy;
  const stroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xTerm - termW, yUp, aUpIn, 0.56), r: S(xTerm, yUp, aUpOut, 0.58), joint: 'free', terminal: 'curve' },
      { l: S(cx, y1 - th, 180, m.ti + 0.02, m.ti + 0.01), r: S(cx, y1, 180, m.t + 0.04, m.t) },
      { l: S(x0 + sd, cy, 270, m.ti - 0.02, m.ti - 0.02), r: S(x0, cy, 270, m.t - 0.01, m.t - 0.01) },
      { l: S(cx, y0 + th, 0, m.ti + 0.01, m.ti + 0.02), r: S(cx, y0, 0, m.t, m.t + 0.04) },
      { l: S(xTerm - termW, yLo, aLoIn, 0.56), r: S(xTerm, yLo, aLoOut, 0.58), joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [stroke], x1 };
}

/**
 * Broad circular `G`: horizontal upper cut, smooth bottom curve sweeping
 * cleanly at 43°/37° into the vertical right wall (zero bottom-right stair-step notch), and generous inward shelf.
 */
function G(m: Metrics, x0: number): Body {
  const w = bodyW(m, 606, 616, 653);
  const x1 = x0 + w;
  const box = capBox(m, x0, bodyW(m, 636, 642, 676));
  const sd = heavier(m, (k) => k.capBowl, 0.99, -0.01);
  const th = heavier(m, (k) => k.capThin, 0.99, -0.02);
  const ib = inset(box, sd, th);
  const ring = loop(m, box, ib).ribs;
  const top = openRound(m, box, sd, th, 'G');
  const yBarTop = byW(m, 385, 398, 418);
  const t = heavier(m, cbar, 0.96, -0.05);
  const sRight = heavier(m, (k) => k.capStem, 0.96, 0.0);
  const yWallOut = byW(m, 77, 83, 72);
  const yWallIn = byW(m, 104, 123, 154);
  const xBot = x0 + bodyW(m, 338, 343, 370);
  const round: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      top.ribs[0],
      ring[2],
      ring[3],
      { l: S(xBot, ib.y0, 0, 0.56, m.ti), r: S(xBot, box.y0, 0, 0.56, m.t) },
      { l: S(x1 - sRight, yWallIn, 36, 0.54), r: S(x1, yWallOut, 43, 0.54), line: true, round: 0 },
      { l: S(x1 - sRight, yBarTop, 90, m.ti), r: S(x1, yBarTop, 90, m.t), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const xBarLeft = x0 + bodyW(m, 295, 290, 308);
  return {
    strokes: [round, ends(bar(xBarLeft, x1 - sRight * 0.45, yBarTop - t / 2, t), 'free', ['buried', 0])],
    x1,
  };
}

/** Wide circular `Q` with bold straight diagonal bar plunging from lower bowl wall to y = -152. */
function Q(m: Metrics, xo: number): Body {
  const oB = O(m, xo);
  const xTop = xo + bodyW(m, 396, 392, 430);
  const yTop = byW(m, 16, 30, 62);
  const xBot = xo + bodyW(m, 555, 543, 563);
  const yBot = -152;
  const wd = m.capStem * 0.97;
  const tail = ends(diagonal(xTop, yTop, xBot, yBot, wd, { start: 'square', end: 0 }), ['buried', 0], 'free');
  return { strokes: [...oB.strokes, tail], x1: oB.x1 };
}

function D(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + bodyW(m, 580, 599, 633);
  const rOut = bodyW(m, 357, 362, 374);
  const rIn = bodyW(m, 289, 262, 204);
  return {
    strokes: [stem(x0, 0, m.cap, s), ends(widePlate(m, x0 + s / 2, 0, m.cap, x1, m.capThin, m.capBowl, rOut, rIn), ['buried', 0], ['buried', 0])],
    x1,
  };
}

function P(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const x1 = x0 + bodyW(m, 534, 553, 615);
  const y0 = byW(m, 323, 308, 254);
  const rOut = bodyW(m, 224, 236, 255);
  const rIn = bodyW(m, 154, 133, 98);
  return {
    strokes: [
      stem(x0, 0, m.cap, s),
      ends(widePlate(m, x0 + s / 2, y0, m.cap, x1, m.capThin, m.capBowl, rOut, rIn), ['buried', 0], ['buried', 0]),
    ],
    x1,
  };
}

function B(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = heavier(m, (k) => k.capThin, 0.98, -0.02);
  const yMid = byW(m, 366.5, 366.5, 364.5);
  const xUp = x0 + bodyW(m, 534, 554, 608);
  const xLo = x0 + bodyW(m, 550, 570, 626);
  const rUpOut = bodyW(m, 208, 208, 228);
  const rUpIn = bodyW(m, 143, 113, 83);
  const rLoOut = bodyW(m, 238, 247, 249);
  const rLoIn = bodyW(m, 172, 151, 106);
  return {
    strokes: [
      stem(x0, 0, m.cap, s),
      ends(widePlate(m, x0 + s / 2, yMid - t * 0.48, m.cap, xUp, t, heavier(m, (k) => k.capBowl, 0.98, -0.02), rUpOut, rUpIn), ['buried', 0], ['buried', 0]),
      ends(widePlate(m, x0 + s / 2, 0, yMid + t * 0.48, xLo, t, m.capBowl, rLoOut, rLoIn), ['buried', 0], ['buried', 0]),
    ],
    x1: xLo,
  };
}

/** Capital `R`: bowl height + PURE STRAIGHT DIAGONAL LEG (zero S-curve). */
function R(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const t = m.capThin;
  const y0 = byW(m, 334, 320, 272);
  const xBowl = x0 + bodyW(m, 534, 553, 614);
  const rOut = bodyW(m, 222, 233, 250);
  const rIn = bodyW(m, 155, 134, 93);
  const bowl = ends(widePlate(m, x0 + s / 2, y0, m.cap, xBowl, t, m.capBowl, rOut, rIn), ['buried', 0], ['buried', 0]);

  const xFoot = x0 + bodyW(m, 567, 586, 655);
  const xTop = x0 + bodyW(m, 312, 325, 358);
  const yTop = y0 + t * 0.5;
  const xBot = x0 + bodyW(m, 531, 533.5, 564);
  const wl = heavier(m, (k) => k.capStem, 0.94, -0.01);
  const legS = ends(diagonal(xTop, yTop, xBot, 0, wl, { start: 'square', end: 0 }), ['buried', 1], 'free');
  return { strokes: [stem(x0, 0, m.cap, s), bowl, legS], x1: xFoot };
}

/** Architectural `S`: flat -8° central spine and proud horizontal hoods. */
function Sc(m: Metrics, x0: number): Body {
  const w = bodyW(m, 569, 582, 622);
  const stroke = flatS(m, {
    x0,
    x1: x0 + w,
    y0: -m.capO,
    y1: m.cap + m.capO,
    xUL: x0 + bodyW(m, 25, 25, 20),
    xUpR: x0 + bodyW(m, 553, 566, 605),
    cxTop: x0 + bodyW(m, 271, 278, 296),
    cxBot: x0 + bodyW(m, 312, 319, 332),
    yUL: byW(m, 532, 527, 513),
    yLR: byW(m, 193, 202, 217),
    yUpCut: byW(m, 548, 538, 527),
    yLoCut: byW(m, 187, 198, 206),
    cutUpW: heavier(m, (k) => k.capBowl, 0.995, 0.01),
    cutLoW: heavier(m, (k) => k.capBowl, 1.025, 0.02),
    sideU: heavier(m, (k) => k.capStem, 1.0, 0.015),
    sideL: heavier(m, (k) => k.capStem, 1.0, 0.025),
    thTop: heavier(m, (k) => k.capThin, 0.99, -0.08),
    thBot: heavier(m, (k) => k.capThin, 0.99, -0.07),
    xSpL: x0 + bodyW(m, 246, 253, 281),
    xSpR: x0 + bodyW(m, 341, 347, 352),
    ySpL: byW(m, 381, 378, 373),
    ySpR: byW(m, 369, 364, 363),
    spW: heavier(m, (k) => k.capThin, 1.045, 0.025),
    apScale: 34,
  });
  return { strokes: [stroke], x1: x0 + w };
}

function U(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = bodyW(m, 561, 580, 631);
  const xr = x0 + w - s;
  const cx = x0 + w / 2;
  const turnY = byW(m, 272, 278, 290);
  const inside = { tl: m.ti, tr: m.t };
  const stroke: Stroke = {
    role: 'hook',
    ribs: [
      rib(x0 + s / 2, m.cap, 270, s, { ...inside, line: true, joint: 'free', terminal: 'stem' }),
      rib(x0 + s / 2, turnY, 270, s, inside),
      rib(cx, -m.capO + m.capThin / 2, 0, m.capThin, inside),
      rib(xr + s / 2, turnY, 90, s, { ...inside, line: true }),
      rib(xr + s / 2, m.cap, 90, s, { ...inside, joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [stroke], x1: x0 + w };
}

/** Capital `J`: tall asymmetric U-hook rising vertically on the left to ~58% cap height. */
function J(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = bodyW(m, 422, 441, 511);
  const xr = x0 + w - s;
  const cx = x0 + w / 2;
  const turnY = byW(m, 209, 216, 232);
  const yLeft = byW(m, 407, 412, 427) - (m.ap - 0.35) * 32;
  const inside = { tl: m.ti, tr: m.t };
  const stroke: Stroke = {
    role: 'hook',
    ribs: [
      rib(x0 + s / 2, yLeft, 270, s, { ...inside, line: true, joint: 'free', terminal: 'stem' }),
      rib(x0 + s / 2, turnY, 270, s, inside),
      rib(cx, -m.capO + m.capThin / 2, 0, m.capThin, inside),
      rib(xr + s / 2, turnY, 90, s, { ...inside, line: true }),
      rib(xr + s / 2, m.cap, 90, s, { ...inside, joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [stroke], x1: x0 + w };
}

// Diagonals ————————————————————————————————————————————————————————————————

function A(m: Metrics, x0: number): Body {
  const wd = heavier(m, (k) => k.capStem, 0.96, -0.02);
  const pt = pointThin(m, 0.95) * 0.45;
  const bw = bodyW(m, 657, 678, 731);
  const cx = x0 + bw / 2;
  const hw = across(wd, bw / 2, m.cap);
  const apexGap = byW(m, 0, 2, 18);
  const left = toPoint(ends(diagonal(x0 + hw / 2, 0, cx - apexGap, m.cap, wd, { start: 0, end: 0 }), 'free', ['mitre', 1]), 1, pt);
  const right = toPoint(ends(diagonal(cx + apexGap, m.cap, x0 + bw - hw / 2, 0, wd, { start: 0, end: 0 }), ['mitre', 0], 'free'), 0, pt);
  const yBar = byW(m, 230.5, 215, 194);
  const t = heavier(m, cbar, 0.97, -0.04);
  const ins = (bw / 2) * (yBar / m.cap);
  return {
    strokes: [left, right, ends(bar(x0 + ins + hw * 0.34, x0 + bw - ins - hw * 0.34, yBar, t, { left: 0, right: 0 }), ['buried', 0], ['buried', 1])],
    x1: x0 + bw,
  };
}

/** Capital `V`: stance with exact top/bottom horizontal cuts. */
function V(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 644, 663, 714);
  const topL1 = x0 + bodyW(m, 72, 107, 193);
  const topR0 = x0 + bodyW(m, 576, 564, 538);
  const botL = x0 + bodyW(m, 289, 287, 273);
  const botR = x0 + bodyW(m, 352, 380, 454);
  const aL = (Math.atan2(-m.cap, botL - x0) * 180) / Math.PI;
  const aR = (Math.atan2(m.cap, x0 + bw - botR) * 180) / Math.PI;
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topL1, m.cap, aL), r: S(x0, m.cap, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(botR, 0, aL), r: S(botL, 0, aL), round: 0, joint: 'mitre', meets: 1 },
    ],
  };
  const right: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(botL, 0, aR), r: S(botR, 0, aR), line: true, round: 0, joint: 'mitre', meets: 0 },
      { l: S(topR0, m.cap, aR), r: S(x0 + bw, m.cap, aR), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [left, right], x1: x0 + bw };
}

/** Capital `W`: wide architectural stance with inward-set troughs (~27.5% from edges) and crisp flat center peak. */
function W(m: Metrics, x0: number): Body {
  const wd = heavier(m, (k) => k.capStem, 0.93, -0.04);
  const pt = pointThin(m, 0.90) * 0.40;
  const bw = bodyW(m, 935, 954, 989);
  const qL = bodyW(m, 250, 262, 284);
  const qR = bw - bodyW(m, 243, 254, 280);
  const hw = across(wd, qL, m.cap);
  const mid = x0 + bw / 2;
  const peakGap = byW(m, 0, 1, 10);
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.cap, x0 + qL, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      both(ends(diagonal(x0 + qL, 0, mid - peakGap, m.cap, wd, { start: 0, end: 0 }), ['mitre', 0], ['mitre', 2])),
      both(ends(diagonal(mid + peakGap, m.cap, x0 + qR, 0, wd, { start: 0, end: 0 }), ['mitre', 1], ['mitre', 3])),
      toPoint(ends(diagonal(x0 + qR, 0, x0 + bw - hw / 2, m.cap, wd, { start: 0 }), ['mitre', 2]), 0, pt),
    ],
    x1: x0 + bw,
  };
}

/** Capital `X`: pure straight diagonals with exact top/bottom cuts and full stance. */
function X(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 698, 717, 770);
  const x1 = x0 + bw;
  const topL0 = x0 + bodyW(m, 26, 26, 13);
  const topL1 = x0 + bodyW(m, 112, 153, 234);
  const topR0 = x0 + bodyW(m, 584, 566, 551);
  const topR1 = x0 + bodyW(m, 665, 684, 754);
  const botL1 = x0 + bodyW(m, 81, 117, 201);
  const botR0 = x0 + bodyW(m, 615, 596, 560);
  const a1 = (Math.atan2(-m.cap, botR0 - topL0) * 180) / Math.PI;
  const a2 = (Math.atan2(-m.cap, x0 - topR0) * 180) / Math.PI;
  const d1: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topL1, m.cap, a1), r: S(topL0, m.cap, a1), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(x1, 0, a1), r: S(botR0, 0, a1), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const d2: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topR1, m.cap, a2), r: S(topR0, m.cap, a2), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(botL1, 0, a2), r: S(x0, 0, a2), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [d1, d2], x1 };
}

/** Capital `Y`: asymmetric fork geometry (stem offset +3..5u right, fuller left arm). */
function Y(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.capStem, 1.0, 0.053);
  const bw = bodyW(m, 648, 655, 719);
  const xStemL = x0 + bodyW(m, 294, 282, 275);
  const xStemR = xStemL + s;
  const xIn = x0 + bodyW(m, 329, 333, 371);
  const yOut = byW(m, 302, 286, 287);
  const yIn = byW(m, 364, 383, 460);
  const topWL = bodyW(m, 83, 120, 212);
  const topWR = bodyW(m, 75, 109, 189);
  const aL = (Math.atan2(yOut - m.cap, xStemL - x0) * 180) / Math.PI;
  const aR = (Math.atan2(yOut - m.cap, xStemR - (x0 + bw)) * 180) / Math.PI;
  const leftArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0 + topWL, m.cap, aL), r: S(x0, m.cap, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xIn + 2, yIn, aL), r: S(xStemL, yOut, aL), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const rightArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0 + bw, m.cap, aR), r: S(x0 + bw - topWR, m.cap, aR), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xStemR, yOut, aR), r: S(xIn - 2, yIn, aR), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [leftArm, rightArm, ends(stem(xStemL, 0, yIn, s), 'free', ['buried', 0])],
    x1: x0 + bw,
  };
}

/**
 * Capital `K`: architectural chevron junction meeting cleanly at `xe`;
 * both buried inner corners stay >= 30u strictly inside the stem/arm interior (zero junction thorn).
 */
function K(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xe = x0 + s;
  const xFootR = x0 + bodyW(m, 584, 603, 667);
  const xFootL = x0 + bodyW(m, 489, 467, 443);
  const xArmR = x0 + bodyW(m, 564, 583, 650);
  const xArmL = x0 + bodyW(m, 470, 450, 440);
  const xCr = x0 + bodyW(m, 138, 204, 345);
  const yCr = byW(m, 361, 362, 372);
  const yUp = byW(m, 377, 384, 409);
  const yLo = byW(m, 336, 329, 312);
  const xArmBur = xe - s * 0.55;
  const xLegBur = xe - s * 0.35;
  const mUp = (m.cap - yUp) / (xArmL - xe);
  const mLo = yLo / (xFootL - xe);
  const yBurArm = yUp - (xe - xArmBur) * mUp;
  const yBurLeg = yLo + (xe - xLegBur) * mLo;
  const aArm = (Math.atan2(yBurArm - m.cap, xArmBur - xArmL) * 180) / Math.PI;
  const aLeg = (Math.atan2(-yBurLeg, xFootL - xLegBur) * 180) / Math.PI;

  const armS: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xArmR, m.cap, aArm), r: S(xArmL, m.cap, aArm), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xCr, yCr, aArm), r: S(xArmBur, yBurArm, aArm), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const legS: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xCr, yCr, aLeg), r: S(xLegBur, yBurLeg, aLeg), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xFootR, 0, aLeg), r: S(xFootL, 0, aLeg), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stem(x0, 0, m.cap, s), armS, legS], x1: xFootR };
}

/**
 * Wide architectural `M`: wide flat top shoulders, crisp outer stems,
 * and central diagonals whose inner V vertex sits cleanly above the baseline (95/144/277u).
 */
function M(m: Metrics, x0: number): Body {
  const sOut = heavier(m, (k) => k.capStem, 0.935, -0.01);
  const totalW = bodyW(m, 712, 731, 791);
  const x1 = x0 + totalW - sOut;
  const cx = x0 + totalW / 2;

  const shL = bodyW(m, 103, 149, 254);
  const shR = bodyW(m, 100, 145, 244);
  const yV = byW(m, 95, 144, 277);
  const apexHalf = bodyW(m, 22, 33, 56);
  const xLOutTop = x0 + sOut * 0.55;
  const xROutTop = x0 + totalW - sOut * 0.55;

  const aL = (Math.atan2(-m.cap, cx - apexHalf - xLOutTop) * 180) / Math.PI;
  const aR = (Math.atan2(m.cap, xROutTop - (cx + apexHalf)) * 180) / Math.PI;
  const lap = 2;

  const leftDiag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0 + shL, m.cap, aL), r: S(xLOutTop, m.cap, aL), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(cx - 1, yV + 2.5, aL), r: S(cx - apexHalf, 0, aL), line: true, round: 0 },
      { l: S(cx + lap, yV, 0), r: S(cx + lap, 0, 0), round: 0, joint: 'mitre', meets: 3 },
    ],
  };
  const rightDiag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(cx - lap, yV, 0), r: S(cx - lap, 0, 0), line: true, round: 0, joint: 'mitre', meets: 2 },
      { l: S(cx + 1, yV + 2.5, aR), r: S(cx + apexHalf, 0, aR), line: true, round: 0 },
      { l: S(x0 + totalW - shR, m.cap, aR), r: S(xROutTop, m.cap, aR), round: 0, joint: 'buried', meets: 1 },
    ],
  };

  return {
    strokes: [stem(x0, 0, m.cap, sOut), stem(x1, 0, m.cap, sOut), leftDiag, rightDiag],
    x1: x0 + totalW,
  };
}

function N(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.capStem, 0.97, -0.01);
  const w = bodyW(m, 574, 593, 639);
  const x1 = x0 + w - s;
  const xTopR = x0 + bodyW(m, 80, 116, 192);
  const xTopL = x0;
  const xBotL = x1;
  const yRightIn = byW(m, 119, 172, 292);
  const mDiag = (m.cap - yRightIn) / (x1 - xTopR);
  const xBurR = x1 + s * 0.48;
  const yBurR = yRightIn - (xBurR - x1) * mDiag;
  const a = (Math.atan2(-m.cap, xBotL - xTopL) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, m.cap, a), r: S(xTopL, m.cap, a), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xBurR, yBurR, a), r: S(xBotL, 0, a), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  return {
    strokes: [stem(x0, 0, m.cap, s), stem(x1, 0, m.cap, s), diag],
    x1: x0 + w,
  };
}

/** Capital `Z`: diagonal hitting half-bar outer corners cleanly buried in top/bot bars. */
function Z(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 600, 609, 643);
  const x1 = x0 + bw;
  const topInsetL = bodyW(m, 10, 9, 10);
  const topInsetR = bodyW(m, 43, 43, 37);
  const xTopR = x1 - topInsetR;
  const t = heavier(m, cbar, 0.995, -0.025);
  const yTopOut = m.cap - t;
  const yBotOut = t;
  const xBotIn = x0 + bodyW(m, 88, 126, 226);
  const xTopIn = xTopR - bodyW(m, 90, 130, 228);
  const mL = (m.cap - t - yBotOut) / (xTopIn - x0);
  const mR = (yTopOut - t) / (xTopR - xBotIn);
  const yBurTop = m.cap - t * 0.5;
  const yBurBot = t * 0.5;
  const xBurTopL = xTopIn + (yBurTop - (m.cap - t)) / mL;
  const xBurBotR = xBotIn - (t - yBurBot) / mR;
  const a = (Math.atan2(yBotOut - (m.cap - t), x0 - xTopIn) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, yTopOut, a), r: S(xBurTopL, yBurTop, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xBurBotR, yBurBot, a), r: S(x0, yBotOut, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [diag, bar(x0 + topInsetL, xTopR, m.cap - t / 2, t), bar(x0, x1, t / 2, t)],
    x1,
  };
}

// Western Latin capital specials ———————————————————————————————————————————

/** `Æ`: geometric A fused into E with sharpened Bold apex and thinned shared central spine & arms. */
function AE(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.capStem, 0.95, -0.11);
  const t = heavier(m, cbar, 0.94, -0.12);
  const wd = heavier(m, (k) => diagW(k, 0.93) * 1.05, 0.98, -0.11);
  const wLeft = heavier(m, body, 0.80, 0.03);
  const wRight = heavier(m, body, 0.78, 0.02);
  const xSpine = x0 + wLeft;
  const x1 = xSpine + wRight;
  const hw = across(wd, wLeft, m.cap);
  const leftDiag = toPoint(
    ends(diagonal(x0 + hw / 2, 0, xSpine + s * 0.58, m.cap, wd, { start: 0, end: 0 }), 'free', ['buried', 1]),
    1,
    pointThin(m, 0.94) * 1.35,
  );
  const yBarA = m.cap * 0.27;
  const insA = wLeft * (yBarA / m.cap);
  return {
    strokes: [
      leftDiag,
      stem(xSpine, 0, m.cap, s),
      ends(bar(x0 + insA + hw * 0.25, xSpine + s / 2, yBarA, t * 0.92, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
      ends(bar(xSpine + s / 2, x1 - wRight * 0.04, armTop(m, t), t), ['buried', 1]),
      ends(bar(xSpine + s / 2, x1 - wRight * 0.24, byW(m, 377, 377, 370), t), ['buried', 1]),
      ends(bar(xSpine + s / 2, x1, armFoot(m, t), t), ['buried', 1]),
    ],
    x1,
  };
}

/** `Œ`: wide circular left O-bowl fused seamlessly onto E's thinned vertical spine and three arms. */
function OE(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.capStem, 0.96, -0.10);
  const t = heavier(m, cbar, 0.94, -0.12);
  const sd = heavier(m, (k) => k.capBowl, 0.96, -0.06);
  const xSpine = x0 + heavier(m, (k) => k.OBody, 0.72, 0.03);
  const wRight = heavier(m, body, 0.80, 0.03);
  const x1 = xSpine + wRight;
  const oBox: Box = { x0, x1: xSpine + s, y0: 0, y1: m.cap };
  const ib = inset(oBox, sd, t);
  const cxo = x0 + (xSpine - x0) * 0.60;
  const cxi = ib.x0 + (xSpine - ib.x0) * 0.60;
  const cy = (oBox.y0 + oBox.y1) / 2;
  const leftBowl: Stroke = {
    role: 'bowl',
    ribs: [
      rib(xSpine + s * 0.5, m.cap - t / 2, 180, t, { line: true, round: 0, joint: 'buried', meets: 1 }),
      { l: S(cxi, oBox.y1 - t, 180, m.ti), r: S(cxo, oBox.y1, 180, m.t) },
      { l: S(ib.x0, cy, 270, m.ti), r: S(oBox.x0, cy, 270, m.t) },
      { l: S(cxi, oBox.y0 + t, 0, m.ti), r: S(cxo, oBox.y0, 0, m.t), line: true },
      rib(xSpine + s * 0.5, t / 2, 0, t, { round: 0, joint: 'buried', meets: 1 }),
    ],
  };
  return {
    strokes: [
      leftBowl,
      stem(xSpine, 0, m.cap, s),
      ends(bar(xSpine + s / 2, x1 - wRight * 0.04, armTop(m, t), t), ['buried', 1]),
      ends(bar(xSpine + s / 2, x1 - wRight * 0.24, byW(m, 377, 377, 370), t), ['buried', 1]),
      ends(bar(xSpine + s / 2, x1, armFoot(m, t), t), ['buried', 1]),
    ],
    x1,
  };
}

/** `Ø`: wide circular O crossed by a diagonal slash with level horizontal cuts flush at 0 and capHeight. */
function Oslash(m: Metrics, x0: number): Body {
  const oB = O(m, x0);
  const xBotL = x0 + bodyW(m, -6, -11, -27);
  const xBotR = x0 + bodyW(m, 68, 94, 135);
  const xTopL = x0 + bodyW(m, 559, 541, 540);
  const xTopR = x0 + bodyW(m, 634, 649, 704);
  const a = (Math.atan2(m.cap, xTopL - xBotL) * 180) / Math.PI;
  const slash: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBotL, 0, a), r: S(xBotR, 0, a), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTopL, m.cap, a), r: S(xTopR, m.cap, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [...oB.strokes, slash], x1: oB.x1 };
}

const CAPS: Record<string, (m: Metrics, x0: number) => Body> = {
  A,
  B,
  C,
  D,
  E,
  F,
  G,
  H,
  I,
  J,
  K,
  L,
  M,
  N,
  O,
  P,
  Q,
  R,
  S: Sc,
  T,
  U,
  V,
  W,
  X,
  Y,
  Z,
};

export const CAPITALS: Glyph<Metrics>[] = [
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: CAPS[ch] })),
  { name: 'AE', unicode: 0x00c6, draw: AE },
  { name: 'OE', unicode: 0x0152, draw: OE },
  { name: 'Oslash', unicode: 0x00d8, draw: Oslash },
];
