/**
 * AppAutomaton Serif's lowercase letters, editorial ligatures, extended Latin lowercase, and
 * lowercase-scaled punctuation.
 */

import { through, type Stroke } from '../../src/glyph/stroke.ts';
import { across, diagonal } from '../../src/kit/anatomy.ts';
import { S, bar, cut, ends, rib, shift, stem, type Box } from '../../src/kit/shapes.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import {
  arch,
  armBeak,
  bowlLeft,
  bowlRight,
  editorialLoop,
  footSerif,
  footed,
  headSerif,
  innerOverhangCap,
  openRound,
  lcFoot,
  lcWedge,
  legCrotch,
  landing,
  roundDot,
  shearedTail,
  tailEnd,
  teardropMark,
  vVertex,
  wedgeDefaults,
  wedgedStem,
} from './parts.ts';
import { heavier, type Metrics } from './space.ts';

/** Linear lowercase body width formula across (400T, 600T, 600H) scaled with oWidth factor. */
const lw3 = (m: Metrics, v400T: number, v600T: number, v600H: number): number =>
  (v400T + (v600T - v400T) * m.heavy + (v600H - v600T) * m.display) * (m.oWidth / (492 + 64 * m.heavy - 19 * m.display));

/** Exact design-width scale factor (`1.0` at every `(wght, opsz)` under default `d.width = 1`). */
const dWidth = (m: Metrics): number =>
  m.capOWidth / (662 + 29 * m.heavy - 16 * m.light - 10 * m.display - 3 * m.heavy * m.display);

/** Strictly piecewise-bilinear helper across `(400T, 600T, 600H, 400H, 300T)`. */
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

const xhCrest = (m: Metrics): number => m.xh + m.wedgeCrest;

/** Width of the level cut that ends `a`'s hood. */
const hoodW = (m: Metrics): number => 88 + 46 * m.heavy - 8 * m.heavy * m.display - 14 * m.light;

/** The tail `j` and `y` share: how low it turns, how thin it is there, and how tall its plumb cut. */
const tailTurn = (m: Metrics) => ({
  yBot: m.desc - m.o - 1 * m.heavy + 2 * m.display,
  turnW: 48 + 28 * m.heavy - 24 * m.heavy * m.display - 5 * m.display * (1 - m.heavy) - 8 * m.light + 8 * m.cLow,
  endW: 60 + 38 * m.heavy - 18 * m.heavy * m.display - 10 * m.light,
});

// Arches ———————————————————————————————————————————————————————————————————

function n(m: Metrics, x0: number): Body {
  const xL = x0 + m.serifOH;
  const xR = xL + m.stem + m.counter;
  const maxIn = innerOverhangCap(m.counter, 26);
  const yTop = xhCrest(m);
  return {
    strokes: [
      wedgedStem(m, xL, 0, yTop, m.stem),
      ends(arch(m, xL, xR), ['spring', 0]),
      lcWedge(m, xL, yTop, m.stem, 0),
      lcFoot(m, xL, m.stem, 0, { maxRightOH: maxIn }),
      lcFoot(m, xR, m.stem, 1, { maxLeftOH: maxIn }),
    ],
    x1: xR + m.stem + m.serifOH,
  };
}

function h(m: Metrics, x0: number): Body {
  const xL = x0 + m.serifOH;
  const xR = xL + m.stem + m.counter;
  const maxIn = innerOverhangCap(m.counter, 26);
  return {
    strokes: [
      wedgedStem(m, xL, 0, m.asc, m.stem),
      ends(arch(m, xL, xR), ['spring', 0]),
      lcWedge(m, xL, m.asc, m.stem, 0),
      lcFoot(m, xL, m.stem, 0, { maxRightOH: maxIn }),
      lcFoot(m, xR, m.stem, 1, { maxLeftOH: maxIn }),
    ],
    x1: xR + m.stem + m.serifOH,
  };
}

/**
 * Shared concave-bracketed upturned bottom-right foot spur (`u`, `d`, `a`, `a.ss02`):
 * `(517,108)->Q(517,82)(539,66)(573,62)->(599,59)->(599,25)->(439,-10)->(425,-10)`.
 */
function rightFootSpur(
  m: Metrics,
  xStemL: number,
  xEnd: number,
  stemW: number,
  meets: number,
  opts: { rise?: number; height?: number; under?: number; yBase?: number } = {},
): { spur: Stroke; botRightRise: number } {
  const yBase = opts.yBase ?? -m.o;
  const spurR = xEnd - (xStemL + stemW);
  const spurRise = opts.rise ?? 35 - 2 * m.heavy + 2 * m.heavy * m.display;
  const spurH = opts.height ?? 34 + 28 * m.heavy - 27 * m.heavy * m.display - 4 * m.light + 6 * m.cLow;
  const spurUnder = opts.under ?? 118 + 30 * m.heavy - 28 * m.heavy * m.display - 10 * m.display * (1 - m.heavy);
  const botFlat = 2;
  const runBot = spurR + (stemW - botFlat);
  const botRightRise = spurRise * ((stemW - botFlat) / runBot) + 2;
  const riseDeg = (Math.atan2(spurRise, runBot) * 180) / Math.PI;
  const spur: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xStemL + botFlat - 2, yBase + spurUnder, 0), r: S(xStemL + botFlat - 2, yBase, 0), line: true, round: 0, joint: 'buried', meets },
      { l: S(xStemL + stemW, yBase + spurUnder, 276, 0.64), r: S(xStemL + botFlat, yBase, riseDeg, 0.33, 0.33) },
      {
        l: S(xEnd, yBase + spurRise + spurH, 4, 0.54),
        r: S(xEnd, yBase + spurRise, riseDeg, 0.33, 0.33),
        round: 0,
        joint: 'free',
        terminal: 'bar',
      },
    ],
  };
  return { spur, botRightRise };
}

function mm(m: Metrics, x0: number): Body {
  const c = m.counter * (0.946 - 0.024 * m.display);
  const mid = m.stem;
  const xL = x0 + m.serifOH;
  const xM = xL + m.stem + c;
  const xR = xM + mid + c;
  const first = arch(m, xL, xM, { leg: mid });
  const second = arch(m, xM + mid - m.stem, xR, { beside: first });
  const maxIn = innerOverhangCap(c, 22);
  const yTop = xhCrest(m);
  return {
    strokes: [
      wedgedStem(m, xL, 0, yTop, m.stem),
      ends(first, ['spring', 0]),
      ends(second, ['spring', 1]),
      lcWedge(m, xL, yTop, m.stem, 0),
      lcFoot(m, xL, m.stem, 0, { maxRightOH: maxIn }),
      lcFoot(m, xM, mid, 1, { maxLeftOH: maxIn, maxRightOH: maxIn }),
      lcFoot(m, xR, m.stem, 2, { maxLeftOH: maxIn }),
    ],
    x1: xR + m.stem + m.serifOH,
  };
}

/** `u`: dedicated broad-nib bottom arch + unified curved-bracket head-wedges + upturned `rightFootSpur`. */
function u(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 577, 627, 604);
  const def = wedgeDefaults(m);
  const ohL = 76 - 19 * m.heavy + 1 * m.heavy * m.display;
  const xL = x0 + ohL;
  const spurR = 82 - 17 * m.heavy - 3 * m.display;
  const xR = x0 + w - spurR - s;
  const yTop = xhCrest(m);
  const uDrop = 24 + 18 * m.heavy;
  const uH = 34 + 18 * m.heavy - 18 * m.heavy * m.display - 4 * m.light + 5 * m.cLow;
  const runTop = ohL + (s - def.flatTop);
  const leftDropTop = uDrop * ((s - def.flatTop) / runTop) + 2;

  const { spur, botRightRise } = rightFootSpur(m, xR, x0 + w, s, 0);

  const rightStem: Stroke = {
    role: 'stem',
    ribs: [
      {
        l: S(xR, -m.o, 90),
        r: S(xR + s, -m.o + botRightRise, 90),
        line: true,
        joint: 'free',
        terminal: 'stem',
      },
      {
        l: S(xR, yTop - leftDropTop, 90),
        r: S(xR + s, yTop, 90),
        joint: 'free',
        terminal: 'stem',
      },
    ],
  };

  // `u` bottom arch (`botThin = 74 / 104 / 94u`, `yTurnOut = 154/159/155`, `ySpringIn = 117/118/113`).
  const botThin = m.thin + 22 + 15 * m.heavy + 18 * m.heavy * m.display - 10 * m.light - 16 * m.cLow - 8 * m.cHigh;
  const yTurnOut = 154 + 5 * m.heavy - 4 * m.heavy * m.display;
  const yTurnIn = 168 + 8 * m.heavy - 3 * m.heavy * m.display;
  const ySpringIn = 117 + 1 * m.heavy - 5 * m.display;
  const ySpringOut = 88 - 2 * m.display;
  const xOutBot = xL + (xR - xL) * (0.432 + 0.012 * m.heavy + 0.012 * m.display);
  const xInBot = xL + s + (xR - xL - s) * (0.40 + 0.018 * m.heavy + 0.025 * m.display);
  const inAng = 216 - 10 * m.heavy + 4 * m.display;
  const outAng = 228 - 6 * m.heavy;
  const ti = m.ti + 2 * (m.ti - m.t);

  const uArch: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      {
        l: S(xR + m.join * 0.42, ySpringOut + 6, outAng, 0.54),
        r: S(xR + 0.5, ySpringIn, inAng, 0.56),
        round: 0,
        joint: 'spring',
        meets: 0,
      },
      { l: S(xOutBot, -m.o, 180, m.t + 0.03, m.t + 0.02), r: S(xInBot, -m.o + botThin, 180, ti, ti) },
      { l: S(xL, yTurnOut, 90, undefined, m.t + 0.03), r: S(xL + s, yTurnIn, 90, undefined, ti), line: true },
      { l: S(xL, yTop - leftDropTop, 90), r: S(xL + s, yTop, 90), joint: 'free', terminal: 'stem' },
    ],
  };

  return {
    strokes: [
      rightStem,
      uArch,
      lcWedge(m, xL, yTop, s, 1, { overhang: ohL, drop: uDrop, height: uH }),
      lcWedge(m, xR, yTop, s, 0, { overhang: ohL, drop: uDrop, height: uH }),
      spur,
    ],
    x1: x0 + w,
  };
}

/**
 * `r`: wedged stem + bilateral foot serif (extended right) + high flared sculpted ear arm
 * (`400T: w=357, y=[437..540]`; `600H: w=404, y=[405..544]`) — never drooping below mid-x-height.
 */
function r(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xL = x0 + m.serifOH;
  const xe = xL + s;
  const w = lw3(m, 357, 428, 404);
  const x1 = x0 + w;
  const yTop = xhCrest(m);
  const yTipBot = m.xh * 0.835 - 38 * m.heavy + 8 * m.display + 16 * m.light;
  const ySpringBot = m.xh * 0.66 - 4 * m.heavy + 6 * m.display + 12 * m.light;
  const ySpringTop = ySpringBot + 32 + 2 * m.heavy;
  const xCrown = xe + (x1 - xe) * (0.8 - 0.02 * m.heavy);
  const armStroke: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xe - s * 0.24, ySpringTop, 54, 0.54), r: S(xe - 2, ySpringBot, 40, 0.56), round: 0, joint: 'buried', meets: 0 },
      { l: S(xCrown, yTop, 0, 0.56, 0.54), r: S(x1 - 22, yTipBot, 0, 0.54, 0.5), line: true },
      {
        l: S(x1, yTop, 0, 0.5),
        r: S(x1, yTipBot, 0, 0.5),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };
  return {
    strokes: [
      wedgedStem(m, xL, 0, yTop, s),
      armStroke,
      lcWedge(m, xL, yTop, s, 0),
      lcFoot(m, xL, s, 0, { right: m.serifOH * 1.25 }),
    ],
    x1,
  };
}

// Rounds ———————————————————————————————————————————————————————————————————

function o(m: Metrics, x0: number): Body {
  const box: Box = { x0, x1: x0 + m.oWidth, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [editorialLoop(m, box, m.bowl, m.thin)], x1: box.x1 };
}

