/**
 * AppAutomaton Sans signs, math operators, arrows, brackets, currency, and editorial symbols.
 *
 * Math and punctuation keep strictly monotonic
 * horizontal math/punctuation weights (`m.punctBar`) across wght and opsz.
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, flop, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, loop } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import { tick } from './letters.ts';
import { circleDot, crossing, openRound, plate, pointThin, rectDot, flatS } from './parts.ts';
import { bodyW, byW, heavier, type Metrics } from './space.ts';

const deg = (dy: number, dx: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
const body = (m: Metrics) => m.capBody;
const axis = (m: Metrics) => byW(m, 315.5, 315, 329);
const mBar = (m: Metrics) => m.punctBar;
const mStem = (m: Metrics) => m.punctBar * 1.05;
const half = (m: Metrics) => m.tabular * 0.36;
const reach = (_m: Metrics) => ({ top: 822, bot: -124 });
const inside = (m: Metrics) => ({ tl: m.ti, tr: m.t });

function arm(x0: number, y0: number, x1: number, y1: number, w: number, startCut?: number): Stroke {
  const a = deg(y1 - y0, x1 - x0);
  const free = { joint: 'free', terminal: 'diagonal' } as const;
  const start: Rib =
    startCut === undefined ? rib(x0, y0, a, w, { round: 0, ...free }) : cut(x0, y0, a, w, startCut, { round: 0, ...free });
  return { role: 'diagonal', ribs: [{ ...start, line: true }, cut(x1, y1, a, w, a + 90, free)] };
}

// Math & Arrows ————————————————————————————————————————————————————————————

function plus(m: Metrics, x0: number): Body {
  const w = bodyW(m, 503, 518, 553);
  const cx = x0 + w / 2;
  const y0 = byW(m, 58, 50, 49);
  const y1 = byW(m, 573, 580, 608);
  const y = (y0 + y1) / 2;
  const t = heavier(m, (k) => k.punctBar, 0.94, 0.045);
  const s = heavier(m, (k) => k.punctBar, 0.985, 0.055);
  return { strokes: [bar(x0, x0 + w, y, t), stem(cx - s / 2, y0, y1, s)], x1: x0 + w };
}

function minus(m: Metrics, x0: number): Body {
  const h = half(m);
  return { strokes: [bar(x0, x0 + 2 * h, axis(m), mBar(m))], x1: x0 + 2 * h };
}

function multiply(m: Metrics, x0: number): Body {
  const r = half(m) * 0.80;
  const cx = x0 + r;
  const y = axis(m);
  const w = mBar(m);
  const free = { joint: 'free' as const, terminal: 'diagonal' as const };
  const crossDiag = (dx: number, dy: number): Stroke => {
    const a = deg(dy, dx);
    const s: Stroke = {
      role: 'diagonal',
      ribs: [rib(cx - dx, y - dy, a, w, { line: true, ...free }), rib(cx + dx, y + dy, a, w, free)],
    };
    return crossing(s, y, w, pointThin(m, 0.90));
  };
  return { strokes: [crossDiag(r, r), crossDiag(r, -r)], x1: cx + r };
}

function divide(m: Metrics, x0: number): Body {
  const h = half(m);
  const cx = x0 + h;
  const y = axis(m);
  const t = mBar(m);
  const d = heavier(m, (k) => k.pointW, 0.94, -0.06);
  const off = h * 0.68;
  return {
    strokes: [bar(cx - h, cx + h, y, t), circleDot(cx, y + off - d / 2, d), circleDot(cx, y - off - d / 2, d)],
    x1: cx + h,
  };
}

function plusminus(m: Metrics, x0: number): Body {
  const h = half(m);
  const cx = x0 + h;
  const t = mBar(m);
  const v = mStem(m);
  const yPlus = axis(m) + h * 0.26;
  const rPlus = h * 0.84;
  const yMin = axis(m) - h * 0.84;
  return {
    strokes: [
      bar(cx - h, cx + h, yPlus, t),
      stem(cx - v / 2, yPlus - rPlus, yPlus + rPlus, v),
      bar(cx - h, cx + h, yMin, t),
    ],
    x1: cx + h,
  };
}

function equal(m: Metrics, x0: number): Body {
  const w = bodyW(m, 513, 528, 536);
  const t = heavier(m, (k) => k.punctBar, 0.93, 0.05);
  const yLo = byW(m, 205.5, 204.5, 208.5);
  const yHi = byW(m, 408.5, 408.5, 442.5);
  return { strokes: [bar(x0, x0 + w, yHi, t), bar(x0, x0 + w, yLo, t)], x1: x0 + w };
}

/** `<` (and flipped `>`): `adv = 634/639/636`, full vertical nose & plumb cuts. */
function less(m: Metrics, x0: number): Body {
  const w = bodyW(m, 446, 461, 474);
  const x1 = x0 + w;
  const y0 = byW(m, 68, 60, 50);
  const y1 = byW(m, 524, 531, 596);
  const yMid = (y0 + y1) / 2;
  const cutH = byW(m, 62, 88, 156);
  const noseH = byW(m, 49, 69, 135);
  const xIn = x0 + bodyW(m, 74, 109, 190);
  const aUp = deg(y1 - (yMid + noseH / 2), x1 - x0);
  const aDn = deg(y0 - (yMid - noseH / 2), x1 - x0);
  const yUpNear = yMid + noseH / 2 + (y1 - (yMid + noseH / 2)) * 0.02;
  const yDnNear = yMid - noseH / 2 + (y0 - (yMid - noseH / 2)) * 0.02;
  const xNear = x0 + w * 0.02;
  const topArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yMid + noseH / 2, aUp), r: S(x0, yMid - noseH / 2, aUp), line: true, round: 0, joint: 'mitre', meets: 1 },
      { l: S(xNear, yUpNear, aUp), r: S(xIn, yMid, aUp), line: true, round: 0 },
      { l: S(x1, y1, aUp), r: S(x1, y1 - cutH, aUp), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const botArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yMid + noseH / 2, aDn), r: S(x0, yMid - noseH / 2, aDn), line: true, round: 0, joint: 'mitre', meets: 0 },
      { l: S(xIn, yMid, aDn), r: S(xNear, yDnNear, aDn), line: true, round: 0 },
      { l: S(x1, y0 + cutH, aDn), r: S(x1, y0, aDn), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [topArm, botArm], x1 };
}

