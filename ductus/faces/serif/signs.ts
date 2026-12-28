/**
 * AppAutomaton Serif's editorial signs, currency glyphs, math operators, arrows, brackets,
 * classical ampersand, sculpted question mark, calligraphic commercial at, and braided section,
 * each fixed at 400T / 600T / 600H (notes.md) and drawn between them.
 */

import { through, type Stroke } from '../../src/glyph/stroke.ts';
import { across, diagonal } from '../../src/kit/anatomy.ts';
import { S, bar, cut, ends, flop, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import {
  beakedRound,
  capHStemW,
  crossing,
  editorialLoop,
  footSerif,
  headSerif,
  openRound,
  pointThin,
  roundDot,
  thickDiagW,
  thinDiagW,
} from './parts.ts';
import { type Metrics } from './space.ts';

const deg = (dy: number, dx: number) => (Math.atan2(dy, dx) * 180) / Math.PI;

/** Direction from one point to another, degrees. */
const heading = (x0: number, y0: number, x1: number, y1: number): number => (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;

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

/** Width-scaled bilinear helper for horizontal sign envelopes. */
const sw3 = (m: Metrics, v400T: number, v600T: number, v600H: number): number =>
  bil(m, v400T, v600T, v600H, v400T + (v600H - v600T), v400T - (v600T - v400T) * 0.25) * dWidth(m);

const axis = (m: Metrics) => bil(m, 371, 365.5, 370, 372, 372);
const mBar = (m: Metrics) => bil(m, 62, 87, 64, 52, 50);
const mStem = (m: Metrics) => bil(m, 61, 87, 63, 52, 50);
const reach = () => ({ top: 770, bot: -141 });

// Math operators (fixed at 400T / 600T / 600H) ———————

function plus(m: Metrics, x0: number): Body {
  const w = bil(m, 438, 455, 441, 434, 434) * dWidth(m);
  const h = w / 2;
  const cx = x0 + h;
  const y = axis(m);
  return { strokes: [bar(cx - h, cx + h, y, mBar(m)), stem(cx - mStem(m) / 2, y - h, y + h, mStem(m))], x1: cx + h };
}

function minus(m: Metrics, x0: number): Body {
  const w = bil(m, 438, 455, 441, 434, 434) * dWidth(m);
  return { strokes: [bar(x0, x0 + w, axis(m), mBar(m))], x1: x0 + w };
}

function equal(m: Metrics, x0: number): Body {
  const w = bil(m, 438, 456, 442, 435, 435) * dWidth(m);
  const h = w / 2;
  const cx = x0 + h;
  const t = bil(m, 61.5, 82.5, 62.5, 52, 50);
  const gap = bil(m, 69, 82, 71.5, 66, 65);
  return { strokes: [bar(cx - h, cx + h, axis(m) + gap, t), bar(cx - h, cx + h, axis(m) - gap, t)], x1: cx + h };
}

function multiply(m: Metrics, x0: number): Body {
  const w = bil(m, 362, 388, 365, 355, 354) * dWidth(m);
  const r = w / 2;
  const cx = x0 + r;
  const y = bil(m, 367.5, 363, 366, 368, 368);
  const sw = bil(m, 60, 84, 62, 50, 48);
  const free = { joint: 'free' as const, terminal: 'diagonal' as const };
  const crossDiag = (dx: number, dy: number): Stroke => {
    const a = deg(dy, dx);
    const st: Stroke = { role: 'diagonal', ribs: [rib(cx - dx, y - dy, a, sw, { line: true, ...free }), rib(cx + dx, y + dy, a, sw, free)] };
    return crossing(st, y, sw, pointThin(m, 0.1));
  };
  return { strokes: [crossDiag(r, r), crossDiag(r, -r)], x1: cx + r };
}

function divide(m: Metrics, x0: number): Body {
  const w = bil(m, 438, 455, 441, 434, 434) * dWidth(m);
  const h = w / 2;
  const cx = x0 + h;
  const y = axis(m);
  const d = bil(m, 114, 152, 120, 102, 96);
  const off = bil(m, 168, 174, 166, 164, 164);
  return {
    strokes: [
      bar(cx - h, cx + h, y, mBar(m)),
      roundDot(m, cx, y + off - d / 2, d),
      roundDot(m, cx, y - off - d / 2, d),
    ],
    x1: cx + h,
  };
}

function plusminus(m: Metrics, x0: number): Body {
  const w = bil(m, 438, 446, 440, 436, 436) * dWidth(m);
  const h = w / 2;
  const cx = x0 + h;
  const yPlus = bil(m, 412, 412, 414, 414, 412);
  const yMin = bil(m, 175, 164, 171, 178, 178);
  const armH = bil(m, 190, 205, 192, 186, 186);
  return {
    strokes: [
      bar(cx - h, cx + h, yPlus, mBar(m)),
      stem(cx - mStem(m) / 2, yPlus - armH, yPlus + armH, mStem(m)),
      bar(cx - h, cx + h, yMin, mBar(m)),
    ],
    x1: cx + h,
  };
}

function less(m: Metrics, x0: number): Body {
  // `<`: vertical right cuts (`x = x0 + w`), crisp left tip `(x0, y ± tipHalf)`.
  const w = bil(m, 310, 332, 315, 305, 305) * dWidth(m);
  const x1 = x0 + w;
  const y = bil(m, 369, 363, 366.5, 369, 370);
  const halfH = bil(m, 194, 210, 197, 190, 190);
  const endH = bil(m, 76, 101, 76, 66, 64);
  const tipH = 5;
  const xIn = x0 + bil(m, 111, 146, 110, 96, 94) * dWidth(m);
  const aUp = deg(halfH - tipH, w);
  const aDn = -aUp;
  const up: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, y + tipH, aUp), r: S(xIn, y, aUp), line: true, round: 0, joint: 'mitre', meets: 1 },
      { l: S(x1, y + halfH, aUp), r: S(x1, y + halfH - endH, aUp), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const dn: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xIn, y, aDn), r: S(x0, y - tipH, aDn), line: true, round: 0, joint: 'mitre', meets: 0 },
      { l: S(x1, y - halfH + endH, aDn), r: S(x1, y - halfH, aDn), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [up, dn], x1 };
}

