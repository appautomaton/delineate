/**
 * AppAutomaton Serif's editorial anatomy parts: binds the unified single-stroke primitives of
 * `src/kit/editorial.ts` and `src/kit/anatomy.ts` to AppAutomaton Serif's metrics.
 */

import { sidePoints, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import * as kit from '../../src/kit/anatomy.ts';
import * as ed from '../../src/kit/editorial.ts';
import { S, oval, rib, turn, type Box, type Oval } from '../../src/kit/shapes.ts';
import type { Metrics } from './space.ts';

// Aperture ——————————————————————————————————————————————————————————————————

const OPENS = {
  bowl: { at: 0, heavy: 0, disp: 0 },
  e: { at: 5.5, heavy: 2.0, disp: 0 },
  s: { at: -1.5, heavy: 1.5, disp: 1.5 },
  loop: { at: 4.0, heavy: 2.0, disp: 0 },
};

export function theta(m: Metrics, kind: keyof typeof OPENS = 'bowl'): number {
  const k = OPENS[kind];
  return 24 + k.at + 7.5 * m.apHigh - 3.8 * m.apLow - (2.0 - k.heavy) * m.heavy - (1.8 - k.disp) * m.display;
}

// Joint necks & arches ——————————————————————————————————————————————————————

export const neck = (m: Pick<Metrics, 'stem' | 'archNeck' | 'bowlNeck' | 'legNeck'>, kind: 'arch' | 'bowl' | 'leg', stem = m.stem): number =>
  ((kind === 'arch' ? m.archNeck : kind === 'bowl' ? m.bowlNeck : m.legNeck) * stem) / m.stem;

type ArchMetrics = Pick<
  Metrics,
  'stem' | 'counter' | 'crotch' | 'xh' | 'o' | 'thin' | 'heavy' | 'light' | 'display' | 'cLow' | 'cHigh' | 'archNeck' | 'bowlNeck' | 'legNeck' | 't' | 'ti' | 'stress' | 'term' | 'wedgeCrest'
>;

export function spring(m: Pick<Metrics, 'stem' | 'crotch' | 'join'>, xe: number, y = m.crotch, o: { stem?: number; join?: number } = {}): Rib {
  const s = o.stem ?? m.stem;
  return kit.spring({ join: o.join ?? m.join }, xe, y, {
    lean: 86 - (8 * (s - 64)) / 126,
    inner: 88,
    rise: 0.22,
  });
}

function drawArch(m: ArchMetrics, x0: number, xr: number, leg: number, legTop: number, join: number): Stroke {
  const xe = x0 + m.stem;
  const top = m.xh + m.o;
  // n/h/m arch crown thickness (`74u` 400T, `110u` 600T, `96u` 600H), strictly bilinear.
  const archThin = m.thin + 22 + 21 * m.heavy + 14 * m.heavy * m.display - 8 * m.light - 18 * m.cLow - 8 * m.cHigh;
  const ySpring = m.xh * (0.778 - 0.005 * m.heavy + 0.004 * m.display);
  const yOuterNotch = ySpring + 29;
  const xIn = xe + (xr - xe) * (0.61 - 0.03 * m.heavy);
  const xOut = xe + (xr + leg - xe) * (0.578 - 0.018 * m.heavy);
  const yLegIn = legTop - (7 + 9 * m.heavy - 4 * m.heavy * m.display);
  const inAng = 38 - 10 * m.heavy + 4 * m.heavy * m.display;
  const outAng = 48 - 6 * m.heavy;
  const ti = m.ti + 2 * (m.ti - m.t);
  return {
    role: 'arch',
    fair: false,
    ribs: [
      {
        l: S(xe - join * 0.42, yOuterNotch - 6, outAng, 0.52),
        r: S(xe - 0.5, ySpring, inAng, 0.54),
        round: 0,
        joint: 'spring',
      },
      { l: S(xOut, top, 0, m.t + 0.02, m.t), r: S(xIn, top - archThin, 0, ti, ti) },
      { l: S(xr + leg, legTop, 270, undefined, m.t + 0.02), r: S(xr, yLegIn, 270, undefined, ti), line: true },
      rib(xr + leg / 2, 0, 270, leg, { joint: 'free', terminal: 'stem' }),
    ],
  };
}

export interface ArchFrom {
  leg?: number;
  legTop?: number;
  beside?: Stroke;
}

/** Smooth piecewise-bilinear arch join depth fixed at 400T/600T/600H (zero nonlinear 3D clamp!). */
export function archJoin(m: ArchMetrics, _x0: number, _xr: number, _o: ArchFrom = {}): number {
  return m.stem * 0.455 + m.display * (4 + 62 * m.heavy) - 6 * m.cLow + 4 * m.cHigh;
}

export function arch(m: ArchMetrics, x0: number, xr: number, o: ArchFrom = {}): Stroke {
  return drawArch(m, x0, xr, o.leg ?? m.stem, o.legTop ?? m.xh * 0.713, archJoin(m, x0, xr, o));
}

// Bowls & plates ————————————————————————————————————————————————————————————

/** Asymmetric broad-nib closed bowl using `asymLoop` with equalized top/bottom hairlines. */
export function editorialLoop(m: Metrics, outer: Box, side: number, thin: number, opts: ed.AsymLoopOptions = {}): Stroke {
  const inner = kit.inset(outer, side, thin);
  const stress = opts.innerStress ?? m.stress;
  const ryi = Math.max(0, (inner.y1 - inner.y0) / 2);
  const skew = ryi * Math.tan((stress * Math.PI) / 180) * 0.24;
  return ed.asymLoop(m, outer, inner, {
    innerStress: stress,
    outQ: opts.outQ ?? [m.t, m.t, m.t, m.t],
    inQ: opts.inQ ?? [m.ti, m.ti, m.ti, m.ti],
    apexShift: opts.apexShift ?? [-skew, skew],
    sideShift: opts.sideShift ?? [0, 0],
  });
}

/**
 * Smooth piecewise-bilinear right-joining bowl (`d`, `q`, `a.ss02`, `g.ss01`):
 * broad-nib thick bottom (`69/106/94u`), slender top (`46/62/49u`), lowered outer left belly
 * (`0.455h`), and raised inner left counter (`0.522..0.548h`).
 */
export function bowlRight(
  m: Metrics,
  x0: number,
  xs: number,
  o: { xh?: number; y0?: number; y1?: number; stem?: number; side?: number; thin?: number; botThin?: number; stress?: number } = {},
): Stroke {
  const xh = o.xh ?? m.xh;
  const y0 = o.y0 ?? -m.o;
  const y1 = o.y1 ?? xh + m.o;
  const h = y1 - y0;
  const stem = o.stem ?? m.stem;
  const wBowl = xs - x0;
  const side = o.side ?? m.bowl * (0.96 + 0.075 * m.heavy - 0.03 * m.heavy * m.display);
  const topThin = o.thin ?? m.thin * 0.90 + 3 * m.heavy + 10 * m.heavy * m.display;
  const botThin = o.botThin ?? m.thin + 17 + 22 * m.heavy + 16 * m.heavy * m.display - 10 * m.light - 16 * m.cLow - 8 * m.cHigh;
  const xInL = x0 + side;
  const cxBotOut = x0 + wBowl * (0.562 - 0.008 * m.heavy);
  const cxTopOut = x0 + wBowl * (0.702 + 0.042 * m.heavy - 0.02 * m.heavy * m.display);
  const cxBotIn = xInL + (xs - xInL) * (0.545 + 0.095 * m.heavy);
  const cxTopIn = xInL + (xs - xInL) * (0.55 + 0.045 * m.heavy);
  const yLeftOut = y0 + h * 0.455;
  const yLeftIn = y0 + h * (0.522 + 0.025 * m.heavy);
  const deep = xs + stem * 0.62;
  const cyRightOut = y0 + h * 0.49;
  const cyRightIn = y0 + h * 0.48;
  const tOut = m.t - 0.012 * (1 - m.heavy);
  return {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(cxBotIn, y0 + botThin, 0, m.ti), r: S(cxBotOut, y0, 0, tOut) },
      { l: S(xs, cyRightIn, 90, 0.72, 0.72), r: S(deep, cyRightOut, 90, tOut), joint: 'buried' },
      { l: S(cxTopIn, y1 - topThin, 180, m.ti), r: S(cxTopOut, y1, 180, tOut) },
      { l: S(xInL, yLeftIn, 270, m.ti), r: S(x0, yLeftOut, 270, tOut) },
    ],
  };
}