/** Architectural `~` (asciitilde): upright legs, round arches, straight oblique link. */
function asciitilde(m: Metrics, x0: number): Body {
  const w = bodyW(m, 523, 538, 594);
  const x1 = x0 + w;
  const s = heavier(m, (k) => k.stem, 0.96, 0.0);
  const th = heavier(m, (k) => k.thin, 1.04, 0.27);
  const yBotL = byW(m, 221, 213, 208);
  const yTopL = byW(m, 544, 551, 593);
  const yBotR = byW(m, 222, 215, 213);
  const yTopR = byW(m, 547, 557, 599);
  const yTurnLOut = byW(m, 401, 400, 409);
  const yTurnLIn = byW(m, 401, 400, 378);
  const yTurnROut = byW(m, 364, 366, 397);
  const yTurnRIn = byW(m, 364, 366, 428);
  const cxLOut = x0 + bodyW(m, 119, 130, 155);
  const cxLIn = x0 + bodyW(m, 121, 134, 179);
  const cxROut = x0 + bodyW(m, 405, 408, 438);
  const cxRIn = x0 + bodyW(m, 403, 404, 414);
  const xMidLOut = x0 + bodyW(m, 256, 269, 319);
  const yMidLOut = byW(m, 445, 457, 495);
  const xMidLIn = x0 + bodyW(m, 206, 199, 221);
  const yMidLIn = byW(m, 413, 410, 381);
  const xMidROut = x0 + bodyW(m, 317, 339, 372);
  const yMidROut = byW(m, 353, 356, 425);
  const xMidRIn = x0 + bodyW(m, 268, 270, 274);
  const yMidRIn = byW(m, 320, 308, 311);
  const aLink = deg(yMidROut - yMidLOut, xMidROut - xMidLOut);
  const wave: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(x0, yBotL, 90), r: S(x0 + s, yBotL, 90), line: true, joint: 'free', terminal: 'stem' },
      { l: S(x0, yTurnLOut, 90, m.t), r: S(x0 + s, yTurnLIn, 90, m.ti) },
      { l: S(cxLOut, yTopL, 0, m.t), r: S(cxLIn, yTopL - th, 0, m.ti) },
      { l: S(xMidLOut, yMidLOut, aLink, 0.56, 0.5), r: S(xMidLIn, yMidLIn, aLink, 0.56, 0.5), line: true },
      { l: S(xMidROut, yMidROut, aLink, 0.5, 0.56), r: S(xMidRIn, yMidRIn, aLink, 0.5, 0.56) },
      { l: S(cxRIn, yBotR + th, 0, m.ti), r: S(cxROut, yBotR, 0, m.t) },
      { l: S(x1 - s, yTurnRIn, 90, m.ti), r: S(x1, yTurnROut, 90, m.t), line: true },
      { l: S(x1 - s, yTopR, 90), r: S(x1, yTopR, 90), joint: 'free', terminal: 'stem' },
    ],
  };
  return { strokes: [wave], x1 };
}

function arrowleft(m: Metrics, x0: number): Body {
  const y = axis(m);
  const W = body(m) * 1.24;
  const t = mBar(m);
  const w = t * 1.02;
  const d = m.cap * 0.28;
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

function arrowup(m: Metrics, x0: number): Body {
  const t = mBar(m);
  const w = t * 1.02;
  const d = m.cap * 0.27;
  const cx = x0 + d + w * 0.5;
  const topY = m.cap;
  const botY = 0;
  const tip = across(w, d, d);
  const yt = topY - tip / 2;
  return {
    strokes: [
      ends(arm(cx, yt, cx - d, yt - d, w, 90), ['mitre', 1]),
      ends(arm(cx, yt, cx + d, yt - d, w, 90), ['mitre', 0]),
      ends(stem(cx - t / 2, botY, yt - w * 0.35, t), 'free', ['buried', 0]),
    ],
    x1: cx + d + w * 0.5,
  };
}

// Marks & Brackets —————————————————————————————————————————————————————————

/** `^` (asciicircum): `adv = 585/585/584`, `y = [271/263..716]`. */
function asciicircum(m: Metrics, x0: number): Body {
  const w = bodyW(m, 470, 485, 545);
  const x1 = x0 + w;
  const yFoot = byW(m, 271, 263, 263);
  const yTop = 716;
  const botL1 = x0 + bodyW(m, 62, 89, 158);
  const botR0 = x0 + bodyW(m, 405, 392, 382);
  const topL = x0 + bodyW(m, 208, 205, 195);
  const topR = x0 + bodyW(m, 260, 278, 347);
  const aL = deg(yTop - yFoot, topL - x0);
  const aR = deg(yFoot - yTop, x1 - topR);
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yFoot, aL), r: S(botL1, yFoot, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(topL, yTop, aL), r: S(topR, yTop, aL), round: 0, joint: 'mitre', meets: 1 },
    ],
  };
  const right: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topR, yTop, aR), r: S(topL, yTop, aR), line: true, round: 0, joint: 'mitre', meets: 0 },
      { l: S(x1, yFoot, aR), r: S(botR0, yFoot, aR), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [left, right], x1 };
}

/** `` ` `` (grave): `adv = 600`, horizontal top/bot cuts. */
function grave(m: Metrics, x0: number): Body {
  const w = bodyW(m, 164, 198, 264);
  const x1 = x0 + w;
  const yBot = byW(m, 577, 579, 582);
  const yTop = byW(m, 750, 762, 772);
  const topR = x0 + bodyW(m, 69, 100, 163);
  const botL = x0 + bodyW(m, 100, 105, 108);
  const a = deg(yBot - yTop, botL - x0);
  const stroke: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topR, yTop, a), r: S(x0, yTop, a), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(x1, yBot, a), r: S(botL, yBot, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stroke], x1 };
}

/** `"` (quotedbl): twin plumb straight bars `y = [415/405/401 .. 710]`. */
function quotedbl(m: Metrics, x0: number): Body {
  const w = heavier(m, (k) => k.capStem, 0.84, -0.02);
  const step = bodyW(m, 173, 184, 226);
  const first = tick(m, x0, w);
  const second = tick(m, x0 + step, w);
  return { strokes: [first.stroke, second.stroke], x1: x0 + step + second.w };
}