function asciitilde(m: Metrics, x0: number): Body {
  // `~`: thick-crested broad-nib tilde wave tapering cleanly to upturned/downturned tips.
  const w = bil(m, 411, 468, 422, 396, 396) * dWidth(m);
  const x1 = x0 + w;
  const yBot = bil(m, 275, 250, 224, 254, 282);
  const yTop = bil(m, 410, 440, 394, 384, 404);
  const cy = (yBot + yTop) / 2;
  const wPeak = bil(m, 78, 130, 100, 70, 62);
  const wMid = bil(m, 74, 122, 92, 64, 58);
  const tipDx = bil(m, 40, 58, 34, 28, 34) * dWidth(m);
  const xPkLOut = x0 + bil(m, 132, 166, 139, 124, 128) * dWidth(m);
  const xPkLIn = x0 + bil(m, 110, 144, 118, 104, 108) * dWidth(m);
  const xTrROut = x1 - (xPkLOut - x0);
  const xTrRIn = x1 - (xPkLIn - x0);
  const cx = x0 + w / 2;

  const wave: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      {
        l: S(x0, yBot + bil(m, 12, 19, 19, 14, 10), 66, 0.6),
        r: S(x0 + tipDx, yBot + bil(m, 6, 2, 6, 6, 6), 60, 0.58),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
      { l: S(xPkLOut, yTop, 0, 0.6), r: S(xPkLIn, yTop - wPeak, 0, 0.6) },
      rib(cx, cy, -22, wMid, { t: 0.56 }),
      { l: S(xTrRIn, yBot + wPeak, 0, 0.6), r: S(xTrROut, yBot, 0, 0.6) },
      {
        l: S(x1 - tipDx, yTop - bil(m, 6, 2, 6, 6, 6), 60, 0.58),
        r: S(x1, yTop - bil(m, 12, 19, 19, 14, 10), 66, 0.6),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };
  return { strokes: [wave], x1 };
}

// Arrows (← ↑ → ↓) —————————————————————————————————————————————————————————

function arrowleft(m: Metrics, x0: number): Body {
  const y = axis(m);
  const W = capHStemW(m) * 1.18;
  const t = mBar(m) * 0.94;
  const w = mBar(m) * 0.96;
  const d = m.cap * 0.28;
  const tip = across(w, d, d);
  const xt = x0 + tip / 2;
  const arm = (xA: number, yA: number, xB: number, yB: number, meets: number): Stroke => {
    const a = deg(yB - yA, xB - xA);
    return {
      role: 'diagonal',
      ribs: [
        { ...cut(xA, yA, a, w, 0, { round: 0, joint: 'mitre', meets }), line: true },
        cut(xB, yB, a, w, a + 90, { joint: 'free', terminal: 'diagonal' }),
      ],
    };
  };
  return {
    strokes: [
      arm(xt, y, xt + d, y + d, 1),
      arm(xt, y, xt + d, y - d, 0),
      ends(bar(xt + w * 0.38, x0 + W, y, t), ['buried', 0]),
    ],
    x1: x0 + W,
  };
}

function arrowup(m: Metrics, x0: number): Body {
  const d = m.cap * 0.26;
  const cx = x0 + d;
  const t = mBar(m) * 0.94;
  const w = mBar(m) * 0.96;
  const yTop = m.cap + m.capO;
  const yBot = -m.capO;
  const v = (w * Math.hypot(d, d)) / d;
  const yA = yTop - v / 2;
  const leg = (sign: 1 | -1, other: number): Stroke => {
    const a = deg(-d, sign * d);
    return {
      role: 'diagonal',
      ribs: [
        { ...cut(cx, yA, a, w, 90, { round: 0, joint: 'mitre', meets: other }), line: true },
        cut(cx + sign * d, yA - d, a, w, a + 90, { joint: 'free', terminal: 'diagonal' }),
      ],
    };
  };
  return {
    strokes: [
      leg(-1, 1),
      leg(1, 0),
      ends(stem(cx - t / 2, yBot, yA - w * 0.25, t), 'free', ['buried', 0]),
    ],
    x1: cx + d,
  };
}

// Marks, quotes, brackets & slashes ———————

function asciicircum(m: Metrics, x0: number): Body {
  // `^`: raised caret `[480..770]` with crisp flat apex and horizontal feet.
  const w = bil(m, 382, 404, 399, 382, 378) * dWidth(m);
  const x1 = x0 + w;
  const cx = x0 + w / 2;
  const yTop = 770;
  const yFoot = 480;
  const apexHalf = bil(m, 36, 55, 34.5, 29, 30) * dWidth(m);
  const footW = bil(m, 67, 107, 65, 54, 54) * dWidth(m);
  const yCrotch = bil(m, 715, 677, 721, 726, 724);
  const aL = deg(yFoot - yTop, x0 - (cx - apexHalf));
  const aR = deg(yFoot - yTop, x1 - (cx + apexHalf));
  const leftLeg: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(cx, yCrotch, aL), r: S(cx - apexHalf, yTop, aL), line: true, round: 0, joint: 'mitre', meets: 1 },
      { l: S(x0 + footW, yFoot, aL), r: S(x0, yFoot, aL), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const rightLeg: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(cx + apexHalf, yTop, aR), r: S(cx, yCrotch, aR), line: true, round: 0, joint: 'mitre', meets: 0 },
      { l: S(x1, yFoot, aR), r: S(x1 - footW, yFoot, aR), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [leftLeg, rightLeg], x1 };
}

function grave(m: Metrics, x0: number): Body {
  // `` ` ``: broad calligraphic wedge (`400T: top 116u -> bot 39u`, `adv=500`).
  const w = bil(m, 190, 238, 211, 178, 174) * dWidth(m);
  const yTop = bil(m, 761, 765, 764, 761, 760);
  const yBot = bil(m, 592, 603, 599, 592, 590);
  const topW = bil(m, 116, 170, 159, 108, 92) * dWidth(m);
  const botW = bil(m, 39, 84, 43, 30, 30) * dWidth(m);
  const aL = deg(yBot - yTop, w - botW);
  const aR = deg(yBot - yTop, w - topW);
  const st: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0 + topW, yTop, aR), r: S(x0, yTop, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(x0 + w, yBot, aR), r: S(x0 + w - botW, yBot, aL), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [st], x1: x0 + w };
}

function quotedbl(m: Metrics, x0: number): Body {
  // `"`: paired round-topped tapered vertical pins (`y = [472..762]` / `[452..768]` / `[465..767]`).
  const w = bil(m, 280, 366, 295, 250, 250) * dWidth(m);
  const d = bil(m, 108, 154, 132, 96, 86) * dWidth(m);
  const wBot = bil(m, 22, 33, 13, 12, 18) * dWidth(m);
  const yTop = bil(m, 762, 768, 767, 763, 760);
  const yBot = bil(m, 472, 452, 465, 476, 480);
  const yShoulder = yTop - d * 0.56;
  const pin = (cx: number): Stroke => ({
    role: 'stem',
    fair: false,
    ribs: [
      rib(cx, yBot, 90, wBot, { line: true, round: 0, joint: 'free', terminal: 'stem' }),
      rib(cx, yShoulder, 90, d, { line: true }),
      rib(cx, yTop, 90, d, { round: 1, joint: 'free', terminal: 'curve' }),
    ],
  });
  return { strokes: [pin(x0 + d / 2), pin(x0 + w - d / 2)], x1: x0 + w };
}

function asterisk(m: Metrics, x0: number): Body {
  // `*`: 6-pointed star (`90°, 30°, -30°, -90°, -150°, 150°`), crisp in Text and petal-rounded in Headline.
  const L = bil(m, 189, 205, 203, 187, 184);
  const wOut = bil(m, 56, 102, 86, 50, 44);
  const wIn = bil(m, 30, 44, 28, 24, 24);
  const tipRound = 0.48 * m.display;
  const halfW = bil(m, 178, 203.5, 182, 172, 172) * dWidth(m);
  const cx = x0 + halfW;
  const cy = bil(m, 581, 565, 568, 582, 584);
  const arms = [90, 30, -30, -90, -150, 150].map((a, i) => {
    const r = (a * Math.PI) / 180;
    const armLen = a === 90 || a === -90 ? L : L - 4 * m.display;
    const tx = cx + armLen * Math.cos(r);
    const ty = cy + armLen * Math.sin(r);
    const st: Stroke = {
      role: 'diagonal',
      ribs: [
        rib(cx, cy, a, wIn, { line: true, round: 0, joint: 'buried', meets: i === 0 ? 1 : 0 }),
        cut(tx, ty, a, wOut, a + 90, { round: tipRound, joint: 'free', terminal: 'diagonal' }),
      ],
    };
    return st;
  });
  return { strokes: arms, x1: cx + halfW };
}

function underscore(m: Metrics, x0: number): Body {
  const w = bil(m, 400, 400, 368, 368, 400) * dWidth(m);
  const t = bil(m, 54, 93, 66, 44, 42);
  const yTop = -66;
  return { strokes: [bar(x0, x0 + w, yTop - t / 2, t)], x1: x0 + w };
}

function barGlyph(m: Metrics, x0: number): Body {
  const { top, bot } = reach();
  const s = bil(m, 57, 93, 64, 46, 44);
  return { strokes: [stem(x0, bot, top, s)], x1: x0 + s };
}

function slash(m: Metrics, xl: number): Body {
  // `/`: `[-141..770]` (400T/600H), `[-125..770]` (600T), strictly monotonic weight across `300..700`.
  const top = 770;
  const bot = bil(m, -141, -125, -141, -141, -141);
  const w = bil(m, 339, 371, 351, 330, 326) * dWidth(m);
  const hw = bil(m, 62, 98, 68, 50, 46);
  const dx = w - hw;
  const a = deg(top - bot, dx);
  const st: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xl, bot, a), r: S(xl + hw, bot, a), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xl + dx, top, a), r: S(xl + w, top, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [st], x1: xl + w };
}

