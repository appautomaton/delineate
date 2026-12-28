/**
 * AppAutomaton Serif's capitals and uppercase ligatures (`AE`, `OE`, `Oslash`), each fixed at
 * three places, 400T / 600T / 600H (notes.md), and drawn between them.
 */

import { through, type Stroke } from '../../src/glyph/stroke.ts';
import { diagonal } from '../../src/kit/anatomy.ts';
import { S, bar, ends, rib, stem, type Box } from '../../src/kit/shapes.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import {
  armBeak,
  capFoot,
  capHead,
  capHStemW,
  editorialLoop,
  footSerif,
  headSerif,
  landing,
  legCrotch,
  midBarFinial,
  plate,
  shearedTail,
} from './parts.ts';
import type { Metrics } from './space.ts';

const capBox = (m: Metrics, x0: number, w: number): Box => ({ x0, x1: x0 + w, y0: -m.capO, y1: m.cap + m.capO });

/** Linear width formula across (400T, 600T, 600H) scaled linearly with capOWidth width factor. */
const w3 = (m: Metrics, v400T: number, v600T: number, v600H: number): number =>
  (v400T + (v600T - v400T) * m.heavy + (v600H - v600T) * m.display) * (m.capOWidth / (662 + 29 * m.heavy - 13 * m.display));

/** Piecewise-bilinear stroke/terminal thickness across (400T, 600T, 600H, 400H), preventing 300H/400H pinch. */
const b3 = (m: Metrics, v400T: number, v600T: number, v600H: number, v400H = v400T * 0.88): number =>
  v400T + (v400H - v400T) * m.display + (v600T - v400T) * m.heavy + (v600H - v600T - v400H + v400T) * m.heavy * m.display;

/**
 * Exact parallel-wall V-vertex (`V, W, M`): builds left down-right diagonal (`hwL` wide
 * horizontally) and right up-right diagonal (`hwR` wide horizontally) whose outer walls meet
 * at `[xVL, xVR]` at `yBot` while each inner wall trims strictly along its true parallel line.
 */
function capVVertex(
  xTL: number,
  hwL: number,
  xTR: number,
  hwR: number,
  xVL: number,
  xVR: number,
  yBot: number,
  yTop: number,
  meetsL: number,
  meetsR: number,
  topStartL: 'free' | 'buried' = 'free',
  topEndR: 'free' | 'buried' = 'free',
  topMeetsL?: number,
  topMeetsR?: number,
  yTopL = yTop,
): [Stroke, Stroke] {
  const hL = yTopL - yBot;
  const hR = yTop - yBot;
  const slL = (xTL - xVL) / hL;
  const slR = (xTR - xVR) / hR;
  const aL = (Math.atan2(-hL, xVL - xTL) * 180) / Math.PI;
  const aR = (Math.atan2(hR, xTR - xVR) * 180) / Math.PI;
  const denom = slR - slL;
  const yCutL = yBot + (xVL + hwL - xVR) / denom;
  const xCutL = xVL + hwL + slL * (yCutL - yBot);
  const xOutAtCutL = xVL + slL * (yCutL - yBot);
  const yCutR = yBot + 55;
  const xCutR = xVR - hwR + slR * 55;
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      {
        l: S(xTL + hwL, yTopL, aL),
        r: S(xTL, yTopL, aL),
        line: true,
        joint: topStartL,
        ...(topStartL === 'free' ? { terminal: 'diagonal' as const } : { round: 0, meets: topMeetsL }),
      },
      { l: S(xCutL, yCutL, aL), r: S(xOutAtCutL, yCutL, aL), line: true },
      { l: S(xVR, yBot, aL), r: S(xVL, yBot, aL), round: 0, joint: 'mitre', meets: meetsL },
    ],
  };
  const right: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xCutR, yCutR, aR), r: S(xVR, yBot, aR), line: true, round: 0, joint: 'mitre', meets: meetsR },
      {
        l: S(xTR - hwR, yTop, aR),
        r: S(xTR, yTop, aR),
        joint: topEndR,
        ...(topEndR === 'free' ? { terminal: 'diagonal' as const } : { round: 0, meets: topMeetsR }),
      },
    ],
  };
  return [left, right];
}

// Stems & arm beaks ————————————————————————————————————————————————————————

function H(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const xR = xL + s + m.capCounter;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      stem(xR, 0, m.cap, s),
      ends(bar(xL + s / 2, xR + s / 2, m.cap * 0.511, m.capBar), ['buried', 0], ['buried', 1]),
      capHead(m, xL, s, 0),
      capFoot(m, xL, s, 0),
      capHead(m, xR, s, 1),
      capFoot(m, xR, s, 1),
    ],
    x1: xR + s + m.capSerifOH,
  };
}

function I(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  return {
    strokes: [stem(xL, 0, m.cap, s), capHead(m, xL, s, 0), capFoot(m, xL, s, 0)],
    x1: xL + s + m.capSerifOH,
  };
}

function E(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 596, 618, 600);
  const flareBot = 30 + 1 * m.heavy;
  const xBotCorner = x0 + w - flareBot;
  const xTop = xBotCorner - 5 - 3 * m.display;
  const xMid = x0 + b3(m, 474, 486, 466, 460);
  const t = b3(m, 46, 65, 43, 40) + 8 * m.cLow - 4 * m.cHigh;
  const tMid = b3(m, 46, 68, 50, 42) + 8 * m.cLow - 4 * m.cHigh;
  const yMid = 359 + 2 * m.heavy + 1 * m.display;
  const topLen = 167 + 20 * m.heavy;
  const botLen = 180 + 22 * m.heavy + 7 * m.display;
  const midHalf = 113 + 1 * m.heavy + 2 * m.display;
  const topTipW = b3(m, 27, 68, 34, 25) + 5 * m.cLow;
  const botTipW = b3(m, 28, 66, 39, 26) + 5 * m.cLow;
  const midTipW = b3(m, 34, 60, 39, 30) + 5 * m.cLow;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(bar(xL + s / 2, xTop, m.cap - t / 2, t), ['buried', 0]),
      ends(bar(xL + s / 2, xMid, yMid, tMid), ['buried', 0]),
      ends(bar(xL + s / 2, xBotCorner, t / 2, t), ['buried', 0]),
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 0 }),
      armBeak({ xOuter: xTop, yOuter: m.cap, direction: 'down', outer: 'right', len: topLen, barW: t, tipW: topTipW, flare: 5 * m.display, bracketReach: topLen * 0.96, meets: 1 }),
      armBeak({ xOuter: xBotCorner, yOuter: 0, direction: 'up', outer: 'right', len: botLen, barW: t, tipW: botTipW, flare: flareBot, bracketReach: botLen * 0.98, meets: 3 }),
      midBarFinial(xMid, yMid, tMid, midHalf, midTipW, 2),
    ],
    x1: x0 + w,
  };
}

