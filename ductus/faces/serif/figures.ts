/**
 * AppAutomaton Serif's proportional default lining figures (`0–9`), diagonal slashed zero
 * (`zero`), and tabular lining alternates (`tnum` OpenType feature), each fixed
 * at 400T / 600T / 600H (notes.md) and drawn between them.
 */

import { through, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import { diagonal } from '../../src/kit/anatomy.ts';
import { S, bar, ends, rib, stem, turn, type Box } from '../../src/kit/shapes.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import {
  armBeak,
  capFoot,
  editorialLoop,
  shearedTail,
} from './parts.ts';
import { gradeShift, type Metrics } from './space.ts';

const top = (m: Metrics) => m.cap + m.capO;
const bot = (m: Metrics) => -m.capO;

/**
 * Exact design-width scale factor (`1.0` at every `(wght, opsz)` under default `d.width = 1`,
 * scaling smoothly with the design `width` slider without introducing nonlinear curvature).
 */
const dWidth = (m: Metrics): number =>
  m.capOWidth / (662 + 29 * m.heavy - 16 * m.light - 10 * m.display - 3 * m.heavy * m.display);

/**
 * Strictly piecewise-bilinear helper across `(wght ∈ {300, 400, 700} × opsz ∈ {16, 96})`,
 * passing exactly through `(400T, 600T, 600H)` with zero mid-axis bow at `wght = 600`.
 */
const bil = (
  m: Metrics,
  v400T: number,
  v600T: number,
  v600H: number,
  v400H = v400T + (v600H - v600T),
  v300T = v400T - (v600T - v400T) * 0.34,
): number => {
  const t = v400T + (v600T - v400T) * m.heavy + (v300T - v400T) * m.light;
  const h = v400H + (v600H - v400H) * m.heavy + (v300T - v400T) * m.light;
  return t + (h - t) * m.display;
};

/** Width-scaled bilinear helper for horizontal figure envelopes. */
const fw3 = (m: Metrics, v400T: number, v600T: number, v600H: number): number =>
  bil(m, v400T, v600T, v600H, v400T + (v600H - v600T), v400T - (v600T - v400T) * 0.25) * dWidth(m);

/** The hood `2` and `3` share with `?`: how thin its crown is, and the level cut it swells to. */
const hoodThin = (m: Metrics): number => bil(m, 52, 72, 44, 40, 42) + 12 * m.cLow - 6 * m.cHigh;
const hoodEnd = (m: Metrics, x: number): Rib => {
  const w = bil(m, 90, 138, 126, 86, 68) * dWidth(m);
  const y = bil(m, 554, 538, 546, 558, 560) + 12 * m.apHigh - 8 * m.apLow;
  return { l: S(x + w, y, 270, 0.6), r: S(x, y, 270, 0.6), round: 0, joint: 'free', terminal: 'curve' };
};

/** The lobe `3` and `5` share: the width of its level cut, and its height. */
const lobeW = (m: Metrics): number => bil(m, 94, 142, 132, 90, 72) * dWidth(m);
const yLobe = (m: Metrics): number => bil(m, 176, 190, 182, 172, 170) - 5 * m.apHigh + 3 * m.apLow;

// 0 & slashed zero —————————————————————————————————————————————————————————

function zero(m: Metrics, x0: number): Body {
  const w = fw3(m, 545, 593, 596);
  // `0` walls: 400T side=112 thin=50 (full outer shoulders + open inner counter); 600T side=185 thin=69; 600H side=180 thin=39.
  const side = m.capBowl * 1.046 - 12.7 * m.heavy + 3.4 * m.display;
  const thin = m.capThin * 0.90 + 5.0 * m.heavy - 6.6 * m.display * m.heavy;
  const tq = m.t + 0.024 + 0.012 * m.heavy - 0.008 * m.display;
  const tiq = m.ti + 0.036 + 0.004 * m.heavy - 0.008 * m.display;
  const box: Box = { x0, x1: x0 + w, y0: bot(m), y1: top(m) };
  return {
    strokes: [
      editorialLoop(m, box, side, thin, {
        innerStress: 0,
        outQ: [tq, tq, tq, tq],
        inQ: [tiq, tiq, tiq, tiq],
      }),
    ],
    x1: x0 + w,
  };
}