/**
 * 180°-rotated broad-nib bowl springing out of a stem on its LEFT (`p`): places the thick
 * broad-nib crown at the top (`67/106/96u`) and slender curve at the bottom (`46/64/42u`),
 * with exact rotational symmetry between `d` and `p`.
 */
export function bowlLeft(
  m: Metrics,
  xs: number,
  x1: number,
  o: { xh?: number; y0?: number; y1?: number; stem?: number; side?: number; thin?: number; botThin?: number; stress?: number } = {},
): Stroke {
  const stemW = o.stem ?? m.stem;
  const y0 = o.y0 ?? -m.o;
  const y1 = o.y1 ?? (o.xh ?? m.xh) + m.o;
  const mirrored = bowlRight(m, xs + stemW - (x1 - xs), xs, o);
  return turn({ strokes: [mirrored], advance: 0 }, xs + stemW / 2, (y0 + y1) / 2).strokes[0];
}

/** Smooth piecewise-bilinear lower bowl foot spring (`a`, `ae`) with zero nonlinear bisection jump. */
export function footed(m: Metrics, bowl: Stroke, xs: number, y: number, stem = m.stem): Stroke {
  const j = stem * (0.46 + 0.14 * m.display);
  return {
    ...bowl,
    ribs: [
      ...bowl.ribs,
      {
        l: S(xs - 0.5, y, 76, 0.56),
        r: S(xs + j * 0.72, y - j * 0.28, 72, 0.52),
        round: 0,
        joint: 'spring',
        meets: 0,
      },
    ],
  };
}