function F(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 543, 568, 554);
  const xTop = x0 + w - 5 * m.display;
  const xMid = x0 + b3(m, 456, 468, 453, 444);
  const t = b3(m, 46, 65, 43, 40) + 8 * m.cLow - 4 * m.cHigh;
  const tMid = b3(m, 46, 66, 50, 42) + 8 * m.cLow - 4 * m.cHigh;
  const yMid = 344 + 8 * m.heavy + 2 * m.display;
  const topLen = 173 + 16 * m.heavy + 4 * m.display;
  const midHalf = 113 + 1.5 * m.heavy + 3.5 * m.display;
  const topTipW = b3(m, 26, 67, 32, 24) + 5 * m.cLow;
  const midTipW = b3(m, 33, 60, 40, 30) + 5 * m.cLow;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(bar(xL + s / 2, xTop, m.cap - t / 2, t), ['buried', 0]),
      ends(bar(xL + s / 2, xMid, yMid, tMid), ['buried', 0]),
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 129 - 11 * m.heavy + 1 * m.display }),
      armBeak({ xOuter: xTop, yOuter: m.cap, direction: 'down', outer: 'right', len: topLen, barW: t, tipW: topTipW, flare: 5 * m.display, bracketReach: topLen * 0.96, meets: 1 }),
      midBarFinial(xMid, yMid, tMid, midHalf, midTipW, 2),
    ],
    x1: x0 + w,
  };
}

function L(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 556, 608, 590);
  const flare = 32 + 5 * m.heavy - 1 * m.display;
  const xBotCorner = x0 + w - flare;
  const t = b3(m, 46, 67, 43, 40) + 8 * m.cLow - 4 * m.cHigh;
  const botLen = 195 + 37 * m.heavy - 5 * m.display;
  const tipW = b3(m, 32, 72, 38, 28) + 5 * m.cLow;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(bar(xL + s / 2, xBotCorner, t / 2, t), ['buried', 0]),
      capHead(m, xL, s, 0),
      capFoot(m, xL, s, 0, { right: 0 }),
      armBeak({ xOuter: xBotCorner, yOuter: 0, direction: 'up', outer: 'right', len: botLen, barW: t, tipW, flare, bracketReach: botLen * 0.96, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

function T(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = w3(m, 633, 674, 661);
  const flare = 15;
  const x1 = x0 + w;
  const xs = x0 + (w - s) / 2 + 2.5 * m.display;
  const t = b3(m, 45, 63, 38, 38) + 8 * m.cLow - 4 * m.cHigh;
  // Clear x-height + held-corner clearance cleanly so Ta, To, Tu, Tw, Ty all kern negatively while preserving lush horizontal brackets.
  const beakLen = 112 - 8 * m.heavy + 12 * m.display;
  const tipW = b3(m, 44, 84, 62, 38) + 5 * m.cLow;
  const reach = 186 + 18 * m.heavy + 16 * m.display;
  return {
    strokes: [
      bar(x0 + flare, x1 - flare, m.cap - t / 2, t),
      ends(stem(xs, 0, m.cap - t * 0.35, s), 'free', ['buried', 0]),
      capFoot(m, xs, s, 1, { left: 105 - 16 * m.heavy - 2 * m.display, right: 106 - 18 * m.heavy - 2 * m.display }),
      armBeak({ xOuter: x0 + flare, yOuter: m.cap, direction: 'down', outer: 'left', len: beakLen, barW: t, tipW, flare, bracketReach: reach, meets: 0 }),
      armBeak({ xOuter: x1 - flare, yOuter: m.cap, direction: 'down', outer: 'right', len: beakLen, barW: t, tipW, flare, bracketReach: reach, meets: 0 }),
    ],
    x1,
  };
}

// Rounds & bowls ————————————————————————————————————————————————————————————

function O(m: Metrics, x0: number): Body {
  const box = capBox(m, x0, m.capOWidth);
  return { strokes: [editorialLoop(m, box, m.capBowl, m.capThin, { innerStress: m.capStress })], x1: box.x1 };
}

/** C: unified single-stroke open bowl with the upper cat's-ear beak & lower sheared beak. */
function C(m: Metrics, x0: number): Body {
  const w = w3(m, 585, 625, 615);
  const x1 = x0 + w;
  const y0 = -m.capO;
  const y1 = m.cap + m.capO;
  const side = m.capBowl;
  const thinTop = b3(m, 51, 69, 46, 42) + 10 * m.cLow - 5 * m.cHigh;
  const thinBot = b3(m, 51, 73, 48, 42) + 10 * m.cLow - 5 * m.cHigh;
  const apDrop = 14 * m.apLow - 22 * m.apHigh;
  const topTipW = b3(m, 36, 84, 43, 32) + 6 * m.cLow;
  const botTipW = b3(m, 37, 85, 46, 32) + 6 * m.cLow;
  const xTopOut = x1 - (24 + 2 * m.heavy + 2 * m.display);
  const yTopCorner = y1 - b3(m, 63, 72, 59, 58);
  const yTopTip = y1 - b3(m, 216, 233, 226, 212) - apDrop;
  const xBotCorner = x1 - (23 - 5 * m.heavy - 2 * m.display);
  const yBotCorner = y0 + b3(m, 55, 64, 63, 55);
  const yBotTip = y0 + b3(m, 225, 252, 256, 225) + apDrop;
  const tOut = m.t + 0.02 * (1 - m.heavy);
  const tIn = m.ti + 0.015 * (1 - m.heavy);
  // Outside, crown and ear meet at a corner; inside, the counter runs past it unbroken.
  const [topTip, topTurn, topCrown] = through(S(xTopOut - topTipW, yTopTip, 100, 0.6), S(x0 + w * 0.575, y1 - thinTop, 180, 0.6), 0.5);
  const [botCrown, botTurn, botTip] = through(S(x0 + w * 0.592, y0 + thinBot, 0, 0.6), S(x1 - botTipW, yBotTip, 78, 0.6), 0.5);
  const stroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      {
        l: topTip,
        r: S(xTopOut + 2 * m.display, yTopTip, 90, 0.02),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
      {
        l: topTurn,
        r: S(xTopOut, yTopCorner, 152, 0.58, 0.02),
      },
      { l: { ...topCrown, tout: tIn }, r: S(x0 + w * 0.59, y1, 180, tOut, 0.58) },
      { l: S(x0 + side, m.cap * 0.505, 270, tIn), r: S(x0, m.cap * 0.48, 270, tOut) },
      { l: { ...botCrown, tin: tIn }, r: S(x0 + w * 0.562, y0, 0, 0.58, tOut) },
      {
        l: botTurn,
        r: S(xBotCorner, yBotCorner, 26, 0.02, 0.58),
      },
      {
        l: botTip,
        r: S(x1, yBotTip, 84, 0.02),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };
  return { strokes: [stroke], x1 };
}

/** G: open round bowl with proud upper cat's-ear, right vertical chin post, and wide bilateral T-serif. */
function G(m: Metrics, x0: number): Body {
  const w = w3(m, 672, 700, 693);
  const x1 = x0 + w;
  const y0 = -m.capO;
  const y1 = m.cap + m.capO;
  const side = m.capBowl;
  const thinTop = b3(m, 51, 69, 45, 42) + 10 * m.cLow - 5 * m.cHigh;
  const thinBot = b3(m, 51, 72, 46, 42) + 10 * m.cLow - 5 * m.cHigh;
  const apDrop = 14 * m.apLow - 22 * m.apHigh;
  const topTipW = b3(m, 36, 84, 44, 32) + 6 * m.cLow;
  const xTopOut = x1 - (101 - 5 * m.heavy + 2 * m.display);
  const yTopCorner = y1 - b3(m, 63, 72, 58, 58);
  const yTopTip = y1 - b3(m, 220, 233, 226, 214) - apDrop;
  const xPostR = x1 - (88.5 - 8.5 * m.heavy - 4 * m.display);
  const sPost = b3(m, 92, 163, 160, 86);
  const xPostL = xPostR - sPost;
  const yChin = 56 + 7 * m.heavy - 5 * m.display;
  const yBar = 336 + 6 * m.heavy - 11 * m.display;
  const tOut = m.t + 0.02 * (1 - m.heavy);
  const tIn = m.ti + 0.015 * (1 - m.heavy);
  // Outside, crown and ear meet at a corner; inside, the counter runs past it unbroken.
  const [topTip, topTurn, topCrown] = through(S(xTopOut - topTipW, yTopTip, 100, 0.6), S(x0 + w * 0.515, y1 - thinTop, 180, 0.6), 0.5);
  const roundWithWall: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      {
        l: topTip,
        r: S(xTopOut + 2 * m.display, yTopTip, 90, 0.02),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
      {
        l: topTurn,
        r: S(xTopOut, yTopCorner, 152, 0.58, 0.02),
      },
      { l: { ...topCrown, tout: tIn }, r: S(x0 + w * 0.525, y1, 180, tOut, 0.58) },
      { l: S(x0 + side, m.cap * 0.505, 270, tIn), r: S(x0, m.cap * 0.48, 270, tOut) },
      { l: S(x0 + w * 0.53, y0 + thinBot, 0, 0.62, tIn), r: S(x0 + w * 0.51, y0, 0, 0.66, tOut) },
      { l: S(xPostL, yChin + b3(m, 26, 17, -2, 20), 26, 0.62), r: S(xPostR, yChin, 22, 0.66), line: true },
      {
        l: S(xPostL, yBar - m.capSerifH * 0.35, 90, m.ti),
        r: S(xPostR, yBar - m.capSerifH * 0.35, 90, m.t),
        round: 0,
        joint: 'buried',
        meets: 1,
      },
    ],
  };
  const gSerif = headSerif(xPostL, xPostR, yBar, {
    height: m.capSerifH,
    bracket: m.capBracket * 0.88,
    left: 98 - 17 * m.heavy - 5 * m.display,
    right: x1 - xPostR,
    meets: 0,
  });
  return { strokes: [roundWithWall, gSerif], x1 };
}

/** Q: O with one stroke swelling out of its foot, turning level and cut plumb. */
function Q(m: Metrics, x0: number): Body {
  const oBody = O(m, x0);
  const w = m.capOWidth;
  const y = m.capThin * 0.4;
  const half = m.capStem * 0.3;
  const endW = m.capStem * (0.46 - 0.1 * m.heavy);
  const yEnd = -m.cap * 0.225;
  const tail = shearedTail({
    start: ['buried', 0],
    end: ['free', 'curve'],
    fair: true,
    ribs: [
      { l: S(x0 + w * 0.5 + half, y, -58, 0.56), r: S(x0 + w * 0.5 - half, y, -66, 0.56), round: 0 },
      rib(x0 + w * 0.665, -m.cap * 0.14, -34, m.capStem * (0.78 - 0.2 * m.heavy), { t: 0.6 }),
      { l: S(x0 + w * 0.985, yEnd + endW / 2, 3, 0.56), r: S(x0 + w * 0.985, yEnd - endW / 2, 3, 0.56), round: 0 },
    ],
  });
  return { strokes: [...oBody.strokes, tail], x1: oBody.x1 };
}

function D(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 678, 726, 713);
  const x1 = x0 + w;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(plate(m, xL + s / 2, 0, m.cap, x1, m.capThin * 0.88, m.capBowl, 0.64, 0.72), ['buried', 0], ['buried', 0]),
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 0 }),
    ],
    x1,
  };
}