function bracketleft(m: Metrics, x0: number): Body {
  // `[`: straight vertical stem `[-141..770]` with concave-bracketed serif arms top & bottom.
  const { top, bot } = reach();
  const w = bil(m, 182, 226, 209, 174, 168) * dWidth(m);
  const s = bil(m, 69, 113, 103, 64, 52);
  const t = bil(m, 32, 48, 36, 26, 26);
  const br = 60;
  return {
    strokes: [
      stem(x0, bot, top, s),
      headSerif(x0, x0 + s, top, { height: t, bracket: br, left: 0, right: w - s, meets: 0 }),
      footSerif(x0, x0 + s, bot, { height: t, bracket: br, left: 0, right: w - s, meets: 0 }),
    ],
    x1: x0 + w,
  };
}

function parenleft(m: Metrics, x0: number): Body {
  // `(`: `y = [-141..770]`, horizontal end cuts `50/87/51u`, mid belly `83/135/123u`.
  const { top, bot } = reach();
  const w = sw3(m, 248, 296, 278);
  const x1 = x0 + w;
  const s = bil(m, 83, 135, 123, 76, 62);
  const e = bil(m, 50, 87, 51, 36, 38) + 8 * m.cLow - 4 * m.cHigh;
  const mid = (top + bot) / 2;
  const to = 0.56;
  const ti = 0.575;
  return {
    strokes: [
      {
        role: 'curve',
        fair: false,
        ribs: [
          {
            l: S(x1, top, 227, ti),
            r: S(x1 - e, top, 220, to),
            round: 0,
            joint: 'free',
            terminal: 'curve',
          },
          { l: S(x0 + s, mid, 270, ti), r: S(x0, mid, 270, to) },
          {
            l: S(x1, bot, 313, ti),
            r: S(x1 - e, bot, 320, to),
            round: 0,
            joint: 'free',
            terminal: 'curve',
          },
        ],
      },
    ],
    x1,
  };
}

function braceleft(m: Metrics, x0: number): Body {
  // `{`: `y = [-141..770]`, `beak = 83u`, crisp vertical shafts `s = 72/118/107u`, thin horizontal arms.
  const { top, bot } = reach();
  const mid = (top + bot) / 2;
  const w = bil(m, 246, 296, 278, 238, 232) * dWidth(m);
  const xR = x0 + w;
  const beak = 83 * dWidth(m);
  const s = bil(m, 72, 118, 107, 66, 54);
  const t = bil(m, 27, 38, 27, 22, 22);
  const h = bil(m, 16, 32, 16, 14, 14);
  const yTopShaft = 642;
  const yMidShaft = bil(m, 425, 429, 427, 425, 425);
  const xS = x0 + beak + s / 2;
  const upper: Stroke = {
    role: 'curve',
    fair: false,
    ribs: [
      { l: S(xR, top - t, 180, 0.58), r: S(xR, top, 180, 0.58), round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xS + s / 2, yTopShaft, 270, 0.56, 0.58), r: S(xS - s / 2, yTopShaft, 270, 0.56, 0.58), line: true },
      { l: S(xS + s / 2, yMidShaft, 270, 0.58), r: S(xS - s / 2, yMidShaft, 270, 0.58) },
      {
        l: S(x0 + bil(m, 64, 110, 77, 56, 56), mid, 180, 0.58),
        r: S(x0, mid + h / 2, 180, 0.56),
        round: 0,
        joint: 'mitre',
        meets: 1,
      },
    ],
  };
  const lower = ends(flop({ strokes: [upper], advance: 0 }, mid).strokes[0], undefined, ['mitre', 0]);
  return { strokes: [upper, lower], x1: xR };
}

// Editorial & currency symbols —————————————————————————————————————————————

function numbersign(m: Metrics, x0: number): Body {
  // `#`: `y = [-10..713]`, twin slanted verticals (`dx = 224u`) + offset horizontal bars.
  const w = bil(m, 524, 496, 486, 514, 516) * dWidth(m);
  const x1 = x0 + w;
  const yBot = -10;
  const yTop = 713;
  const dx = 224 * dWidth(m);
  const sw = bil(m, 54, 72, 49, 44, 44);
  const tb = bil(m, 53, 67.5, 42.5, 40, 42);
  const xLBot = x0 + bil(m, 57.5, 42, 37, 52, 58) * dWidth(m);
  const pitch = bil(m, 184, 189, 187.5, 183, 184) * dWidth(m);
  const xBarLoEnd = x0 + bil(m, 453, 461, 442, 444, 448) * dWidth(m);
  const xBarHiStart = x0 + bil(m, 71, 35, 44, 70, 72) * dWidth(m);
  const yLo = bil(m, 236.5, 243, 254, 248, 236);
  const yHi = bil(m, 466.5, 459.5, 462, 466, 467);
  const v = (xb: number) => diagonal(xb, yBot + 8, xb + dx, yTop - 8, sw, { start: 'square', end: 'square' });
  return {
    strokes: [
      v(xLBot),
      v(xLBot + pitch),
      bar(xBarHiStart, x1, yHi, tb),
      bar(x0, xBarLoEnd, yLo, tb),
    ],
    x1,
  };
}

/** `$`: sculpted direct-rib S-spine matching loop heights & beaks + slanted currency slash. */
function dollar(m: Metrics, x0: number): Body {
  const w = sw3(m, 457, 515, 501);
  const x1 = x0 + w;
  const top = m.cap + m.capO;
  const bot = -m.capO;
  const apDrop = 12 * m.apLow - 18 * m.apHigh;
  const thTop = bil(m, 53, 61, 44, 39, 40) + 10 * m.cLow - 4 * m.cHigh;
  const thBot = bil(m, 53, 62, 44, 39, 40) + 10 * m.cLow - 4 * m.cHigh;
  const sUpL = bil(m, 92, 140, 136, 86, 66);
  const sLoR = bil(m, 92, 144, 140, 88, 66);
  const spineW = bil(m, 120, 186, 178, 112, 82);
  const wTopTip = bil(m, 34, 74, 42, 28, 28) + 8 * m.cLow - 4 * m.cHigh;
  const wBotTip = bil(m, 35, 84, 48, 28, 28) + 8 * m.cLow - 4 * m.cHigh;

  const xTopBeak = x1 - bil(m, 26, 35, 38, 29, 26) * dWidth(m);
  const yTopCorner = bil(m, 656, 654, 655, 656, 656);
  const yTopTip = bil(m, 500, 499, 502, 502, 504) - apDrop;
  const xCrownTop = x0 + bil(m, 224, 257, 248, 220, 222) * dWidth(m);
  const xUpL = x0 + bil(m, 5, 6, 4, 5, 6) * dWidth(m);
  const yUpLOut = bil(m, 520, 490, 496, 522, 524);
  const yUpLIn = bil(m, 552, 560, 567, 560, 550);
  const xMid = x0 + bil(m, 230, 262, 254, 226, 228) * dWidth(m);
  const yMid = bil(m, 358, 356, 356, 358, 360);
  const yLoROut = bil(m, 194, 212, 208, 192, 190);
  const yLoRIn = bil(m, 162, 152, 150, 158, 166);
  const xCrownBot = x0 + bil(m, 210, 244, 238, 208, 210) * dWidth(m);
  const xBotCorner = x0 + bil(m, 6, 8, 7, 6, 6) * dWidth(m);
  const yBotCorner = bil(m, 51, 56, 56, 52, 51);
  const yBotTip = bil(m, 219, 223, 229, 222, 216) + apDrop;
  const aBotEar = deg(yBotTip - yBotCorner, x0 - xBotCorner);
  const xTopBeakIn = xTopBeak - wTopTip - bil(m, 44, 34, 42, 46, 44) * dWidth(m);
  const yTopBeakIn = yTopCorner - bil(m, 32, 34, 34, 32, 32);
  const xBotBeakIn = x0 + bil(m, 114, 134, 114, 108, 108) * dWidth(m);
  const yBotBeakIn = bil(m, 92, 98, 92, 90, 90);

  const sStroke: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(xTopBeak - wTopTip, yTopTip, 90, 0.56), r: S(xTopBeak, yTopTip, 90, 0.35), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(xTopBeakIn, yTopBeakIn, 140, 0.58), r: S(xTopBeak, yTopCorner, 154, 0.62, 0.06) },
      { l: S(xCrownTop, top - thTop, 180, 0.58), r: S(xCrownTop, top, 180, 0.62) },
      { l: S(xUpL + sUpL, yUpLIn, 270, 0.56, 0.6), r: S(xUpL, yUpLOut, 270, 0.6, 0.62) },
      rib(xMid, yMid, -22, spineW, { t: 0.54 }),
      { l: S(x1, yLoROut, 270, 0.62, 0.6), r: S(x1 - sLoR, yLoRIn, 270, 0.6, 0.56) },
      { l: S(xCrownBot, bot, 180, 0.62), r: S(xCrownBot, bot + thBot, 180, 0.58) },
      { l: S(xBotCorner, yBotCorner, 154, 0.06, 0.62), r: S(xBotBeakIn, yBotBeakIn, 140, 0.58) },
      { l: S(x0, yBotTip, aBotEar, 0.35), r: S(x0 + wBotTip, yBotTip, aBotEar, 0.56), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  // Slanted currency slash (`400T: hw=45, xBot=x0+148.5 -> xTop=x0+304.5`).
  const hw = bil(m, 45, 53, 39, 35, 36);
  const yBot = -113;
  const yTop = bil(m, 814, 814, 811, 811, 814);
  const xBotL = x0 + bil(m, 126, 144, 146, 130, 124) * dWidth(m);
  const xTopL = x0 + bil(m, 282, 309, 309, 284, 280) * dWidth(m);
  const aSlash = deg(yTop - yBot, xTopL - xBotL);
  const slashStroke: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBotL, yBot, aSlash), r: S(xBotL + hw, yBot, aSlash), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTopL, yTop, aSlash), r: S(xTopL + hw, yTop, aSlash), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [sStroke, slashStroke], x1 };
}