export function plate(m: Metrics, xStem: number, y0: number, y1: number, x1: number, thin: number, side: number, round = 0.6, inner = 0.86): Stroke {
  return kit.plate(m, xStem, y0, y1, x1, thin, side, round, inner);
}

// Sculpted serifs & head-wedges ————————————————————————————————————

export const footSerif = ed.footSerif;
export const headSerif = ed.headSerif;
export const armBeak = ed.beakSerif;

/** Convenience helper for standard lowercase foot serif with optional neighbor overhang clamps. */
export function lcFoot(
  m: Metrics,
  x0: number,
  stemW: number,
  meets: number,
  opts: { left?: number; right?: number; maxLeftOH?: number; maxRightOH?: number; y0?: number; bracket?: number; height?: number } = {},
): Stroke {
  return footSerif(x0, x0 + stemW, opts.y0 ?? 0, {
    height: opts.height ?? m.serifH,
    bracket: opts.bracket ?? m.bracket,
    left: opts.left ?? m.serifOH,
    right: opts.right ?? m.serifOH,
    maxLeftOH: opts.maxLeftOH,
    maxRightOH: opts.maxRightOH,
    meets,
  });
}

/** Convenience helper for standard capital foot serif. */
export function capFoot(
  m: Metrics,
  x0: number,
  stemW: number,
  meets: number,
  opts: { left?: number; right?: number; maxLeftOH?: number; maxRightOH?: number; y0?: number; bracket?: number; height?: number } = {},
): Stroke {
  return footSerif(x0, x0 + stemW, opts.y0 ?? 0, {
    height: opts.height ?? m.capSerifH,
    bracket: opts.bracket ?? m.capBracket,
    left: opts.left ?? m.capSerifOH,
    right: opts.right ?? m.capSerifOH,
    maxLeftOH: opts.maxLeftOH,
    maxRightOH: opts.maxRightOH,
    meets,
  });
}

/** Convenience helper for standard capital head serif. */
export function capHead(
  m: Metrics,
  x0: number,
  stemW: number,
  meets: number,
  opts: { left?: number; right?: number; maxLeftOH?: number; maxRightOH?: number; y1?: number; slope?: number; slopeL?: number; slopeR?: number; bracket?: number } = {},
): Stroke {
  return headSerif(x0, x0 + stemW, opts.y1 ?? m.cap, {
    height: m.capSerifH,
    bracket: opts.bracket ?? m.capBracket,
    left: opts.left ?? m.capSerifOH,
    right: opts.right ?? m.capSerifOH,
    maxLeftOH: opts.maxLeftOH,
    maxRightOH: opts.maxRightOH,
    slope: opts.slope,
    slopeL: opts.slopeL,
    slopeR: opts.slopeR,
    meets,
  });
}

/**
 * Unified piecewise-bilinear lowercase head-wedge calibration shared by `wedgedStem`, `lcWedge`,
 * `u`, and `j`: eliminates any flat-top shovel step (`flatTop = 15 + 10*heavy`, `drop = 26 + 18*heavy`)
 * and gives every lowercase/ascender stem one unbroken oblique rise + concave parabolic underside.
 */