function P(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 560, 621, 605);
  const x1 = x0 + w;
  const t = 46 + 19 * m.heavy - 22 * m.display + 8 * m.cLow - 4 * m.cHigh;
  const yBowl = m.cap * (0.409 - 0.016 * m.display);
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(plate(m, xL + s / 2, yBowl, m.cap, x1, t, m.capBowl * 0.98, 0.56, 0.68), ['buried', 0], ['buried', 0]),
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 129 - 11 * m.heavy + 1 * m.display }),
    ],
    x1,
  };
}

function B(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 584, 645, 627);
  const xLo = x0 + w;
  const xUp = x0 + 548 + 62 * m.heavy - 25 * m.display;
  const t = 46 + 20 * m.heavy - 23 * m.display + 8 * m.cLow - 4 * m.cHigh;
  const yMid = 359 + 1 * m.heavy + 2 * m.display;
  const sideUp = 105 + 69 * m.heavy - 11 * m.display;
  const sideLo = 106 + 73 * m.heavy - 12 * m.display;
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      ends(plate(m, xL + s / 2, yMid - t * 0.48, m.cap, xUp, t, sideUp, 0.56, 0.66), ['buried', 0], ['buried', 0]),
      ends(plate(m, xL + s / 2, 0, yMid + t * 0.48, xLo, t, sideLo, 0.58, 0.68), ['buried', 0], ['buried', 0]),
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 0 }),
    ],
    x1: xLo,
  };
}

/** Width of the level cut a straight leg lands on. */
const footW = (m: Metrics): number => m.capStem * 1.4;

/** R: a plate bowl on a straight leg that widens as it lands and is cut level, as the Sans's is. */
function R(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 654, 712, 710);
  const xFoot = x0 + w;
  const xBowl = x0 + 550 + 76 * m.heavy - 19 * m.display;
  const t = 46 + 19 * m.heavy - 21 * m.display + 8 * m.cLow - 4 * m.cHigh;
  const yBowl = 306 - 14 * m.heavy + 5 * m.display;
  const sideBowl = 106 + 72 * m.heavy - 7 * m.display;
  const bowl = ends(plate(m, xL + s / 2, yBowl, m.cap, xBowl, t, sideBowl, 0.55, 0.64), ['buried', 0], ['buried', 0]);
  const xJoinL = x0 + 251 + 53 * m.heavy - 12 * m.display;
  const xJoinR = x0 + 357 + 119 * m.heavy - 25 * m.display;
  const legStroke = landing(xJoinL, yBowl + 4, xJoinR, yBowl + 16, xFoot - footW(m), xFoot, 1);
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      bowl,
      legStroke,
      capHead(m, xL, s, 0, { right: 0 }),
      capFoot(m, xL, s, 0, { right: 101 - 20 * m.heavy - 4 * m.display }),
    ],
    x1: xFoot,
  };
}