function zeroSlash(m: Metrics, x0: number): Body {
  const z = zero(m, x0);
  const w = z.x1 - x0;
  const sw = m.capThin * 0.88;
  const slash = ends(
    diagonal(x0 + w * 0.21, m.cap * 0.14, z.x1 - w * 0.21, m.cap * 0.86, sw, { start: 'square', end: 'square' }),
    ['buried', 0],
    ['buried', 0],
  );
  return { strokes: [...z.strokes, slash], x1: z.x1 };
}

// 1 ————————————————————————————————————————————————————————————————————————

/** 1: sturdy vertical stem (beveled under the concave ski-jump top flag) + wide bilateral base serif. */
function one(m: Metrics, x0: number): Body {
  const w = fw3(m, 365, 411, 370);
  const s = bil(m, 98, 168, 170, 94, 70);
  const ohL = bil(m, 138, 122, 102, 118, 138) * dWidth(m);
  const ohR = w - s - ohL;
  const xStem = x0 + ohL;
  const yTop = m.cap + 9;
  const yFlagBot = bil(m, 576, 523, 548, 576, 594);
  const flagH = bil(m, 31, 57, 35, 29, 25);
  const yFlagTop = yFlagBot + flagH;
  const plateau = bil(m, 22, 50, 36, 22, 18);
  const xCrestL = xStem + s - plateau;
  const stemStroke: Stroke = {
    role: 'stem',
    ribs: [
      rib(xStem + s / 2, 0, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      {
        l: S(xStem, yFlagBot + 14, 90),
        r: S(xStem + s, yTop, 90),
        joint: 'free',
        terminal: 'stem',
      },
    ],
  };
  const flag: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(x0, yFlagTop, 7, 0.54), r: S(x0, yFlagBot, 0, 0.5), round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xCrestL, yTop, 46, 0.54), r: S(xStem + 6, yFlagBot, 0, 0.4), line: true },
      { l: S(xStem + s - 2, yTop, 0), r: S(xStem + s * 0.55, yFlagBot, 0), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return {
    strokes: [
      stemStroke,
      flag,
      capFoot(m, xStem, s, 0, { left: ohL, right: ohR }),
    ],
    x1: x0 + w,
  };
}

// 2 ————————————————————————————————————————————————————————————————————————

/** 2: a hood cut level, thinning over its crown, full down its diagonal, on a beaked base. */
function two(m: Metrics, x0: number): Body {
  const w = fw3(m, 479, 526, 510);
  const x1 = x0 + w;
  const sd = bil(m, 103, 178, 162, 98, 74);
  const th = hoodThin(m);
  const baseH = bil(m, 85, 135, 138, 86, 62) + 8 * m.cLow - 5 * m.cHigh;
  const yCorner = bil(m, 22, 50, 30, 20, 16);
  const splayR = bil(m, 41, 26, 28, 38, 42);
  const xBaseR = x1 - splayR;
  const yTurnOut = bil(m, 511, 518, 526, 516, 508);
  const yTurnIn = bil(m, 493, 465, 470, 496, 502);
  const xArchR = x1 - bil(m, 35, 32, 28, 32, 36);
  const ankleSpan = bil(m, 123, 168, 156, 118, 100);
  const xMidOut = x0 + bil(m, 175, 194, 187, 172, 170) * dWidth(m);
  const yMidOut = bil(m, 206, 239, 218, 200, 196);
  const xMidIn = x0 + bil(m, 282, 308, 298, 278, 272) * dWidth(m);
  const yMidIn = bil(m, 224, 240, 246, 226, 218);
  const xCrownOut = x0 + bil(m, 232, 258, 256, 232, 230) * dWidth(m);
  const xCrownIn = x0 + bil(m, 226, 246, 242, 226, 226) * dWidth(m);
  const xTip = x0 + bil(m, 18, 20, 24, 20, 18) * dWidth(m);
  const aFlat = (Math.atan2(yMidIn - (baseH - 2), xMidIn - (x0 + ankleSpan)) * 180) / Math.PI;

  const spine: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      {
        l: S(x0, yCorner, 46),
        r: S(x0 + ankleSpan, baseH - 2, 46),
        line: true,
        round: 0,
        joint: 'buried',
        meets: 1,
      },
      {
        l: S(xMidOut, yMidOut, 48, 0.56),
        r: S(xMidIn, yMidIn, aFlat, 0.56),
      },
      { l: S(xArchR - sd, yTurnIn, 90, 0.56, 0.58), r: S(xArchR, yTurnOut, 90, 0.58, 0.58) },
      { l: S(xCrownIn, top(m) - th, 180, 0.6, 0.58), r: S(xCrownOut, top(m), 180, 0.6, 0.61) },
      hoodEnd(m, xTip),
    ],
  };

  const xDiagTop = x0 + (baseH - yCorner) + 20;
  const baseBar: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(x0, yCorner, 46), r: S(x0, 0, 0), line: true, round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xDiagTop, baseH, 0), r: S(xDiagTop, 0, 0), line: true },
      { l: S(xBaseR - 18, baseH, 0), r: S(xBaseR, 0, 0), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };

  // Outward-splayed right beak (`(449,0)->(490,188)->(461,188)` in 400T; `(487,0)->(515,239)->(485,239)` in 600H).
  const beakTop = bil(m, 188, 231, 239, 194, 174);
  const tipWBeak = bil(m, 29, 45, 30, 26, 24);
  const chordDeg = (Math.atan2(beakTop, splayR) * 180) / Math.PI;
  const rightSpur: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(x0 + w * 0.63, baseH, 0, 0.64), r: S(xBaseR, 0, chordDeg, 0.5), round: 0, joint: 'buried', meets: 1 },
      { l: S(x1 - tipWBeak, beakTop, 68, 0.56), r: S(x1, beakTop, chordDeg, 0.5), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
  return { strokes: [spine, baseBar, rightSpur], x1 };
}