export function wedgeDefaults(m: Metrics): { overhang: number; height: number; drop: number; underDrop: number; flatTop: number } {
  return {
    overhang: m.wedgeOH,
    height: 24 + 15 * m.heavy - 10 * m.heavy * m.display - 3 * m.light - 3 * m.display + 5 * m.cLow,
    drop: 34 + 12 * m.heavy,
    underDrop: 108 + 30 * m.heavy - 18 * m.display,
    flatTop: 15 + 10 * m.heavy,
  };
}

/**
 * Beveled vertical stem paired with `lcWedge`: its right wall rises cleanly to `yCrest`, while
 * its left corner drops beneath the oblique top flag of `lcWedge` so zero square corner protrudes.
 */
export function wedgedStem(
  m: Metrics,
  xWall: number,
  y0: number,
  yCrest: number,
  stemW: number,
  opts: { overhang?: number; drop?: number; flatTop?: number } = {},
): Stroke {
  const def = wedgeDefaults(m);
  const oh = opts.overhang ?? def.overhang;
  const drop = opts.drop ?? def.drop;
  const flatTop = opts.flatTop ?? def.flatTop;
  const run = oh + (stemW - flatTop);
  const leftDrop = drop * ((stemW - flatTop) / run) + 2;
  return {
    role: 'stem',
    ribs: [
      rib(xWall + stemW / 2, y0, 90, stemW, { line: true, joint: 'free', terminal: 'stem' }),
      {
        l: S(xWall, yCrest - leftDrop, 90),
        r: S(xWall + stemW, yCrest, 90),
        joint: 'free',
        terminal: 'stem',
      },
    ],
  };
}

/** Oblique lowercase head-wedge reaching exact `yCrest` with concave parabolic underside. */
export function lcWedge(
  m: Metrics,
  xWall: number,
  yCrest: number,
  stemW: number,
  meets: number,
  opts: { overhang?: number; height?: number; drop?: number; underDrop?: number; flatTop?: number } = {},
): Stroke {
  const def = wedgeDefaults(m);
  return ed.headWedge(m, xWall, yCrest, stemW, {
    overhang: opts.overhang ?? def.overhang,
    height: opts.height ?? def.height,
    drop: opts.drop ?? def.drop,
    underDrop: opts.underDrop ?? def.underDrop,
    flatTop: opts.flatTop ?? def.flatTop,
    meets,
  });
}

// Straight legs ——————————————————————————————————————————————————————————————