/** `d`: broad-nib left bowl + beveled wedged ascender stem + upturned `rightFootSpur`. */
function d(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 553, 608, 586);
  const spurR = 83 - 17 * m.heavy - 4 * m.display;
  const xs = x0 + w - spurR - s;
  const def = wedgeDefaults(m);
  const leftDropTop = def.drop * ((s - def.flatTop) / (def.overhang + (s - def.flatTop))) + 2;
  const { spur, botRightRise } = rightFootSpur(m, xs, x0 + w, s, 0, { yBase: 0, rise: 25 - 2 * m.heavy + 2 * m.heavy * m.display });
  const dStem: Stroke = {
    role: 'stem',
    ribs: [
      { l: S(xs, 0, 90), r: S(xs + s, botRightRise, 90), line: true, joint: 'free', terminal: 'stem' },
      { l: S(xs, m.asc - leftDropTop, 90), r: S(xs + s, m.asc, 90), joint: 'free', terminal: 'stem' },
    ],
  };
  const yBowlTop = m.xh + m.o - 6 * m.heavy + 3 * m.heavy * m.display;
  return {
    strokes: [
      dStem,
      bowlRight(m, x0, xs, { y1: yBowlTop }),
      lcWedge(m, xs, m.asc, s, 0),
      spur,
    ],
    x1: x0 + w,
  };
}

/** `b`: fused wedged ascender stem wrapping smoothly from `(xs, 58)` into the bottom bowl (zero fang!). */
function b(m: Metrics, x0: number): Body {
  const w = lw3(m, 543, 601, 587);
  const xs = x0 + m.wedgeOH;
  const x1 = x0 + w;
  const s = m.stem;
  const xInL = xs + s;
  const sideR = m.bowl * 0.99;
  const xInR = x1 - sideR;
  const topThin = m.thin * 0.92 + 19 + 25 * m.heavy + 22 * m.display - 16 * m.cLow;
  const botThin = m.thin * 0.88 + 4 * m.heavy - 2 * m.display;
  const cxIn = xInL + (xInR - xInL) * 0.44;
  const cxOutTop = xInL + (x1 - xInL) * 0.45;
  const cxOutBot = xs + (x1 - xs) * 0.46;
  const cyOut = m.xh * 0.545;
  const cyIn = m.xh * 0.465;
  const yStemBot = 165 - 10 * m.heavy - 15 * m.display;
  const st = wedgedStem(m, xs, yStemBot, m.asc, s);
  const bStem: Stroke = {
    ...st,
    ribs: [
      { ...st.ribs[0], round: 0, joint: 'buried', meets: 1, terminal: undefined },
      st.ribs[1],
    ],
  };
  const bBowl: Stroke = {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(cxIn, -m.o + botThin, 0, m.ti), r: S(cxOutBot, -m.o, 0, m.t) },
      { l: S(xInR, cyIn, 90, m.ti), r: S(x1, cyOut, 90, m.t) },
      { l: S(cxIn - 4, m.xh + m.o - topThin, 180, m.ti), r: S(cxOutTop, m.xh + m.o, 180, m.t) },
      { l: S(xInL, m.xh * 0.78, 248, 0.56), r: S(xs, m.xh * 0.78, 224, 0.54), line: true },
      { l: S(xInL, yStemBot, 270, 0.6), r: S(xs, 58, 322, 0.58) },
    ],
  };
  return {
    strokes: [
      bStem,
      bBowl,
      lcWedge(m, xs, m.asc, s, 0),
    ],
    x1,
  };
}

/** `p`: compact right bowl + wedged descending stem + bilateral descender foot serif. */
function p(m: Metrics, x0: number): Body {
  const w = lw3(m, 548, 605, 589);
  const xs = x0 + m.serifOH;
  const x1 = x0 + w;
  const yTop = xhCrest(m);
  return {
    strokes: [
      wedgedStem(m, xs, m.desc, yTop, m.stem),
      bowlLeft(m, xs, x1),
      lcWedge(m, xs, yTop, m.stem, 0),
      lcFoot(m, xs, m.stem, 0, { y0: m.desc }),
    ],
    x1,
  };
}

/** `q`: broad-nib left bowl + descending stem with sculpted top-right peak ear + descender serif. */
function q(m: Metrics, x0: number): Body {
  const w = lw3(m, 548, 606, 583);
  const s = m.stem;
  const xs = x0 + w - m.serifOH - s;
  const yPeak = m.xh + 18 - 7 * m.heavy - 3 * m.display;
  const yShoulder = m.xh - 48 - 6 * m.heavy + 2 * m.display;
  const peakW = 30 + 34 * m.heavy - 16 * m.heavy * m.display;
  const xPeakR = xs + s;
  const qStem: Stroke = {
    role: 'stem',
    ribs: [
      rib(xs + s / 2, m.desc, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(xs, yShoulder, 90), r: S(xs + s, yShoulder, 90), line: true },
      { l: S(xPeakR - peakW, yPeak, 90), r: S(xPeakR, yPeak, 90), joint: 'free', terminal: 'stem' },
    ],
  };
  return {
    strokes: [
      qStem,
      bowlRight(m, x0, xs),
      lcFoot(m, xs, s, 0, { y0: m.desc }),
    ],
    x1: x0 + w,
  };
}

/** `c`: the open round, both ends cut level. */
function c(m: Metrics, x0: number): Body {
  const w = lw3(m, 431, 477, 455);
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  const side = m.bowl * (0.875 + 0.047 * m.heavy - 0.048 * m.heavy * m.display);
  const thin = m.thin * 0.96 + 3 * m.heavy;
  return { strokes: [openRound(m, box, side, thin)], x1: box.x1 };
}

/** `e`: crisp oval with high raised eye crossbar, full upper-left shoulder, and bottom-heavy bowl. */
function e(m: Metrics, x0: number): Body {
  const w = lw3(m, 442, 485, 472);
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  const h = box.y1 - box.y0;
  const barW = 48 + 14 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light - 14 * m.cLow;
  const yb = m.xh * (0.585 + 0.028 * m.display);
  const sideW = m.bowl * (0.865 + 0.045 * m.heavy);
  const sideR = m.bowl * (0.94 - 0.05 * m.heavy);
  const topThin = m.thin * 0.95;
  const botThin = m.thin + 24 + 38 * m.heavy + 7 * m.heavy * m.display - 10 * m.light - 24 * m.cLow - 10 * m.cHigh;
  const cxTopOut = box.x0 + w * 0.543;
  const cxTopIn = box.x0 + w * (0.510 + 0.008 * m.heavy);
  const cxBotOut = box.x0 + w * 0.528;
  const cxBotIn = box.x0 + w * (0.608 + 0.042 * m.heavy);
  const yLeftOut = box.y0 + h * 0.47;
  const yLeftIn = yb - barW * 0.42;
  const xEyeR = box.x1 - 1 - 3 * m.display;
  const bowlStroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xEyeR - sideR, yb - barW * 0.5, 90, m.ti), r: S(xEyeR, yb - barW * 0.5, 90, m.t), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xEyeR - sideR, yb + barW * 0.48, 90, m.ti), r: S(xEyeR, yb + barW * 0.25, 90, m.t) },
      { l: S(cxTopIn, box.y1 - topThin, 180, m.ti), r: S(cxTopOut, box.y1, 180, m.t) },
      { l: S(box.x0 + sideW, yLeftIn, 270, m.ti), r: S(box.x0, yLeftOut, 270, m.t) },
      { l: S(cxBotIn, box.y0 + botThin, 0, m.ti), r: S(cxBotOut, box.y0, 0, m.t) },
      tailEnd(m, box),
    ],
  };
  const crossBar = ends(
    bar(box.x0 + sideW * 0.42, xEyeR - sideR * 0.12, yb, barW, { left: 0, right: 0 }),
    ['buried', 0],
    ['buried', 0],
  );
  return { strokes: [bowlStroke, crossBar], x1: box.x1 };
}

/**
 * Hero 500px Dissection Stage `a`: straight grounded vertical right stem + concave-bracketed
 * upturned `footSpur` (zero U-pipe bend!), sweeping arch into the plump tucked top-left
 * teardrop ball lobe (`400T: [72..168] × [356..410]`), and clean gently-sloped lower bowl.
 */
function a(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 485, 547, 521);
  const x1 = x0 + w;
  const spurR = 96 - 13 * m.heavy - 10 * m.display;
  const xs = x1 - spurR - s;
  const top = m.xh + m.o;
  const thinTop = 48 + 10 * m.heavy - 20 * m.heavy * m.display - 8 * m.display * (1 - m.heavy) - 6 * m.light + 14 * m.cLow - 4 * m.cHigh;
  const yStemTop = m.xh * (0.702 - 0.065 * m.heavy + 0.065 * m.heavy * m.display);

  // 1. Straight vertical right stem grounded onto baseline heel (`-m.o`, tangent `0°`) with zero V-pinch or diagonal seam.
  const xHeel = xs + s * (0.88 - 0.20 * m.heavy);
  const yHeelNotch = 81 - 5 * m.display;
  const yHeelR = -m.o + 4 + 18 * m.heavy;
  const yFootBot = 38 + 10 * m.heavy - 4 * m.heavy * m.display;
  const yFootThick = 24 + 21 * m.heavy - 21 * m.heavy * m.display - 2 * m.light + 4 * m.cLow;
  const yFootTop = yFootBot + yFootThick;
  const ySpurRoot = 124 + 18 * m.heavy - 32 * m.heavy * m.display;

  const rightStem: Stroke = {
    role: 'stem',
    fair: false,
    ribs: [
      { l: S(xs + s, yStemTop + 4, 270), r: S(xs, yStemTop + 4, 270), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xs + s, yHeelNotch + 10, 270, 0.56), r: S(xs, yHeelNotch, 270, 0.58) },
      { l: S(xs + s, yHeelR, 270, 0.5), r: S(xHeel, -m.o, 0, 0.62), round: 0, joint: 'free', terminal: 'stem' },
    ],
  };

  // 2. Kink-free 2-rib concave-bracketed upturned foot spur, G1-tangent (`0°`) to `rightStem` at `(xHeel, -m.o)`.
  const footSpur: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xs + s, ySpurRoot, 270, 0.64), r: S(xHeel, -m.o, 0, 0.62), round: 0, joint: 'buried', meets: 0 },
      {
        l: S(x1, yFootTop + 6, 12, 0.52),
        r: S(x1, yFootBot - 4, 30, 0.56),
        round: 0,
        joint: 'free',
        terminal: 'bar',
      },
    ],
  };

  // 3. The hood thins over its crown, swells towards its end and is cut level.
  const xEndL = x0 + 27 + 5 * m.heavy - 2 * m.heavy * m.display;
  const xEndR = xEndL + hoodW(m);
  const yEnd = 362 + 6 * m.heavy - 6 * m.heavy * m.display + 10 * m.apHigh - 6 * m.apLow;
  const cxTopOut = x0 + w * (0.447 + 0.008 * m.heavy);
  const cxTopIn = x0 + w * (0.425 + 0.016 * m.heavy);

  const upperArch: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xs, yStemTop, 90, m.ti + 0.04), r: S(xs + s, yStemTop, 90, m.t + 0.06), round: 0, joint: 'buried', meets: 0 },
      { l: S(cxTopIn, top - thinTop, 180, 0.6, m.ti + 0.04), r: S(cxTopOut + 4, top, 180, 0.6, m.t + 0.06) },
      { l: S(xEndR, yEnd, 270, 0.6), r: S(xEndL, yEnd, 270, 0.6), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  // 4. Supple gently-sloped lower belly (`400T: (342,330)->(184,273)->(45,125)->(178,-10)`, counter `[139..342] × [60..284]`).
  const bw = m.bowl * (0.98 + 0.045 * m.heavy - 0.055 * m.heavy * m.display);
  const yTopOut = 330 + 5 * m.heavy - 7 * m.heavy * m.display;
  const thinBTop = 46 + 8 * m.heavy - 15 * m.heavy * m.display - 4 * m.display * (1 - m.heavy) - 4 * m.light + 10 * m.cLow;
  const thinBBot = 70 + 31 * m.heavy - 14 * m.heavy * m.display - 10 * m.light + 12 * m.cLow - 8 * m.cHigh;
  const yMidOut = 125 + 8 * m.heavy - 9 * m.heavy * m.display;
  const yMidIn = 149 + 26 * m.heavy - 7 * m.heavy * m.display;
  const cxo = x0 + (xs - x0) * (0.448 + 0.024 * m.heavy);
  const cxi = x0 + bw + (xs - x0 - bw) * (0.394 + 0.125 * m.heavy - 0.04 * m.heavy * m.display);
  const xShO = x0 + 139 - 3 * m.heavy - 2 * m.heavy * m.display;
  const yShO = 273 + 6 * m.heavy - 6 * m.heavy * m.display;
  const yFootSpring = 105 + 8 * m.heavy - 10 * m.heavy * m.display;
  const yFootOut = 81 - 5 * m.display;

  // The belly's outside has a shoulder; its counter runs past it unbroken.
  const [innerTop, innerSh, innerMid] = through(S(xs + 1, yTopOut - thinBTop, 200, 0.56), S(x0 + bw, yMidIn, 270, 0.6), 0.5);

  // Cleanly tucked spring rib exiting `(cxo, -m.o)` straight up into `(xs, yFootOut)` (never filling the bottom notch!).
  const bowlStroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: innerTop, r: S(xs + s * 0.32, yTopOut + s * 0.11, 200, 0.5), round: 0, joint: 'buried', meets: 0 },
      { l: innerSh, r: S(xShO, yShO, 202, 0.56) },
      { l: { ...innerMid, tout: m.ti }, r: S(x0, yMidOut, 270, 0.6, m.t) },
      { l: S(cxi, -m.o + thinBBot, 0, m.ti), r: S(cxo, -m.o, 0, m.t) },
      {
        l: S(xs - 0.5, yFootSpring, 62, 0.56),
        r: S(xs + s * 0.18, yFootOut, 54, 0.52),
        round: 0,
        joint: 'spring',
        meets: 0,
      },
    ],
  };

  return { strokes: [rightStem, upperArch, bowlStroke, footSpur], x1 };
}