function percent(m: Metrics, x0: number): Body {
  // `%`: exact ring boxes (`349×364` / `371×374` / `340×343`) + full-height horizontal-cut slash.
  const W = sw3(m, 785, 845, 713);
  const rw = bil(m, 349, 371, 340, 322, 340) * dWidth(m);
  const rh = bil(m, 364, 374, 343, 336, 358);
  const side = bil(m, 81, 119, 102, 72, 60);
  const rThin = bil(m, 41, 47, 36, 36, 36) + 8 * m.cLow - 3 * m.cHigh;
  const tq = m.t + 0.025;
  const ring = (bx: number, by: number): Stroke => {
    const box: Box = { x0: bx, x1: bx + rw, y0: by, y1: by + rh };
    return editorialLoop(m, box, side, rThin, { innerStress: 0, outQ: [tq, tq, tq, tq], inQ: [m.ti, m.ti, m.ti, m.ti] });
  };
  const ySlashBot = bil(m, -19, -19, -10, -10, -19);
  const ySlashTop = bil(m, 722, 722, 712, 712, 722);
  const hwSlash = bil(m, 59, 73, 50, 42, 46);
  const xBotL = x0 + bil(m, 138, 161, 112, 98, 134) * dWidth(m);
  const xTopL = x0 + bil(m, 588, 610, 551, 536, 582) * dWidth(m);
  const aSlash = deg(ySlashTop - ySlashBot, xTopL - xBotL);
  const slashStroke: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBotL, ySlashBot, aSlash), r: S(xBotL + hwSlash, ySlashBot, aSlash), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTopL, ySlashTop, aSlash), r: S(xTopL + hwSlash, ySlashTop, aSlash), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return {
    strokes: [
      ring(x0, m.cap + m.capO - rh),
      ring(x0 + W - rw, -m.capO),
      slashStroke,
    ],
    x1: x0 + W,
  };
}

/** `?`: a hood cut level like `f`'s, thinning through its turn into a plain upright stem over a round dot. */
function question(m: Metrics, x0: number): Body {
  const k = dWidth(m);
  const W = sw3(m, 384, 427, 425);
  const x1 = x0 + W;
  const sd = bil(m, 93, 146, 133, 88, 68);
  const th = bil(m, 47, 64, 36, 36, 38) + 12 * m.cLow - 5 * m.cHigh;
  const dotD = bil(m, 146, 196, 181, 138, 118);
  const xc = x0 + bil(m, 188, 225, 210, 186, 186) * k;
  const yStem = bil(m, 193, 230, 221, 194, 184);
  const stemW = bil(m, 54, 92, 60, 46, 40);
  const turnL = yStem + 72;
  const turnR = yStem + 30;
  // Each side's own midpoint on the slant, so its turns into the stem and the bowl get equal room.
  const neck = {
    l: S(x0 + bil(m, 226, 230, 236, 229, 241) * k, bil(m, 398, 412, 383, 391, 380), 46, 0.58),
    r: S(x0 + bil(m, 300, 349, 333, 296, 295) * k, bil(m, 367, 374, 357, 366, 358), 46, 0.58),
  };
  const top = m.cap + m.capO;
  const xCrown = x0 + bil(m, 187, 212, 211, 188, 186) * k;
  const endW = bil(m, 86, 130, 116, 82, 66) * k;
  const yEnd = bil(m, 556, 540, 548, 560, 562) + 12 * m.apHigh - 8 * m.apLow;

  const hook: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xc, yStem, 90, stemW, { line: true, round: 0, joint: 'free', terminal: 'stem' }),
      { l: S(xc - stemW / 2, turnL, 90, 0.56), r: S(xc + stemW / 2, turnR, 90, 0.56) },
      neck,
      { l: S(x1 - sd, bil(m, 569, 577, 591, 580, 568), 90, 0.58), r: S(x1, bil(m, 545, 544, 543, 544, 545), 90, 0.61) },
      { l: S(xCrown, top - th, 180, 0.58, 0.62), r: S(xCrown, top, 180, 0.61, 0.64) },
      { l: S(x0 + endW, yEnd, 270, 0.6), r: S(x0, yEnd, 270, 0.6), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [hook, roundDot(m, xc, -m.o, dotD)], x1 };
}