/** S: unified single-stroke 9-rib serpentine fixed at 400T / 600T / 600H. */
function Sc(m: Metrics, x0: number): Body {
  const w = w3(m, 470, 518, 501);
  const x1 = x0 + w;
  const y0 = -m.capO;
  const y1 = m.cap + m.capO;
  const apDrop = 14 * m.apLow - 20 * m.apHigh;
  const tipTop = b3(m, 33, 75, 42, 28) + 6 * m.cLow;
  const tipBot = b3(m, 35, 87, 47, 30) + 6 * m.cLow;
  const xTopOut = x1 - (35 + 4 * m.heavy + 2 * m.display);
  const yTopCorner = y1 - (63 - 2 * m.heavy - 2 * m.display);
  const yTopTip = y1 - (219 - 5 * m.heavy - 4 * m.display) - apDrop;
  const thinTop = b3(m, 50, 64, 44, 42) + 10 * m.cLow - 5 * m.cHigh;
  const thinBot = b3(m, 50, 65, 44, 42) + 10 * m.cLow - 5 * m.cHigh;
  const xTopCrown = x0 + 227 + 31 * m.heavy - 11 * m.display;
  const xBotCrown = x0 + 225 + 22 * m.heavy - 14 * m.display;
  const xUpOut = x0 + 8 - 1 * m.heavy - 2 * m.display;
  const xUpIn = x0 + b3(m, 95, 143, 133, 88);
  const yUpOut = 524 - 34 * m.heavy + 6 * m.display;
  const yUpIn = 550 + 10 * m.heavy + 9 * m.display;
  const xSpL = x0 + 253 + 34 * m.heavy - 6 * m.display;
  const ySpL = 407 + 38 * m.heavy - 9 * m.display;
  const xSpR = x0 + 211 + 19 * m.heavy - 28 * m.display;
  const ySpR = 311 - 48 * m.heavy + 12 * m.display;
  const aSp = 339.8 + 2.2 * m.heavy - 0.5 * m.display;
  const xLoIn = x1 - b3(m, 91, 143, 133, 84);
  const yLoOut = 188 + 23 * m.heavy - 3 * m.display;
  const yLoIn = 168 - 17 * m.heavy - 12 * m.display;
  const xBotCorner = x0 + 7 + 3 * m.heavy - 2 * m.display;
  const yBotCorner = y0 + (69 - 2 * m.heavy - 1 * m.display);
  const yBotTip = y0 + (233 + 1 * m.heavy + 5 * m.display) + apDrop;
  const tOut = 0.6 - 0.04 * m.display;
  // Outside, crown and ear meet at a corner; inside, the counter runs past it unbroken.
  const [topTip, topTurn, topCrown] = through(S(xTopOut - tipTop, yTopTip, 100, 0.6), S(xTopCrown - 4 * (1 - m.display), y1 - thinTop, 180, 0.6), 0.5);
  const [botCrown, botTurn, botTip] = through(S(xBotCrown + 8 * (1 - m.display), y0 + thinBot, 180, 0.6), S(x0 + tipBot, yBotTip, 82, 0.6), 0.5);
  const stroke: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      {
        l: topTip,
        r: S(xTopOut, yTopTip, 90, 0.02),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
      {
        l: topTurn,
        r: S(xTopOut, yTopCorner, 152, 0.58, 0.02),
      },
      { l: { ...topCrown, tout: 0.58 }, r: S(xTopCrown, y1, 180, tOut, 0.58) },
      { l: S(xUpIn, yUpIn, 270, 0.72, 0.58), r: S(xUpOut, yUpOut, 270, 0.76, tOut) },
      { l: S(xSpL, ySpL, aSp, 0.6, 0.6), r: S(xSpR, ySpR, aSp, 0.6, 0.6) },
      { l: S(x1, yLoOut, 270, tOut, 0.76), r: S(xLoIn, yLoIn, 270, 0.58, 0.72) },
      { l: S(xBotCrown, y0, 180, 0.58, tOut), r: { ...botCrown, tin: 0.58 } },
      {
        l: S(xBotCorner, yBotCorner, 152, 0.02, 0.58),
        r: botTurn,
      },
      {
        l: S(x0, yBotTip, 93, 0.02),
        r: botTip,
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };
  return { strokes: [stroke], x1 };
}

/** U: thick left vertical stem sweeping around bottom into slimmer right stem + full head serifs. */
function U(m: Metrics, x0: number): Body {
  const sL = m.capStem + 4 * (1 - m.heavy);
  const sR = b3(m, 55.5, 87, 59, 48) + 10 * m.cLow - 4 * m.cHigh;
  const w = w3(m, 750, 738, 717);
  const xL = x0 + m.capSerifOH;
  const xR = x0 + w - m.capSerifOH - sR;
  const cxOut = (xL + xR + sR) / 2;
  const cxIn = (xL + sL + xR) / 2;
  const turnY = 236 + 14 * m.heavy;
  const tOut = m.t + 0.03 * (1 - m.heavy);
  const botThin = b3(m, 62, 97, 76, 54) + 12 * m.cLow - 5 * m.cHigh;
  const uStroke: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xL + sL / 2, m.cap, 270, sL, { tl: m.ti, tr: tOut, line: true, joint: 'free', terminal: 'stem' }),
      rib(xL + sL / 2, turnY, 270, sL, { tl: m.ti, tr: tOut }),
      { l: S(cxIn, -m.capO + botThin, 0, m.ti), r: S(cxOut, -m.capO, 0, tOut) },
      rib(xR + sR / 2, turnY + 6, 90, sR, { tl: m.ti, tr: tOut, line: true }),
      rib(xR + sR / 2, m.cap, 90, sR, { tl: m.ti, tr: tOut, joint: 'free', terminal: 'stem' }),
    ],
  };
  const rOHL = 98 - 17 * m.heavy - 4 * m.display;
  const rOHR = 102 - 12 * m.heavy + 5 * m.display;
  return {
    strokes: [
      uStroke,
      capHead(m, xL, sL, 0, { right: rOHL }),
      capHead(m, xR, sR, 0, { left: rOHR }),
    ],
    x1: x0 + w,
  };
}