const heading = (x0: number, y0: number, x1: number, y1: number): number => (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;

/** A straight leg from (xl, yl)–(xr, yr), buried in stroke `meets`, down to a level cut on the baseline. */
export function landing(xl: number, yl: number, xr: number, yr: number, footL: number, footR: number, meets: number): Stroke {
  const aL = heading(xl, yl, footL, 0);
  const aR = heading(xr, yr, footR, 0);
  return {
    role: 'diagonal',
    ribs: [
      { l: S(xr, yr, aR), r: S(xl, yl, aL), line: true, round: 0, joint: 'buried', meets },
      { l: S(footR, 0, aR), r: S(footL, 0, aL), round: 0, joint: 'free', terminal: 'diagonal' },
    ],
  };
}

/**
 * Where the upper edge of `K`'s and `k`'s leg leaves the arm's lower edge: the leg starts in the
 * stem at (xl, yl), nine tenths as wide as it lands, and the arm's edge passes (xa, ya) at `slope`
 * units across for each unit up.
 */
export function legCrotch(xl: number, yl: number, footL: number, footR: number, xa: number, ya: number, slope: number): { x: number; y: number } {
  const run = (footR - (xl + (footR - footL) * 0.9)) / yl;
  const y = (footR - xa + ya * slope) / (slope + run);
  return { x: footR - run * y, y };
}

// Round dots & editorial teardrop punctuation ———————————————————————————————

/**
 * A circle (`i`, `j`, `.`, `:`, `!`, `?`, `•`) as one stroke. Its two ends are chords 14 units tall
 * on the circle itself: under half a unit off the round, and wide enough that no grade closes them.
 */
export function roundDot(_m: Metrics, cx: number, y0: number, diameter: number): Stroke {
  const r = diameter / 2;
  const cy = y0 + r;
  const half = 7;
  const lean = Math.asin(half / r);
  const dx = r * Math.cos(lean);
  const deg = 90 - (lean * 180) / Math.PI;
  // The handle of a circular arc, as a share of the way to where its tangents meet.
  const arc = Math.PI / 2 - lean;
  const k = ((4 / 3) * Math.tan(arc / 4)) / Math.tan(arc / 2);
  return {
    role: 'dot',
    fair: false,
    evenEnds: true,
    ribs: [
      { l: S(cx - dx, cy + half, deg, k), r: S(cx - dx, cy - half, -deg, k), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(cx, cy + r, 0, k), r: S(cx, cy - r, 0, k) },
      { l: S(cx + dx, cy + half, -deg, k), r: S(cx + dx, cy - half, deg, k), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };
}

/**
 * The open round of `c` and the cent: the upper end swells out of a thin crown and is cut level,
 * as `a`'s and `f`'s are; the lower end lifts out of a full belly and is cut level under it.
 */
export function openRound(m: Metrics, box: Box, side: number, thin: number): Stroke {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const endW = 86 + 40 * m.heavy - 8 * m.heavy * m.display - 14 * m.light;
  const xEnd = box.x1 - (6 + 1 * m.heavy + 8 * m.display);
  const yEnd = box.y0 + h * (0.672 - 0.03 * m.heavy + 0.02 * m.heavy * m.display + 0.025 * m.apHigh - 0.015 * m.apLow);
  const botThin = thin + 26 + 38 * m.heavy + 9 * m.heavy * m.display - 12 * m.light - 24 * m.cLow - 10 * m.cHigh;
  const cxTopOut = box.x0 + w * (0.55 - 0.008 * m.heavy);
  const cxTopIn = box.x0 + w * (0.53 - 0.006 * m.heavy);
  const cxBotOut = box.x0 + w * (0.529 - 0.012 * m.heavy + 0.009 * m.heavy * m.display);
  const cxBotIn = box.x0 + w * (0.595 + 0.036 * m.heavy + 0.016 * m.heavy * m.display);
  const yLeftOut = box.y0 + h * 0.468;
  const yLeftIn = box.y0 + h * (0.538 + 0.02 * m.heavy);
  const tail = tailEnd(m, box);
  return {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xEnd - endW, yEnd, 90, 0.6), r: S(xEnd, yEnd, 90, 0.6), round: 0, joint: 'free', terminal: 'curve' },
      { l: S(cxTopIn, box.y1 - thin, 180, m.ti), r: S(cxTopOut, box.y1, 180, m.t) },
      { l: S(box.x0 + side, yLeftIn, 270, m.ti), r: S(box.x0, yLeftOut, 270, m.t) },
      { l: S(cxBotIn, box.y0 + botThin, 0, m.ti), r: S(cxBotOut, box.y0, 0, m.t) },
      tail,
    ],
  };
}

/** The lower end `c` and `e` share: lifted out of the belly and cut level. */
export function tailEnd(m: Metrics, box: Box): Rib {
  const h = box.y1 - box.y0;
  const x = box.x1 - (box.x1 - box.x0) * (0.004 + 0.014 * m.apHigh);
  const y = box.y0 + h * (0.262 + 0.05 * m.heavy - 0.014 * m.heavy * m.display + 0.03 * m.apHigh - 0.02 * m.apLow);
  const w = 38 + 26 * m.heavy - 18 * m.heavy * m.display - 4 * m.display * (1 - m.heavy) - 6 * m.light + 8 * m.cLow;
  return { l: S(x - w, y, 58, 0.56), r: S(x, y, 68, 0.58), round: 0, joint: 'free', terminal: 'curve' };
}

/**
 * Symmetric vertical T-serif finial on middle arms (`E`, `F`): crisp vertical outer edge
 * with deep parabolic concave brackets flaring top and bottom into the horizontal middle bar.
 */