/** `&`: the leg lands straight and is cut level, as R's is; the arm lifts out of the belly, swells, and is cut level too. */
function ampersand(m: Metrics, x0: number): Body {
  const W = sw3(m, 636, 702, 694);
  const x1 = x0 + W;
  const top = m.cap + m.capO;
  const thTop = bil(m, 42, 60, 39, 36, 38) + 12 * m.cLow - 5 * m.cHigh;
  const thBot = bil(m, 50, 82, 69, 46, 42) + 12 * m.cLow - 5 * m.cHigh;
  const lx0 = x0 + bil(m, 94, 106, 97, 90, 92) * dWidth(m);
  const lx1 = x0 + bil(m, 446, 528, 511, 438, 434) * dWidth(m);
  const sUpL = bil(m, 76, 147, 134, 72, 54);
  const sUpR = bil(m, 81, 135, 119, 76, 58);
  const yUpLOut = bil(m, 543, 527, 528, 542, 544);
  const yUpLIn = bil(m, 570, 582, 584, 574, 568);
  const yUpROut = bil(m, 567, 562, 558, 564, 566);
  const yUpRIn = bil(m, 567, 567, 569, 568, 566);
  const lcx = x0 + bil(m, 272, 324, 309, 266, 266) * dWidth(m);
  // Diagonal crossing & integrated right foot spur + exact waist entrance into upper counter.
  const wdDiag = bil(m, 88, 160, 154, 86, 64);
  const xMidDiag = x0 + bil(m, 330, 368, 353, 324, 324) * dWidth(m);
  const yMidDiag = bil(m, 250, 260, 256, 248, 248);
  const footW = m.capStem * 1.36;
  const xFootR = x1 - 4;
  const mid = rib(xMidDiag, yMidDiag, heading(xFootR - footW / 2, 0, xMidDiag, yMidDiag), wdDiag, { t: 0.52 });
  const aL = heading(xFootR - footW, 0, mid.l.x, mid.l.y);
  const aR = heading(xFootR, 0, mid.r.x, mid.r.y);
  const xWaistOut = x0 + bil(m, 154, 168, 162, 150, 154) * dWidth(m);
  const yWaistOut = bil(m, 396, 388, 382, 392, 396);
  const xWaistIn = x0 + bil(m, 243, 324, 312, 238, 224) * dWidth(m);
  const yWaistIn = bil(m, 420, 438, 431, 418, 422);

  const sideBuried = {
    l: S(lx1, yUpROut, 270, 0.56),
    r: S(lx1 - sUpR, yUpRIn, 270, 0.56),
    round: 0 as const,
    joint: 'buried' as const,
  };

  // Stroke 0 (`leg`): foot spur -> diagonal spine -> waist entrance -> upper-left loop -> top crown -> buried in upper-right cheek.
  const leg: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { l: S(xFootR - footW, 0, aL), r: S(xFootR, 0, aR), line: true, round: 0, joint: 'free', terminal: 'diagonal' },
      { l: { ...mid.l, a: aL }, r: { ...mid.r, a: aR } },
      { l: S(xWaistOut, yWaistOut, 124, 0.54, 0.52), r: S(xWaistIn, yWaistIn, 128, 0.54, 0.52) },
      { l: S(lx0, yUpLOut, 90, 0.58, 0.56), r: S(lx0 + sUpL, yUpLIn, 90, 0.56, 0.54) },
      { l: S(lcx, top, 0, 0.58), r: S(lcx, top - thTop, 0, 0.56) },
      { ...sideBuried, meets: 1 },
    ],
  };

  // Stroke 1 (`bowl`): upper-right cheek -> upper-right shoulder (`y=480`) -> waist crossover -> lower-left belly -> right arm.
  const sdLo = bil(m, 98, 157, 141, 94, 70);
  const yLoOut = bil(m, 184, 184, 182, 183, 184);
  const yLoIn = bil(m, 198, 233, 225, 200, 194);
  const xBotOut = x0 + bil(m, 235, 249, 241, 232, 232) * dWidth(m);
  const xBotIn = x0 + bil(m, 255, 317, 309, 254, 248) * dWidth(m);
  const xCross = x0 + bil(m, 178, 206, 194, 176, 176) * dWidth(m);
  const yCross = bil(m, 366, 366, 362, 364, 366);
  const wCross = bil(m, 52, 72, 60, 46, 42) + 8 * m.cLow - 4 * m.cHigh;
  const yArmTop = bil(m, 392, 396, 388, 388, 390);
  const armW = bil(m, 88, 132, 118, 84, 66);
  const xArmR = x1 - bil(m, 22, 16, 18, 22, 24) * dWidth(m);
  const xArmBend = x0 + bil(m, 492, 544, 536, 490, 488) * dWidth(m);
  const yArmBend = bil(m, 196, 200, 198, 194, 196);
  const wArmLow = bil(m, 43, 61, 46, 38, 38) + 8 * m.cLow - 4 * m.cHigh;
  // The upper loop's right side turns once, then runs down to the crossing; its counter is one curve.
  const cross = rib(xCross, yCross, 209, wCross, { t: 0.56 });
  const drop = 100;
  const aDown = heading(lx1 - drop * 0.47, yUpROut - drop, cross.l.x, cross.l.y);
  const [outTop, outTurn, outCross] = through({ ...sideBuried.l, tout: 0.92 }, { ...cross.l, a: aDown - 8, tin: 0.5 }, 0.4);
  const [inTop, inTurn, inCross] = through(sideBuried.r, { ...cross.r, a: aDown - 8 }, 0.4);
  const bend = rib(xArmBend, yArmBend, 66, wArmLow, { t: 0.54 });
  const aIn = heading(bend.l.x, bend.l.y, xArmR - armW, yArmTop);
  const aOut = heading(bend.r.x, bend.r.y, xArmR, yArmTop);

  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { ...sideBuried, l: outTop, r: inTop, meets: 0 },
      { l: outTurn, r: inTurn },
      { l: { ...outCross, tout: 0.56 }, r: { ...inCross, tout: 0.56 } },
      { l: S(x0 + sdLo, yLoIn, 270, 0.58, 0.56), r: S(x0, yLoOut, 270, 0.6, 0.6) },
      { l: S(xBotIn, -m.capO + thBot, 0, 0.58), r: S(xBotOut, -m.capO, 0, 0.6) },
      { l: { ...bend.l, a: aIn - 6 }, r: { ...bend.r, a: aOut - 6 } },
      {
        l: S(xArmR - armW, yArmTop, aIn + 6, 0.54),
        r: S(xArmR, yArmTop, aOut + 6, 0.54),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };

  return { strokes: [leg, bowl], x1 };
}

/** `@`: true elliptical calligraphic outer ring (`y = [-137..692]`) wrapping a 15°-slanted italic `a`. */
function at(m: Metrics, x0: number): Body {
  const yb = -137 + 10 * m.display;
  const yt = 692;
  const W = sw3(m, 792, 804, 804);
  const x1 = x0 + W;
  const sdL = bil(m, 68, 81, 82, 68, 54);
  const sdR = bil(m, 63, 77, 78, 63, 50);
  const thTop = bil(m, 40, 50, 37, 36, 36) + 8 * m.cLow - 4 * m.cHigh;
  const thBot = bil(m, 47, 62, 46, 38, 38) + 8 * m.cLow - 4 * m.cHigh;
  const cyL = bil(m, 248, 246, 241, 243, 248);
  const cyR = bil(m, 358, 367, 373, 364, 358);
  const yBotA = 76;
  const yTopA = bil(m, 502, 494, 496, 502, 504);
  const sALeft = bil(m, 84, 130, 119, 78, 60);
  const sAStem = bil(m, 74, 114, 104, 70, 56);
  const thATop = bil(m, 37, 47, 35, 34, 34) + 6 * m.cLow - 3 * m.cHigh;
  const thABot = bil(m, 58, 87, 79, 54, 46);
  const slA = bil(m, 0.235, 0.25, 0.25, 0.24, 0.235);
  const aLeftX = x0 + bil(m, 195, 175, 181, 196, 200) * dWidth(m);
  const aLeftY = bil(m, 200, 205, 204, 200, 200);
  const aTopX = x0 + bil(m, 438, 429, 435, 440, 438) * dWidth(m);
  const aBotX = x0 + bil(m, 288, 278, 281, 288, 290) * dWidth(m);
  const aBotInX = x0 + bil(m, 321, 338, 335, 320, 316) * dWidth(m);
  // Keep inner-right channel >= 65u open even at 700H APRT=0 CNTR=0 by holding stem right edge well left of `x1 - sdR`.
  const aStemLowX = x0 + bil(m, 498, 504, 504, 498, 498) * dWidth(m);
  const yStemLow = 205;
  const aStemTopX = aStemLowX + (yTopA - yStemLow) * slA;
  const aDeg = (Math.atan2(1, slA) * 180) / Math.PI;
  // `@` inner `a` right wall runs steeply up-left of the crotch (`x ~ 470..520`) without bulging across the U-turn!
  const aCrotchX = x0 + bil(m, 466, 448, 456, 468, 472) * dWidth(m);
  const aCrotchY = bil(m, 290, 280, 285, 290, 290);
  const aInRightX = x0 + bil(m, 472, 464, 472, 476, 476) * dWidth(m);
  const aInRightY = bil(m, 308, 316, 318, 310, 306);

  const aInner: Stroke = {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(aBotInX, yBotA + thABot, 0, 0.52, 0.56), r: S(aBotX, yBotA, 0, 0.48, 0.56) },
      {
        l: S(aInRightX, aInRightY, aDeg - 10, 0.52, 0.52),
        r: S(aCrotchX + sAStem * 0.48, aCrotchY, aDeg - 10, 0.52, 0.48),
      },
      { l: S(aTopX + 2, yTopA - thATop, 180, 0.62, 0.56), r: S(aTopX - 8, yTopA, 180, 0.62, 0.56) },
      { l: S(aLeftX + sALeft, aLeftY + 8, 266, 0.56, 0.62), r: S(aLeftX, aLeftY, 266, 0.56, 0.62) },
    ],
  };

  const xu = x0 + bil(m, 556, 556, 565, 562, 556) * dWidth(m);
  const xuIn = x0 + bil(m, 568, 586, 581, 568, 564) * dWidth(m);
  const thU = bil(m, 40, 54, 35, 34, 34) + 6 * m.cLow - 3 * m.cHigh;
  const apDy = 10 * m.apHigh - 6 * m.apLow;
  const tailX = x0 + bil(m, 690, 706, 690, 682, 690) * dWidth(m);
  const tailY = bil(m, -32, -21, -15, -24, -34) + apDy;
  const thTail = bil(m, 33, 37, 22, 22, 26);

  // Narrow beveled top of `a`'s right stem (`37u/52u/34u`, zero overhanging left corner!).
  const topStemW = bil(m, 37, 52, 34, 28, 30);
  const xStemTopR = aStemTopX + sAStem * 0.48;
  const ring: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      {
        l: S(xStemTopR, yTopA + 4, 180 + aDeg),
        r: S(xStemTopR - topStemW, yTopA + 4, 180 + aDeg),
        line: true,
        joint: 'free',
        terminal: 'stem',
      },
      {
        l: S(aStemLowX + sAStem * 0.46, yStemLow, 180 + aDeg, 0.54),
        r: S(aStemLowX - sAStem * 0.44, yStemLow, 180 + aDeg, 0.54),
      },
      { l: S(xuIn, yBotA + thU, 0, 0.58), r: S(xu, yBotA, 0, 0.59) },
      { l: S(x1 - sdR, cyR, 90, 0.56, 0.59), r: S(x1, cyR, 90, 0.56, 0.6) },
      { l: S(x0 + bil(m, 429, 435, 446, 436, 429) * dWidth(m), yt - thTop, 180, 0.53, 0.56), r: S(x0 + bil(m, 429, 435, 446, 436, 429) * dWidth(m), yt, 180, 0.53, 0.56) },
      { l: S(x0 + sdL, cyL, 270, 0.58, 0.53), r: S(x0, cyL, 270, 0.59, 0.53) },
      { l: S(x0 + bil(m, 412, 420, 404, 400, 410) * dWidth(m), yb + thBot, 0, 0.62, 0.58), r: S(x0 + bil(m, 407, 412, 393, 392, 405) * dWidth(m), yb, 0, 0.62, 0.59) },
      cut(tailX, tailY, 26, thTail, 116, { tl: 0.58, tr: 0.58, joint: 'free', terminal: 'curve' }),
    ],
  };
  return { strokes: [aInner, ring], x1 };
}

