/**
 * AppAutomaton Serif's two spaces: five variable axes and compile-time design proportions.
 * Metrics are fixed at three places, 400T, 600T and 600H (regular and semibold at text size, semibold
 * at headline size), with a hard >= 36.0u hairline optical floor across the 5D Flex hypercube.
 *
 * Every resolved metric is piecewise-linear in one axis or a product of at most two axes,
 * with knees strictly at master locations (`wght ∈ {400, 600}`, `APRT=40`, `CNTR=50`) and zero
 * mid-axis clamps, so variable font interpolation matches code evaluation with minimal braces.
 */

import type { AxisSpec, DesignSpec, Location } from '../../src/face.ts';
import type { EditorialPen } from '../../src/kit/editorial.ts';
import { archJoin } from './parts.ts';

export const AXES: AxisSpec[] = [
  {
    tag: 'wght',
    name: 'Weight',
    min: 300,
    default: 400,
    max: 700,
    stops: [
      { name: 'Light', value: 300 },
      { name: 'Regular', value: 400, elidable: true },
      { name: 'Medium', value: 500 },
      { name: 'Semibold', value: 600 },
      { name: 'Bold', value: 700 },
    ],
  },
  {
    tag: 'opsz',
    name: 'Optical size',
    min: 16,
    default: 16,
    max: 96,
    stops: [
      { name: 'Text', value: 16, elidable: true },
      { name: 'Headline', value: 96 },
    ],
  },
  {
    tag: 'GRAD',
    name: 'Grade',
    min: -100,
    default: 0,
    max: 100,
    stops: [{ name: 'Normal', value: 0, elidable: true }],
  },
  {
    tag: 'APRT',
    name: 'Aperture',
    min: 0,
    default: 40,
    max: 100,
    stops: [
      { name: 'Closed', value: 0 },
      { name: 'Normal', value: 40, elidable: true },
      { name: 'Open', value: 100 },
    ],
  },
  {
    tag: 'CNTR',
    name: 'Contrast',
    min: 0,
    default: 50,
    max: 100,
    stops: [
      { name: 'Low', value: 0 },
      { name: 'Normal', value: 50, elidable: true },
      { name: 'High', value: 100 },
    ],
  },
];

export interface Design {
  xHeight: number;
  capHeight: number;
  ascender: number;
  descender: number;
  /** Tension of outer editorial curves (0.58: sculptural fullness). */
  superness: number;
  /** Extra counter firmness relative to outer contour. */
  firmness: number;
  /** Broad-nib lowercase counter stress, degrees counter-clockwise. */
  stress: number;
  /** Broad-nib capital counter stress, degrees counter-clockwise. */
  capStress: number;
  /** Terminal cut factor: 0 level ... 1 square to stroke. */
  terminal: number;
  /** Neck scale factor for stem-curve joints. */
  neck: number;
  width: number;
  spacing: number;
  overshoot: number;
}

export const DESIGN: Design = {
  xHeight: 530,
  capHeight: 702,
  ascender: 761,
  descender: 197,
  superness: 0.575,
  firmness: 1,
  stress: 3.5,
  capStress: 2.8,
  terminal: 0.25,
  neck: 1,
  width: 1,
  spacing: 1,
  overshoot: 10,
};

export const DESIGN_SPECS: DesignSpec<Design>[] = [
  { key: 'xHeight', name: 'x-height', min: 480, max: 580, step: 1 },
  { key: 'capHeight', name: 'cap height', min: 660, max: 740, step: 1 },
  { key: 'ascender', name: 'ascender', min: 720, max: 820, step: 1 },
  { key: 'descender', name: 'descender', min: 160, max: 250, step: 1 },
  { key: 'superness', name: 'superness', min: 0.54, max: 0.68, step: 0.005 },
  { key: 'firmness', name: 'firmness', min: 0, max: 2, step: 0.05 },
  { key: 'stress', name: 'stress', min: 0, max: 16, step: 0.5 },
  { key: 'capStress', name: 'cap stress', min: 0, max: 12, step: 0.5 },
  { key: 'terminal', name: 'terminal', min: 0, max: 1, step: 0.01 },
  { key: 'neck', name: 'neck', min: 0.75, max: 1.35, step: 0.01 },
  { key: 'width', name: 'width', min: 0.85, max: 1.15, step: 0.005 },
  { key: 'spacing', name: 'spacing', min: 0.75, max: 1.35, step: 0.01 },
  { key: 'overshoot', name: 'overshoot', min: 0, max: 18, step: 1 },
];