/** `*` (asterisk): 5 uniform straight arms at star angles. */
function asterisk(m: Metrics, x0: number): Body {
  const w = bodyW(m, 364, 383, 439);
  const cx = x0 + w / 2;
  const cy = byW(m, 540, 540, 513);
  const LTop = byW(m, 189, 196, 226);
  const LSide = byW(m, 187, 193, 217);
  const LLo = byW(m, 187, 195, 211);
  const armW = heavier(m, (k) => k.stem, 0.74, -0.03) + 3.4 * m.light;
  const specs: Array<[number, number]> = [
    [90, LTop],
    [21.5, LSide],
    [-50.5, LLo],
    [-129.5, LLo],
    [158.5, LSide],
  ];
  const arms = specs.map(([a, L], i) => {
    const r = (a * Math.PI) / 180;
    const tx = cx + L * Math.cos(r);
    const ty = cy + L * Math.sin(r);
    const stroke: Stroke = {
      role: 'diagonal',
      ribs: [
        rib(cx, cy, a, armW, { line: true, round: 0, joint: 'buried', meets: i === 0 ? 1 : 0 }),
        cut(tx, ty, a, armW, a + 90, { joint: 'free', terminal: 'diagonal' }),
      ],
    };
    return stroke;
  });
  return { strokes: arms, x1: x0 + w };
}

function underscore(m: Metrics, x0: number): Body {
  const len = bodyW(m, 516, 536, 560);
  const t = heavier(m, (k) => k.punctBar, 0.91, -0.16);
  return { strokes: [bar(x0, x0 + len, byW(m, -108, -114, -100.5), t)], x1: x0 + len };
}

function barGlyph(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.capStem, 0.86, -0.015);
  return { strokes: [stem(x0, -116, 822, s)], x1: x0 + s };
}

/** `/` (and flipped `\`): `adv = 410/414/429`, `y = [-70 .. 760]`. */
function slash(m: Metrics, xl: number): Body {
  const w = bodyW(m, 322, 336, 387);
  const x1 = xl + w;
  const botR = xl + bodyW(m, 57, 82, 141);
  const topL = xl + bodyW(m, 264, 254, 243);
  const a = deg(760 - -70, topL - xl);
  const stroke: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xl, -70, a), r: S(botR, -70, a), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(topL, 760, a), r: S(x1, 760, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stroke], x1 };
}

function bracketleft(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const s = heavier(m, (k) => k.capStem, 0.81, 0.025);
  const t = heavier(m, (k) => k.capThin, 0.76, 0.07);
  const len = bodyW(m, 229, 246, 289);
  return {
    strokes: [
      stem(x0, bot, top, s),
      ends(bar(x0 + s / 2, x0 + len, top - t / 2, t), ['buried', 0]),
      ends(bar(x0 + s / 2, x0 + len, bot + t / 2, t), ['buried', 0]),
    ],
    x1: x0 + len,
  };
}

/** `(` (and flipped `)`): `adv = 349/356/372`, `y = [-124 .. 822]`. */
function parenleft(m: Metrics, x0: number): Body {
  const { top, bot } = reach(m);
  const w = bodyW(m, 185, 202, 270);
  const x1 = x0 + w;
  const s = heavier(m, (k) => k.capStem, 0.84, 0.015);
  const e = heavier(m, (k) => k.capStem, 0.86, 0.0);
  const mid = 350;
  const aTop = 240;
  const aBot = 300;
  return {
    strokes: [
      {
        role: 'curve',
        fair: false,
        ribs: [
          { l: S(x1, top, aTop, 0.52), r: S(x1 - e, top, aTop, 0.52), joint: 'free', terminal: 'curve' },
          { l: S(x0 + s, mid, 270, 0.56), r: S(x0, mid, 270, 0.56) },
          { l: S(x1, bot, aBot, 0.52), r: S(x1 - e, bot, aBot, 0.52), joint: 'free', terminal: 'curve' },
        ],
      },
    ],
    x1,
  };
}

/** `{` (and flipped `}`): `adv = 396/401/397`, `y = [-124 .. 822]`. */
function braceleft(m: Metrics, x0: number): Body {
  const { top } = reach(m);
  const mid = 349;
  const w = bodyW(m, 317, 332, 346);
  const x1 = x0 + w;
  const t = heavier(m, (k) => k.capThin, 0.76, 0.07);
  const h = heavier(m, (k) => k.capThin, 0.78, 0.06);
  const xTopTurnOut = x0 + bodyW(m, 218, 225, 212);
  const xTopTurnIn = x0 + bodyW(m, 227, 243, 257);
  const xHiOut = x0 + bodyW(m, 76, 78, 65);
  const yHiOut = byW(m, 682, 663, 639);
  const xHiIn = x0 + bodyW(m, 131, 155, 202);
  const yHiIn = byW(m, 683, 666, 640);
  const xLoOut = x0 + bodyW(m, 112, 103, 95);
  const yLoOut = byW(m, 456, 470, 464);
  const xLoIn = x0 + bodyW(m, 166, 180, 231);
  const yLoIn = byW(m, 460, 477, 477);
  const aStem = deg(yLoOut - yHiOut, xLoOut - xHiOut);
  const xNoseIn = x0 + bodyW(m, 92, 99, 150);
  const xNoseShoulder = x0 + bodyW(m, 28, 23, 49);
  const lap = 3;
  const upper: Stroke = {
    role: 'curve',
    fair: false,
    ribs: [
      { l: S(x1, top - t, 180), r: S(x1, top, 180), line: true, joint: 'free', terminal: 'bar' },
      { l: S(xTopTurnIn, top - t, 180, 0.56), r: S(xTopTurnOut, top, 180, 0.58) },
      { l: S(xHiIn, yHiIn, aStem, 0.56, 0.5), r: S(xHiOut, yHiOut, aStem, 0.58, 0.5), line: true },
      { l: S(xLoIn, yLoIn, aStem, 0.5, 0.56), r: S(xLoOut, yLoOut, aStem, 0.5, 0.56) },
      { l: S(xNoseIn, mid - lap, 180, 0.56), r: S(xNoseShoulder, mid + h / 2, 180, 0.56), line: true },
      { l: S(x0, mid - lap, 180), r: S(x0, mid + h / 2, 180), round: 0, joint: 'mitre', meets: 1 },
    ],
  };
  const lower = ends(flop({ strokes: [upper], advance: 0 }, mid).strokes[0], undefined, ['mitre', 0]);
  return { strokes: [upper, lower], x1 };
}