// 3 ————————————————————————————————————————————————————————————————————————

/** 3: a hood and a lobe, both cut level, meeting in a waist cut plumb. */
function three(m: Metrics, x0: number): Body {
  const w = fw3(m, 469, 513, 504);
  const x1 = x0 + w;
  const sdL = bil(m, 102, 165, 157, 98, 72);
  const sdU = bil(m, 98, 164, 158, 94, 70);
  const thTop = hoodThin(m);
  const thBot = bil(m, 45, 59, 38, 36, 36) + 12 * m.cLow - 5 * m.cHigh;
  const yMidBot = bil(m, 335, 317, 332, 342, 342);
  const yMidTop = bil(m, 374, 378, 382, 376, 376);
  const xM = x0 + bil(m, 129, 162, 155, 126, 122) * dWidth(m);
  const xCleft = x0 + bil(m, 263, 304, 289, 256, 252) * dWidth(m);
  const yCleft = bil(m, 397, 395, 403, 403, 398);
  const xUpR = x1 - bil(m, 42, 42, 44, 42, 42) * dWidth(m);
  const yUpOut = bil(m, 559, 555, 565, 565, 562);
  const yUpIn = bil(m, 535, 502, 509, 538, 548);
  const xUpCrownOut = x0 + bil(m, 236, 260, 254, 236, 234) * dWidth(m);
  const xUpCrownIn = x0 + bil(m, 230, 248, 242, 230, 230) * dWidth(m);
  const xTip = x0 + bil(m, 34, 30, 34, 34, 36) * dWidth(m);
  const xBotOut = x0 + bil(m, 224, 237, 240, 226, 220) * dWidth(m);
  const xBotIn = x0 + bil(m, 230, 252, 243, 228, 226) * dWidth(m);
  const yLoOut = bil(m, 208, 207, 208, 208, 208);
  const yLoIn = bil(m, 177, 160, 168, 180, 184);
  const xWaistInL = x0 + bil(m, 234, 238, 226, 224, 226) * dWidth(m);
  const yWaistInL = bil(m, 402, 405, 411, 411, 402);

  const upper: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xM, yMidTop, 8, 0.54), r: S(xM, yMidBot, 0, 0.5), round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xWaistInL, yWaistInL, 26, 0.55), r: S(xCleft, yCleft, 16, 0.55) },
      { l: S(xUpR - sdU, yUpIn, 90, 0.57), r: S(xUpR, yUpOut, 90, 0.58) },
      { l: S(xUpCrownIn, top(m) - thTop, 180, 0.6, 0.58), r: S(xUpCrownOut, top(m), 180, 0.6, 0.6) },
      hoodEnd(m, xTip),
    ],
  };

  // The lower bowl runs into the waist cleft at 172°, just under level, and buries inside the waist bar.
  const lower: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(x0 + lobeW(m), yLobe(m), 270, 0.6), r: S(x0, yLobe(m), 270, 0.6), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(xBotIn, bot(m) + thBot, 0, 0.59, 0.6), r: S(xBotOut, bot(m), 0, 0.6) },
      { l: S(x1 - sdL, yLoIn, 90, 0.58), r: S(x1, yLoOut, 90, 0.59) },
      { l: S(xM + 60, yMidBot, 180, 0.58), r: S(xCleft, yCleft, 176, 0.5, 0.58) },
      { l: S(xM + 1, yMidBot, 180, 0.5), r: S(xCleft - 24, yCleft - 2, 180, 0.5), round: 0, joint: 'buried', meets: 0 },
    ],
  };

  return { strokes: [upper, lower], x1 };
}