function degree(m: Metrics, x0: number): Body {
  const d = m.cap * 0.34 + 14 * m.heavy;
  const side = Math.min(d * 0.3, m.stem * 0.52);
  const th = Math.min(d * 0.28, m.thin * 0.78);
  const box: Box = { x0, x1: x0 + d, y0: m.cap + m.capO - d, y1: m.cap + m.capO };
  return { strokes: [editorialLoop(m, box, side, th, { innerStress: 0 })], x1: x0 + d };
}

/** `§`: an s and the same s turned half round, sharing one round eye; both ends cut level. */
function section(m: Metrics, x0: number): Body {
  const w = sw3(m, 407, 452, 440);
  const x1 = x0 + w;
  const cx = x0 + w / 2;
  const yTop = m.cap + m.capO;
  const cy = (yTop - 202) / 2;
  const th = bil(m, 46, 62, 40, 38, 38) + 12 * m.cLow - 5 * m.cHigh;
  const side = bil(m, 76, 122, 112, 72, 58);
  const diag = bil(m, 82, 134, 122, 78, 62);
  const endW = bil(m, 82, 124, 112, 78, 64) * dWidth(m);
  const xEnd = x1 - bil(m, 40, 38, 40, 40, 42) * dWidth(m);
  const yEnd = bil(m, 574, 566, 570, 576, 578) + 12 * m.apHigh - 8 * m.apLow;
  const xLeft = x0 + 28;
  const half: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(xEnd - endW, yEnd, 90, 0.6), r: S(xEnd, yEnd, 90, 0.6), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(cx - 2, yTop - th, 180, 0.6), r: S(cx - 6, yTop, 180, 0.6) },
      { l: S(xLeft + side, 578, 270, 0.6), r: S(xLeft, 562, 270, 0.6) },
      rib(cx, cy + 162, -25, diag, { t: 0.56 }),
      { l: S(x1, cy + 14, 270, 0.62), r: S(x1 - side, cy + 6, 270, 0.62) },
      { l: S(cx + w * 0.05, cy - 170 - th / 2, 208, 0.56), r: S(cx + w * 0.05, cy - 170 + th / 2, 206, 0.56), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const turned = turn({ strokes: [half], advance: 0 }, cx, cy).strokes[0];
  const last = half.ribs.length - 1;
  return { strokes: [half, { ...turned, ribs: turned.ribs.map((r, k) => (k === last ? { ...r, meets: 0 } : r)) }], x1 };
}

function copyright(m: Metrics, x0: number): Body {
  const D = m.cap + 2 * m.capO;
  const box: Box = { x0, x1: x0 + D, y0: -m.capO, y1: m.cap + m.capO };
  const ringSide = m.stem * (0.58 - 0.1 * m.heavy);
  const ringThin = m.thin * 0.82;
  const ring = editorialLoop(m, box, ringSide, ringThin, { innerStress: 0 });
  const pad = ringSide + D * 0.13;
  const cBox: Box = { x0: x0 + pad, x1: x0 + D - pad, y0: -m.capO + pad * 0.92, y1: m.cap + m.capO - pad * 0.92 };
  const cStroke = beakedRound(m, {
    box: cBox,
    side: m.stem * (0.64 - 0.1 * m.heavy),
    thin: m.thin * 0.78,
    stress: m.capStress,
    topEnd: { kind: 'cut', theta: 30, cutDeg: 45, wTip: m.thin * 0.76 },
    botEnd: { kind: 'cut', theta: 30, cutDeg: 135, wTip: m.thin * 0.76 },
  });
  return { strokes: [ring, cStroke], x1: x0 + D };
}

function registered(m: Metrics, x0: number): Body {
  // `®`: true circular superscript ring (`D = 455`, `y = [257..712]`) + crisp serifed inner `R`.
  const D = 455 * dWidth(m);
  const y1 = m.cap + m.capO;
  const y0 = y1 - 455;
  const box: Box = { x0, x1: x0 + D, y0, y1 };
  const ringSide = bil(m, 37, 37, 31, 31, 34);
  const ringThin = bil(m, 34, 34, 29, 29, 31);
  const ring = editorialLoop(m, box, ringSide, ringThin, {
    innerStress: 0,
    outQ: [0.552, 0.552, 0.552, 0.552],
    inQ: [0.552, 0.552, 0.552, 0.552],
  });

  const rY0 = 371;
  const rY1 = 607;
  const rs = bil(m, 44, 61, 58, 42, 34);
  const rt = bil(m, 22, 26, 21, 19, 19);
  const rBowlSide = bil(m, 46, 65, 62, 44, 36);
  const rX0 = x0 + bil(m, 154, 143, 145, 154, 158) * dWidth(m);
  const rX1 = x0 + bil(m, 324, 328, 327, 324, 324) * dWidth(m);
  const yMid = bil(m, 479, 479, 477, 478, 479);
  const serH = bil(m, 19, 22, 18, 16, 16);
  const rStem = stem(rX0, rY0, rY1, rs);
  const rBowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      rib(rX0 + rs * 0.45, rY1 - rt / 2, 0, rt, { line: true, round: 0, joint: 'buried', meets: 1 }),
      rib(rX0 + rs + 22 * dWidth(m), rY1 - rt / 2, 0, rt),
      { l: S(rX1, (yMid + rY1) / 2, 270, 0.552), r: S(rX1 - rBowlSide, (yMid + rY1) / 2, 270, 0.552) },
      rib(rX0 + rs + 22 * dWidth(m), yMid, 180, rt, { line: true }),
      rib(rX0 + rs * 0.45, yMid, 180, rt, { round: 0, joint: 'buried', meets: 1 }),
    ],
  };
  const legW = bil(m, 48, 60, 58, 46, 36);
  const xLegTop = rX0 + rs + bil(m, 34, 32, 30, 32, 32) * dWidth(m);
  const xLegBot = x0 + bil(m, 318, 318, 314, 314, 316) * dWidth(m);
  const aLeg = deg(rY0 - yMid, xLegBot - xLegTop);
  const rLeg: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xLegTop + legW * 0.5, yMid, aLeg), r: S(xLegTop - legW * 0.5, yMid, aLeg), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xLegBot + legW * 0.52, rY0, aLeg), r: S(xLegBot - legW * 0.48, rY0, aLeg), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const rFoot = footSerif(rX0, rX0 + rs, rY0, { height: serH, bracket: 15, left: 26, right: 25, meets: 1 });
  const rHead = headSerif(rX0, rX0 + rs, rY1, { height: serH, bracket: 15, left: 26, right: 0, meets: 1 });
  const rLegFoot = footSerif(xLegBot - legW * 0.48, xLegBot + legW * 0.52, rY0, { height: serH, bracket: 14, left: 0, right: 14, meets: 3 });
  return { strokes: [ring, rStem, rBowl, rLeg, rFoot, rHead, rLegFoot], x1: x0 + D };
}