export function midBarFinial(
  xOuter: number,
  yBarCenter: number,
  barW: number,
  halfLen: number,
  tipW: number,
  meets: number,
): Stroke {
  const y0 = yBarCenter - halfLen;
  const y1 = yBarCenter + halfLen;
  const xTipIn = xOuter - tipW;
  // Strictly linear reach (zero Math.max mid-axis branch switch across wght × opsz × CNTR!).
  const reach = halfLen * 0.92 + tipW * 0.35;
  const xBarIn = xOuter - reach;
  const halfBar = barW * 0.48;
  return {
    role: 'bar',
    fair: false,
    ribs: [
      { l: S(xTipIn, y0, 90, 0.66), r: S(xOuter, y0, 90, 0.4), round: 0, joint: 'free', terminal: 'bar' },
      { l: S(xBarIn, yBarCenter - halfBar, 180, 0.4, 0.7), r: S(xOuter, yBarCenter - halfBar, 90, 0.4), line: true, meets },
      { l: S(xBarIn, yBarCenter + halfBar, 0, 0.7, 0.4), r: S(xOuter, yBarCenter + halfBar, 90, 0.4) },
      { l: S(xTipIn, y1, 90, 0.66), r: S(xOuter, y1, 90, 0.4), round: 0, joint: 'free', terminal: 'bar' },
    ],
  };
}

/** Comma and curly quotes: a round dot whose right side runs on, in one sweep, to a tip cut plumb. */
export function teardropMark(
  m: Metrics,
  x0: number,
  yBot: number,
  _opts: { quote?: boolean } = {},
): { strokes: Stroke[]; x1: number; yMin: number; yMax: number } {
  const x1 = x0 + 162 + 37 * m.heavy - 13 * m.heavy * m.display - 14 * m.light;
  const yTop = yBot + 250 + 49 * m.heavy - 19 * m.heavy * m.display - 16 * m.light;
  const d = 134 + 48 * m.heavy - 8 * m.heavy * m.display - 18 * m.light;
  const tip = 42 + 16 * m.heavy - 16 * m.heavy * m.display - 6 * m.light;
  const tail: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      { l: S(x1, yTop - d / 2, 270, 0.62), r: S(x1 - d * 0.52, yTop - d * 0.94, 280, 0.6), round: 0, joint: 'buried', meets: 0 },
      { l: S(x0, yBot, 184, 0.6), r: S(x0, yBot + tip, 192, 0.6), round: 0, joint: 'free', terminal: 'curve' },
    ],
  };
  return { strokes: [roundDot(m, x1 - d / 2, yTop - d, d), tail], x1, yMin: yBot, yMax: yTop };
}

// Editorial diagonal helpers ————————————————————————————————————————————————

export const nStemW = (m: Metrics): number => 2 * m.stem + m.counter;
export const capHStemW = (m: Metrics): number => 2 * m.capStem + m.capCounter;

/** Thick diagonal stroke (down-right in Roman/transitional serif contrast). */
export const thickDiagW = (m: Metrics, cap = false): number => (cap ? m.capStem * 0.96 : m.stem * 0.96);

/** Thin diagonal stroke (up-right in Roman/transitional serif contrast). */
export const thinDiagW = (m: Metrics, cap = false): number =>
  cap
    ? m.capThin * 0.94 + 2 * (1 - m.display)
    : m.thin * 0.96 + 2 * (1 - m.display);

/** Thinning toward a shared vertex (`v, w, A, V, W, M`) or crossing (`x, X`) at Semibold/Bold. */
export const pointThin = (m: Metrics, k = 0.14): number => k * m.heavy;

export function toPoint(s: Stroke, end: 0 | 1, share: number): Stroke {
  const i = end === 0 ? 0 : s.ribs.length - 1;
  const far = s.ribs[end === 0 ? s.ribs.length - 1 : 0];
  const across = (far.l.x + far.r.x) / 2;
  const r = s.ribs[i];
  const lInner = Math.abs(r.l.x - across) > Math.abs(r.r.x - across);
  const [inner, outer] = lInner ? [r.l, r.r] : [r.r, r.l];
  const moved = { ...inner, x: inner.x + (outer.x - inner.x) * share, y: inner.y + (outer.y - inner.y) * share };
  const ribs = [...s.ribs];
  ribs[i] = lInner ? { ...r, l: moved } : { ...r, r: moved };
  return { ...s, ribs };
}

export function crossing(s: Stroke, y: number, w: number, share: number): Stroke {
  const [a, b] = s.ribs;
  const p = { x: (a.l.x + a.r.x) / 2, y: (a.l.y + a.r.y) / 2 };
  const q = { x: (b.l.x + b.r.x) / 2, y: (b.l.y + b.r.y) / 2 };
  const t = (y - p.y) / (q.y - p.y);
  const deg = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  return { ...s, ribs: [{ ...a, line: true }, rib(p.x + (q.x - p.x) * t, y, deg, w * (1 - share), { line: true }), b] };
}