// 4 ————————————————————————————————————————————————————————————————————————

function four(m: Metrics, x0: number): Body {
  const w = fw3(m, 560, 611, 591);
  const x1 = x0 + w;
  // `4`: stem, crossbar, diagonal, and bilateral foot serif.
  const s = bil(m, 95, 159, 166, 98, 68);
  const xs = x0 + bil(m, 344, 327, 308, 336, 350) * dWidth(m);
  const yBarBot = bil(m, 180, 181, 186, 184, 180);
  const t = bil(m, 52, 73, 48, 42, 42) + 10 * m.cLow - 5 * m.cHigh;
  const yBarTop = yBarBot + t;
  const yBar = (yBarBot + yBarTop) / 2;
  const yDiagL = yBarTop;
  const hw = bil(m, 62, 84, 59, 48, 48) + 8 * m.cLow - 4 * m.cHigh;
  const xTopDiagL = xs + bil(m, 30, 27, 42, 46, 16) * dWidth(m);
  const dy = m.cap - yDiagL;
  const dx = xTopDiagL - x0;
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  const g = (gradeShift(m) * Math.hypot(dx, dy)) / dy;
  const inBar = (t * 0.5 * dx) / dy;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      {
        l: S(x0 + g, yDiagL, a),
        r: S(x0 + hw + g - inBar, yDiagL - t * 0.5, a),
        line: true,
        round: 0,
        joint: 'buried',
        meets: 2,
      },
      {
        l: S(xTopDiagL, m.cap, a),
        r: S(xTopDiagL + hw, m.cap, a),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
    ],
  };
  const lOH = bil(m, 104, 86, 81, 96, 104) * dWidth(m);
  const rOH = bil(m, 104, 84, 81, 96, 104) * dWidth(m);
  return {
    strokes: [
      stem(xs, 0, m.cap, s),
      diag,
      bar(x0, x1, yBar, t),
      capFoot(m, xs, s, 0, { left: lOH, right: rOH }),
    ],
    x1,
  };
}

// 5 ————————————————————————————————————————————————————————————————————————

