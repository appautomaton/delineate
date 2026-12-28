/**
 * AppAutomaton Sans: design space and metric resolution.
 *
 * A wide architectural geometric-grotesque: an open x-height that stands level with the Serif's to the eye
 * and grows with weight (514 -> 522 -> 538), broad H/Cap (~1.13) and n/xH (~1.11) proportions,
 * near-circular bowls (superness 0.585), sharp rectangular dots, near-monoline contrast at
 * default CNTR 20, and strictly monotonic punctuation weights across all optical sizes.
 *
 *   AXES          wght (300–400–700), opsz (16–72), GRAD (-100–0–100), APRT (0–35–100), CNTR (0–20–100)
 *   DESIGN        compile-time identity parameters
 *   resolve(...)  every metric a glyph reads, piecewise-linear or bilinear for exact gvar interpolation
 */

import type { AxisSpec, DesignSpec, Location } from '../../src/face.ts';
import type { Pen } from '../../src/kit/anatomy.ts';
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
    max: 72,
    stops: [
      { name: 'Text', value: 16, elidable: true },
      { name: 'Headline', value: 72 },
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
    default: 35,
    max: 100,
    stops: [
      { name: 'Closed', value: 0 },
      { name: 'Normal', value: 35, elidable: true },
      { name: 'Open', value: 100 },
    ],
  },
  {
    tag: 'CNTR',
    name: 'Contrast',
    min: 0,
    default: 20,
    max: 100,
    stops: [
      { name: 'Monoline', value: 0 },
      { name: 'Normal', value: 20, elidable: true },
      { name: 'Modulated', value: 100 },
    ],
  },
];

export interface Design {
  xHeight: number;
  capHeight: number;
  ascender: number;
  descender: number;
  /** Default Regular thin/stem ratio at CNTR 20. */
  contrast: number;
  /** Outer curve tension: 0.552 is a circle, 0.585 is full geometric-grotesque. */
  superness: number;
  /** Subtle extra firmness on inner counters as weight rises. */
  firmness: number;
  /** Counter stress angle in degrees (0 for pure geometric-grotesque). */
  stress: number;
  /** Terminal cut blend: 0 level (architectural geometric) … 1 square to the stroke. */
  terminal: number;
  /** Joint neck multiplier across arches, bowls and legs. */
  neck: number;
  width: number;
  spacing: number;
  overshoot: number;
}

export const DESIGN: Design = {
  xHeight: 522,
  capHeight: 710,
  ascender: 750,
  descender: 214,
  contrast: 0.89,
  superness: 0.585,
  firmness: 1,
  stress: 0,
  terminal: 0,
  neck: 1,
  width: 1,
  spacing: 1,
  overshoot: 12,
};

export const DESIGN_SPECS: DesignSpec<Design>[] = [
  { key: 'xHeight', name: 'x-height', min: 480, max: 550, step: 1 },
  { key: 'capHeight', name: 'cap height', min: 660, max: 750, step: 1 },
  { key: 'ascender', name: 'ascender', min: 690, max: 790, step: 1 },
  { key: 'descender', name: 'descender', min: 170, max: 250, step: 1 },
  { key: 'superness', name: 'superness', min: 0.55, max: 0.68, step: 0.005 },
  { key: 'firmness', name: 'firmness', min: 0, max: 2, step: 0.05 },
  { key: 'stress', name: 'stress', min: -4, max: 10, step: 0.1 },
  { key: 'terminal', name: 'terminal', min: 0, max: 1, step: 0.01 },
  { key: 'neck', name: 'neck', min: 0.75, max: 1.35, step: 0.01 },
  { key: 'width', name: 'width', min: 0.85, max: 1.15, step: 0.005 },
  { key: 'spacing', name: 'spacing', min: 0.75, max: 1.35, step: 0.01 },
  { key: 'overshoot', name: 'overshoot', min: 0, max: 20, step: 1 },
];