export interface Metrics extends EditorialPen {
  xh: number;
  cap: number;
  asc: number;
  desc: number;
  o: number;
  capO: number;
  /** Primary stem & bowl weights (fixed at 400T / 600T / 600H). */
  stem: number;
  bowl: number;
  thin: number;
  bar: number;
  capStem: number;
  capBowl: number;
  capThin: number;
  capBar: number;
  /** Monotonic horizontal bar thickness for dashes and math signs (never uses `thin`). */
  punctBar: number;
  /** Editorial serif geometry (thin flat rails + deep parabolic brackets). */
  serifH: number;
  capSerifH: number;
  bracket: number;
  capBracket: number;
  serifOH: number;
  capSerifOH: number;
  /** Oblique lowercase head-wedge dimensions (l/n). */
  wedgeOH: number;
  wedgeH: number;
  wedgeDrop: number;
  wedgeUnder: number;
  wedgeCrest: number;
  /** Joint neck targets and spring parameters. */
  archNeck: number;
  bowlNeck: number;
  legNeck: number;
  join: number;
  crotch: number;
  /** Curve tensions and broad-nib stress. */
  t: number;
  ti: number;
  stress: number;
  capStress: number;
  term: number;
  /** Optical sidebearings (measured outside serif tips on straight stems, outside bowls on rounds). */
  sb: number;
  rb: number;
  capSb: number;
  capRb: number;
  /** Core horizontal widths (stem-to-stem counters and round envelopes). */
  counter: number;
  capCounter: number;
  oWidth: number;
  capOWidth: number;
  /** Round dot diameter (i, j), punctuation point (. , : ; ! ?), and quote bulb/drop. */
  dotD: number;
  dotTop: number;
  point: number;
  quoteD: number;
  quoteDrop: number;
  wordSpace: number;
  /** The design's spacing slider, 1 as drawn. */
  track: number;
  /** Normalized axis coordinates (piecewise-linear with knees at master locations). */
  heavy: number;
  light: number;
  display: number;
  apLow: number;
  apHigh: number;
  cLow: number;
  cHigh: number;
  /** Grade shift per edge in font units. */
  grade: number;
  /** Tabular cell (`tnum` & math operators) and default figure width reference. */
  tabular: number;
  figure: number;
  markGap: number;
  /** Same location evaluated at Semibold (wght=600) and Bold (wght=700) for linear helpers. */
  semi: Metrics;
  bold: Metrics;
}

/**
 * Piecewise-linear `f(m) * a + b * heavy * f(m.semi)` so weight adjustments remain strictly
 * linear on `[400, 600]` and `[600, 700]` (matching `masters.ts` knees).
 */
export const heavier = (m: Metrics, f: (k: Metrics) => number, a: number, b: number): number =>
  f(m) * a + b * m.heavy * f(m.semi);

export const gradeShift = (m: Metrics): number => m.grade;

const ramp = (x: number, x0: number, x1: number, y0: number, y1: number): number =>
  y0 + ((Math.max(x0, Math.min(x1, x)) - x0) / (x1 - x0)) * (y1 - y0);

/** Piecewise-linear on [300, 400] and [400, 700], passing exactly through (300, a), (400, b), and (600, c). */
export const byWeight = (w: number, a: number, b: number, c: number, _d?: number): number =>
  w <= 400 ? ramp(w, 300, 400, a, b) : b + ((Math.min(700, w) - 400) / 200) * (c - b);