/** Single-storey `a.ss02`: authentic broad-nib bowl + wide sculpted top-right shoulder + baseline-grounded `rightFootSpur`. */
function aSingle(m: Metrics, x0: number): Body {
  const w = lw3(m, 535, 595, 570);
  const s = m.stem;
  const spurR = 80 - 16 * m.heavy - 4 * m.display;
  const xs = x0 + w - spurR - s;
  const yPeak = m.xh + 18 - 7 * m.heavy - 3 * m.display;
  const yShoulder = m.xh - 48 - 6 * m.heavy + 2 * m.display;
  const peakW = 30 + 34 * m.heavy - 16 * m.heavy * m.display;
  const xPeakR = xs + s;
  const { spur, botRightRise } = rightFootSpur(m, xs, x0 + w, s, 0, { yBase: 0, rise: 25 - 2 * m.heavy + 2 * m.heavy * m.display });
  const aStem: Stroke = {
    role: 'stem',
    ribs: [
      { l: S(xs, 0, 90), r: S(xs + s, botRightRise, 90), line: true, joint: 'free', terminal: 'stem' },
      { l: S(xs, yShoulder, 90), r: S(xs + s, yShoulder, 90), line: true },
      { l: S(xPeakR - peakW, yPeak, 90), r: S(xPeakR, yPeak, 90), joint: 'free', terminal: 'stem' },
    ],
  };
  return {
    strokes: [
      aStem,
      bowlRight(m, x0, xs),
      spur,
    ],
    x1: x0 + w,
  };
}

/**
 * Double-storey `g`: a round bowl under a level ear cut plumb, and one unbroken line from the
 * bowl's foot through the link and round the lower loop, closing where it began.
 */
function g(m: Metrics, x0: number): Body {
  const w = lw3(m, 514, 560, 533);
  const x1 = x0 + w;

  const uX0 = x0 + 40 - 11 * m.heavy;
  const uX1 = x0 + w - (73 - 7 * m.heavy - 10 * m.heavy * m.display);
  const uY0 = 189 + 6 * m.heavy - 6 * m.heavy * m.display;
  const uY1 = m.xh + m.o;
  const uSide = m.bowl * (0.94 + 0.03 * m.heavy - 0.03 * m.heavy * m.display);
  const uThin = m.thin * 0.8 + 5 * m.heavy * m.display;
  const bowl = editorialLoop(m, { x0: uX0, x1: uX1, y0: uY0, y1: uY1 }, uSide, uThin, { innerStress: m.stress * 0.7 });

  // The ear leaves the crown level, so the bowl's roof and the ear are one line.
  const uCx = (uX0 + uX1) / 2;
  const uRx = (uX1 - uX0) / 2;
  const earW = 66 + 26 * m.heavy - 26 * m.heavy * m.display - 8 * m.light - 8 * m.display * (1 - m.heavy);
  const ear: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(uCx + uRx * 0.1, uY1 - 1, 0, 0.5), r: S(uCx + uRx * 0.6, uY1 - 1 - earW, 0, 0.5), round: 0, joint: 'buried', meets: 0 },
      { l: S(x1, uY1 - 1, 0, 0.5), r: S(x1, uY1 - 1 - earW, 0, 0.5), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };

  const y0 = m.desc - m.o - 1 * m.display;
  const yTop = 98 + 37 * m.heavy - 17 * m.heavy * m.display;
  const linkH = 80 + 64 * m.heavy - 8 * m.heavy * m.display - 12 * m.light - 12 * m.cHigh;
  const sideL = 78 + 24 * m.heavy - 8 * m.heavy * m.display - 12 * m.light;
  const sideR = 78 + 50 * m.heavy - 16 * m.heavy * m.display - 12 * m.light;
  const thinBot = 46 + 12 * m.heavy - 16 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 4 * m.light + 8 * m.cLow;
  const xNeckOut = x0 + 38 - 16 * m.heavy + 4 * m.heavy * m.display;
  const xNeckIn = xNeckOut + 64 + 30 * m.heavy - 18 * m.heavy * m.display - 8 * m.light;
  const nx = uX0 + (uX1 - uX0) * 0.28;
  const ny = uY0 + uThin * 0.58;
  // The link runs on into the loop along the loop's own curve, so no seam shows where they overlap.
  const top = { l: S(x0 + w * 0.5, yTop, 0, 0.6), r: S(x0 + w * 0.42, yTop - linkH, 0, 0.6) };
  const right = { l: S(x1, -44 + 6 * m.heavy, 270, 0.6), r: S(x1 - sideR, -62 - 6 * m.heavy, 270, 0.6) };
  const [topL, onL] = through(top.l, right.l, 0.2);
  const [topR, onR] = through(top.r, right.r, 0.2);
  const link: Stroke = {
    role: 'curve',
    fair: false,
    ribs: [
      { l: S(nx + 24, ny - 2, 212, 0.56), r: S(nx - 18, ny + 16, 216, 0.58), round: 0, joint: 'buried', meets: 0 },
      { l: S(xNeckIn, 134 + 30 * m.heavy - 10 * m.heavy * m.display, 270, 0.6), r: S(xNeckOut, 100 + 4 * m.heavy - 10 * m.heavy * m.display, 270, 0.6) },
      { l: { ...topL, tin: 0.6 }, r: { ...topR, tin: 0.6 } },
      { l: onL, r: onR, round: 0, joint: 'buried', meets: 3 },
    ],
  };
  const loop: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { ...top, round: 0, joint: 'buried', meets: 2 },
      right,
      { l: S(x0 + w * 0.47, y0, 180, 0.6), r: S(x0 + w * 0.46, y0 + thinBot, 180, 0.6) },
      { l: S(x0, -98 + 2 * m.heavy, 90, 0.6), r: S(x0 + sideL, -94, 90, 0.6) },
      { l: S(xNeckOut + 44, 60, 38, 0.6), r: S(xNeckOut + 104 + 48 * m.heavy, 40 - 10 * m.heavy, 26, 0.6), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return { strokes: [bowl, ear, link, loop], x1 };
}

/** Single-storey `g.ss01`: broad-nib bowl + sculpted rightward ear (`+40u` past stem) + true round bottom-left ball terminal. */
function gSingle(m: Metrics, x0: number): Body {
  const earR = 40 - 4 * m.display;
  const w = lw3(m, 558, 616, 592);
  const s = m.stem;
  const xs = x0 + w - s - earR;
  const bowl = bowlRight(m, x0, xs, { y0: 14 + 8 * m.heavy });
  const yPeak = m.xh + 16 - 6 * m.heavy - 3 * m.display;
  const yShoulder = m.xh - 48 - 6 * m.heavy + 2 * m.display;
  const peakW = 30 + 34 * m.heavy - 16 * m.heavy * m.display;
  const xPeakR = xs + s;
  const ballW = 78 + 30 * m.heavy - 8 * m.heavy * m.display - 10 * m.light;
  const xBallL = x0 + 44;
  const yBallBot = m.desc - m.o;
  const yBallTop = yBallBot + 114 + 34 * m.heavy - 14 * m.display;
  const tail = shearedTail({
    start: ['free', 'stem'],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      { l: S(xPeakR, yPeak, 270), r: S(xPeakR - peakW, yPeak, 270), line: true },
      { l: S(xs + s, yShoulder, 270), r: S(xs, yShoulder, 270), line: true },
      { l: S(xs + s, -8, 270, 0.62), r: S(xs, -8, 270, 0.58) },
      { l: S(x0 + (xs + s - x0) * 0.44, yBallBot, 180, m.t), r: S(x0 + (xs + s - x0) * 0.44, yBallBot + m.thin * 0.94, 180, m.ti) },
      { l: S(xBallL, yBallTop, 90, 0.6), r: S(xBallL + ballW, yBallTop, 90, 0.6), round: 0 },
    ],
  });
  const earTop = yPeak - 4;
  const earThick = 38 + 16 * m.heavy - 14 * m.heavy * m.display - 5 * m.light + 6 * m.cLow;
  const ear: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xs + s * 0.45, earTop - 6, 10, 0.52), r: S(xs + s * 0.45, earTop - earThick - 12, 16, 0.56), round: 0, joint: 'buried', meets: 0 },
      { l: S(x0 + w, earTop + 4, 4, 0.5), r: S(x0 + w, earTop - earThick + 2, 0, 0.52), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
  return { strokes: [tail, bowl, ear], x1: x0 + w };
}

/**
 * `s`: unified single-stroke `role: 'spine'`, its slant fixed at 400T / 600T / 600H, open counters, and crisp vertical cat's-ear spurs at top-right & bottom-left.
 */