export interface Metrics extends Pen {
  /**
   * Lowercase x-height, growing with weight: 514 (300) -> 522 (400) -> 538 (700). Flat tops look taller than
   * serifed ones, so it stands a little under the serif's 526 -> 530 -> 550 for the two to look level.
   */
  xh: number;
  /** How far the x-height stands from the one the lowercase's inner heights are written for (`inX`). */
  xScale: number;
  cap: number;
  asc: number;
  /** Descender coordinate (negative): -214 (300/400) -> -200 (700). */
  desc: number;
  o: number;
  capO: number;
  /** Primary vertical stems and bowl sides. */
  stem: number;
  bowl: number;
  thin: number;
  bar: number;
  capStem: number;
  capBowl: number;
  capThin: number;
  capBar: number;
  /**
   * Punctuation & math horizontal bar weight (hyphen, endash, emdash, minus, plus, equal):
   * strictly monotonic in wght (58 -> 78 -> 114 at CNTR 20) and never thins at Headline opsz.
   */
  punctBar: number;
  /** Joint necks kept between counters and exterior whitespace. */
  archNeck: number;
  bowlNeck: number;
  legNeck: number;
  join: number;
  crotch: number;
  /** Curve tensions and counter stress. */
  t: number;
  ti: number;
  stress: number;
  /** Lowercase straight & round sidebearings, and capital straight & round sidebearings. */
  sb: number;
  rb: number;
  capSb: number;
  capRb: number;
  /** Core reference body widths & counters (wide geometric proportions). */
  nBody: number;
  counter: number;
  oBody: number;
  capBody: number;
  capCounter: number;
  OBody: number;
  /** Sharp-cornered rectangular dots for i/j (`dotW × dotH`) and punctuation (`pointW × pointH`), plus i/j dot top rail. */
  dotW: number;
  dotH: number;
  dotTop: number;
  pointW: number;
  pointH: number;
  wordSpace: number;
  /** The design's spacing slider, 1 as drawn. */
  track: number;
  /** Linear aperture parameter and terminal cut blend. */
  ap: number;
  term: number;
  /** Weight & optical-size normalized factors: light (1 at 300), heavy (1 at 700), display (1 at 72). */
  light: number;
  heavy: number;
  display: number;
  /** Grade shift per edge in font units (0 at GRAD 0). */
  grade: number;
  /** Tabular cell advance and figure drawing body width. */
  tabular: number;
  figure: number;
  /** Inner separation between twin marks (", “, ”). */
  markGap: number;
  /** Purely linear opsz+design width and spacing scale factors (for exact bilinear interpolation). */
  wScale: number;
  sScale: number;
  /** Metrics at Bold (wght 700), holding all other axes, for exact linear `heavier()` ramps. */
  bold: Metrics;
}

/**
 * Exact piecewise-linear interpolation of `f(m) * (a + b * heavy)` between Regular (400) and Bold (700):
 * avoids quadratic `f(m) * heavy` products so variable-font deltas match code identically.
 */
export const heavier = (m: Metrics, f: (m: Metrics) => number, a: number, b: number) =>
  f(m) * a + b * m.heavy * f(m.bold);

/** Exact piecewise-linear value across Light (300), Regular (400), and Bold (700). */
export const byW = (m: Metrics, light: number, reg: number, bold: number) =>
  reg + (light - reg) * m.light + (bold - reg) * m.heavy;

/** Exact bilinear (wght × opsz) drawn body width calibrated across 300 / 400 / 700. */
export const bodyW = (m: Metrics, light: number, reg: number, bold: number) =>
  byW(m, light, reg, bold) * m.wScale;

/** A height inside the lowercase, written for x-heights of 482, 494 and 518 and carried to where the x-height stands. */
export const inX = (m: Metrics, light: number, reg: number, bold: number) => byW(m, light, reg, bold) * m.xScale;

/** Exact bilinear (wght × opsz) sidebearing calibrated across 300 / 400 / 700. */
export const sbW = (m: Metrics, light: number, reg: number, bold: number) =>
  byW(m, light, reg, bold) * m.sScale;

export const gradeShift = (m: Metrics) => m.grade;

const ramp = (x: number, x0: number, x1: number, y0: number, y1: number) =>
  y0 + ((Math.max(x0, Math.min(x1, x)) - x0) / (x1 - x0)) * (y1 - y0);

/** Piecewise-linear through Light (300), Regular (400) and Bold (700). */
export const byWeight = (w: number, light: number, reg: number, bold: number) =>
  w <= 400 ? ramp(w, 300, 400, light, reg) : ramp(w, 400, 700, reg, bold);