export function resolve(loc: Location, d: Design, withRefs = true): Metrics {
  const w = loc.wght ?? 400;
  const z = ramp(loc.opsz ?? 16, 16, 96, 0, 1);
  // Piecewise-linear weight progress: 0 at 300..400, 1.0 at 600 (Semibold), 1.25 at 700 (Bold).
  const heavy = byWeight(w, 0, 0, 1, 1.25);
  const light = byWeight(w, 1, 0, 0, 0);
  const aprt = loc.APRT ?? 40;
  const apLow = ramp(40 - aprt, 0, 40, 0, 1);
  const apHigh = ramp(aprt - 40, 0, 60, 0, 1);
  const cntr = loc.CNTR ?? 50;
  const cLow = ramp(50 - cntr, 0, 50, 0, 1);
  const cHigh = ramp(cntr - 50, 0, 50, 0, 1);

  // Stems & bowls fixed at 400T (92/96/96/107), 600T (169/166/178/189), 600H (161/159/170/181).
  const stem = byWeight(w, 64, 92, 169, 190) - z * byWeight(w, 2, 4, 8, 10);
  const bowl = byWeight(w, 67, 96, 166, 186) - z * byWeight(w, 2, 4, 7, 9);
  const capStem = byWeight(w, 68, 96, 178, 198) - z * byWeight(w, 2, 4, 8, 10);
  const capBowl = byWeight(w, 76, 107, 189, 208) - z * byWeight(w, 2, 4, 8, 10);

  // Hairlines with hard >= 36.0u optical floor across all 5D Flex hypercube corners.
  // Default CNTR=50: Text 42 -> 52 -> 67 -> 71; Headline 37.5 -> 38.5 -> 39.0 -> 40.0.
  const thin =
    byWeight(w, 42, 52, 67, 71) -
    z * byWeight(w, 4.5, 13.5, 28, 31) +
    cLow * byWeight(w, 6, 14, 34, 38) -
    cHigh * byWeight(w, 5.5, 6.5, 7.5, 8) +
    cHigh * z * 5.0;
  const capThin = thin + byWeight(w, 2, 3, 4, 4.5) + z * byWeight(w, 1, 1.5, 2, 2.5);
  const bar =
    byWeight(w, 40, 48, 60, 64) -
    z * byWeight(w, 3, 6, 16, 18) +
    cLow * byWeight(w, 4, 10, 22, 26) -
    cHigh * byWeight(w, 2, 4, 6, 7) +
    cHigh * z * 4;
  const capBar =
    byWeight(w, 38, 46, 68, 74) -
    z * byWeight(w, 3, 6, 13, 15) +
    cLow * byWeight(w, 4, 10, 22, 26) -
    cHigh * byWeight(w, 2, 4, 6, 7) +
    cHigh * z * 3;

  // Strictly monotonic punctuation/math bar weight across wght at every opsz.
  const punctBar = byWeight(w, 52, 64, 84, 92) - z * byWeight(w, 6, 12, 26, 28);

  // Crisp serifs: thin flat rails (35/39u at 400T, 61/63u at 600T, 36/38u at 600H) + deep parabolic brackets.
  const serifH =
    byWeight(w, 26, 35, 61, 66) -
    z * byWeight(w, 4, 10, 25, 28) +
    cLow * byWeight(w, 4, 8, 14, 16) -
    cHigh * 3;
  const capSerifH =
    byWeight(w, 29, 39, 63, 68) -
    z * byWeight(w, 5, 11, 25, 28) +
    cLow * byWeight(w, 4, 8, 14, 16) -
    cHigh * 3;
  const bracket =
    byWeight(w, 50, 57, 57, 54) -
    z * byWeight(w, 10, 12, 16, 16) -
    cLow * byWeight(w, 6, 10, 14, 16);
  const capBracket =
    byWeight(w, 66, 73, 69, 66) -
    z * byWeight(w, 4, 4, 0, 0) -
    cLow * byWeight(w, 8, 12, 16, 18);
  const serifOH = byWeight(w, 80, 77, 62, 58) - z * byWeight(w, 8, 8, 4, 4);
  const capSerifOH = byWeight(w, 106, 102, 83, 78) - z * byWeight(w, 10, 10, 6.5, 6);

  // Oblique lowercase head-wedge (l/n: 400T oh=73 h=21 drop=50 under=106; 600T 59/34/41/129; 600H 58/25/47/102).
  const wedgeOH = byWeight(w, 76, 73, 59, 55) - z * byWeight(w, 6, 6, 1, 1);
  const wedgeH =
    byWeight(w, 18, 21, 34, 37) -
    z * byWeight(w, 2, 4, 9, 10) +
    cLow * byWeight(w, 3, 5, 8, 10);
  const wedgeDrop = byWeight(w, 52, 50, 41, 39) + z * byWeight(w, 2, 4, 6, 6);
  const wedgeUnder = byWeight(w, 98, 106, 129, 134) - z * byWeight(w, 6, 12, 27, 29);
  const wedgeCrest = byWeight(w, 10, 10, 14, 14) - z * byWeight(w, 0, 0, 4, 4);

  // Vertical rhythm (400T: 530, 600T: 546, 600H: 534; asc 761 -> 783; desc -197 -> -212).
  const xh = d.xHeight + byWeight(w, -4, 0, 16, 20) - z * byWeight(w, 0, 0, 12, 15);
  const cap = d.capHeight;
  const asc = d.ascender + 22 * z;
  const desc = -(d.descender + 15 * z);

  // Sidebearings (n/o: 40/34/22; H/I: 34/32/27; O/C: 43/36/28).
  const sb = (byWeight(w, 44, 40, 34, 32) - z * byWeight(w, 14, 14, 12, 12)) * d.spacing;
  const rb = sb;
  const capSb = (byWeight(w, 36, 34, 32, 31) - z * byWeight(w, 6, 6, 5, 5)) * d.spacing;
  const capRb = (byWeight(w, 46, 43, 36, 34) - z * byWeight(w, 10, 10, 8, 8)) * d.spacing;

  // High-economy editorial counters & round envelopes.
  const counter = (byWeight(w, 266, 240, 173, 158) - z * byWeight(w, 6, 6, 2, 2)) * d.width;
  const capCounter = (byWeight(w, 404, 371, 272, 250) + z * byWeight(w, -6, -6, 7, 8)) * d.width;
  const oWidth = (byWeight(w, 468, 492, 556, 570) - z * byWeight(w, 12, 14, 19, 20)) * d.width;
  const capOWidth = (byWeight(w, 646, 662, 691, 698) - z * byWeight(w, 10, 10, 13, 14)) * d.width;

  // Curve tensions & stress.
  const t = d.superness + 0.008 * z;
  const ti = t + d.firmness * byWeight(w, 0.01, 0.014, 0.02, 0.022);

  // Joint neck targets scale with thin/contrast so arches & bowls carve crisp editorial crotches.
  const archNeck = (byWeight(w, 28, 38, 52, 56) - z * byWeight(w, 2, 6, 14, 16) + cLow * byWeight(w, 4, 10, 20, 22)) * d.neck;
  const bowlNeck = (byWeight(w, 32, 42, 54, 58) - z * byWeight(w, 2, 6, 14, 16) + cLow * byWeight(w, 4, 10, 20, 22)) * d.neck;
  const legNeck = stem * 0.72 * d.neck;

  const dotD = byWeight(w, 104, 132, 178, 190) - z * byWeight(w, 4, 4, 3, 4);
  const dotTop = byWeight(w, 738, 745, 775, 780) - z * byWeight(w, 4, 4, 8, 8);
  const point = byWeight(w, 118, 146, 201, 212) - z * byWeight(w, 6, 8, 11, 12);
  const quoteD = byWeight(w, 114, 140, 180, 190) - z * byWeight(w, 6, 8, 10, 10);
  const quoteDrop = byWeight(w, 100, 110, 118, 120) - z * byWeight(w, 4, 6, 8, 8);

  const m: Omit<Metrics, 'tabular' | 'figure' | 'markGap' | 'semi' | 'bold'> = {
    xh,
    cap,
    asc,
    desc,
    o: d.overshoot,
    capO: d.overshoot,
    stem,
    bowl,
    thin,
    bar,
    capStem,
    capBowl,
    capThin,
    capBar,
    punctBar,
    serifH,
    capSerifH,
    bracket,
    capBracket,
    serifOH,
    capSerifOH,
    wedgeOH,
    wedgeH,
    wedgeDrop,
    wedgeUnder,
    wedgeCrest,
    archNeck,
    bowlNeck,
    legNeck,
    join: 0,
    crotch: xh * (byWeight(w, 0.67, 0.65, 0.61, 0.6) - 0.015 * z),
    t,
    ti,
    stress: d.stress * (1 - 0.45 * z),
    capStress: d.capStress * (1 - 0.45 * z),
    term: d.terminal,
    sb,
    rb,
    capSb,
    capRb,
    counter,
    capCounter,
    oWidth,
    capOWidth,
    dotD,
    dotTop,
    point,
    quoteD,
    quoteDrop,
    track: d.spacing,
    wordSpace: byWeight(w, 244, 232, 224, 218) - 34 * z,
    heavy,
    light,
    display: z,
    apLow,
    apHigh,
    cLow,
    cHigh,
    // Grade: optical weight compensation without changing advances.
    grade: ((loc.GRAD ?? 0) / 100) * byWeight(w, 3.5, 4.5, 4.2, 4.0),
  };

  m.join = archJoin(m, 0, m.stem + m.counter);

  // Tabular cell width for `tnum` figures, currency & math operators (0 = 635/671/652).
  const tabular = (byWeight(w, 615, 635, 671, 682) - z * byWeight(w, 14, 16, 19, 20)) * d.width;
  const figure = tabular - 2 * capRb;
  const out = { ...m, tabular, figure, markGap: sb * 1.25 + stem * 0.2 } as Metrics;
  if (withRefs) {
    out.semi = w === 600 ? out : resolve({ ...loc, wght: 600 }, d, false);
    out.bold = w === 700 ? out : resolve({ ...loc, wght: 700 }, d, false);
  } else {
    out.semi = out;
    out.bold = out;
  }
  return out;
}