/** J: a stem that turns through a thin foot and swells into an end cut level. */
function J(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const w = w3(m, 497, 569, 545);
  const xs = x0 + w - m.capSerifOH - s;
  const endW = m.capStem * 0.7 + 26;
  const yEnd = m.cap * (0.24 + 0.015 * m.heavy);
  const stroke = shearedTail({
    start: ['free', 'stem'],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      rib(xs + s / 2, m.cap, 270, s, { line: true }),
      rib(xs + s / 2, m.cap * 0.27, 270, s, { tl: 0.62, tr: 0.6 }),
      // Traveling LEFT (180°) then UP (90°): left of travel (`l`) is OUTSIDE, right (`r`) is INSIDE!
      { l: S(x0 + w * 0.39, -m.capO, 180, 0.6), r: S(x0 + w * 0.4, -m.capO + m.capThin * 0.85, 180, 0.6) },
      { l: S(x0, yEnd, 90, 0.6), r: S(x0 + endW, yEnd, 90, 0.6), round: 0 },
    ],
  });
  return {
    strokes: [stroke, capHead(m, xs, s, 0)],
    x1: x0 + w,
  };
}

// Diagonals with outer-anchored slopes & asymmetric inner serifs —

function A(m: Metrics, x0: number): Body {
  const w = w3(m, 713, 737, 733);
  const hwL0 = b3(m, 59, 82, 58, 50);
  const hwL = hwL0 + 10 * m.cLow - 4 * m.cHigh;
  const hwR = b3(m, 105, 186, 177, 98);
  const ohOuterL = 29 - 14 * m.heavy + 7 * m.display;
  const ohOuterR = 30 - 15 * m.heavy + 14 * m.display;
  const xL0 = x0 + ohOuterL;
  const xR1 = x0 + w - ohOuterR;
  const yTop = m.cap + 9 - 6 * m.heavy + 1 * m.display;
  const xTopR = x0 + 378 + 43 * m.heavy - 2 * m.display;
  const xTopL = xTopR - b3(m, 111, 186, 181, 104);
  const yJoinL = 640 - 13 * m.heavy;
  const xJoinL = x0 + 298 - 29 * m.heavy + 3 * m.display;
  const slL = (xJoinL - xL0) / yJoinL;
  const slR = (xTopR - xR1) / yTop;
  const aL = (Math.atan2(yJoinL, xJoinL - xL0) * 180) / Math.PI;
  const aR = (Math.atan2(-yTop, xR1 - xTopR) * 180) / Math.PI;
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xL0, 0, aL), r: S(xL0 + hwL, 0, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xJoinL, yJoinL, aL), r: S(xJoinL + hwL, yJoinL, aL), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const right: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, yTop, aR), r: S(xTopL, yTop, aR), line: true, round: 0, joint: 'free', terminal: 'diagonal' },
      { l: S(xR1, 0, aR), r: S(xR1 - hwR, 0, aR), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const yBar = 254 - 5 * m.heavy;
  const tBar = b3(m, 44, 64, 48, 38) + 8 * m.cLow - 4 * m.cHigh;
  const insetL = slL * yBar;
  const insetR = -slR * yBar;
  const ohInnerL = b3(m, 224, 225, 210, 210) - ohOuterL - hwL0;
  const ohInnerR = b3(m, 268, 331, 329, 256) - ohOuterR - hwR;
  return {
    strokes: [
      left,
      right,
      ends(bar(xL0 + insetL + hwL0 * 0.35, xR1 - insetR - hwR * 0.35, yBar, tBar, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
      footSerif(xL0, xL0 + hwL, 0, { height: m.capSerifH, bracket: m.capBracket * 0.72, left: ohOuterL, right: ohInnerL, slope: slL, meets: 0 }),
      footSerif(xR1 - hwR, xR1, 0, { height: m.capSerifH, bracket: m.capBracket * 0.72, left: ohInnerR, right: ohOuterR, slope: slR, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

function V(m: Metrics, x0: number): Body {
  const w = w3(m, 704, 717, 710);
  const ohOuter = 26 - 10 * m.heavy + 6 * m.display;
  const xTL = x0 + ohOuter;
  const xTR = x0 + w - ohOuter;
  const hwL = b3(m, 104, 192, 183, 96);
  const hwR0 = b3(m, 62, 89, 60, 52);
  const hwR = hwR0 + 10 * m.cLow - 4 * m.cHigh;
  const vW = b3(m, 30, 53, 47, 28);
  const xVL = x0 + 348;
  const xVR = xVL + vW;
  const yBot = -9 + 4 * m.heavy;
  const [left, right] = capVVertex(xTL, hwL, xTR, hwR, xVL, xVR, yBot, m.cap, 1, 0);
  const slL = (xTL - xVL) / (m.cap - yBot);
  const slR = (xTR - xVR) / (m.cap - yBot);
  const ohInnerL = b3(m, 267, 339, 331, 256) - ohOuter - hwL;
  const ohInnerR = b3(m, 227, 232, 205, 205) - ohOuter - hwR0;
  return {
    strokes: [
      left,
      right,
      headSerif(xTL, xTL + hwL, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.76, left: ohOuter, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xTR - hwR, xTR, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.76, left: ohInnerR, right: ohOuter, slope: slR, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

function W(m: Metrics, x0: number): Body {
  const w = w3(m, 951, 1003, 975);
  const ohOuterL = 28 - 12 * m.heavy + 6 * m.display;
  const ohOuterR = 32 - 14 * m.heavy + 8 * m.display;
  const xTL = x0 + ohOuterL;
  const xTR = x0 + w - ohOuterR;
  const hwL1 = b3(m, 102, 188, 180, 94);
  const hwR10 = b3(m, 50, 75, 51, 44);
  const hwR1 = hwR10 + 8 * m.cLow - 3 * m.cHigh;
  const hwL2 = b3(m, 94, 176, 170, 88);
  const hwR20 = b3(m, 58, 86, 58, 50);
  const hwR2 = hwR20 + 8 * m.cLow - 3 * m.cHigh;
  const vW = b3(m, 29, 64, 59, 27);
  const xV1L = x0 + 298 + 3 * m.heavy - 6 * m.display;
  const xV1R = xV1L + vW;
  const xV2L = x0 + 629 + 22 * m.heavy - 18 * m.display;
  const xV2R = xV2L + vW;
  const yBot = -9 + 4 * m.heavy;
  const xMidL = x0 + 384 + 17 * m.heavy - 8 * m.display;
  const xMidR = xMidL + hwL2;
  const yMerge = m.cap * 0.78;
  const slM2 = (xMidL - xV2L) / (m.cap - yBot);
  const xS1TopR = x0 + 523 + 42 * m.heavy - 9 * m.display;
  const [s0, s1Raw] = capVVertex(xTL, hwL1, xS1TopR, hwR1, xV1L, xV1R, yBot, yMerge, 1, 0, 'free', 'buried', undefined, 2, m.cap);
  const slL = (xTL - xV1L) / (m.cap - yBot);
  const [s2, s3] = capVVertex(xMidL, hwL2, xTR, hwR2, xV2L, xV2R, yBot, m.cap, 3, 2);
  const slR = (xTR - xV2R) / (m.cap - yBot);
  const ohInnerL = b3(m, 266, 323, 310, 254) - ohOuterL - hwL1;
  const ohInnerR = b3(m, 218, 226, 200, 198) - ohOuterR - hwR20;
  return {
    strokes: [
      s0,
      s1Raw,
      s2,
      s3,
      headSerif(xTL, xTL + hwL1, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohOuterL, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xMidL, xMidR, m.cap, {
        height: m.capSerifH,
        bracket: m.capBracket * 0.72,
        left: 36 - 13 * m.heavy + 2 * m.display,
        right: 126 + 14 * m.heavy - 3 * m.display,
        slope: slM2,
        meets: 2,
      }),
      headSerif(xTR - hwR2, xTR, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohInnerR, right: ohOuterR, slope: slR, meets: 3 }),
    ],
    x1: x0 + w,
  };
}

function X(m: Metrics, x0: number): Body {
  const w = w3(m, 701, 732, 719);
  const hwT = b3(m, 113, 204, 193, 105);
  const hwN0 = b3(m, 67, 96, 66, 58);
  const hwN = hwN0 + 10 * m.cLow - 4 * m.cHigh;
  const xTL = x0 + 44 + 2 * m.heavy;
  const xBR = x0 + w - (28 - 12 * m.heavy + 4 * m.display);
  const xTR = x0 + w - (28 + 6 * m.heavy + 12 * m.display);
  const xBL = x0 + 20 - 6 * m.heavy + 4 * m.display;
  const yMid = 351;
  const xMid1L = x0 + 303 - 26 * m.heavy - 2 * m.display;
  const xMid2L = x0 + 306 - 12 * m.heavy + 6 * m.display;
  const a1 = (Math.atan2(-m.cap, xBR - hwT - xTL) * 180) / Math.PI;
  const a2 = (Math.atan2(-m.cap, xBL - (xTR - hwN0)) * 180) / Math.PI;
  const d1: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTL + hwT, m.cap, a1), r: S(xTL, m.cap, a1), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xMid1L + hwT, yMid, a1), r: S(xMid1L, yMid, a1), line: true },
      { l: S(xBR, 0, a1), r: S(xBR - hwT, 0, a1), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const d2: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTR, m.cap, a2), r: S(xTR - hwN, m.cap, a2), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xMid2L + hwN, yMid, a2), r: S(xMid2L, yMid, a2), line: true },
      { l: S(xBL + hwN, 0, a2), r: S(xBL, 0, a2), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const sl1Top = (xTL - xMid1L) / (m.cap - yMid);
  const sl1Bot = (xMid1L - (xBR - hwT)) / yMid;
  const sl2Top = (xTR - hwN0 - xMid2L) / (m.cap - yMid);
  const sl2Bot = (xMid2L - xBL) / yMid;
  const ohTL = xTL - (x0 + 17 + 6 * m.heavy - 8 * m.display);
  const inTL = x0 + b3(m, 314, 366, 351, 300) - (xTL + hwT);
  const ohTR = x0 + w - (12 + 2 * m.heavy + 2 * m.display) - xTR;
  const inTR = xTR - hwN0 - (x0 + b3(m, 436, 454, 461, 444));
  const ohBL = xBL - x0;
  const inBL = x0 + b3(m, 250, 250, 234, 234) - (xBL + hwN0);
  const ohBR = x0 + w - xBR;
  const inBR = xBR - hwT - (x0 + b3(m, 409, 401, 378, 396));
  return {
    strokes: [
      d1,
      d2,
      headSerif(xTL, xTL + hwT, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohTL, right: inTL, slope: sl1Top, meets: 0 }),
      headSerif(xTR - hwN, xTR, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: inTR, right: ohTR, slope: sl2Top, meets: 1 }),
      footSerif(xBL, xBL + hwN, 0, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohBL, right: inBL, slope: sl2Bot, meets: 1 }),
      footSerif(xBR - hwT, xBR, 0, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: inBR, right: ohBR, slope: sl1Bot, meets: 0 }),
    ],
    x1: x0 + w,
  };
}

function Y(m: Metrics, x0: number): Body {
  const w = w3(m, 653, 688, 676);
  const s = m.capStem - 1 - 4 * m.display;
  const xStemL = x0 + 276 - 18 * m.heavy;
  const xStemR = xStemL + s;
  const yJoin = 282 - 20 * m.heavy + 4 * m.display;
  const hwL = b3(m, 102, 187, 183, 96);
  const hwR0 = b3(m, 60, 87, 59, 50);
  const hwR = hwR0 + 10 * m.cLow - 4 * m.cHigh;
  const ohOuterL = 24 - 11 * m.heavy + 2 * m.display;
  const ohOuterR = 24 - 11 * m.heavy + 8 * m.display;
  const xTL = x0 + ohOuterL;
  const xTR = x0 + w - ohOuterR;
  const slL = (xTL - xStemL) / (m.cap - yJoin);
  const slR = (xTR - xStemR) / (m.cap - yJoin);
  const aL = (Math.atan2(yJoin - m.cap, xStemL - xTL) * 180) / Math.PI;
  const aR = (Math.atan2(yJoin - m.cap, xStemR - xTR) * 180) / Math.PI;
  // The thick arm's inner edge stops where it meets the thin arm's outer one, so it never comes out past the stem.
  const kL = (xTL - xStemL + hwL * 0.02) / (m.cap - yJoin);
  const up = (xStemL + hwL * 0.98 - xStemR) / (slR - kL);
  const diagL: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTL + hwL, m.cap, aL), r: S(xTL, m.cap, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xStemR + slR * up - 1, yJoin + up, aL), r: S(xStemL, yJoin, aL), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const diagR: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTR, m.cap, aR), r: S(xTR - hwR, m.cap, aR), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xStemR, yJoin, aR), r: S(xStemR - hwR * 0.98, yJoin, aR), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const ohInnerL = b3(m, 265, 329, 322, 254) - ohOuterL - hwL;
  const ohInnerR = b3(m, 225, 229, 203, 203) - ohOuterR - hwR0;
  const footOHL = xStemL - (x0 + 174 - 4 * m.heavy + 4 * m.display);
  const footOHR = x0 + 472 + 50 * m.heavy - 10 * m.display - xStemR;
  return {
    strokes: [
      diagL,
      diagR,
      ends(stem(xStemL, 0, yJoin + 32, s), 'free', ['buried', 0]),
      headSerif(xTL, xTL + hwL, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohOuterL, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xTR - hwR, xTR, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.74, left: ohInnerR, right: ohOuterR, slope: slR, meets: 1 }),
      capFoot(m, xStemL, s, 2, { left: footOHL, right: footOHR }),
    ],
    x1: x0 + w,
  };
}