function five(m: Metrics, x0: number): Body {
  const w = fw3(m, 447, 492, 491);
  const x1 = x0 + w;
  // 5: slanted left stem, sturdy top bar (with headline upturned flag), right-sweeping bowl + sculpted lobe.
  const sLeft = bil(m, 49, 57, 43, 40, 40) + 8 * m.cLow - 4 * m.cHigh;
  const sd = bil(m, 87, 138, 133, 84, 64);
  const thBot = bil(m, 45, 61, 38, 36, 36) + 12 * m.cLow - 5 * m.cHigh;
  const tTop = bil(m, 95, 155, 143, 90, 68) + 12 * m.cLow - 8 * m.cHigh;
  const xBot = x0 + bil(m, 49, 45, 51, 51, 49) * dWidth(m);
  const xTop = x0 + bil(m, 102, 109, 113, 104, 100) * dWidth(m);
  const xBarR = x1 - bil(m, 33, 40, 47, 36, 32) * dWidth(m);
  const yIn = bil(m, 369, 316, 320, 368, 384);
  const yJoinOut = bil(m, 454, 463, 462, 454, 452);
  const yMidOut = bil(m, 436, 447, 447, 436, 434);
  const yMidIn = bil(m, 335, 286, 286, 335, 348);
  const xMid = x0 + bil(m, 232, 250, 256, 234, 228) * dWidth(m);
  const yBowlOut = bil(m, 212, 217, 218, 214, 212);
  const yBowlIn = bil(m, 177, 153, 151, 177, 186);
  const xBotOut = x0 + bil(m, 218, 237, 236, 218, 215) * dWidth(m);
  const xBotIn = x0 + bil(m, 223, 253, 244, 222, 220) * dWidth(m);
  const xStemJoinOut = xBot + ((yJoinOut - yIn) / (m.cap - yIn)) * (xTop - xBot) + sLeft;

  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      {
        l: S(xStemJoinOut - 6, yJoinOut, -4, 0.56),
        r: S(xBot + 4, yIn, 0, 0.56),
        round: 0,
        joint: 'buried',
        meets: 0,
      },
      { l: S(xMid, yMidOut, -14, 0.58), r: S(xMid - 14, yMidIn, -18, 0.58) },
      { l: S(x1, yBowlOut, 270, m.t), r: S(x1 - sd, yBowlIn, 270, m.ti) },
      { l: S(xBotOut, bot(m), 180, 0.6, m.t), r: S(xBotIn, bot(m) + thBot, 180, 0.6, m.ti) },
      { l: S(x0, yLobe(m), 90, 0.6), r: S(x0 + lobeW(m), yLobe(m), 90, 0.6), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  // Left slanted stem from `(xBot, yIn)` to `(xTop, m.cap)` with exact horizontal width `sLeft`.
  const aStem = (Math.atan2(m.cap - yIn, xTop - xBot) * 180) / Math.PI;
  const leftStem: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBot, yIn, aStem), r: S(xBot + sLeft, yIn, aStem), line: true, round: 0, joint: 'free', terminal: 'diagonal' },
      { l: S(xTop, m.cap, aStem), r: S(xTop + sLeft, m.cap, aStem), round: 0, joint: 'free', terminal: 'diagonal' },
    ],
  };

  const topBar: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xTop + sLeft * 0.2, m.cap, 0), r: S(xTop + sLeft * 0.2, m.cap - tTop, 0), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xBarR, m.cap, 0), r: S(xBarR, m.cap - tTop, 0), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };

  return {
    strokes: [leftStem, topBar, bowl],
    x1,
  };
}

// 6 & 9 — Asymmetric calligraphic figures (zero join bump!) ————————