/**
 * Exact parallel-wall V-vertex (`V, v, W, w, M`): builds left down-right diagonal (`hwL` wide
 * horizontally) and right up-right diagonal (`hwR` wide horizontally) whose outer walls meet
 * cleanly at exact flat bottom apex `[xVL, xVR]` at `yBot` while each inner wall trims flush
 * against the opposite outer wall — zero protruding corner and 100% constant stroke weight.
 */
export function vVertex(
  xTL: number,
  hwL: number,
  xTR: number,
  hwR: number,
  xVL: number,
  xVR: number,
  yBot: number,
  yTop: number,
  meetsR: number,
  topStartL: Rib['joint'] = 'free',
  topEndR: Rib['joint'] = 'free',
  topMeetsL?: number,
  topMeetsR?: number,
): [Stroke, Stroke] {
  const h = yTop - yBot;
  const slL = (xTL - xVL) / h; // < 0 (going up moves left)
  const slR = (xTR - xVR) / h; // > 0 (going up moves right)
  const aL = (Math.atan2(-h, xVL - xTL) * 180) / Math.PI;
  const aR = (Math.atan2(h, xTR - xVR) * 180) / Math.PI;
  const denom = slR - slL;
  const dyL = Math.min(h - 10, Math.max(0, (xVL + hwL - xVR) / denom));
  const yCutL = yBot + dyL;
  const xCutL = xVL + hwL + slL * dyL;
  const dyR = Math.min(h - 10, Math.max(0, (xVL + hwR - xVR) / denom));
  const yCutR = yBot + dyR;
  const xCutR = xVR - hwR + slR * dyR;
  const left: Stroke = {
    role: 'diagonal',
    ribs: [
      {
        l: S(xTL + hwL, yTop, aL),
        r: S(xTL, yTop, aL),
        line: true,
        joint: topStartL,
        ...(topStartL === 'free' ? { terminal: 'diagonal' as const } : { round: 0, meets: topMeetsL }),
      },
      // Below the crotch this arm carries the whole vertex, so the pair stands on one flat cut.
      { l: S(xCutL - 1, yCutL, aL), r: S(xVL + slL * dyL, yCutL, aL), line: true },
      { l: S(xVR, yBot, aL), r: S(xVL, yBot, aL), round: 0, joint: 'free', terminal: 'diagonal' },
    ],
  };
  const right: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xCutR, yCutR, aR), r: S(xVR, yBot, aR), line: true, round: 0, joint: 'buried', meets: meetsR },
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

/**
 * R leg: crisp straight diagonal thrust from under the bowl down to `(xKnee, yKnee)`
 * with straight inner-left diagonal (`(285,306)->(454,88)->(545,0)`) and smooth right foot flare.
 */
export function curvedRLeg(
  m: Metrics,
  xJoin: number,
  yJoin: number,
  xFoot: number,
  meets: number,
): Stroke {
  const hw = m.capStem * (1.2 - 0.04 * m.heavy);
  const spurH = m.capSerifH;
  const xBotL = xFoot - hw - 36 - 4 * m.heavy;
  const xKneeL = xBotL - 82;
  const xKneeR = xKneeL + hw;
  const yKnee = 94 + 8 * m.heavy;
  const aDiag = (Math.atan2(yKnee - yJoin, xKneeL - (xJoin - hw * 0.45)) * 180) / Math.PI;
  return ed.shearedTail({
    start: ['buried', meets],
    end: ['free', 'curve'],
    fair: false,
    ribs: [
      { l: S(xJoin + hw * 0.55, yJoin, aDiag), r: S(xJoin - hw * 0.45, yJoin, aDiag), line: true, round: 0 },
      { l: S(xKneeR, yKnee + 18, aDiag, 0.62), r: S(xKneeL, yKnee, aDiag, 0.56) },
      { l: S(xFoot - 38, spurH + 14, -18, 0.56), r: S(xBotL, 0, 326, 0.54), line: true },
      { l: S(xFoot, spurH, 0, 0.5), r: S(xFoot, 0, 0, 0.5), round: 0 },
    ],
  });
}

/** Re-export core editorial primitives for direct glyph composition. */
export {
  asymLoop,
  beakedRound,
  beakedSerpentine,
  innerOverhangCap,
  lacrymalArch,
  shearedTail,
  topAnchorCut,
} from '../../src/kit/editorial.ts';
export { oval, sidePoints };
export type { Oval };