function K(m: Metrics, x0: number): Body {
  const s = m.capStem;
  const xL = x0 + m.capSerifOH;
  const w = w3(m, 676, 739, 714);
  const x1 = x0 + w;
  const hwArm = b3(m, 72, 104, 70, 62) + 12 * m.cLow - 4 * m.cHigh;
  const xArmSerifR = x1 - (19 + 7 * m.heavy + 7 * m.display);
  const armOHR = 22 - 4 * m.display;
  const xArmTopR = xArmSerifR - armOHR;
  const xArmTopL = xArmTopR - hwArm;
  const xJoinL = xL + s + 10 - 2 * m.heavy;
  const yJoinL = 357 - 14 * m.display;
  const slArm = (xArmTopL - xJoinL) / (m.cap - yJoinL);
  const aArm = (Math.atan2(yJoinL - m.cap, xJoinL - xArmTopL) * 180) / Math.PI;
  // Anchor arm & leg lower-left vertex together inside stem so arm's bottom cap slopes up-right strictly above leg's inner edge (0u lower-crotch fang!).
  const xArmBuryR = xL + s - 6;
  const yArmBuryR = yJoinL - (xJoinL - xArmBuryR) / slArm;
  const crotch = legCrotch(xArmBuryR, yArmBuryR, x1 - footW(m), x1, xArmTopR, m.cap, slArm);
  const arm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xArmTopR, m.cap, aArm), r: S(xArmTopL, m.cap, aArm), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(crotch.x, crotch.y, aArm), r: S(xArmBuryR, yArmBuryR, aArm), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const leg = landing(xArmBuryR, yArmBuryR, crotch.x, crotch.y, x1 - footW(m), x1, 1);
  const armOHL = xArmTopL - (x0 + 402 + 49 * m.heavy - 1 * m.display);
  return {
    strokes: [
      stem(xL, 0, m.cap, s),
      arm,
      leg,
      capHead(m, xL, s, 0),
      capFoot(m, xL, s, 0),
      headSerif(xArmTopL, xArmTopR, m.cap, {
        height: m.capSerifH,
        bracket: m.capBracket * 0.68,
        left: armOHL,
        right: armOHR,
        slope: slArm,
        meets: 1,
      }),
    ],
    x1,
  };
}