function trademark(m: Metrics, x0: number): Body {
  const y1 = m.cap;
  const h = m.cap * 0.42;
  const y0 = y1 - h;
  const s = m.stem * (0.6 - 0.1 * m.heavy);
  const t = m.thin * 0.76;
  const wT = h * 0.86;
  const gap = h * 0.24;
  const wM = h * 1.1;
  const xM0 = x0 + wT + gap;
  const xM1 = xM0 + wM;
  const midM = xM0 + wM / 2;
  const wD = s * 0.82;
  return {
    strokes: [
      bar(x0, x0 + wT, y1 - t / 2, t),
      ends(stem(x0 + (wT - s) / 2, y0, y1 - t * 0.4, s), 'free', ['buried', 0]),
      stem(xM0, y0, y1, s * 0.84),
      stem(xM1 - s, y0, y1, s),
      ends(diagonal(xM0 + wD * 0.45, y1, midM, y0, wD, { start: 0, end: 0 }), ['buried', 2], ['mitre', 5]),
      ends(diagonal(midM, y0, xM1 - wD * 0.45, y1, wD * 0.75, { start: 0, end: 0 }), ['mitre', 4], ['buried', 3]),
    ],
    x1: xM1,
  };
}

function Euro(m: Metrics, x0: number): Body {
  // `€`: wide-crowned C-body with exact beaks + vertical-left / slanted-right double bars.
  const W = sw3(m, 611, 647, 625);
  const x1 = x0 + W;
  const off = bil(m, 86, 84, 78, 80, 86) * dWidth(m);
  const cX0 = x0 + off;
  const sd = bil(m, 105, 177, 171, 101, 74);
  const thTop = bil(m, 54, 70, 41, 39, 42) + 12 * m.cLow - 5 * m.cHigh;
  const thBot = bil(m, 53, 74, 44, 41, 42) + 12 * m.cLow - 5 * m.cHigh;
  const xCrownTop = x0 + bil(m, 379, 415, 397, 368, 376) * dWidth(m);
  const xCrownBot = x0 + bil(m, 386, 409, 401, 376, 382) * dWidth(m);
  const top = m.cap + m.capO;
  const bot = -m.capO;
  const yMid = (top + bot) / 2;
  const apDy = 12 * m.apHigh - 8 * m.apLow;

  const xTopBeak = x1 - bil(m, 29, 27, 28, 29, 29) * dWidth(m);
  const yTopCorner = bil(m, 652, 646, 650, 654, 654);
  const yTopTip = bil(m, 498, 486, 489, 500, 502) + apDy;
  const wTopTip = bil(m, 37, 80, 44, 30, 30) + 8 * m.cLow - 4 * m.cHigh;

  const xBotCorner = x1 - bil(m, 18, 14, 15, 18, 18) * dWidth(m);
  const yBotCorner = 44;
  const yBotTip = bil(m, 215, 233, 228, 212, 210) - apDy;
  const wBotTip = bil(m, 39, 77, 42, 30, 30) + 8 * m.cLow - 4 * m.cHigh;
  const aBotEar = deg(yBotTip - yBotCorner, x1 - xBotCorner);

  const cStroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xTopBeak - wTopTip, yTopTip, 90, 0.56), r: S(xTopBeak, yTopTip, 90, 0.35), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(xTopBeak - wTopTip - 46, yTopCorner - 26, 142, 0.58), r: S(xTopBeak, yTopCorner, 148, 0.58, 0.06) },
      { l: S(xCrownTop, top - thTop, 180, 0.58), r: S(xCrownTop, top, 180, 0.58) },
      { l: S(cX0 + sd, yMid, 270, 0.58), r: S(cX0, yMid, 270, 0.58) },
      { l: S(xCrownBot, bot + thBot, 0, 0.58), r: S(xCrownBot, bot, 0, 0.58) },
      { l: S(xBotCorner - wBotTip - 48, yBotCorner + 34, 38, 0.58), r: S(xBotCorner, yBotCorner, 28, 0.06, 0.58) },
      { l: S(x1 - wBotTip, yBotTip, aBotEar, 0.56), r: S(x1, yBotTip, aBotEar, 0.35), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  const tb = bil(m, 43, 55.5, 42, 36, 36) + 8 * m.cLow - 4 * m.cHigh;
  const yHi = bil(m, 404.5, 410.5, 414, 409, 404);
  const yLo = bil(m, 291.5, 290, 295, 297, 292);
  const xHiEnd = x0 + bil(m, 457, 476.5, 456.5, 444, 452) * dWidth(m);
  const xLoEnd = x0 + bil(m, 425, 457.5, 425, 408, 420) * dWidth(m);
  const euroBar = (y: number, xEnd: number): Stroke => ({
    role: 'bar',
    ribs: [
      rib(x0, y, 0, tb, { line: true, joint: 'free', terminal: 'bar' }),
      cut(xEnd, y, 0, tb, 75, { joint: 'free', terminal: 'bar' }),
    ],
  });
  return {
    strokes: [cStroke, euroBar(yHi, xHiEnd), euroBar(yLo, xLoEnd)],
    x1,
  };
}

/**
 * `£`: sculpted broad-nib calligraphic sterling (`400T: w=611`) with slanted upright hook,
 * plump upper-right ball terminal, closed bottom-left loop, undulating baseline wave, and crossbar.
 */