function six(m: Metrics, x0: number): Body {
  const w = fw3(m, 490, 552, 540);
  const x1 = x0 + w;
  // `6` geometry (400T / 600T / 600H):
  //   Outer back: left extreme `(x0, 277/292/300)` sweeps unbroken from bottom-center `(xBot, -10)`
  //   up through the diagonal spine to the sculpted oblique top-right finial `(xTipOut, 711..713)`.
  //   Open bowl springs buried inside the left spine wall at the inner crotch `(xInL, yCrotch)`,
  //   arches over `(xLoopTop, 443/462/453)`, down `(x1, 236/247/244)`, and buries collinearly at
  //   the bottom crown — mathematically eliminating the outer-wall join bump at 500px!
  const sdL = bil(m, 102, 171, 169, 100, 72);
  const sdR = bil(m, 99, 152, 153, 98, 70);
  const thBot = bil(m, 47, 65, 40, 37, 37) + 12 * m.cLow - 5 * m.cHigh;
  const thLoop = bil(m, 66, 92, 68, 52, 50) + 14 * m.cLow - 6 * m.cHigh;
  const yLoopTop = bil(m, 443, 462, 453, 438, 440);
  const xLoopTopOut = x0 + bil(m, 286, 351, 337, 278, 276) * dWidth(m);
  const xLoopTopIn = x0 + bil(m, 233, 246, 244, 232, 230) * dWidth(m);
  const yRightOut = bil(m, 236, 247, 244, 236, 236);
  const yRightIn = bil(m, 205, 203, 192, 200, 210);
  const yLeftOut = bil(m, 277, 292, 300, 284, 276);
  const yLeftIn = bil(m, 278, 292, 302, 284, 276);
  const xBotOut = x0 + bil(m, 251, 287, 279, 248, 245) * dWidth(m);
  const xBotIn = x0 + bil(m, 257, 295, 288, 254, 250) * dWidth(m);
  const yCrotchOut = bil(m, 374, 400, 404, 382, 372);
  const yCrotchIn = bil(m, 335, 353, 370, 348, 338);
  const xInL = x0 + sdL;

  // The bowl's foot runs on along the back's own curve, so no seam shows where the two overlap.
  const [footOut, onOut] = through(S(xBotOut, bot(m), 180, 0.58), S(x0, yLeftOut, 90, 0.58), 0.12);
  const [footIn, onIn] = through(S(xBotIn, bot(m) + thBot, 180, 0.58), S(xInL, yLeftIn, 90, 0.58), 0.12);

  const lowerBowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      {
        l: S(x0 + sdL * 0.48, yCrotchOut, 44, 0.52),
        r: S(xInL - 8, yCrotchIn, 30, 0.52),
        round: 0,
        joint: 'buried',
        meets: 1,
      },
      { l: S(xLoopTopOut, yLoopTop, 0, m.t, 0.56), r: S(xLoopTopIn, yLoopTop - thLoop, 0, m.ti, 0.56) },
      { l: S(x1, yRightOut, 270, m.t), r: S(x1 - sdR, yRightIn, 270, m.ti) },
      { l: { ...footOut, tin: m.t }, r: { ...footIn, tin: m.ti } },
      { l: onOut, r: onIn, round: 0, joint: 'buried', meets: 1 },
    ],
  };

  // Stroke 1: Unbroken calligraphic left-back-to-crown sweep with sculpted oblique top-right finial.
  const apDy = -12 * m.apHigh + 8 * m.apLow;
  const xTipOut = x0 + bil(m, 407, 454, 432, 396, 396) * dWidth(m);
  const yTipOut = top(m) + apDy;
  const tipW = bil(m, 54, 84, 62, 48, 42) + 8 * m.cLow - 4 * m.cHigh;
  const archSweep = shearedTail({
    start: ['buried', 0],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      { l: S(xBotOut, bot(m), 180, 0.58), r: S(xBotIn, bot(m) + thBot, 180, 0.58), round: 0 },
      { l: S(x0, yLeftOut, 90, 0.56, 0.58), r: S(xInL, yLeftIn, 90, 0.56, 0.58) },
      {
        l: S(xTipOut + 12, yTipOut, 10, 0.5),
        r: S(xTipOut + 12, yTipOut - tipW, 16, 0.5),
        round: 0,
      },
    ],
  });
  return { strokes: [lowerBowl, archSweep], x1 };
}

function nine(m: Metrics, x0: number): Body {
  // The `6` turned through exactly 180°.
  const s = six(m, x0);
  const w = s.x1 - x0;
  return { strokes: turn({ strokes: s.strokes, advance: 0 }, x0 + w / 2, m.cap / 2).strokes, x1: s.x1 };
}

// 7 ————————————————————————————————————————————————————————————————————————

/** 7: sturdy top bar with deep flared downward-left beak + exact tapered diagonal leg. */
function seven(m: Metrics, x0: number): Body {
  const w = fw3(m, 467, 518, 494);
  const x1 = x0 + w;
  const flare = bil(m, 42, 44, 45, 43, 40) * dWidth(m);
  const t = bil(m, 95, 157, 160, 96, 70) + 12 * m.cLow - 6 * m.cHigh;
  const hwBot = bil(m, 109, 132, 112, 92, 84) + 10 * m.cLow - 5 * m.cHigh;
  const xFootL = x0 + bil(m, 73, 96, 99, 76, 72) * dWidth(m);
  const xFootR = xFootL + hwBot;
  // Horizontal buried top rib inside the top bar (`yTopLeg = m.cap - t * 0.42`) guarantees
  // positive width (`hwTop >= 36u`) and zero folding across every 5D Flex corner including 300H!
  const yTopLeg = m.cap - t * 0.42;
  const hwTop = bil(m, 39, 68, 35, 28, 30) + 6 * m.cLow - 3 * m.cHigh;
  // The leg's outer edge is one line with the bar's bevelled end.
  const rightDrop = bil(m, 28, 42, 37, 26, 22);
  const onLeg = (y: number) => xFootR + ((x1 - xFootR) * y) / (m.cap - rightDrop);
  const xTopR = onLeg(yTopLeg);
  const xTopL = xTopR - hwTop;
  const aL = (Math.atan2(-yTopLeg, xFootL - xTopL) * 180) / Math.PI;
  const aR = (Math.atan2(-yTopLeg, xFootR - xTopR) * 180) / Math.PI;
  const legStroke: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, yTopLeg, aR), r: S(xTopL, yTopLeg, aL), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xFootR, 0, aR), r: S(xFootL, 0, aL), joint: 'free', terminal: 'stem' },
    ],
  };
  const beakLen = bil(m, 160, 242, 250, 168, 146);
  const tipW = bil(m, 36, 56, 37, 28, 28) + 8 * m.cLow - 4 * m.cHigh;
  const xBarBotR = onLeg(m.cap - t) - 2;
  const topBar: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(x0 + flare, m.cap, 0), r: S(x0 + flare, m.cap - t, 0), line: true, round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xBarBotR, m.cap, 0), r: S(xBarBotR, m.cap - t, 0), line: true },
      { l: S(x1, m.cap, 0), r: S(x1, m.cap - rightDrop, 0), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
  return {
    strokes: [
      topBar,
      legStroke,
      armBeak({
        xOuter: x0 + flare,
        yOuter: m.cap,
        direction: 'down',
        outer: 'left',
        len: beakLen,
        barW: t,
        tipW,
        flare,
        bracketReach: beakLen * 0.62,
        meets: 0,
      }),
    ],
    x1,
  };
}