export function resolve(loc: Location, d: Design): Metrics {
  const w = loc.wght ?? 400;
  const z = ramp(loc.opsz ?? 16, 16, 72, 0, 1);
  const c = ramp(loc.CNTR ?? 20, 0, 100, 0, 1);
  const apRaw = ramp(loc.APRT ?? 35, 0, 100, 0, 1);
  const gRaw = ramp(loc.GRAD ?? 0, -100, 100, -1, 1);

  const light = byWeight(w, 1, 0, 0);
  const heavy = byWeight(w, 0, 0, 1);

  // Weight-growing x-height (514 -> 522 -> 538) and lifting descender (-214 -> -214 -> -200).
  const xh = d.xHeight + byWeight(w, -8, 0, 16);
  const xScale = xh / byWeight(w, 482, 494, 518);
  const cap = d.capHeight;
  const asc = d.ascender;
  const desc = -d.descender + byWeight(w, 0, 0, 14);

  // Harmonized stem ladder (63/92/162 lowercase, 66/97/170 caps).
  const stem = byWeight(w, 63, 92, 162);
  const capStem = byWeight(w, 66, 97, 170);
  const bowl = byWeight(w, 65, 94.5, 163);
  const capBowl = byWeight(w, 68, 100, 173);

  // Contrast factor: 0.98 (Monoline 0) -> 0.92 (Normal 20) -> 0.68 (Modulated 100).
  // Horizontal strokes: thin = 59/84/137u, capThin = 62/90/151u, capBar = 61.6/90.5/151u
  // at CNTR 20 Text 16, keeping thin >= 41.5u even at the thinnest corner (wght 300, CNTR 100, opsz 72).
  const cntr = 0.98 - 0.30 * c;
  const thinW = byWeight(w, 64.0, 91.0, 149.0) * (d.contrast / 0.89);
  const thin = thinW * cntr - thinW * 0.025 * z;

  const capThinW = byWeight(w, 67.4, 97.8, 164.0) * (d.contrast / 0.89);
  const capThin = capThinW * cntr - capThinW * 0.025 * z;

  const capBarW = byWeight(w, 67.0, 98.4, 164.0) * (d.contrast / 0.89);
  const capBar = capBarW * cntr - capBarW * 0.02 * z;

  // Punctuation & math horizontal bars (58 -> 84 -> 146u at CNTR 20), immune to Headline thinning.
  const punctBar = byWeight(w, 58, 84, 146) * (1 - 0.14 * (c - 0.2));

  // Sidebearings: spacious architectural rhythm at Text 16, tightened 14% at Headline 72.
  const sScale = d.spacing * (1 - 0.14 * z);
  const sb = byWeight(w, 97, 92, 70) * sScale;
  const rb = byWeight(w, 65, 60, 43) * sScale;
  const capSb = byWeight(w, 115, 110, 86) * sScale;
  const capRb = byWeight(w, 76, 72, 53) * sScale;

  // Wide geometric bodies in fixed proportions (H/Cap ~1.13, n/xH ~1.23, circular O/o).
  const wScale = d.width * (1 - 0.02 * z);
  const nBody = byWeight(w, 405, 429, 501) * wScale;
  const counter = nBody - 2 * stem;
  const oBody = byWeight(w, 452, 472, 535) * wScale;

  const capBody = byWeight(w, 568, 587, 638) * wScale;
  const capCounter = capBody - 2 * capStem;
  const OBody = byWeight(w, 629, 638, 677) * wScale;

  const t = d.superness + byWeight(w, -0.005, 0, 0.012) + 0.005 * z;
  const ti = t + d.firmness * byWeight(w, 0.004, 0.008, 0.014);

  // Overshoots: 12u lowercase, 12u capitals at Regular Text, subtly calmed at Headline.
  const o = d.overshoot * (byWeight(w, 0.96, 1, 1.08) - 0.08 * z);
  const capO = d.overshoot * (byWeight(w, 1.0, 1.0, 1.04) - 0.08 * z);

  // Joint necks: clean circular-architectural stem/bowl joins without deep V-pinch trenches.
  const archNeck = byWeight(w, 46, 58, 76) * (cntr / 0.92) * d.neck;
  const bowlNeck = byWeight(w, 50, 68, 86) * (cntr / 0.92) * d.neck;
  const legNeck = stem * 0.84 * d.neck;

  // Lowercase arch crotch height relative to weight-growing x-height.
  const crotch = (byWeight(w, 290, 290, 296) - 8 * z) * xScale;

  // Sharp-cornered rectangular dots (i: 64×124 / 95×124 / 169×142, clear of the letter; .: 76×137 / 116×142 / 187×186).
  const dotW = byWeight(w, 64, 95, 169);
  const dotH = byWeight(w, 124, 124, 142);
  const dotTop = byWeight(w, 738, 741, 754);
  const pointW = byWeight(w, 76, 116, 187);
  const pointH = byWeight(w, 137, 142, 186);

  // Word space tightening modestly at Bold and Headline.
  const wordSpace = byWeight(w, 280, 260, 238) * (1 - 0.14 * z);

  // Linear aperture parameter: normal = 0.35 at Text 16, gently tighter at Headline 72.
  const ap = apRaw - 0.08 * z;

  // Grade shift per edge: subtle luminance adjustment without closing Bold counters.
  const grade = gRaw * byWeight(w, 3.6, 5.0, 4.6);

  // Wide lining figures: tabular cell ~664/676/694u (used by `tnum`), drawn figure reference ~504/520/566u.
  const tabular = byWeight(w, 664, 676, 694) * d.width * (1 - 0.04 * z);
  const figure = byWeight(w, 504, 520, 566) * wScale;

  const markGap = sb * 0.64 + stem * 0.12;

  const m: Omit<Metrics, 'bold'> = {
    xh,
    xScale,
    cap,
    asc,
    desc,
    o,
    capO,
    stem,
    bowl,
    thin,
    bar: thin,
    capStem,
    capBowl,
    capThin,
    capBar,
    punctBar,
    archNeck,
    bowlNeck,
    legNeck,
    join: 0,
    crotch,
    t,
    ti,
    stress: d.stress,
    sb,
    rb,
    capSb,
    capRb,
    nBody,
    counter,
    oBody,
    capBody,
    capCounter,
    OBody,
    dotW,
    dotH,
    dotTop,
    pointW,
    pointH,
    wordSpace,
    track: d.spacing,
    ap,
    term: d.terminal,
    light,
    heavy,
    display: z,
    grade,
    tabular,
    figure,
    markGap,
    wScale,
    sScale,
  };

  // Fit n's spring join so parts without their own arch (e.g. r) share the exact same cut joint.
  m.join = archJoin(m, 0, m.stem + m.counter);

  const out = m as Metrics;
  out.bold = w === 700 ? out : resolve({ ...loc, wght: 700 }, d);
  return out;
}