// Symbols & Currency ———————————————————————————————————————————————————————

/** `#` (numbersign): `adv = 741/741/754`, full `capHeight = 710`. */
function numbersign(m: Metrics, x0: number): Body {
  const w = bodyW(m, 666, 681, 708);
  const x1 = x0 + w;
  const t = heavier(m, (k) => k.capThin, 0.795, 0.0);
  const yLo = byW(m, 227, 226.5, 227);
  const yHi = byW(m, 494, 493.5, 494);
  const xLoEnd = x0 + bodyW(m, 588, 603, 638);
  const xHiStart = x0 + bodyW(m, 78, 78, 70);
  const xRBotL = x0 + bodyW(m, 316, 316, 322);
  const xRBotR = x0 + bodyW(m, 372, 395, 458);
  const xRTopL = x0 + bodyW(m, 534, 526, 505);
  const xRTopR = x0 + bodyW(m, 591, 606, 642);
  const step = bodyW(m, 243, 243, 258);
  const aV = deg(m.cap, xRTopL - xRBotL);
  const vBar = (dx: number): Stroke => ({
    role: 'diagonal',
    ribs: [
      { l: S(xRBotL - dx, 0, aV), r: S(xRBotR - dx, 0, aV), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xRTopL - dx, m.cap, aV), r: S(xRTopR - dx, m.cap, aV), joint: 'free', terminal: 'diagonal' },
    ],
  });
  return {
    strokes: [vBar(step), vBar(0), bar(xHiStart, x1, yHi, t), bar(x0, xLoEnd, yLo, t)],
    x1,
  };
}

/** `$` (dollar): `adv = 594/599/614`, `y = [-118/-123 .. 824/829]`. */
function dollar(m: Metrics, x0: number): Body {
  const w = bodyW(m, 434, 449, 500);
  const y0 = byW(m, -1, 0, 4);
  const y1 = byW(m, 714, 713, 709);
  const th = heavier(m, (k) => k.capThin, 0.91, -0.075);
  const sStroke = flatS(m, {
    x0,
    x1: x0 + w,
    y0,
    y1,
    xUL: x0 + bodyW(m, 18, 18, 17),
    xUpR: x0 + bodyW(m, 424, 439, 488),
    cxTop: x0 + bodyW(m, 218, 227, 252),
    cxBot: x0 + bodyW(m, 216, 224, 250),
    yUL: byW(m, 535, 529, 513),
    yLR: byW(m, 183, 191, 205),
    yUpCut: byW(m, 516, 511, 510),
    yLoCut: byW(m, 208, 213, 220),
    cutUpW: heavier(m, (k) => k.capBowl, 0.92, -0.02),
    cutLoW: heavier(m, (k) => k.capBowl, 0.94, -0.03),
    sideU: heavier(m, (k) => k.capStem, 0.97, -0.03),
    sideL: heavier(m, (k) => k.capStem, 0.98, -0.03),
    thTop: th,
    thBot: th,
    xSpL: x0 + bodyW(m, 188, 193, 209),
    xSpR: x0 + bodyW(m, 254, 266, 298),
    ySpL: byW(m, 373, 372, 373),
    ySpR: byW(m, 353, 350, 348),
    spW: heavier(m, (k) => k.capThin, 0.98, -0.04),
    apScale: 24,
  });
  const v = heavier(m, (k) => k.capStem, 0.81, 0.02);
  const cxBar = x0 + bodyW(m, 218, 227, 250.5);
  const topStub = ends(stem(cxBar - v / 2, y1 - th * 0.65, byW(m, 824, 829, 829), v), ['buried', 0], 'free');
  const botStub = ends(stem(cxBar - v / 2, byW(m, -118, -123, -123), y0 + th * 0.65, v), 'free', ['buried', 0]);
  return { strokes: [sStroke, topStub, botStub], x1: x0 + w };
}

/**
 * `€`: straight vertical left inner wall
 * keeping the counter wide open around dual bars (`55/78/108u` thick, `114/91/60u` clear inter-bar gap).
 */
function Euro(m: Metrics, x0: number): Body {
  const w = bodyW(m, 577, 589, 601);
  const barLead = bodyW(m, 121, 118, 102);
  const xC0 = x0 + barLead;
  const xC1 = x0 + w;
  const sd = heavier(m, (k) => k.capBowl, 0.94, -0.06);
  const th = heavier(m, (k) => k.capThin, 0.96, -0.05);
  const cx = x0 + bodyW(m, 347, 352, 349);
  const y0 = -m.capO;
  const y1 = m.cap + m.capO;
  const yStraightLo = byW(m, 226, 229, 220);
  const yStraightHi = byW(m, 485, 482, 497);
  const yCutHi = byW(m, 500, 492, 495) + (m.ap - 0.35) * 28;
  const yCutLo = byW(m, 217, 224, 221) - (m.ap - 0.35) * 28;
  const cStroke: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xC1 - sd, yCutHi, 90, m.ti), r: S(xC1, yCutHi, 90, m.t), joint: 'free', terminal: 'curve' },
      { l: S(cx, y1 - th, 180, m.ti), r: S(cx, y1, 180, m.t) },
      { l: S(xC0 + sd, yStraightHi, 270, m.ti), r: S(xC0, yStraightHi, 270, m.t), line: true },
      { l: S(xC0 + sd, yStraightLo, 270, m.ti), r: S(xC0, yStraightLo, 270, m.t) },
      { l: S(cx, y0 + th, 0, m.ti), r: S(cx, y0, 0, m.t) },
      { l: S(xC1 - sd, yCutLo, 90, m.ti), r: S(xC1, yCutLo, 90, m.t), joint: 'free', terminal: 'curve' },
    ],
  };
  const t = heavier(m, (k) => k.capBar, 0.87, -0.15);
  const yHi = byW(m, 443.5, 443, 443);
  const yLo = byW(m, 274.5, 274, 274.5);
  const xEnd = x0 + bodyW(m, 384, 394, 390);
  return {
    strokes: [cStroke, bar(x0, xEnd, yHi, t), bar(x0, xEnd, yLo, t)],
    x1: xC1,
  };
}