function sLetter(m: Metrics, x0: number): Body {
  const w = lw3(m, 373, 426, 402);
  const x1 = x0 + w;
  const yBot = -m.o;
  const yTop = m.xh + m.o;
  const apDrop = 10 * m.apLow - 16 * m.apHigh;

  const topThin = 46 + 16 * m.heavy - 24 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 12 * m.cLow - 5 * m.cHigh;
  const botThin = 45 + 17 * m.heavy - 24 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 12 * m.cLow - 5 * m.cHigh;
  const upSide = 82 + 46 * m.heavy - 8 * m.heavy * m.display - 14 * m.light;
  const loSide = 83 + 42 * m.heavy - 4 * m.heavy * m.display - 14 * m.light;

  // Crisp vertical cat's-ear spurs (`400T: top x=383 [374..498], bot x=40..46 [39..172]`).
  const xTopEarOut = x1 - (30 + 8 * m.heavy);
  const yTopCorner = yTop - (42 + 4 * m.heavy - 2 * m.heavy * m.display);
  const wTopTip = 38 + 36 * m.heavy - 36 * m.heavy * m.display - 4 * m.light + 8 * m.cLow;
  const yTopTip = yTopCorner - (124 - 11 * m.heavy + 8 * m.heavy * m.display + apDrop);

  const xBotEarOut = x0;
  const xBotCorner = x0 + 6;
  const yBotCorner = yBot + (49 + 7 * m.heavy - 6 * m.heavy * m.display);
  const wBotTip = 37 + 39 * m.heavy - 35 * m.heavy * m.display - 4 * m.light + 8 * m.cLow;
  const yBotTip = yBotCorner + (133 - 9 * m.heavy + 12 * m.heavy * m.display + apDrop);

  // Upper & lower crowns and bellies.
  const xTopCrownOut = x0 + w * (0.477 + 0.016 * m.heavy);
  const xTopCrownIn = x0 + w * (0.469 + 0.008 * m.heavy + 0.018 * m.heavy * m.display);
  const xUpOut = x0 + 6 - 5 * m.heavy + 1 * m.heavy * m.display;
  const yUpOut = 389 - 14 * m.heavy + 2 * m.heavy * m.display;
  const yUpIn = 415 + 18 * m.heavy + 6 * m.heavy * m.display;

  const xBotCrownOut = x0 + w * (0.501 - 0.013 * m.heavy - 0.013 * m.heavy * m.display);
  const xBotCrownIn = x0 + w * (0.504 - 0.004 * m.heavy - 0.025 * m.heavy * m.display);
  const yLoOut = 145 + 32 * m.heavy - 12 * m.heavy * m.display;
  const yLoIn = 117 - 3 * m.heavy - 11 * m.heavy * m.display;

  // Spine midpoint rib (`400T: 97u @ -17°`, `600T: 170u @ -15°`, `600H: 170u @ -17°`) at `y=265`.
  const spineDeg = 17 - 2 * m.heavy + 2 * m.heavy * m.display;
  const spineW = 97 + 73 * m.heavy - 16 * m.light;
  const sp = rib(x0 + w * 0.488, 261 + 6 * m.heavy, -spineDeg, spineW);

  // Outside, crown and ear meet at a corner; inside, the counter runs from crown to ear unbroken.
  const [topTip, topTurn, topCrown] = through(S(xTopEarOut - wTopTip, yTopTip, 94, 0.6), S(xTopCrownIn, yTop - topThin, 180, m.ti), 0.5);
  const [botCrown, botTurn, botTip] = through(S(xBotCrownIn, yBot + botThin, 180, m.ti), S(xBotEarOut + wBotTip, yBotTip, 90, 0.6), 0.5);

  const stroke: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: topTip, r: S(xTopEarOut, yTopTip, 90, 0.33), round: 0, joint: 'free', terminal: 'bar' },
      { l: topTurn, r: S(xTopEarOut, yTopCorner, 152, m.t, 0.05) },
      { l: topCrown, r: S(xTopCrownOut, yTop, 180, m.t, m.t) },
      { l: S(xUpOut + upSide, yUpIn, 270, 0.64, 0.64), r: S(xUpOut, yUpOut, 270, 0.64, 0.64) },
      { l: { ...sp.l, tin: 0.64, tout: 0.64 }, r: { ...sp.r, tin: 0.64, tout: 0.64 } },
      { l: S(x1, yLoOut, 270, 0.64, 0.64), r: S(x1 - loSide, yLoIn, 270, 0.64, 0.64) },
      { l: S(xBotCrownOut, yBot, 180, m.t + 0.04, m.t), r: botCrown },
      { l: S(xBotCorner - 2, yBotCorner, 152, 0.05, m.t + 0.04), r: botTurn },
      { l: S(xBotEarOut, yBotTip, 93, 0.33), r: botTip, round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
  return { strokes: [stroke], x1 };
}

// Stems, hooks & editorial ligatures ———————————————————————————————————————

function dotlessi(m: Metrics, x0: number): Body {
  const xs = x0 + m.serifOH;
  const yTop = xhCrest(m);
  return {
    strokes: [
      wedgedStem(m, xs, 0, yTop, m.stem),
      lcWedge(m, xs, yTop, m.stem, 0),
      lcFoot(m, xs, m.stem, 0),
    ],
    x1: xs + m.stem + m.serifOH,
  };
}

function i(m: Metrics, x0: number): Body {
  const base = dotlessi(m, x0);
  const xs = x0 + m.serifOH;
  return {
    strokes: [...base.strokes, roundDot(m, xs + m.stem / 2, m.dotTop - m.dotD, m.dotD)],
    x1: base.x1,
  };
}

function l(m: Metrics, x0: number): Body {
  const xs = x0 + m.serifOH;
  return {
    strokes: [
      wedgedStem(m, xs, 0, m.asc, m.stem),
      lcWedge(m, xs, m.asc, m.stem, 0),
      lcFoot(m, xs, m.stem, 0),
    ],
    x1: xs + m.stem + m.serifOH,
  };
}

/**
 * `j`: tight economy (`400T: w=196, adv=270`), unified wedged stem, round dot, and
 * smooth sweeping calligraphic descender sickle-tail (`(33,-208)->(10,-183)`).
 */
function j(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 196, 255, 242);
  const yTop = xhCrest(m);
  const stemOff = 89 - 12 * m.heavy - 3 * m.heavy * m.display;
  const xs = x0 + stemOff;
  const def = wedgeDefaults(m);
  const oh = def.overhang;
  const leftDrop = def.drop * ((s - def.flatTop) / (oh + (s - def.flatTop))) + 2;
  const { yBot, turnW, endW } = tailTurn(m);
  const tailW = (turnW + endW) / 2;
  const bodyStroke = shearedTail({
    start: ['free', 'stem'],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      { l: S(xs + s, yTop, 270), r: S(xs, yTop - leftDrop, 270), line: true },
      { l: S(xs + s, -4, 270, 0.6), r: S(xs, -12, 270, 0.6) },
      { l: S(x0 + 58 + 8 * m.heavy, yBot, 180, 0.6), r: S(x0 + 36 - 8 * m.heavy, yBot + tailW, 180, 0.6), line: true },
      { l: S(x0, yBot, 180, 0.5), r: S(x0, yBot + tailW, 180, 0.5), round: 0 },
    ],
  });
  const dotCx = xs + s * 0.46;
  return {
    strokes: [
      bodyStroke,
      lcWedge(m, xs, yTop, s, 0, { overhang: oh }),
      roundDot(m, dotCx, m.dotTop - m.dotD, m.dotD),
    ],
    x1: x0 + w,
  };
}

/**
 * `t`: concave-bracketed left top peak rising cleanly to `[xs+s-peakW .. xs+s]`
 * with ZERO protruding stem post, crisp crossbar, and sturdy upturned bottom serif hook.
 */
function t(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 345, 399, 368);
  const x1 = x0 + w;
  const barL = 74 - 6 * m.heavy - 8 * m.display;
  const xs = x0 + barL;
  const barEnd = x1 - (27 - 3 * m.heavy);
  const yMax = 644 + 26 * m.heavy - 3 * m.heavy * m.display;
  const yBarTop = m.xh;
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = yBarTop - barW;
  const peakW = 26 + 26 * m.heavy - 18 * m.heavy * m.display;
  const turnY = 127 + 32 * m.heavy - 6 * m.heavy * m.display;
  const turnYOut = 108 + 33 * m.heavy + 8 * m.heavy * m.display;
  // `t` sturdy bottom curve (`63u` 400T, `99u` 600T, `85u` 600H), strictly bilinear (`+cLow` thickens at low contrast!).
  const footThin = 63 + 36 * m.heavy - 14 * m.heavy * m.display - 8 * m.display * (1 - m.heavy) - 10 * m.light + 14 * m.cLow - 8 * m.cHigh;
  const yTipOut = 26 + 4 * m.heavy + 8 * m.heavy * m.display;
  const tipThick = 50 + 30 * m.heavy - 22 * m.heavy * m.display - 6 * m.light + 6 * m.cLow;
  const xBotOut = x0 + 193 + 28 * m.heavy - 13 * m.heavy * m.display;
  const xBotIn = x0 + 232 + 60 * m.heavy - 19 * m.heavy * m.display - 22 * m.light;

  // 1. Main stem + sturdy upturned curved foot hook, cleanly terminating buried inside crossbar (`yBarTop`).
  const tStroke: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { l: S(x1, yTipOut, 204, 0.56), r: S(x1, yTipOut + tipThick, 206, 0.54), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(xBotOut, -m.o, 180, m.t), r: S(xBotIn, -m.o + footThin, 180, m.ti) },
      { l: S(xs, turnYOut, 90, m.t), r: S(xs + s, turnY, 90, m.ti), line: true },
      { l: S(xs, yBarTop, 90), r: S(xs + s, yBarTop, 90), round: 0, joint: 'buried', meets: 2 },
    ],
  };

  // 2. Concave-bracketed top peak rising in one unbroken curve from `(x0, yLeftTop)` to `(xs+s-peakW, yMax)`
  //    with a razor-straight vertical right wall flush with `xs + s` (zero protruding stem corner!).
  const topPeak: Stroke = {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(x0, yBarBot, 90, 0.33), r: S(xs + s, yBarBot, 90, 0.33), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0, yBarTop, 14, 0.56, 0.33), r: S(xs + s, yBarTop, 90, 0.33, 0.33) },
      { l: S(xs + s - peakW, yMax, 58, 0.62, 0.62), r: S(xs + s, yMax, 90, 0.33, 0.33), round: 0, joint: 'free', terminal: 'stem' },
    ],
  };

  const crossBar = bar(x0, barEnd, yBarBot + barW / 2, barW);
  return { strokes: [tStroke, crossBar, topPeak], x1 };
}

/** The hood of `f` and its ligatures: rises flush out of the stem, swells over its reach, and is cut level. */
function fArchStroke(
  m: Metrics,
  xs: number,
  s: number,
  yStart: number,
  reach: number,
  topY: number,
  meets: number,
  dropOverride?: number,
): Stroke {
  const xe = xs + s;
  const archThin = m.thin * 0.77 + 3 * m.heavy + 6 * m.heavy * m.display - 12 * m.cLow;
  const bulb = 82 + 35 * m.heavy + 1 * m.heavy * m.display - 12 * m.light;
  const xBallR = xe + reach;
  const xBallL = xBallR - bulb;
  const drop = dropOverride ?? 124 + 26 * m.heavy - 4 * m.heavy * m.display;
  const yBallBot = topY - drop;
  const yBallMidOut = topY - (78 + 14 * m.heavy - 1 * m.display);
  const yBallMidIn = yBallBot + 26 + 10 * m.heavy;
  const cxOut = xe + reach * (0.46 - 0.01 * m.heavy);
  const cxIn = xe + reach * (0.35 + 0.02 * m.heavy);
  return {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xs, yStart, 90, m.t), r: S(xe, yStart, 90, 0.6), round: 0, joint: 'buried', meets },
      { l: S(cxOut, topY, 0, m.t), r: S(cxIn, topY - archThin, 0, m.ti) },
      { l: S(xBallR, yBallMidOut, 270, m.t, 0.56), r: S(xBallL, yBallMidIn, 270, m.ti, 0.46) },
      {
        l: S(xBallR - 5, yBallBot, 263, 0.4),
        r: S(xBallL, yBallBot, 270, 0.45),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };
}

/** `f`: a level bar, cut plumb as `t`'s is, under a hood cut level. */
function f(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = lw3(m, 381, 453, 435);
  const x1 = x0 + w;
  const xs = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const xe = xs + s;
  const yArchStart = m.xh + 24;
  const reach = x1 - xe;
  const topY = m.asc + 5 + 3 * m.heavy - 8 * m.heavy * m.display - 5 * m.display * (1 - m.heavy);
  const archTop = fArchStroke(m, xs, s, yArchStart, reach, topY, 0);
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const barEnd = xe + 132 - 15 * m.heavy + 3 * m.heavy * m.display;
  const xBarL = x0 + 3 - 3 * m.heavy;
  return {
    strokes: [
      stem(xs, 0, yArchStart + 4, s),
      archTop,
      bar(xBarL, barEnd, yBarBot + barW / 2, barW),
      lcFoot(m, xs, s, 0, { left: m.serifOH, right: 97 - 15 * m.heavy - 15 * m.display }),
    ],
    x1,
  };
}

/** `f_i` ligature: hood ball terminal crowning dotless `i` seamlessly (airy gap at 700H, zero floating dot). */
function fiLig(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xs = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const gap = 236 - 68 * m.heavy - 2 * m.display;
  const xi = xs + s + gap;
  const maxIn = innerOverhangCap(gap, 24);
  const yArchStart = m.xh + 24;
  const topY = m.asc + 5 + 3 * m.heavy - 8 * m.heavy * m.display - 5 * m.display * (1 - m.heavy);
  const reach = gap + s * (0.34 + 0.14 * m.heavy);
  const archTop = fArchStroke(m, xs, s, yArchStart, reach, topY, 0, 134 + 18 * m.heavy);
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const xBarL = x0 + 3 - 3 * m.heavy;
  const yTopI = xhCrest(m);
  return {
    strokes: [
      stem(xs, 0, yArchStart + 4, s),
      archTop,
      stem(xi, 0, yTopI, s),
      ends(bar(xBarL, xi + s * 0.55, yBarBot + barW / 2, barW, { right: 0 }), 'free', ['buried', 2]),
      lcFoot(m, xs, s, 0, { maxRightOH: maxIn }),
      lcFoot(m, xi, s, 2, { maxLeftOH: maxIn }),
    ],
    x1: xi + s + m.serifOH,
  };
}