// 8 ————————————————————————————————————————————————————————————————————————

/** 8: authentic broad-nib calligraphic figure-8 built from twin crossing S-spines with pinched waist. */
function eight(m: Metrics, x0: number): Body {
  const w = fw3(m, 472, 530, 522);
  const x1 = x0 + w;
  const cx = x0 + w * 0.5;
  const yTop = top(m);
  const yBot = bot(m);
  // `8` loop asymmetry, counter walls, and pinched broad-nib waist clefts (400T / 600T / 600H).
  const thTop = bil(m, 47, 64, 38, 36, 38) + 12 * m.cLow - 5 * m.cHigh;
  const thBot = bil(m, 47, 64, 38, 36, 38) + 12 * m.cLow - 5 * m.cHigh;
  const inUL = bil(m, 27, 23, 22, 26, 28) * dWidth(m);
  const inUR = bil(m, 27, 29, 32, 30, 28) * dWidth(m);
  const sUpL = bil(m, 86, 137, 130, 82, 62);
  const sUpR = bil(m, 83, 125, 114, 78, 60);
  const sLoL = bil(m, 90, 131, 122, 86, 64);
  const sLoR = bil(m, 87, 140, 131, 84, 62);
  const yUpLOut = bil(m, 528, 499, 507, 532, 532);
  const yUpLIn = bil(m, 554, 557, 574, 566, 554);
  const yUpROut = bil(m, 544, 548, 549, 546, 544);
  const yUpRIn = bil(m, 544, 541, 550, 550, 544);
  const yLoLOut = bil(m, 178, 167, 165, 176, 178);
  const yLoLIn = bil(m, 178, 185, 178, 174, 178);
  const yLoROut = bil(m, 186, 205, 202, 184, 184);
  const yLoRIn = bil(m, 165, 151, 141, 158, 168);

  // Broad-nib waist knots:
  //   Upper-left shoulder of diagonal: l=(245,436)/(276,461)/(260,466), r=(181,360)/(172,323)/(164,323)
  //   Lower-right shoulder of diagonal: l=(382,366)/(418,397)/(396,401), r=(325,291)/(343,248)/(327,249)
  const xWAL = x0 + bil(m, 205, 240, 236, 202, 202) * dWidth(m);
  const yWAL = bil(m, 436, 461, 466, 440, 430);
  const xWAR = x0 + bil(m, 141, 136, 140, 144, 152) * dWidth(m);
  const yWAR = bil(m, 360, 323, 323, 356, 366);
  const xWBL = x0 + bil(m, 342, 382, 372, 336, 334) * dWidth(m);
  const yWBL = bil(m, 366, 397, 401, 370, 364);
  const xWBR = x0 + bil(m, 285, 307, 303, 282, 278) * dWidth(m);
  const yWBR = bil(m, 291, 248, 249, 290, 298);

  // Reverse-S cleft knots:
  //   Right cleft: l=(347,383)/(400,405)/(365,414), r=(321,397)/(357,425)/(339,427)
  //   Left cleft:  l=(219,341)/(217,299)/(206,304), r=(193,354)/(181,318)/(181,315)
  const xCRL = x0 + bil(m, 316, 370, 356, 304, 304) * dWidth(m);
  const yCRL = bil(m, 383, 405, 414, 390, 382);
  const xCRR = x0 + bil(m, 286, 325, 320, 280, 278) * dWidth(m);
  const yCRR = bil(m, 397, 425, 427, 400, 396);
  const xCLL = x0 + bil(m, 179, 181, 182, 180, 178) * dWidth(m);
  const yCLL = bil(m, 341, 299, 304, 342, 344);
  const xCLR = x0 + bil(m, 144, 138, 142, 150, 152) * dWidth(m);
  const yCLR = bil(m, 354, 318, 315, 350, 354);

  // Stroke 0: Primary thick calligraphic S (upper-left -> broad-nib diagonal waist -> lower-right).
  const thickS: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(cx + 18, yTop - thTop, 180, 0.58), r: S(cx + 18, yTop, 180, 0.6), round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + inUL + sUpL, yUpLIn, 270, 0.54, 0.58), r: S(x0 + inUL, yUpLOut, 270, 0.56, 0.6) },
      { l: S(xWAL, yWAL, -27, 0.5, 0.54), r: S(xWAR, yWAR, -27, 0.5, 0.56), line: true },
      { l: S(xWBL, yWBL, -27, 0.56, 0.5), r: S(xWBR, yWBR, -27, 0.54, 0.5) },
      { l: S(x1, yLoROut, 270, 0.6, 0.56), r: S(x1 - sLoR, yLoRIn, 270, 0.58, 0.54) },
      { l: S(cx - 18, yBot, 180, 0.6), r: S(cx - 18, yBot + thBot, 180, 0.58), round: 0, joint: 'buried', meets: 1 },
    ],
  };

  // Stroke 1: Counter-crossing thin reverse-S (upper-right -> exact clefts -> lower-left).
  const thinS: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(cx - 18, yTop, 0, 0.6), r: S(cx - 18, yTop - thTop, 0, 0.58), round: 0, joint: 'buried', meets: 0 },
      { l: S(x1 - inUR, yUpROut, 270, 0.65, 0.6), r: S(x1 - inUR - sUpR, yUpRIn, 270, 0.6, 0.58) },
      { l: S(xCRL, yCRL, -152, 0.5, 0.64), r: S(xCRR, yCRR, -152, 0.5, 0.56), line: true },
      { l: S(xCLL, yCLL, -152, 0.56, 0.5), r: S(xCLR, yCLR, -152, 0.64, 0.5) },
      { l: S(x0 + sLoL, yLoLIn, 270, 0.58, 0.6), r: S(x0, yLoLOut, 270, 0.6, 0.65) },
      { l: S(cx + 18, yBot + thBot, 0, 0.58), r: S(cx + 18, yBot, 0, 0.6), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [thickS, thinS], x1 };
}