/** M: splayed outer legs + exact `capVVertex` center V (`400T: [435..469]`, `600T: [416..488]`, `600H: [395..460]`). */
function M(m: Metrics, x0: number): Body {
  const w = w3(m, 901, 972, 944);
  const sL0 = b3(m, 55, 81, 58, 48);
  const sL = sL0 + 10 * m.cLow - 4 * m.cHigh;
  const sR = b3(m, 95, 178, 169, 88);
  const hwL = b3(m, 98, 180, 174, 90);
  const hwR0 = b3(m, 53, 76, 56, 46);
  const hwR = hwR0 + 10 * m.cLow - 4 * m.cHigh;
  const xBotL = x0 + 72 - 6 * m.heavy + 5 * m.display;
  const xTopL = x0 + 161 + 6 * m.heavy - 7 * m.display;
  const xBotR = x0 + w - (71 - 6 * m.heavy + 7 * m.display);
  const xTopR = x0 + w - (160 + 6 * m.heavy - 9 * m.display);
  const xDiagTL = x0 + 138 - 9 * m.display;
  const xDiagTR = x0 + 721 + 7 * m.heavy - 30 * m.display;
  const vW = b3(m, 34, 70, 63, 30);
  const xVL = x0 + 420 - 12 * m.heavy - 19 * m.display;
  const xVR = xVL + vW;
  const [diagL, diagR] = capVVertex(xDiagTL, hwL, xDiagTR, hwR, xVL, xVR, 0, m.cap, 3, 2, 'buried', 'buried', 0, 1);
  const slLegL = (xTopL - xBotL) / m.cap;
  const slLegR = (xTopR - xBotR) / m.cap;
  const ohTopL = xTopL - (x0 + 62 - 1 * m.display);
  const ohTopR = x0 + 839 + 70 * m.heavy - 27 * m.display - xTopR;
  const inBotL = x0 + b3(m, 236, 264, 238, 224) - (xBotL + sL0);
  const inBotR = xBotR - sR - (x0 + b3(m, 626, 613, 593, 610));
  return {
    strokes: [
      diagonal(xBotL + sL / 2, 0, xTopL + sL / 2, m.cap, sL, { start: 0, end: 0 }),
      diagonal(xBotR - sR / 2, 0, xTopR - sR / 2, m.cap, sR, { start: 0, end: 0 }),
      diagL,
      diagR,
      headSerif(xTopL, xDiagTL + hwL, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.76, left: ohTopL, right: 0, slope: slLegL, meets: 0 }),
      footSerif(xBotL, xBotL + sL, 0, { height: m.capSerifH, bracket: m.capBracket * 0.78, left: xBotL - x0, right: inBotL, slope: slLegL, meets: 0 }),
      headSerif(xDiagTR - hwR, xTopR, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.76, left: 0, right: ohTopR, slope: slLegR, meets: 1 }),
      footSerif(xBotR - sR, xBotR, 0, { height: m.capSerifH, bracket: m.capBracket * 0.78, left: inBotR, right: x0 + w - xBotR, slope: slLegR, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

/** N: modulated thin verticals + bold exact-parallel diagonal (`y351: 124 / 225 / 218u`). */
function N(m: Metrics, x0: number): Body {
  const w = w3(m, 747, 732, 706);
  const sV = b3(m, 58, 84, 60, 50) + 10 * m.cLow - 4 * m.cHigh;
  const xL = x0 + m.capSerifOH;
  const xR = x0 + w - m.capSerifOH - sV;
  const xTopR = xL + 69 + 99 * m.heavy - 18 * m.display;
  const xBotL = xR - 2;
  const yMeetL = 555 - 42 * m.heavy + 27 * m.display;
  const yMeetR = 175 + 118 * m.heavy - 22 * m.display;
  const dx = xBotL - (xL + sV);
  const aDiag = (Math.atan2(-yMeetL, dx) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, m.cap, aDiag), r: S(xL + 4, m.cap, aDiag), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xR, yMeetR, aDiag), r: S(xL + sV, yMeetL, aDiag), line: true },
      { l: S(xR + sV - 4, 0, aDiag), r: S(xBotL, 0, aDiag), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const rFootOH = 102 - 11 * m.heavy + 9 * m.display;
  return {
    strokes: [
      stem(xL, 0, m.cap, sV),
      stem(xR, 0, m.cap, sV),
      diag,
      capHead(m, xL, sV, 0, { right: 0 }),
      capFoot(m, xL, sV, 0, { right: rFootOH }),
      capHead(m, xR, sV, 1, { left: rFootOH }),
    ],
    x1: x0 + w,
  };
}

function Z(m: Metrics, x0: number): Body {
  const w = w3(m, 571, 600, 584);
  const flareBot = 33 + 1 * m.heavy + 1 * m.display;
  const xTopL = x0 + 33 - 10 * m.display;
  const xTopR = x0 + w - 17;
  const xBotR = x0 + w - flareBot;
  const t = b3(m, 47, 68, 43, 40) + 8 * m.cLow - 4 * m.cHigh;
  const c = b3(m, 100, 180, 182, 96);
  const a = (Math.atan2(t * 1.35 - m.cap, x0 + c - xTopR) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, m.cap - t, a), r: S(xTopR - c, m.cap - t * 0.35, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + c, t * 0.35, a), r: S(x0, t, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const topLen = 185 + 20 * m.heavy + 4 * m.display;
  const botLen = 198 + 29 * m.heavy - 4 * m.display;
  const topTipW = b3(m, 29, 63, 37, 26) + 5 * m.cLow;
  const botTipW = b3(m, 33, 67, 38, 29) + 5 * m.cLow;
  return {
    strokes: [
      diag,
      bar(xTopL, xTopR, m.cap - t / 2, t),
      bar(x0, xBotR, t / 2, t),
      armBeak({ xOuter: xTopL, yOuter: m.cap, direction: 'down', outer: 'left', len: topLen, barW: t, tipW: topTipW, flare: 8 * m.display, bracketReach: topLen * 0.94, meets: 1 }),
      armBeak({ xOuter: xBotR, yOuter: 0, direction: 'up', outer: 'right', len: botLen, barW: t, tipW: botTipW, flare: flareBot, bracketReach: botLen * 0.96, meets: 2 }),
    ],
    x1: x0 + w,
  };
}

// Extended uppercase (`AE`, `OE`, `Oslash`) ————————————————————————————————

function AE(m: Metrics, x0: number): Body {
  const s = m.capStem * 0.94;
  const sOH = m.capSerifOH * 0.7;
  const aSpan = capHStemW(m) * 0.64;
  const xL0 = x0 + sOH;
  const xStem = xL0 + aSpan - s * 0.45;
  const hwL = b3(m, 72, 106, 78, 62) + 8 * m.cLow - 4 * m.cHigh;
  const slope = (xStem + s * 0.22 - hwL / 2 - xL0) / m.cap;
  const aLeg = (Math.atan2(1, slope) * 180) / Math.PI;
  const t = m.capBar;
  const eArm = capHStemW(m) * 0.68;
  const flare = 26;
  const xTop = xStem + eArm - flare;
  const xMid = xStem + eArm * 0.78;
  const xBot = xStem + eArm - flare;
  const yMid = m.cap * 0.51;
  const yBarA = m.cap * 0.36;
  const insetA = slope * yBarA;
  const beakLen = m.cap * 0.24;
  const tipW = m.capSerifH * 0.9;
  return {
    strokes: [
      stem(xStem, 0, m.cap, s),
      {
        role: 'diagonal',
        ribs: [
          { l: S(xL0, 0, aLeg), r: S(xL0 + hwL, 0, aLeg), line: true, joint: 'free', terminal: 'diagonal' },
          { l: S(xL0 + slope * m.cap, m.cap, aLeg), r: S(xL0 + slope * m.cap + hwL, m.cap, aLeg), round: 0, joint: 'buried', meets: 0 },
        ],
      },
      ends(bar(xL0 + insetA + hwL * 0.3, xStem + s / 2, yBarA, t * 0.94, { left: 0, right: 0 }), ['buried', 1], ['buried', 0]),
      ends(bar(xStem + s / 2, xTop, m.cap - t / 2, t), ['buried', 0]),
      ends(bar(xStem + s / 2, xMid, yMid, t * 0.94), ['buried', 0]),
      ends(bar(xStem + s / 2, xBot, t / 2, t), ['buried', 0]),
      footSerif(xL0, xL0 + hwL, 0, { height: m.capSerifH, bracket: m.capBracket * 0.75, left: sOH, right: sOH * 0.78, slope, meets: 1 }),
      armBeak({ xOuter: xTop, yOuter: m.cap, direction: 'down', outer: 'right', len: beakLen, barW: t, tipW, meets: 3 }),
      armBeak({ xOuter: xBot, yOuter: 0, direction: 'up', outer: 'right', len: beakLen * 1.1, barW: t, tipW, flare, meets: 5 }),
      midBarFinial(xMid, yMid, t * 0.94, m.cap * 0.15, tipW, 4),
    ],
    x1: xBot + flare,
  };
}

function OE(m: Metrics, x0: number): Body {
  const s = m.capStem * 0.94;
  const archW = m.capOWidth * 0.72;
  const xStem = x0 + archW - s * 0.45;
  const t = m.capBar;
  const eArm = capHStemW(m) * 0.68;
  const flare = 26;
  const xTop = xStem + eArm - flare;
  const xMid = xStem + eArm * 0.78;
  const xBot = xStem + eArm - flare;
  const yMid = m.cap * 0.51;
  const beakLen = m.cap * 0.24;
  const tipW = m.capSerifH * 0.9;
  const sideL = m.capBowl * 0.96;
  const cy = m.cap / 2;
  const cx = x0 + archW * 0.6;
  const xBury = xStem + s * 0.55;
  const cArch: Stroke = {
    role: 'bowl',
    fair: true,
    ribs: [
      { l: S(xBury, m.cap - t, 180, m.ti), r: S(xBury, m.cap, 180, m.t), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(cx, m.cap - t, 180, m.ti), r: S(cx, m.cap, 180, m.t) },
      { l: S(x0 + sideL, cy, 270, m.ti), r: S(x0, cy, 270, m.t) },
      { l: S(cx, t, 0, m.ti), r: S(cx, 0, 0, m.t), line: true },
      { l: S(xBury, t, 0, m.ti), r: S(xBury, 0, 0, m.t), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return {
    strokes: [
      stem(xStem, 0, m.cap, s),
      cArch,
      ends(bar(xStem + s / 2, xTop, m.cap - t / 2, t), ['buried', 0]),
      ends(bar(xStem + s / 2, xMid, yMid, t * 0.94), ['buried', 0]),
      ends(bar(xStem + s / 2, xBot, t / 2, t), ['buried', 0]),
      armBeak({ xOuter: xTop, yOuter: m.cap, direction: 'down', outer: 'right', len: beakLen, barW: t, tipW, meets: 2 }),
      armBeak({ xOuter: xBot, yOuter: 0, direction: 'up', outer: 'right', len: beakLen * 1.1, barW: t, tipW, flare, meets: 4 }),
      midBarFinial(xMid, yMid, t * 0.94, m.cap * 0.15, tipW, 3),
    ],
    x1: xBot + flare,
  };
}

function Oslash(m: Metrics, x0: number): Body {
  const base = O(m, x0);
  const w = base.x1 - x0;
  const sw = m.capThin * 0.94;
  const slash = diagonal(x0 + w * 0.08, -m.capO * 5.2, base.x1 - w * 0.08, m.cap + m.capO * 5.2, sw);
  return { strokes: [...base.strokes, slash], x1: base.x1 };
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