/** `f_l` ligature: hood arch flowing cleanly into `l`'s ascender with wide open counter. */
function flLig(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xs = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const gap = 236 - 68 * m.heavy - 2 * m.display;
  const xl = xs + s + gap;
  const maxIn = innerOverhangCap(gap, 24);
  const yArchStart = m.xh + 24;
  const yTopL = m.asc;
  const archThin = m.thin * 0.78 + 4 * m.heavy;
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const xBarL = x0 + 3 - 3 * m.heavy;
  const bridge: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xs, yArchStart, 90, m.t), r: S(xs + s, yArchStart, 90, m.ti), round: 0, joint: 'buried', meets: 0 },
      { l: S(xs + s + gap * 0.48, yTopL, 0, m.t), r: S(xs + s + gap * 0.48, yTopL - archThin, 0, m.ti), line: true },
      { l: S(xl + s * 0.55, yTopL, 0, 0.52), r: S(xl + s * 0.55, yTopL - archThin, 0, 0.52), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [
      stem(xs, 0, yArchStart + 4, s),
      bridge,
      stem(xl, 0, yTopL, s),
      ends(bar(xBarL, xl + s * 0.55, yBarBot + barW / 2, barW, { right: 0 }), 'free', ['buried', 2]),
      lcFoot(m, xs, s, 0, { maxRightOH: maxIn }),
      lcFoot(m, xl, s, 2, { maxLeftOH: maxIn }),
    ],
    x1: xl + s + m.serifOH,
  };
}

/** The first hood of a double f: lower than the second, and running down into its stem. */
function firstHood(m: Metrics, xa: number, xb: number, s: number, yStart: number, thin: number): Stroke {
  const top = m.asc - 40;
  const xCrown = xa + s + (xb - xa - s) * 0.5;
  return {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xa, yStart, 90, m.t), r: S(xa + s, yStart, 90, m.ti), round: 0, joint: 'buried', meets: 0 },
      { l: S(xCrown, top, 0, m.t), r: S(xCrown - 6, top - thin, 0, m.ti) },
      { l: S(xb + s * 0.5, top - 40, -30, 0.52), r: S(xb + s * 0.5, top - 48 - thin, -34, 0.52), round: 0, joint: 'buried', meets: 3 },
    ],
  };
}

/** `f_f` ligature: twin f stems sharing crossbar with open bridged first arch and sculpted second hood. */
function ffLig(m: Metrics, x0: number): Body {
  const s = m.stem * 0.98;
  const x1s = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const gap = 226 - 62 * m.heavy - 2 * m.display;
  const x2s = x1s + s + gap;
  const maxIn = innerOverhangCap(gap, 24);
  const yArchStart = m.xh + 24;
  const archThin = m.thin * 0.78 + 3 * m.heavy;
  const topY = m.asc + 5 + 3 * m.heavy - 8 * m.heavy * m.display - 5 * m.display * (1 - m.heavy);
  const reach2 = lw3(m, 212, 208, 202);
  const bridge1 = firstHood(m, x1s, x2s, s, yArchStart, archThin);
  const arch2 = fArchStroke(m, x2s, s, yArchStart, reach2, topY, 2);
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const xBarL = x0 + 3 - 3 * m.heavy;
  const barEnd = x2s + s + 132 - 15 * m.heavy + 3 * m.heavy * m.display;
  return {
    strokes: [
      stem(x1s, 0, yArchStart + 4, s),
      bridge1,
      stem(x2s, 0, yArchStart + 4, s),
      arch2,
      bar(xBarL, barEnd, yBarBot + barW / 2, barW),
      lcFoot(m, x1s, s, 0, { maxRightOH: maxIn }),
      lcFoot(m, x2s, s, 2, { maxLeftOH: maxIn, right: 97 - 15 * m.heavy - 15 * m.display }),
    ],
    x1: x2s + s + reach2,
  };
}

/** `f_f_i` ligature: twin f arches cleanly terminating above dotless `i` (airy gap at 700H, no floating dot). */
function ffiLig(m: Metrics, x0: number): Body {
  const s = m.stem * 0.96;
  const x1s = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const gap = 220 - 58 * m.heavy - 2 * m.display;
  const x2s = x1s + s + gap;
  const xi = x2s + s + gap;
  const maxIn = innerOverhangCap(gap, 24);
  const yArchStart = m.xh + 24;
  const archThin = m.thin * 0.78 + 3 * m.heavy;
  const topY = m.asc + 5 + 3 * m.heavy - 8 * m.heavy * m.display - 5 * m.display * (1 - m.heavy);
  const reach2 = gap + s * (0.32 + 0.12 * m.heavy);
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const xBarL = x0 + 3 - 3 * m.heavy;
  const bridge1 = firstHood(m, x1s, x2s, s, yArchStart, archThin);
  const arch2 = fArchStroke(m, x2s, s, yArchStart, reach2, topY, 2, 134 + 18 * m.heavy);
  return {
    strokes: [
      stem(x1s, 0, yArchStart + 4, s),
      bridge1,
      stem(x2s, 0, yArchStart + 4, s),
      arch2,
      stem(xi, 0, xhCrest(m), s),
      ends(bar(xBarL, xi + s * 0.55, yBarBot + barW / 2, barW, { right: 0 }), 'free', ['buried', 4]),
      lcFoot(m, x1s, s, 0, { maxRightOH: maxIn }),
      lcFoot(m, x2s, s, 2, { maxLeftOH: maxIn, maxRightOH: maxIn }),
      lcFoot(m, xi, s, 4, { maxLeftOH: maxIn }),
    ],
    x1: xi + s + m.serifOH,
  };
}

/** `f_f_l` ligature: twin f arches flowing cleanly into `l`'s ascender with open counters at Bold/Headline. */
function fflLig(m: Metrics, x0: number): Body {
  const s = m.stem * 0.96;
  const x1s = x0 + 77 - 1 * m.heavy - 4 * m.display;
  const gap = 220 - 58 * m.heavy - 2 * m.display;
  const x2s = x1s + s + gap;
  const xl = x2s + s + gap;
  const maxIn = innerOverhangCap(gap, 24);
  const yArchStart = m.xh + 24;
  const yTopL = m.asc;
  const archThin = m.thin * 0.78 + 3 * m.heavy;
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light + 6 * m.cLow;
  const yBarBot = m.xh - barW;
  const xBarL = x0 + 3 - 3 * m.heavy;
  const bridge1 = firstHood(m, x1s, x2s, s, yArchStart, archThin);
  const bridge2: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(x2s, yArchStart, 90, m.t), r: S(x2s + s, yArchStart, 90, m.ti), round: 0, joint: 'buried', meets: 2 },
      { l: S(x2s + s + gap * 0.48, yTopL, 0, m.t), r: S(x2s + s + gap * 0.48, yTopL - archThin, 0, m.ti), line: true },
      { l: S(xl + s * 0.55, yTopL, 0, 0.52), r: S(xl + s * 0.55, yTopL - archThin, 0, 0.52), round: 0, joint: 'buried', meets: 4 },
    ],
  };
  return {
    strokes: [
      stem(x1s, 0, yArchStart + 4, s),
      bridge1,
      stem(x2s, 0, yArchStart + 4, s),
      bridge2,
      stem(xl, 0, yTopL, s),
      ends(bar(xBarL, xl + s * 0.55, yBarBot + barW / 2, barW, { right: 0 }), 'free', ['buried', 4]),
      lcFoot(m, x1s, s, 0, { maxRightOH: maxIn }),
      lcFoot(m, x2s, s, 2, { maxLeftOH: maxIn, maxRightOH: maxIn }),
      lcFoot(m, xl, s, 4, { maxLeftOH: maxIn }),
    ],
    x1: xl + s + m.serifOH,
  };
}

// Diagonals ————————————————————————————————————————————————————————————————

/** `k`: wedged ascender stem + full bracketed top-right arm serif + sturdy kicking leg with vertical heel. */
function k(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xs = x0 + 78 - 14 * m.heavy - 4 * m.display;
  const xe = xs + s;
  const w = lw3(m, 532, 611, 593);
  const x1 = x0 + w;

  // `k` arm serif bounds (`400T: [318..545]`, `600T: [359..615]`, `600H: [371..590]`).
  const xSerifL = x0 + 286 + 49 * m.heavy + 18 * m.heavy * m.display;
  const xSerifR = x1 - (19 + 1 * m.heavy + 1 * m.display);
  const hwArm = 74 + 30 * m.heavy - 30 * m.heavy * m.display - 10 * m.light + 10 * m.cLow;
  const armOHR = 16 + 4 * m.heavy - 8 * m.heavy * m.display;
  const xArmTopR = xSerifR - armOHR;
  const xArmTopL = xArmTopR - hwArm;
  const armOHL = xArmTopL - xSerifL;

  // `k` elbow & upper leg crotch (`400T: (212,283)&(307,310)`, `600T: (265,290)&(422,346)`, `600H: (247,284)&(384,345)`).
  const xElbow = xe + 8;
  const yElbow = 283 + 7 * m.heavy - 6 * m.heavy * m.display;
  const xFootR = x1 - 6;
  const xFootL = xFootR - s * (1.34 - 0.04 * m.heavy);

  const slArm = (xArmTopL - xElbow) / (m.xh - yElbow);
  const aArm = (Math.atan2(yElbow - m.xh, xElbow - xArmTopL) * 180) / Math.PI;
  const xArmBurL = xe - 4;
  const yArmBurL = yElbow - (xElbow - xArmBurL) / slArm;
  const crotch = legCrotch(xArmBurL, yArmBurL, xFootL, xFootR, xArmTopR, m.xh, slArm);
  const arm: Stroke = {
    role: 'diagonal',
    fair: false,
    ribs: [
      { l: S(xArmTopR, m.xh, aArm), r: S(xArmTopL, m.xh, aArm), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(crotch.x, crotch.y, aArm), r: S(xArmBurL, yArmBurL, aArm), round: 0, joint: 'buried', meets: 2 },
    ],
  };

  const leg = landing(xArmBurL, yArmBurL, crotch.x, crotch.y, xFootL, xFootR, 1);

  return {
    strokes: [
      wedgedStem(m, xs, 0, m.asc, s),
      arm,
      leg,
      lcWedge(m, xs, m.asc, s, 0),
      lcFoot(m, xs, s, 0),
      headSerif(xArmTopL, xArmTopR, m.xh, {
        height: m.serifH,
        bracket: m.bracket * 0.82,
        left: armOHL,
        right: armOHR,
        slope: slArm,
        meets: 1,
      }),
    ],
    x1,
  };
}