function sterling(m: Metrics, x0: number): Body {
  const w = sw3(m, 611, 668, 644);
  const x1 = x0 + w;
  const s = bil(m, 102, 165, 163, 100, 74);
  const thTop = bil(m, 47, 57, 36, 36, 38) + 10 * m.cLow - 4 * m.cHigh;
  const xBotL = x0 + bil(m, 173, 190, 174, 166, 172) * dWidth(m);
  const xMidL = x0 + bil(m, 202, 201, 191, 193, 200) * dWidth(m);
  const stemAng = bil(m, 81.5, 86, 85, 81.5, 81.5);
  const bulbW = bil(m, 95, 141, 126, 88, 76) * dWidth(m);
  const xBallR = x1 - bil(m, 19, 30, 18, 16, 18) * dWidth(m);
  const xBallL = xBallR - bulbW;
  const apDy = 10 * m.apHigh - 6 * m.apLow;
  const yBallBot = bil(m, 549, 514, 522, 554, 556) + apDy;
  const xCrownOut = x0 + bil(m, 449, 449, 450, 450, 446) * dWidth(m);
  const xCrownIn = x0 + bil(m, 432, 445, 452, 436, 428) * dWidth(m);

  // 1. Slanted upright calligraphic stem curving cleanly into plump round upper-right ball lobe.
  const stemHook: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { l: S(xBotL, 145, stemAng), r: S(xBotL + s, 145, stemAng), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xMidL, 384, stemAng, 0.56), r: S(xMidL + s, 384, stemAng, 0.56) },
      { l: S(xCrownOut, m.cap + m.capO, 0, 0.58, 0.64), r: S(xCrownIn, m.cap + m.capO - thTop, 0, 0.56, 0.62) },
      {
        l: S(xBallR, yBallBot, 270, 0.6),
        r: S(xBallL, yBallBot, 270, 0.6),
        round: 0,
        joint: 'free',
        terminal: 'curve',
      },
    ],
  };

  // 2. Sculpted closed bottom-left loop tucked cleanly into the left stem wall (no rightward protrusion!).
  const loopH = bil(m, 198, 222, 200, 186, 190);
  const loopW = bil(m, 224, 268, 240, 206, 206) * dWidth(m);
  const loopSide = bil(m, 50, 66, 48, 42, 40);
  const loopThin = bil(m, 48, 56, 44, 40, 40) + 8 * m.cLow - 4 * m.cHigh;
  const footLoop = editorialLoop(
    m,
    { x0, x1: x0 + loopW, y0: -m.capO, y1: -m.capO + loopH },
    loopSide,
    loopThin,
    { innerStress: 0, outQ: [0.6, 0.56, 0.6, 0.6], inQ: [0.56, 0.56, 0.56, 0.56] },
  );

  // 3. Calligraphic undulating baseline wave sweeping down-right from loop to upturned right finial.
  const waveThick = bil(m, 94, 136, 121, 86, 72) + 8 * m.cLow - 4 * m.cHigh;
  const yTipTop = bil(m, 192, 225, 225, 194, 186);
  const xWaveBot = x0 + bil(m, 470, 507, 488, 458, 464) * dWidth(m);
  const xWaveIn = x0 + bil(m, 456, 529, 499, 448, 452) * dWidth(m);
  const tipW = bil(m, 24, 41, 24, 20, 20);
  const baseWave: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      { l: S(x0 + loopW * 0.92, bil(m, 144, 168, 152, 136, 136), 344, 0.56), r: S(x0 + loopW * 0.88, 92, 342, 0.56), round: 0, joint: 'buried', meets: 1 },
      { l: S(xWaveIn, -m.capO + waveThick, 0, 0.58), r: S(xWaveBot, -m.capO, 0, 0.58) },
      { l: S(x1 - bil(m, 45, 60, 49, 40, 40), bil(m, 150, 175, 168, 146, 144), 86, 0.56), r: S(x1, bil(m, 119, 139, 134, 118, 116), 88, 0.56) },
      { l: S(x1 - 21 - tipW, yTipTop, 100, 0.45), r: S(x1 - 21, yTipTop, 106, 0.45), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };

  const tb = bil(m, 43, 55, 40, 36, 36) + 8 * m.cLow - 4 * m.cHigh;
  const xBarL = x0 + bil(m, 89, 96, 90, 86, 88) * dWidth(m);
  const xBarR = x0 + bil(m, 469, 527, 511, 462, 460) * dWidth(m);
  const yBar = bil(m, 362.5, 362.5, 369, 369, 362);
  return {
    strokes: [stemHook, footLoop, baseWave, bar(xBarL, xBarR, yBar, tb)],
    x1,
  };
}

function yen(m: Metrics, x0: number): Body {
  const W = sw3(m, 627, 683, 662);
  const sOH = m.capSerifOH * 0.62;
  const s = m.capStem;
  const wL = thickDiagW(m, true) * 0.98;
  const wR = thinDiagW(m, true) * 1.04;
  const xL0 = x0 + sOH;
  const xR1 = x0 + W - sOH;
  const cx = x0 + W * 0.5;
  const yFork = m.cap * 0.415;
  const hwL = across(wL, cx - xL0, m.cap - yFork);
  const hwR = across(wR, xR1 - cx, m.cap - yFork);
  const tb = m.capBar * 0.94;
  const barHalf = W * 0.38;
  return {
    strokes: [
      ends(diagonal(xL0 + hwL / 2, m.cap, cx, yFork, wL, { end: 'square' }), 'free', ['buried', 2]),
      ends(diagonal(xR1 - hwR / 2, m.cap, cx, yFork, wR, { end: 'square' }), 'free', ['buried', 2]),
      ends(stem(cx - s / 2, 0, yFork + s * 0.25, s), 'free', ['buried', 0]),
      bar(cx - barHalf, cx + barHalf, m.cap * 0.485, tb),
      bar(cx - barHalf, cx + barHalf, m.cap * 0.32, tb),
      headSerif(xL0, xL0 + hwL, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.72, left: sOH, right: sOH * 0.85, meets: 0 }),
      headSerif(xR1 - hwR, xR1, m.cap, { height: m.capSerifH, bracket: m.capBracket * 0.72, left: sOH * 0.85, right: sOH, meets: 1 }),
      footSerif(cx - s / 2, cx + s / 2, 0, { height: m.capSerifH, bracket: m.capBracket * 0.76, left: m.capSerifOH, right: m.capSerifOH, meets: 2 }),
    ],
    x1: x0 + W,
  };
}

function cent(m: Metrics, x0: number): Body {
  const w = sw3(m, 455, 514, 477);
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  const cStroke = openRound(m, box, m.bowl * 0.94, m.thin * 0.96);
  const v = Math.max(36, m.thin * 0.84);
  const cx = x0 + w * 0.52;
  const dx = 780 * Math.tan((12 * Math.PI) / 180) * 0.5;
  return { strokes: [cStroke, diagonal(cx - dx, -108, cx + dx, 672, v)], x1: x0 + w };
}

// Case-sensitive shifted brackets —————————————————————————————————————————

const raisedSign = (draw: (m: Metrics, x0: number) => Body) => (m: Metrics, x0: number): Body => {
  const { top, bot } = reach();
  const dy = m.cap * 0.5 - (top + bot) / 2;
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy).strokes, x1: b.x1 };
};

// Registry —————————————————————————————————————————————————————————————————

const BODIES: Record<string, (m: Metrics, x0: number) => Body> = {
  quotedbl,
  numbersign,
  dollar,
  percent,
  ampersand,
  parenleft,
  'parenleft.case': raisedSign(parenleft),
  asterisk,
  plus,
  minus,
  multiply,
  divide,
  plusminus,
  slash,
  less,
  equal,
  question,
  at,
  bracketleft,
  'bracketleft.case': raisedSign(bracketleft),
  asciicircum,
  underscore,
  grave,
  braceleft,
  'braceleft.case': raisedSign(braceleft),
  bar: barGlyph,
  asciitilde,
  degree,
  section,
  copyright,
  registered,
  trademark,
  Euro,
  sterling,
  yen,
  cent,
  arrowleft,
  arrowup,
};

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
  arrowdown: { from: 'arrowup', move: 'turn', cy: (m) => m.cap * 0.5 },
  questiondown: { from: 'question', move: 'turn', cy: (m) => m.xh * 0.464 },
};

const ORDER: [name: string, unicode?: number][] = [
  ['quotedbl', 0x0022],
  ['numbersign', 0x0023],
  ['dollar', 0x0024],
  ['percent', 0x0025],
  ['ampersand', 0x0026],
  ['parenleft', 0x0028],
  ['parenright', 0x0029],
  ['parenleft.case'],
  ['parenright.case'],
  ['asterisk', 0x002a],
  ['plus', 0x002b],
  ['minus', 0x2212],
  ['multiply', 0x00d7],
  ['divide', 0x00f7],
  ['plusminus', 0x00b1],
  ['slash', 0x002f],
  ['less', 0x003c],
  ['equal', 0x003d],
  ['greater', 0x003e],
  ['question', 0x003f],
  ['questiondown', 0x00bf],
  ['at', 0x0040],
  ['bracketleft', 0x005b],
  ['backslash', 0x005c],
  ['bracketright', 0x005d],
  ['bracketleft.case'],
  ['bracketright.case'],
  ['asciicircum', 0x005e],
  ['underscore', 0x005f],
  ['grave', 0x0060],
  ['braceleft', 0x007b],
  ['bar', 0x007c],
  ['braceright', 0x007d],
  ['braceleft.case'],
  ['braceright.case'],
  ['asciitilde', 0x007e],
  ['degree', 0x00b0],
  ['section', 0x00a7],
  ['copyright', 0x00a9],
  ['registered', 0x00ae],
  ['trademark', 0x2122],
  ['Euro', 0x20ac],
  ['sterling', 0x00a3],
  ['yen', 0x00a5],
  ['cent', 0x00a2],
  ['arrowleft', 0x2190],
  ['arrowup', 0x2191],
  ['arrowright', 0x2192],
  ['arrowdown', 0x2193],
];

export const SIGNS: Glyph<Metrics>[] = ORDER.map(([name, unicode]) => ({
  name,
  ...(unicode === undefined ? {} : { unicode }),
  draw: DRAWN[name],
}));