/** `£`: tall geometric arch with horizontal cut, full baseline bar, mid bar. */
function sterling(m: Metrics, x0: number): Body {
  const w = bodyW(m, 588, 598, 618);
  const x1 = x0 + w;
  const s = heavier(m, (k) => k.capStem, 0.96, -0.05);
  const th = heavier(m, (k) => k.capThin, 0.96, -0.05);
  const t = heavier(m, (k) => k.capBar, 0.96, -0.06);
  const top = m.cap + m.capO;
  const xStem = x0 + bodyW(m, 120, 117, 109);
  const xArchR = x0 + bodyW(m, 519, 531, 566);
  const yArchTurn = byW(m, 510, 510, 502);
  const yCut = byW(m, 478, 473, 476);
  const cxArch = (xStem + xArchR) / 2;
  const main: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xStem + s / 2, t * 0.5, 90, s, { line: true, round: 0, joint: 'buried', meets: 1 }),
      { l: S(xStem, yArchTurn, 90, m.t), r: S(xStem + s, yArchTurn, 90, m.ti) },
      { l: S(cxArch, top, 0, m.t), r: S(cxArch, top - th, 0, m.ti) },
      { l: S(xArchR, yArchTurn, 270, m.t), r: S(xArchR - s, yArchTurn, 270, m.ti), line: true },
      { l: S(xArchR, yCut, 270, m.t), r: S(xArchR - s, yCut, 270, m.ti), joint: 'free', terminal: 'curve' },
    ],
  };
  return {
    strokes: [
      main,
      bar(x0, x1, t / 2, t),
      bar(x0, x0 + bodyW(m, 427, 437, 445), byW(m, 318.5, 318, 327.5), t),
    ],
    x1,
  };
}

/** `¥`: crisp Y with dual horizontal bars. */
function yen(m: Metrics, x0: number): Body {
  const wd = heavier(m, (k) => k.capStem, 0.96, -0.02);
  const s = m.capStem;
  const bw = bodyW(m, 568, 584, 668);
  const cx = x0 + bw / 2;
  const yFork = byW(m, 405, 425, 455);
  const hw = across(wd, bw / 2, m.cap - yFork);
  const t = heavier(m, (k) => k.capBar, 0.88, -0.14);
  const xB0 = x0 + bodyW(m, 42, 43, 78);
  const xB1 = x0 + bw - bodyW(m, 42, 43, 78);
  return {
    strokes: [
      ends(diagonal(x0 + hw / 2, m.cap, cx, yFork, wd, { end: 'square' }), 'free', ['buried', 2]),
      ends(diagonal(x0 + bw - hw / 2, m.cap, cx, yFork, wd, { end: 'square' }), 'free', ['buried', 2]),
      ends(stem(cx - s / 2, 0, yFork + s * 0.25, s), 'free', ['buried', 0]),
      bar(xB0, xB1, byW(m, 361, 357, 346.5), t),
      bar(xB0, xB1, byW(m, 192, 188, 177.5), t),
    ],
    x1: x0 + bw,
  };
}

/** `¢`: horizontal-cut c + plumb through-stem. */
function cent(m: Metrics, x0: number): Body {
  const w = bodyW(m, 430, 445, 496);
  const box: Box = { x0, x1: x0 + w * 1.04, y0: -m.o, y1: m.xh + m.o };
  const cStroke = openRound(m, box, m.bowl, m.thin, 'bowl');
  const v = heavier(m, (k) => k.stem, 0.85, 0.01);
  const x1 = Math.max(cStroke.ribs[0].r.x, cStroke.ribs[cStroke.ribs.length - 1].r.x);
  return {
    strokes: [cStroke, stem(x0 + bodyW(m, 195, 192, 189), byW(m, -114, -120, -122), byW(m, 606, 615, 638), v)],
    x1,
  };
}

/** `%` (percent): pure circular rings + exact diagonal slash. */
function percent(m: Metrics, x0: number): Body {
  const W = bodyW(m, 856, 874, 905);
  const dW = bodyW(m, 355, 364, 389);
  const dH = byW(m, 356, 366, 382);
  const sd = heavier(m, (k) => k.stem, 0.86, -0.105) + 2.8 * m.light;
  const rThin = heavier(m, (k) => k.thin, 0.88, -0.04) + 2.1 * m.light;
  const circlePen = { ...m, t: 0.558, ti: 0.560 };
  const ring = (bx: number, by: number): Stroke => {
    const box: Box = { x0: bx, x1: bx + dW, y0: by, y1: by + dH };
    return loop(circlePen, box, inset(box, sd, rThin));
  };
  const xBotL = x0 + bodyW(m, 137, 138, 122);
  const xBotR = x0 + bodyW(m, 205, 232, 263);
  const xTopL = x0 + bodyW(m, 650, 640, 642);
  const xTopR = x0 + bodyW(m, 718, 735, 784);
  const aS = deg(m.cap, xTopL - xBotL);
  const sl: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBotL, 0, aS), r: S(xBotR, 0, aS), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTopL, m.cap, aS), r: S(xTopR, m.cap, aS), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return {
    strokes: [ring(x0, m.cap + m.capO - dH), ring(x0 + W - dW, -14), sl],
    x1: x0 + W,
  };
}

/**
 * `?` (question): compact architectural width (392/407/470),
 * left-offset post & sharp rectangular dot, smooth S-inflected diagonal neck (zero right elbow kink),
 * and horizontal 0° left terminal cut.
 */