export const FIGURES: Glyph<Metrics>[] = [
  { name: 'zero', unicode: 0x0030, draw: zero },
  { name: 'one', unicode: 0x0031, draw: one },
  { name: 'two', unicode: 0x0032, draw: two },
  { name: 'three', unicode: 0x0033, draw: three },
  { name: 'four', unicode: 0x0034, draw: four },
  { name: 'five', unicode: 0x0035, draw: five },
  { name: 'six', unicode: 0x0036, draw: six },
  { name: 'seven', unicode: 0x0037, draw: seven },
  { name: 'eight', unicode: 0x0038, draw: eight },
  { name: 'nine', unicode: 0x0039, draw: nine },
  // GSUB alternates (`zero` and `tnum`)
  { name: 'zero.zero', draw: zeroSlash },
  { name: 'zero.tnum', draw: zero },
  { name: 'zero.tnum.zero', draw: zeroSlash },
  { name: 'one.tnum', draw: one },
  { name: 'two.tnum', draw: two },
  { name: 'three.tnum', draw: three },
  { name: 'four.tnum', draw: four },
  { name: 'five.tnum', draw: five },
  { name: 'six.tnum', draw: six },
  { name: 'seven.tnum', draw: seven },
  { name: 'eight.tnum', draw: eight },
  { name: 'nine.tnum', draw: nine },
];