/** `v`: exact parallel-wall `vVertex` (`400T: w=543, adv=553`) + full bilateral x-height serifs. */
function v(m: Metrics, x0: number): Body {
  const w = lw3(m, 543, 597, 572);
  const ohOuter = 26 - 2 * m.heavy - 8 * m.display;
  const xTL = x0 + ohOuter;
  const xTR = x0 + w - ohOuter;
  const hwL = 98 + 80 * m.heavy - 10 * m.heavy * m.display - 16 * m.light;
  const hwR = 58 + 24 * m.heavy - 26 * m.heavy * m.display - 12 * m.display * (1 - m.heavy) - 10 * m.light + 10 * m.cLow - 4 * m.cHigh;
  const vW = 24 + 26 * m.heavy - 5 * m.heavy * m.display;
  const xVL = x0 + w * (0.486 - 0.018 * m.heavy + 0.012 * m.heavy * m.display);
  const xVR = xVL + vW;
  const yBot = -m.o + 5 * m.heavy - 1 * m.heavy * m.display;
  const [left, right] = vVertex(xTL, hwL, xTR, hwR, xVL, xVR, yBot, m.xh, 0);
  const slL = (xTL - xVL) / (m.xh - yBot);
  const slR = (xTR - xVR) / (m.xh - yBot);
  const ohInnerL = 234 + 82 * m.heavy - 21 * m.heavy * m.display - ohOuter - hwL;
  const ohInnerR = 192 + 20 * m.heavy - 34 * m.heavy * m.display - ohOuter - hwR;
  return {
    strokes: [
      left,
      right,
      headSerif(xTL, xTL + hwL, m.xh, { height: m.serifH, bracket: m.bracket * 0.78, left: ohOuter, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xTR - hwR, xTR, m.xh, { height: m.serifH, bracket: m.bracket * 0.78, left: ohInnerR, right: ohOuter, slope: slR, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

/** `y`: `v`'s arms, the thin one running on into a tail that turns level, swells and is cut plumb. */
function y(m: Metrics, x0: number): Body {
  const w = lw3(m, 551, 600, 570);
  const ohOuter = 26 - 2 * m.heavy - 8 * m.display;
  const xTL = x0 + ohOuter;
  const xTR = x0 + w - (ohOuter + 3 - 3 * m.heavy);
  const hwL = 98 + 80 * m.heavy - 10 * m.heavy * m.display - 16 * m.light;
  const hwR = 54 + 28 * m.heavy - 26 * m.heavy * m.display - 12 * m.display * (1 - m.heavy) - 10 * m.light + 10 * m.cLow - 4 * m.cHigh;
  const yLBot = -3 - 19 * m.heavy * m.display;
  const xVL = x0 + 257 + 10 * m.heavy + 10 * m.heavy * m.display;
  const xVR = xVL + hwR;
  const topR = xTR - hwR / 2;
  const slope = (topR - (xVL + hwR / 2)) / (m.xh - yLBot);
  const aR = (Math.atan2(-1, -slope) * 180) / Math.PI;
  const slL = (xTL - xVL) / (m.xh - yLBot);
  const slR = (xTR - xVR) / (m.xh - yLBot);
  const ohInnerL = 234 + 82 * m.heavy - 15 * m.heavy * m.display - ohOuter - hwL;
  const ohInnerR = 192 + 21 * m.heavy - 37 * m.heavy * m.display - (ohOuter + 3 - 3 * m.heavy) - hwR;
  const wR = hwR / Math.hypot(1, slope);

  // The thick arm ends just inside the thin one, never through its far wall.
  const yCutL = yLBot + (xVL + hwL - xVR) / (slR - slL);
  const xCutL = xVR + slR * (yCutL - yLBot);
  const aL = (Math.atan2(-(m.xh - yLBot), xVL - xTL) * 180) / Math.PI;
  const backX = 18 * Math.cos((aL * Math.PI) / 180);
  const backY = 18 * Math.sin((aL * Math.PI) / 180);
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTL + hwL, m.xh, aL), r: S(xTL, m.xh, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xCutL - backX, yCutL - backY, aL), r: S(xVL, yLBot, aL), round: 0, joint: 'buried', meets: 1 },
    ],
  };

  const xEnd = x0 + 52 - 8 * m.heavy;
  const { yBot, turnW, endW } = tailTurn(m);
  const xTurn = x0 + 136 + 14 * m.heavy + 6 * m.heavy * m.display;
  const rightTail = shearedTail({
    start: ['free', 'diagonal'],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      { ...cut(topR, m.xh, aR, wR, 0), line: true },
      {
        l: S(xVR - slope * (86 - yLBot) + 8 * m.heavy * m.display, -86 + 10 * m.heavy - 4 * m.heavy * m.display, aR, 0.58, 0.54),
        r: S(xVL - slope * (54 - yLBot) + 6 * m.heavy * m.display, -54 + 30 * m.heavy - 36 * m.heavy * m.display, aR, 0.56, 0.54),
      },
      {
        l: S(xTurn, yBot, 180, 0.58, 0.58),
        r: S(xTurn - 12, yBot + turnW, 180, 0.5, 0.62),
      },
      {
        l: S(xEnd, yBot + 8, 170, 0.5),
        r: S(xEnd, yBot + 8 + endW, 160, 0.6),
        round: 0,
      },
    ],
  });
  return {
    strokes: [
      left,
      rightTail,
      headSerif(xTL, xTL + hwL, m.xh, { height: m.serifH, bracket: m.bracket * 0.78, left: ohOuter, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xTR - hwR, xTR, m.xh, { height: m.serifH, bracket: m.bracket * 0.78, left: ohInnerR, right: ohOuter + 3 - 3 * m.heavy, slope: slR, meets: 1 }),
    ],
    x1: x0 + w,
  };
}

/** `w`: exact parallel-wall double-V (`400T: w=783, 600T: 869, 600H: 855`) with full middle serif. */
function w(m: Metrics, x0: number): Body {
  const W = lw3(m, 783, 869, 855);
  const ohOuter = 26 - 2 * m.heavy - 8 * m.display;
  const xTL = x0 + ohOuter;
  const xTR = x0 + W - ohOuter;
  const hwL1 = 96 + 82 * m.heavy - 10 * m.heavy * m.display - 16 * m.light;
  const hwR1 = 50 + 22 * m.heavy - 20 * m.heavy * m.display - 10 * m.display * (1 - m.heavy) - 8 * m.light + 8 * m.cLow;
  const hwL2 = 88 + 76 * m.heavy - 8 * m.heavy * m.display - 14 * m.light;
  const hwR2 = 57 + 22 * m.heavy - 24 * m.heavy * m.display - 10 * m.display * (1 - m.heavy) - 10 * m.light + 8 * m.cLow;
  const vW = 24 + 29 * m.heavy - 3 * m.heavy * m.display;
  const xV1L = x0 + 236 + 17 * m.heavy + 2 * m.heavy * m.display;
  const xV1R = xV1L + vW;
  const xV2L = x0 + 526 + 49 * m.heavy - 15 * m.heavy * m.display;
  const xV2R = xV2L + vW;
  const yBot = -m.o + 5 * m.heavy - 1 * m.heavy * m.display;
  const xMidL = x0 + 324 + 31 * m.heavy + 4 * m.heavy * m.display;
  const xMidR = xMidL + hwL2;
  const slM2 = (xMidL - xV2L) / (m.xh - yBot);
  const xCrossOut = x0 + 394 + 50 * m.heavy - 3 * m.heavy * m.display;
  const yCrossOut = 343 - 26 * m.heavy - 6 * m.heavy * m.display;
  const slS1 = (xCrossOut - xV1R) / (yCrossOut - yBot);
  // The first thin arm stops where its upper edge meets the second thick arm's wall.
  const yMerge = yBot + (xV2L - (xV1R - hwR1)) / (slS1 - slM2);
  const xS1TopR = xV1R + slS1 * (yMerge - yBot);
  const [s0, s1Whole] = vVertex(xTL, hwL1, xV1R + slS1 * (m.xh - yBot), hwR1, xV1L, xV1R, yBot, m.xh, 0, 'free', 'buried', undefined, 2);
  const slL = (xTL - xV1L) / (m.xh - yBot);
  const [s1Foot, s1Head] = s1Whole.ribs;
  const s1: Stroke = {
    ...s1Whole,
    ribs: [s1Foot, { ...s1Head, l: { ...s1Head.l, x: xS1TopR - hwR1, y: yMerge }, r: { ...s1Head.r, x: xS1TopR, y: yMerge } }],
  };
  const [s2, s3] = vVertex(xMidL, hwL2, xTR, hwR2, xV2L, xV2R, yBot, m.xh, 2);
  const slR = (xTR - xV2R) / (m.xh - yBot);
  const ohInnerL = 226 + 65 * m.heavy - 12 * m.heavy * m.display - ohOuter - hwL1;
  const ohInnerR = 188 + 3 * m.heavy - 21 * m.heavy * m.display - ohOuter - hwR2;
  const midSerifL = x0 + 292 + 38 * m.heavy - 4 * m.heavy * m.display;
  const midSerifR = x0 + 515 + 102 * m.heavy - 7 * m.heavy * m.display;
  return {
    strokes: [
      s0,
      s1,
      s2,
      s3,
      headSerif(xTL, xTL + hwL1, m.xh, { height: m.serifH, bracket: m.bracket * 0.76, left: ohOuter, right: ohInnerL, slope: slL, meets: 0 }),
      headSerif(xMidL, xMidR, m.xh, {
        height: m.serifH,
        bracket: m.bracket * 0.72,
        left: xMidL - midSerifL,
        right: midSerifR - xMidR,
        slope: slM2,
        meets: 2,
      }),
      headSerif(xTR - hwR2, xTR, m.xh, { height: m.serifH, bracket: m.bracket * 0.76, left: ohInnerR, right: ohOuter, slope: slR, meets: 3 }),
    ],
    x1: x0 + W,
  };
}

/**
 * `x`: thick primary diagonal + optically-offset twin thin diagonal halves buried cleanly
 * across the crossing (`400T/600T/600H` exact serif spans and arm geometry).
 */
function x(m: Metrics, x0: number): Body {
  const W = lw3(m, 532, 597, 583);
  const hwT = 107 + 90 * m.heavy - 23 * m.heavy * m.display - 16 * m.light;
  const hwN = 59 + 29 * m.heavy - 28 * m.heavy * m.display - 10 * m.display * (1 - m.heavy) - 10 * m.light + 10 * m.cLow;

  // `x` serif edges (`400T: TL[19..251] TR[333..520] BL[5..196] BR[306..537]`).
  const sTL0 = x0 + 14 + 6 * m.heavy + 1 * m.heavy * m.display;
  const sTL1 = sTL0 + 232 + 69 * m.heavy - 24 * m.heavy * m.display;
  const sTR1 = x0 + W - (17 + 5 * m.heavy + 5 * m.heavy * m.display);
  const sTR0 = sTR1 - (187 + 13 * m.heavy - 22 * m.heavy * m.display);
  const sBL0 = x0;
  const sBL1 = sBL0 + 191 + 24 * m.heavy - 19 * m.heavy * m.display;
  const sBR1 = x0 + W;
  const sBR0 = sBR1 - (231 + 79 * m.heavy - 23 * m.heavy * m.display);

  // Thick `\` diagonal top & bottom anchor edges (shrinking outer overhangs at 600T/600H).
  const xTL = sTL0 + 20;
  const xBR = sBR1 - 18;
  const a1 = (Math.atan2(-m.xh, xBR - hwT - xTL) * 180) / Math.PI;
  const sl1 = (xTL - (xBR - hwT)) / m.xh;
  const d1: Stroke = {
    role: 'diagonal',
    fair: false,
    ribs: [
      { l: S(xTL + hwT, m.xh, a1), r: S(xTL, m.xh, a1), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xBR, 0, a1), r: S(xBR - hwT, 0, a1), joint: 'free', terminal: 'diagonal' },
    ],
  };

  // Thin `/` diagonal split into optically-offset upper & lower halves buried cleanly inside `d1`!
  const xBL = sBL0 + 18;
  const xTR = sTR1 - 18;
  const sl2 = 0.76 - 0.085 * m.heavy + 0.02 * m.heavy * m.display;
  const yLow = (xBR - hwT - xBL) / (sl2 - sl1) + 4;
  const yHigh = (xBR - xTR + sl2 * m.xh) / (sl2 - sl1) - 4;
  const xBotTopL = xBL + sl2 * yLow;
  const xTopBotR = xTR - sl2 * (m.xh - yHigh);
  const a2 = (Math.atan2(m.xh, sl2 * m.xh) * 180) / Math.PI;

  const d2Bot: Stroke = {
    role: 'diagonal',
    fair: false,
    ribs: [
      { l: S(xBL, 0, a2), r: S(xBL + hwN, 0, a2), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xBotTopL, yLow, a2), r: S(xBotTopL + hwN, yLow, a2), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  const d2Top: Stroke = {
    role: 'diagonal',
    fair: false,
    ribs: [
      { l: S(xTopBotR - hwN, yHigh, a2), r: S(xTopBotR, yHigh, a2), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xTR - hwN, m.xh, a2), r: S(xTR, m.xh, a2), joint: 'free', terminal: 'diagonal' },
    ],
  };

  return {
    strokes: [
      d1,
      d2Bot,
      d2Top,
      headSerif(xTL, xTL + hwT, m.xh, { height: m.serifH, bracket: m.bracket * 0.72, left: xTL - sTL0, right: sTL1 - (xTL + hwT), slope: sl1, meets: 0 }),
      headSerif(xTR - hwN, xTR, m.xh, { height: m.serifH, bracket: m.bracket * 0.72, left: (xTR - hwN) - sTR0, right: sTR1 - xTR, slope: sl2, meets: 2 }),
      footSerif(xBL, xBL + hwN, 0, { height: m.serifH, bracket: m.bracket * 0.72, left: xBL - sBL0, right: sBL1 - (xBL + hwN), slope: sl2, meets: 1 }),
      footSerif(xBR - hwT, xBR, 0, { height: m.serifH, bracket: m.bracket * 0.72, left: (xBR - hwT) - sBR0, right: sBR1 - xBR, slope: sl1, meets: 0 }),
    ],
    x1: x0 + W,
  };
}

/** `z`: two bars cut plumb and beaked, on one thick diagonal that leaves them at their corners. */
function z(m: Metrics, x0: number): Body {
  const span = lw3(m, 432, 499, 481);
  const flareBot = 18 + 4 * m.heavy - 1 * m.heavy * m.display;
  const xTopL = x0 + 15 + 3 * m.display;
  const xTopR = x0 + span - (11 - 1 * m.display);
  const xBotR = x0 + span - flareBot;
  const t = bil(m, 45, 63, 42, 38, 38) + 8 * m.cLow - 4 * m.cHigh;
  const c = bil(m, 86, 172, 166, 84, 60) * dWidth(m);
  const a = (Math.atan2(t * 1.35 - m.xh, x0 + c - xTopR) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, m.xh - t, a), r: S(xTopR - c, m.xh - t * 0.35, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + c, t * 0.35, a), r: S(x0, t, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const topLen = bil(m, 163, 198, 190, 160, 152);
  const botLen = bil(m, 174, 201, 195, 172, 162);
  const topTipW = bil(m, 41, 64, 41, 34, 34) + 5 * m.cLow;
  const botTipW = bil(m, 41, 64, 34, 30, 32) + 5 * m.cLow;
  return {
    strokes: [
      diag,
      bar(xTopL, xTopR, m.xh - t / 2, t),
      bar(x0, xBotR, t / 2, t),
      armBeak({ xOuter: xTopL, yOuter: m.xh, direction: 'down', outer: 'left', len: topLen, barW: t, tipW: topTipW, flare: 0, bracketReach: topLen * 0.94, meets: 1 }),
      armBeak({ xOuter: xBotR, yOuter: 0, direction: 'up', outer: 'right', len: botLen, barW: t, tipW: botTipW, flare: flareBot, bracketReach: botLen * 0.92, meets: 2 }),
    ],
    x1: x0 + span,
  };
}

// Extended Latin lowercase (`ß, æ, œ, ø`) ———————————————————————————————————

/** Eszett: a long s over the lower half of `3`, so its waist is cut plumb and its foot level. */
function germandbls(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xBase = x0 - 8 * m.heavy - 5 * m.heavy * m.display;
  const xL = xBase + 77 - 1 * m.heavy - 4 * m.display;
  const xR = x0 + lw3(m, 585, 684, 650);
  const yTop = m.asc + 5 + 3 * m.heavy - 8 * m.heavy * m.display - 5 * m.display * (1 - m.heavy);
  const thinTop = 42 + 13 * m.heavy - 17 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 4 * m.light + 8 * m.cLow;
  const thinBot = 45 + 17 * m.heavy - 23 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 4 * m.light + 8 * m.cLow;
  const upSide = 84 + 50 * m.heavy - 14 * m.heavy * m.display - 12 * m.light;
  const loSide = 88 + 60 * m.heavy - 16 * m.heavy * m.display - 14 * m.light;
  const xUpR = xBase + 494 + 98 * m.heavy - 34 * m.heavy * m.display;
  const xCrown = xBase + 318 + 62 * m.heavy - 25 * m.heavy * m.display;
  const xWaist = xBase + 262 + 84 * m.heavy - 16 * m.heavy * m.display;
  const yWaistBot = 372 - 2 * m.heavy + 8 * m.heavy * m.display + 4 * m.light;
  const waistW = 42 + 10 * m.heavy - 16 * m.heavy * m.display - 5 * m.display * (1 - m.heavy) - 4 * m.light + 6 * m.cLow;
  const xCleft = xBase + 384 + 100 * m.heavy - 34 * m.heavy * m.display;
  const yCleft = 420 + 8 * m.heavy - 6 * m.heavy * m.display;
  const xEnd = xBase + 236 + 74 * m.heavy - 16 * m.heavy * m.display;
  const endW = 74 + 34 * m.heavy - 12 * m.heavy * m.display - 12 * m.light;
  const xBot = xR - (181 + 33 * m.heavy - 7 * m.heavy * m.display);
  const topHook: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xL + s / 2, 0, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(xL, m.xh + 12, 90, m.t), r: S(xL + s, m.xh + 18, 90, m.ti) },
      { l: S(xCrown, yTop, 0, m.t), r: S(xCrown - 6, yTop - thinTop, 0, m.ti) },
      { l: S(xUpR, 598, 270, 0.6), r: S(xUpR - upSide, 588, 270, 0.6) },
      { l: S(xCleft, yCleft, 200, 0.56), r: S(xCleft - 34 - 40 * m.heavy, yCleft + 10, 206, 0.56) },
      { l: S(xWaist, yWaistBot, 180, 0.5), r: S(xWaist, yWaistBot + waistW, 184, 0.5), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
  const lower: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xEnd + endW, 146, 270, 0.6), r: S(xEnd, 146, 270, 0.6), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(xBot + 6, -m.o + thinBot, 0, 0.6), r: S(xBot, -m.o, 0, 0.6) },
      { l: S(xR - loSide, 186 - 12 * m.heavy, 90, 0.6), r: S(xR, 206, 90, 0.6) },
      { l: S(xWaist + 60, yWaistBot, 180, 0.6), r: S(xCleft, yCleft, 172, 0.5, 0.6) },
      { l: S(xWaist + 1, yWaistBot, 180, 0.5), r: S(xCleft - 24, yCleft - 2, 180, 0.5), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  const barW = 53 + 18 * m.heavy - 21 * m.heavy * m.display - 6 * m.display * (1 - m.heavy) - 6 * m.light;
  const xBarL = xBase + 3 - 3 * m.heavy;
  return {
    strokes: [
      topHook,
      lower,
      lcFoot(m, xL, s, 0, { right: 0 }),
      ends(bar(xBarL, xL + s * 0.48, m.xh - barW * 0.52, barW * 0.92, { right: 0 }), 'free', ['buried', 0]),
    ],
    x1: xR,
  };
}

function ae(m: Metrics, x0: number): Body {
  const s = m.bowl * 0.94;
  const aSpan = lw3(m, 346, 364, 332);
  const xE0 = x0 + aSpan - 44 - 16 * m.heavy;
  const eBody = e(m, xE0);
  const xs = xE0 + 44 + 16 * m.heavy;
  const top = m.xh + m.o;
  const thinTop = 48 + 10 * m.heavy - 20 * m.heavy * m.display - 6 * m.light;
  const xEndL = x0 + 27 + 5 * m.heavy - 2 * m.heavy * m.display;
  const xEndR = xEndL + hoodW(m) * (1 - 0.12 * m.heavy);
  const yEnd = 362 + 6 * m.heavy - 6 * m.heavy * m.display;
  const cxTop = x0 + aSpan * (0.56 + 0.04 * m.heavy);

  const upperArch: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      { l: S(xE0 + s * 0.26, m.xh * 0.68, 96, m.ti), r: S(xE0 + s * 0.8, m.xh * 0.72, 100, m.t), round: 0, joint: 'buried', meets: 0 },
      { l: S(cxTop + 8 * m.heavy, top - thinTop, 180, 0.6, m.ti), r: S(cxTop, top, 180, 0.6, m.t) },
      { l: S(xEndR, yEnd, 270, 0.6), r: S(xEndL, yEnd, 270, 0.6), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  const bw = m.bowl * (0.94 - 0.04 * m.heavy);
  const yTop = 318 + 6 * m.heavy - 6 * m.heavy * m.display;
  const thinB = 46 + 8 * m.heavy - 14 * m.heavy * m.display;
  const thinBBot = 70 + 28 * m.heavy - 14 * m.heavy * m.display;
  const yMid = 125 + 8 * m.heavy - 8 * m.heavy * m.display;
  const cxo = x0 + (xs - x0) * 0.44;
  const cxi = x0 + bw + (xs - x0 - bw) * 0.42;
  const lowerBowl = footed(
    m,
    {
      role: 'bowl',
      fair: false,
      ribs: [
        { l: S(xs - 14, yTop - thinB, 198, 0.54), r: S(xs + 10, yTop, 198, 0.54), round: 0, joint: 'buried', meets: 0 },
        { l: S(x0 + bw, yMid + 24, 270, 0.58, m.ti), r: S(x0, yMid, 270, 0.6, m.t) },
        { l: S(cxi, -m.o + thinBBot, 0, m.ti), r: S(cxo, -m.o, 0, m.t) },
      ],
    },
    xE0 + s * 0.6,
    118,
    s * 0.5,
  );
  return { strokes: [...eBody.strokes, upperArch, lowerBowl], x1: eBody.x1 };
}

function oe(m: Metrics, x0: number): Body {
  const oSpan = lw3(m, 464, 496, 472);
  const eStart = x0 + oSpan - m.bowl * 0.64;
  const eBody = e(m, eStart);
  const sideL = m.bowl * 0.96;
  const thinO = m.thin * 0.96;
  const y0 = -m.o;
  const y1 = m.xh + m.o;
  const cy = (y0 + y1) / 2;
  const cx = x0 + oSpan * 0.5;
  const cxIn = (x0 + sideL + eStart) / 2;
  const lift = (y1 - y0) * 0.25;
  const oArch: Stroke = {
    role: 'bowl',
    fair: true,
    ribs: [
      { l: S(eStart + sideL * 0.36, y1 - lift - 14, 110, m.ti), r: S(eStart + sideL * 0.72, y1 - lift + 14, 116, m.t), round: 0, joint: 'buried', meets: 0 },
      { l: S(cxIn, y1 - thinO, 180, m.ti), r: S(cx, y1, 180, m.t) },
      { l: S(x0 + sideL, cy, 270, m.ti), r: S(x0, cy, 270, m.t) },
      { l: S(cxIn, y0 + thinO, 0, m.ti), r: S(cx, y0, 0, m.t) },
      { l: S(eStart + sideL * 0.36, y0 + lift + 14, 70, m.ti), r: S(eStart + sideL * 0.72, y0 + lift - 14, 64, m.t), round: 0, joint: 'buried', meets: 0 },
    ],
  };
  return { strokes: [...eBody.strokes, oArch], x1: eBody.x1 };
}

function oslash(m: Metrics, x0: number): Body {
  const base = o(m, x0);
  const w = base.x1 - x0;
  const sw = m.thin * 0.92;
  const slash = diagonal(x0 + w * 0.08, -m.o * 4.5, base.x1 - w * 0.08, m.xh + m.o * 4.5, sw);
  return { strokes: [...base.strokes, slash], x1: base.x1 };
}

// Punctuation ——————————————————————————————————————————————————————————————

function notdef(m: Metrics, x0: number): Body {
  const w = 26 + m.stem * 0.32;
  const x1 = x0 + 0.55 * m.cap;
  return {
    strokes: [
      ends(stem(x0, 0, m.cap, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(stem(x1 - w, 0, m.cap, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(bar(x0, x1, w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
      ends(bar(x0, x1, m.cap - w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
    ],
    x1,
  };
}

function period(m: Metrics, x0: number): Body {
  return { strokes: [roundDot(m, x0 + m.point / 2, -m.o, m.point)], x1: x0 + m.point };
}

function comma(m: Metrics, x0: number): Body {
  const yBot = -123 - 10 * m.heavy + 14 * m.heavy * m.display;
  const t = teardropMark(m, x0, yBot);
  return { strokes: t.strokes, x1: t.x1 };
}

function colon(m: Metrics, x0: number): Body {
  const cx = x0 + m.point / 2;
  const topY = bil(m, 456, 494, 498, 460, 444);
  return {
    strokes: [
      roundDot(m, cx, -m.o, m.point),
      roundDot(m, cx, topY - m.point, m.point),
    ],
    x1: x0 + m.point,
  };
}

function semicolon(m: Metrics, x0: number): Body {
  const cm = comma(m, x0);
  const topY = bil(m, 456, 494, 498, 460, 444);
  return {
    strokes: [...cm.strokes, roundDot(m, cm.x1 - m.point / 2, topY - m.point, m.point)],
    x1: cm.x1,
  };
}

function hyphen(m: Metrics, x0: number): Body {
  const len = 260;
  return { strokes: [bar(x0, x0 + len, 305, m.punctBar * 1.12)], x1: x0 + len };
}

function endash(m: Metrics, x0: number): Body {
  const len = 480;
  return { strokes: [bar(x0, x0 + len, 305, m.punctBar)], x1: x0 + len };
}

function emdash(m: Metrics, x0: number): Body {
  const len = 900;
  return { strokes: [bar(x0, x0 + len, 305, m.punctBar)], x1: x0 + len };
}

function periodcentered(m: Metrics, x0: number): Body {
  const d = m.point * 0.92;
  return { strokes: [roundDot(m, x0 + d / 2, m.xh * 0.5 - d / 2, d)], x1: x0 + d };
}

function bullet(m: Metrics, x0: number): Body {
  const d = m.point * 1.44 + 14 * m.heavy;
  return { strokes: [roundDot(m, x0 + d / 2, m.xh * 0.52 - d / 2, d)], x1: x0 + d };
}

function ellipsis(m: Metrics, x0: number): Body {
  const d = heavier(m, (k) => k.point, 0.96, -0.05);
  const step = d + m.sb * 1.9 + 24;
  return {
    strokes: [
      roundDot(m, x0 + d / 2, -m.o, d),
      roundDot(m, x0 + step + d / 2, -m.o, d),
      roundDot(m, x0 + 2 * step + d / 2, -m.o, d),
    ],
    x1: x0 + 2 * step + d,
  };
}

const raised = (draw: (m: Metrics, x0: number) => Body, dy: (m: Metrics) => number) => (m: Metrics, x0: number): Body => {
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy(m)).strokes, x1: b.x1 };
};

const dashCaseDy = (m: Metrics) => m.cap * 0.5 - 305;
const midCaseDy = (m: Metrics) => m.cap * 0.5 - m.xh * 0.5;
const guilCaseDy = (m: Metrics) => m.cap * 0.5 - m.xh * 0.48;

const quoteLift = (m: Metrics): number => 511 - 42 * m.heavy + 3 * m.heavy * m.display;
const quoteMid = (m: Metrics): number => {
  const probe = teardropMark(m, 0, quoteLift(m), { quote: true });
  return (probe.yMin + probe.yMax) / 2;
};

function quoteright(m: Metrics, x0: number): Body {
  const t = teardropMark(m, x0, quoteLift(m), { quote: true });
  return { strokes: t.strokes, x1: t.x1 };
}

function quotedblright(m: Metrics, x0: number): Body {
  const lift = quoteLift(m);
  const step = 197 + 48 * m.heavy - 34 * m.heavy * m.display - 14 * m.light;
  const first = teardropMark(m, x0, lift, { quote: true });
  const second = teardropMark(m, x0 + step, lift, { quote: true });
  const secondTail: Stroke = {
    ...second.strokes[1],
    ribs: second.strokes[1].ribs.map((rb, idx) => (idx === 0 ? { ...rb, meets: 2 } : rb)),
  };
  return { strokes: [first.strokes[0], first.strokes[1], second.strokes[0], secondTail], x1: second.x1 };
}

export function tick(m: Metrics, x: number): { stroke: Stroke; w: number; mid: number } {
  const w = heavier(m, (k) => k.stem, 0.96, -0.08);
  const foot = Math.max(24, w * 0.44);
  const stroke: Stroke = {
    role: 'stem',
    ribs: [
      rib(x + w / 2, m.asc, 270, w, { line: true, joint: 'free', terminal: 'stem' }),
      rib(x + w / 2, m.asc - (m.asc - m.xh) * 1.15, 270, foot, { joint: 'free', terminal: 'stem' }),
    ],
  };
  return { stroke, w, mid: (w + foot) / 2 };
}

function quotesingle(m: Metrics, x0: number): Body {
  // `'`: round-topped tapered vertical pin matching `quotedbl` (`400T [55..163]×[472..762]`, `600T [43..197]×[452..768]`, `600H [21..153]×[465..767]`).
  const d = bil(m, 108, 154, 132, 96, 86) * dWidth(m);
  const wBot = bil(m, 22, 33, 13, 12, 18) * dWidth(m);
  const yTop = bil(m, 762, 768, 767, 763, 760);
  const yBot = bil(m, 472, 452, 465, 476, 480);
  const yShoulder = yTop - d * 0.56;
  const cx = x0 + d / 2;
  const pin: Stroke = {
    role: 'stem',
    fair: false,
    ribs: [
      rib(cx, yBot, 90, wBot, { line: true, round: 0, joint: 'free', terminal: 'stem' }),
      rib(cx, yShoulder, 90, d, { line: true }),
      rib(cx, yTop, 90, d, { round: 1, joint: 'free', terminal: 'curve' }),
    ],
  };
  return { strokes: [pin], x1: x0 + d };
}

function exclam(m: Metrics, x0: number): Body {
  // `!`: crisp tapered flare (`131/191/195u` at `y=702` -> `45/79/48u` at `203/233/226`) + round dot (`146/194/180u`).
  const w = bil(m, 146, 192, 195, 142, 120) * dWidth(m);
  const dotD = bil(m, 146, 194, 180, 136, 120);
  const wTop = bil(m, 131, 191, 195, 134, 102) * dWidth(m);
  const wBot = bil(m, 45, 79, 48, 36, 36) + 8 * m.cLow - 4 * m.cHigh;
  const yBot = bil(m, 203, 233, 226, 200, 196);
  const cx = x0 + w / 2;
  return {
    strokes: [
      {
        role: 'stem',
        ribs: [
          rib(cx, m.cap, 270, wTop, { line: true, round: 0, joint: 'free', terminal: 'stem' }),
          rib(cx, yBot, 270, wBot, { round: 0, joint: 'free', terminal: 'stem' }),
        ],
      },
      roundDot(m, cx, -m.o, dotD),
    ],
    x1: x0 + w,
  };
}

function guilsinglleft(m: Metrics, x0: number): Body {
  const h = m.xh * 0.36;
  const w = h * 0.88;
  const yc = m.xh * 0.48;
  const sw = m.thin * 0.92 + 8 * m.heavy;
  const tip = across(sw, w, h);
  const xt = x0 + tip * 0.4;
  const aUp = (Math.atan2(h, w) * 180) / Math.PI;
  const aDn = -aUp;
  const up: Stroke = {
    role: 'diagonal',
    ribs: [
      { ...cut(xt, yc, aUp, sw, 0, { round: 0, joint: 'mitre', meets: 1 }), line: true },
      cut(x0 + w, yc + h, aUp, sw, aUp + 90, { joint: 'free', terminal: 'diagonal' }),
    ],
  };
  const dn: Stroke = {
    role: 'diagonal',
    ribs: [
      { ...cut(xt, yc, aDn, sw, 0, { round: 0, joint: 'mitre', meets: 0 }), line: true },
      cut(x0 + w, yc - h, aDn, sw, aDn + 90, { joint: 'free', terminal: 'diagonal' }),
    ],
  };
  return { strokes: [up, dn], x1: x0 + w + sw * 0.3 };
}

function guillemotleft(m: Metrics, x0: number): Body {
  const first = guilsinglleft(m, x0);
  const step = (first.x1 - x0) * 0.84;
  const second = guilsinglleft(m, x0 + step);
  const secondShifted = second.strokes.map((st) => ({
    ...st,
    ribs: st.ribs.map((rb) => (rb.meets !== undefined ? { ...rb, meets: rb.meets + 2 } : rb)),
  }));
  return { strokes: [...first.strokes, ...secondShifted], x1: second.x1 };
}

// Glyph registries —————————————————————————————————————————————————————————

const BODIES: Record<string, (m: Metrics, x0: number) => Body> = {
  a,
  b,
  c,
  d,
  e,
  f,
  g,
  h,
  i,
  j,
  k,
  l,
  m: mm,
  n,
  o,
  p,
  q,
  r,
  s: sLetter,
  t,
  u,
  v,
  w,
  x,
  y,
  z,
};

export const LETTERS: Glyph<Metrics>[] = [
  { name: '.notdef', draw: notdef },
  { name: 'space', unicode: 0x0020, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  { name: 'nbspace', unicode: 0x00a0, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  ...[...'abcdefghijklmnopqrstuvwxyz'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: BODIES[ch] })),
  { name: 'dotlessi', unicode: 0x0131, draw: dotlessi },
  { name: 'germandbls', unicode: 0x00df, draw: germandbls },
  { name: 'ae', unicode: 0x00e6, draw: ae },
  { name: 'oe', unicode: 0x0153, draw: oe },
  { name: 'oslash', unicode: 0x00f8, draw: oslash },
  // Unencoded alternates & ligatures
  { name: 'a.ss02', draw: aSingle },
  { name: 'g.ss01', draw: gSingle },
  { name: 'f_f', draw: ffLig },
  { name: 'f_i', draw: fiLig },
  { name: 'f_l', draw: flLig },
  { name: 'f_f_i', draw: ffiLig },
  { name: 'f_f_l', draw: fflLig },
];

export const PUNCTUATION: Glyph<Metrics>[] = [
  { name: 'exclam', unicode: 0x0021, draw: exclam },
  { name: 'exclamdown', unicode: 0x00a1, draw: { from: 'exclam', move: 'turn', cy: (m) => m.xh * 0.464 } },
  { name: 'quotesingle', unicode: 0x0027, draw: quotesingle },
  { name: 'comma', unicode: 0x002c, draw: comma },
  { name: 'hyphen', unicode: 0x002d, draw: hyphen },
  { name: 'period', unicode: 0x002e, draw: period },
  { name: 'colon', unicode: 0x003a, draw: colon },
  { name: 'semicolon', unicode: 0x003b, draw: semicolon },
  { name: 'periodcentered', unicode: 0x00b7, draw: periodcentered },
  { name: 'bullet', unicode: 0x2022, draw: bullet },
  { name: 'endash', unicode: 0x2013, draw: endash },
  { name: 'emdash', unicode: 0x2014, draw: emdash },
  { name: 'quoteright', unicode: 0x2019, draw: quoteright },
  { name: 'quoteleft', unicode: 0x2018, draw: { from: 'quoteright', move: 'turn', cy: quoteMid } },
  { name: 'quotedblright', unicode: 0x201d, draw: quotedblright },
  { name: 'quotedblleft', unicode: 0x201c, draw: { from: 'quotedblright', move: 'turn', cy: quoteMid } },
  { name: 'ellipsis', unicode: 0x2026, draw: ellipsis },
  { name: 'guilsinglleft', unicode: 0x2039, draw: guilsinglleft },
  { name: 'guilsinglright', unicode: 0x203a, draw: { from: 'guilsinglleft', move: 'flip' } },
  { name: 'guillemotleft', unicode: 0x00ab, draw: guillemotleft },
  { name: 'guillemotright', unicode: 0x00bb, draw: { from: 'guillemotleft', move: 'flip' } },
  // Case-sensitive punctuation alternates (`case`)
  { name: 'hyphen.case', draw: raised(hyphen, dashCaseDy) },
  { name: 'endash.case', draw: raised(endash, dashCaseDy) },
  { name: 'emdash.case', draw: raised(emdash, dashCaseDy) },
  { name: 'periodcentered.case', draw: raised(periodcentered, midCaseDy) },
  { name: 'guilsinglleft.case', draw: raised(guilsinglleft, guilCaseDy) },
  { name: 'guilsinglright.case', draw: { from: 'guilsinglleft.case', move: 'flip' } },
  { name: 'guillemotleft.case', draw: raised(guillemotleft, guilCaseDy) },
  { name: 'guillemotright.case', draw: { from: 'guillemotleft.case', move: 'flip' } },
];