function question(m: Metrics, x0: number): Body {
  const W = bodyW(m, 392, 407, 470);
  const x1 = x0 + W;
  const s = heavier(m, (k) => k.capStem, 0.95, -0.01);
  const sd = heavier(m, (k) => k.capBowl, 0.95, -0.02);
  const th = heavier(m, (k) => k.capThin, 0.92, -0.06);
  const top = m.cap + m.capO;
  const xc = x0 + bodyW(m, 121.5, 133, 179.5);
  const yStem = byW(m, 236, 232, 238);
  const yLeftTurn = byW(m, 530, 525, 522);
  const yLeftCut = byW(m, 498, 490, 485);
  const yRight = byW(m, 543, 537, 522);
  const cxArch = x0 + bodyW(m, 195, 202, 233);

  // Each side's own midpoint on the slant, so the neck keeps its weight through the turn.
  const aNeck = byW(m, 43, 42, 40);
  const neck = rib(x0 + bodyW(m, 219, 228, 260), byW(m, 379, 375, 374), aNeck, s * 0.98, { tl: 0.56, tr: 0.56 });

  const hook: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      rib(xc, yStem, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(xc - s / 2, yStem + 34, 90, 0.56), r: S(xc + s / 2, yStem + 6, 90, 0.56) },
      // The upper side runs flatter than the lower, so the counter has the height to turn round in.
      { l: { ...neck.l, a: aNeck - 14, tin: 0.6, tout: 0.62 }, r: { ...neck.r, tin: 0.56, tout: 0.6 } },
      rib(x1 - sd / 2, yRight, 90, sd, inside(m)),
      { l: S(cxArch, top - th, 180, m.ti), r: S(cxArch, top, 180, m.t) },
      { l: S(x0 + sd, yLeftTurn, 270, m.ti), r: S(x0, yLeftTurn, 270, m.t), line: true },
      { l: S(x0 + sd, yLeftCut, 270, m.ti), r: S(x0, yLeftCut, 270, m.t), joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [hook, rectDot(xc, 0, m.pointW, byW(m, 136, 142, 176))], x1 };
}

function questiondown(m: Metrics, x0: number): Body {
  const q = question(m, x0);
  const cx = (x0 + q.x1) / 2;
  const turned = turn({ strokes: q.strokes, advance: 0 }, cx, m.cap / 2);
  const lowered = shift(turned, 0, m.xh - m.cap);
  return { strokes: lowered.strokes, x1: q.x1 };
}

/**
 * Broad architectural `&` (ampersand):
 * exact upper loop (`C1`), straight -44° diagonal leg through waist crossover, wide lower belly (`C2`),
 * and clean 49° lower-right cross-arm cut horizontally at `y = 394`.
 */
function ampersand(m: Metrics, x0: number): Body {
  const W = bodyW(m, 674, 694, 750);
  const x1 = x0 + W;
  const top = m.cap + m.capO;
  const slL = heavier(m, (k) => k.capStem, 0.98, -0.09);
  const slR = heavier(m, (k) => k.capStem, 0.96, -0.09);
  const wd = heavier(m, (k) => k.capStem, 0.85, -0.06);
  const wa = heavier(m, (k) => k.capStem, 0.85, -0.08);
  const sd = heavier(m, (k) => k.capBowl, 0.97, -0.02);
  const thU = heavier(m, (k) => k.capThin, 0.86, -0.09);
  const thL = heavier(m, (k) => k.capThin, 0.94, -0.02);
  const xth = heavier(m, (k) => k.capStem, 0.88, -0.14);

  const lx0 = x0 + bodyW(m, 76, 81, 73);
  const lx1 = x0 + bodyW(m, 422, 448, 504);
  const lcx = x0 + bodyW(m, 250, 266, 283);
  const yLoop = byW(m, 562, 560, 548);
  const yNeck = byW(m, 376, 380, 382);
  const xCrossLeg = x0 + bodyW(m, 232, 240, 256);
  const xFootC = x1 - bodyW(m, 42, 60, 96);
  const aLeg = deg(yNeck - 0, xCrossLeg - xFootC);
  const out = { tl: m.t, tr: m.ti };
  const sideRib = rib(lx1 - slR / 2, yLoop, 270, slR, { ...out, round: 0, joint: 'buried' });

  const legS: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { ...cut(xFootC, 0, aLeg, wd, 0, { joint: 'free', terminal: 'diagonal' }), line: true },
      rib(xCrossLeg, yNeck, aLeg, xth, { ...out, tin: 0.56, tout: 0.56 }),
      rib(lx0 + slL / 2, yLoop, 90, slL, out),
      { l: S(lcx, top, 0, m.t), r: S(lcx, top - thU, 0, m.ti) },
      { ...sideRib, meets: 1 },
    ],
  };

  // Silky S-spine from upper-right loop through waist into wide lower belly and 49° right cross-arm.
  const cxBot = x0 + bodyW(m, 206, 214, 242);
  const yBelly = byW(m, 169, 172, 183);
  const xCrossBowl = x0 + bodyW(m, 226, 241, 258);
  const xArmC = x1 - bodyW(m, 37.5, 54.5, 91);
  const yArmTop = 394;
  const xArmMid = x0 + bodyW(m, 428, 423, 415);
  const yArmMid = byW(m, 152, 147, 137);
  const aArm = deg(yArmTop - yArmMid, xArmC - xArmMid);

  const bowl: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { ...sideRib, meets: 0 },
      rib(xCrossBowl, yNeck + 8, 210, xth * 0.96, { tl: 0.56, tr: 0.56, tin: 0.58, tout: 0.58 }),
      rib(x0 + sd / 2, yBelly, 270, sd, { tl: m.ti, tr: m.t, tin: 0.78, tout: m.t + 0.02 }),
      { l: S(cxBot, -m.capO + thL, 0, m.ti + 0.02), r: S(cxBot, -m.capO, 0, m.t + 0.01) },
      { ...rib(xArmMid, yArmMid, aArm, wa, { ...inside(m), tin: 0.56, tout: 0.56 }), line: true },
      cut(xArmC, yArmTop, aArm, wa, 0, { ...inside(m), joint: 'free', terminal: 'diagonal' }),
    ],
  };
  return { strokes: [legS, bowl], x1 };
}

/**
 * `@` (at) (`adv = 1030/1030/1014`, `y = [-174/-179..748]`):
 * circular-tensed outer ring, 80°-slanted inner `a` centered so the right U-channel stays
 * generously open even at `700H APRT 0 CNTR 0`, and exact bottom-right tail termination.
 */
function at(m: Metrics, x0: number): Body {
  const yb = byW(m, -174, -179, -179);
  const yt = 748;
  const W = bodyW(m, 882, 892, 921);
  const x1 = x0 + W;
  const sdL = heavier(m, (k) => k.stem, 0.91, -0.18);
  const sdR = heavier(m, (k) => k.stem, 0.89, -0.20);
  const th = heavier(m, (k) => k.thin, 0.86, -0.12);
  const uw = heavier(m, (k) => k.thin, 0.86, -0.12);
  const cy = 280;

  // 80°-slanted inner `a` bowl with its own counter and outer envelope.
  const yA0 = byW(m, 70, 65, 58);
  const yA1 = byW(m, 499, 504, 514);
  const thA = heavier(m, (k) => k.thin, 0.98, -0.04);
  const sdAL = heavier(m, (k) => k.stem, 1.0, -0.08);
  const xALOut = x0 + bodyW(m, 241, 236, 226);
  const xATopOut = x0 + bodyW(m, 433, 439, 435);
  const xATopIn = x0 + bodyW(m, 436, 446, 459);
  const xABotOut = x0 + bodyW(m, 412, 418, 421);
  const xABotIn = x0 + bodyW(m, 417, 428, 447);
  const xARightIn = x0 + bodyW(m, 554, 546, 530);
  const yARight = byW(m, 295, 296, 299);
  const sA = heavier(m, (k) => k.stem, 0.915, -0.03);
  const xARightOut = xARightIn + sA * 0.65;
  const aS: Stroke = {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(xABotIn, yA0 + thA, 0, m.ti), r: S(xABotOut, yA0, 0, m.t) },
      { l: S(xARightIn, yARight, 82, 0.56), r: S(xARightOut, yARight, 82, 0.56), joint: 'buried', meets: 1 },
      { l: S(xATopIn, yA1 - thA, 180, m.ti), r: S(xATopOut, yA1, 180, m.t) },
      { l: S(xALOut + sdAL, 274, 270, m.ti), r: S(xALOut, 275, 270, m.t) },
    ],
  };

  // Slanted `a` stem flowing through open right U-channel into outer circular ring and tail.
  const yStemTop = byW(m, 494, 499, 506);
  const xStemTopL = x0 + bodyW(m, 592, 582, 565);
  const xStemTopR = xStemTopL + sA;
  const yStemLow = byW(m, 211, 211, 219);
  const xStemLowR = x0 + bodyW(m, 600, 615, 659);
  const xStemLowL = xStemLowR - sA;
  const aStem = deg(yStemLow - yStemTop, xStemLowR - xStemTopR);
  const xUOut = x0 + bodyW(m, 659, 663, 686);
  const xUIn = x0 + bodyW(m, 660, 665, 697);
  const yUBot = byW(m, 70, 65, 58);
  const xTailIn = x0 + bodyW(m, 778, 766, 732);
  const xTailOut = x0 + bodyW(m, 845, 860, 882);
  const yTail = byW(m, -13, -8, -3);
  const cxTop = x0 + bodyW(m, 460, 465, 480);
  const cxBot = x0 + bodyW(m, 469, 474, 490);
  const aTailIn = 40 - 4 * m.heavy;
  const aTailOut = 53 + 6 * m.heavy;

  const ring: Stroke = {
    role: 'hook',
    fair: false,
    ribs: [
      { l: S(xStemTopR, yStemTop, aStem), r: S(xStemTopL, yStemTop, aStem), line: true, joint: 'free', terminal: 'stem' },
      { l: S(xStemLowR, yStemLow, aStem, 0.54), r: S(xStemLowL, yStemLow, aStem, 0.54) },
      { l: S(xUIn, yUBot + uw, 0, 0.56), r: S(xUOut, yUBot, 0, 0.58) },
      { l: S(x1 - sdR, byW(m, 362, 362, 358), 90, 0.56, 0.55), r: S(x1, byW(m, 361, 361, 358), 90, 0.58, 0.54) },
      { l: S(cxTop, yt - th, 180, 0.62, 0.58), r: S(cxTop, yt, 180, 0.66, 0.58) },
      { l: S(x0 + sdL, cy, 270, 0.57, 0.57), r: S(x0, cy, 270, 0.58, 0.56) },
      { l: S(cxBot, yb + th, 0, 0.60, 0.58), r: S(cxBot, yb, 0, 0.64, 0.60) },
      { l: S(xTailIn, yTail, aTailIn, 0.56), r: S(xTailOut, yTail, aTailOut, 0.56), joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [aS, ring], x1 };
}

// Editorial symbols: °, §, ©, ®, ™ ——————————————————————————————————————————

function degree(m: Metrics, x0: number): Body {
  const d = m.cap * 0.44 + 22 * m.heavy;
  const sd = heavier(m, (k) => k.stem, 0.78, -0.14);
  const th = heavier(m, (k) => k.thin, 0.76, -0.14);
  const box: Box = { x0, x1: x0 + d, y0: m.cap + m.capO - d, y1: m.cap + m.capO };
  return { strokes: [loop(m, box, inset(box, sd, th))], x1: box.x1 };
}

/** `§`: an s and the same s turned half round, sharing one round eye, as the Serif's is. */
function section(m: Metrics, x0: number): Body {
  const w = bodyW(m, 446, 470, 536);
  const x1 = x0 + w;
  const cx = (x0 + x1) / 2;
  const yTop = 749;
  const cy = (yTop - 236) / 2;
  const sd = heavier(m, (k) => k.capStem, 0.93, 0.015);
  const th = heavier(m, (k) => k.capThin, 0.9, -0.1);
  const bar = heavier(m, (k) => k.capThin, 1, -0.04);
  const xEnd = x1 - bodyW(m, 34, 36, 40);
  const xLeft = x0 + bodyW(m, 34, 36, 40);
  const yTurn = byW(m, 596, 590, 580);
  const yCut = yTurn - byW(m, 34, 34, 30) + (m.ap - 0.35) * 26;
  const half: Stroke = {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(xEnd - sd, yCut, 90, m.ti), r: S(xEnd, yCut, 90, m.t), line: true, joint: 'free', terminal: 'curve' },
      { l: S(xEnd - sd, yTurn, 90, m.ti), r: S(xEnd, yTurn, 90, m.t) },
      { l: S(cx, yTop - th, 180, m.ti), r: S(cx, yTop, 180, m.t) },
      { l: S(xLeft + sd, yTurn + 6, 270, 0.6), r: S(xLeft, yTurn - 4, 270, 0.6) },
      rib(cx, cy + byW(m, 172, 170, 166), -22, bar, { tl: 0.56, tr: 0.56 }),
      { l: S(x1, cy + 14, 270, 0.6), r: S(x1 - sd, cy + 8, 270, 0.6) },
      { l: S(cx + w * 0.05, cy - byW(m, 178, 178, 176) - th * 0.4, 206, 0.56), r: S(cx + w * 0.05, cy - byW(m, 178, 178, 176) + th * 0.4, 204, 0.56), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const turned = turn({ strokes: [half], advance: 0 }, cx, cy).strokes[0];
  const last = half.ribs.length - 1;
  return { strokes: [half, { ...turned, ribs: turned.ribs.map((r, k) => (k === last ? { ...r, meets: 0 } : r)) }], x1 };
}

/** `©` (w = 734/734/740, horizontal-cut inner C). */
function copyright(m: Metrics, x0: number): Body {
  const d = bodyW(m, 734, 734, 740);
  const sd = heavier(m, (k) => k.stem, 0.78, -0.18);
  const th = heavier(m, (k) => k.thin, 0.76, -0.18);
  const outerBox: Box = { x0, x1: x0 + d, y0: -m.capO, y1: m.cap + m.capO };
  const pad = d * 0.23;
  const cBox: Box = { x0: x0 + pad, x1: x0 + d - pad * 0.88, y0: -m.capO + pad, y1: m.cap + m.capO - pad };
  const cSd = heavier(m, (k) => k.stem, 0.86, -0.18);
  const cTh = heavier(m, (k) => k.thin, 0.84, -0.18);
  return { strokes: [loop(m, outerBox, inset(outerBox, sd, th)), openRound(m, cBox, cSd, cTh, 'bowl')], x1: outerBox.x1 };
}

/** `®` (`w = 476/476/525`, crisp open inner `R` counter through 700). */
function registered(m: Metrics, x0: number): Body {
  const d = bodyW(m, 476, 476, 525);
  const h = byW(m, 476, 476, 519);
  const y1 = byW(m, 722, 722, 725);
  const y0 = y1 - h;
  const sd = heavier(m, (k) => k.stem, 0.60, -0.125) + 7.2 * m.light;
  const th = heavier(m, (k) => k.thin, 0.62, -0.11) + 6.4 * m.light;
  const outerBox: Box = { x0, x1: x0 + d, y0, y1 };

  const rX0 = x0 + bodyW(m, 143, 138, 149);
  const rY0 = byW(m, 368, 368, 343);
  const rY1 = byW(m, 603, 603, 597);
  const rS = heavier(m, (k) => k.stem, 0.66, -0.155) + 6.4 * m.light;
  const rT = heavier(m, (k) => k.thin, 0.60, -0.125) + 6.0 * m.light;
  const rBowlR = x0 + bodyW(m, 350, 355, 388);
  const yBowlBot = byW(m, 457, 452, 424);
  const rStem = stem(rX0, rY0, rY1, rS);
  const rBowl = ends(plate(m, rX0 + rS * 0.5, yBowlBot, rY1, rBowlR, rT, rS, 0.64, 0.88), ['buried', 1], ['buried', 1]);
  const xFootL = x0 + bodyW(m, 303, 295, 307);
  const xFootR = x0 + bodyW(m, 352, 357, 393);
  const xLegTopL = x0 + bodyW(m, 257, 258, 270);
  const xLegTopR = x0 + bodyW(m, 304, 316, 347);
  const yLegTop = byW(m, 468, 466, 444);
  const aLeg = deg(rY0 - yLegTop, xFootR - xLegTopR);
  const rLeg: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xLegTopR, yLegTop, aLeg), r: S(xLegTopL, yLegTop, aLeg), line: true, round: 0, joint: 'buried', meets: 2 },
      { l: S(xFootR, rY0, aLeg), r: S(xFootL, rY0, aLeg), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const circlePen = { ...m, t: 0.562, ti: 0.565 };
  return { strokes: [loop(circlePen, outerBox, inset(outerBox, sd, th)), rStem, rBowl, rLeg], x1: outerBox.x1 };
}

function trademark(m: Metrics, x0: number): Body {
  const h = m.cap * 0.52;
  const y1 = m.cap;
  const y0 = y1 - h;
  const s = heavier(m, (k) => k.capStem, 0.62, -0.16);
  const t = heavier(m, (k) => k.capBar, 0.60, -0.16);
  const wT = h * (0.88 + 0.06 * m.heavy);
  const gap = h * (0.18 + 0.04 * m.heavy);
  const xM0 = x0 + wT + gap;
  const wM = h * (1.14 + 0.12 * m.heavy);
  const xM1 = xM0 + wM - s;
  const cxM = xM0 + wM / 2;
  const hw = across(s * 0.88, wM / 2, h);
  return {
    strokes: [
      bar(x0, x0 + wT, y1 - t / 2, t),
      ends(stem(x0 + (wT - s) / 2, y0, y1 - t / 2, s), 'free', ['buried', 0]),
      stem(xM0, y0, y1, s),
      stem(xM1, y0, y1, s),
      ends(diagonal(xM0 + hw / 2, y1, cxM, y0, s * 0.88, { start: 0, end: 0 }), ['buried', 2], ['mitre', 5]),
      ends(diagonal(cxM, y0, xM1 + s - hw / 2, y1, s * 0.88, { start: 0, end: 0 }), ['mitre', 4], ['buried', 3]),
    ],
    x1: xM0 + wM,
  };
}

const raisedSign = (draw: (m: Metrics, x0: number) => Body) => (m: Metrics, x0: number): Body => {
  const { top, bot } = reach(m);
  const dy = m.cap * 0.50 - (top + bot) / 2;
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy).strokes, x1: b.x1 };
};

// Glyph definitions ————————————————————————————————————————————————————————

const BODIES: Record<string, (m: Metrics, x0: number) => Body> = {
  quotedbl,
  numbersign,
  dollar,
  Euro,
  sterling,
  yen,
  cent,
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
  questiondown,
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
  arrowleft,
  arrowup,
  degree,
  section,
  copyright,
  registered,
  trademark,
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
  arrowdown: { from: 'arrowup', move: 'turn', cy: (m) => m.cap / 2 },
};

const ORDER: [name: string, unicode?: number][] = [
  ['quotedbl', 0x0022],
  ['numbersign', 0x0023],
  ['dollar', 0x0024],
  ['cent', 0x00a2],
  ['sterling', 0x00a3],
  ['yen', 0x00a5],
  ['Euro', 0x20ac],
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
  ['arrowleft', 0x2190],
  ['arrowup', 0x2191],
  ['arrowright', 0x2192],
  ['arrowdown', 0x2193],
];

export const SIGNS: Glyph<Metrics>[] = ORDER.map(([name, unicode]) => ({
  name,
  ...(unicode !== undefined ? { unicode } : {}),
  draw: DRAWN[name],
}));
