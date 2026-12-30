/**
 * Renocrypt's two spaces.
 *
 *   AXES      vary at run time inside the font: weight, serif, optical size, grade, roundness,
 *             aperture, contrast
 *   DESIGN    vary at compile time: which typeface this is before any axis moves; ITALIC is its italic
 *
 *   resolve(location, design): Metrics   every number a letter is drawn from, at one place
 *                                        in both spaces
 *
 * Axes are bound to the system's tokens: opsz to font-size, so the text and display sizes
 * each get their own drawing; GRAD to the colour scheme, so light ink on a dark ground does
 * not read heavier; ROND is the corner; SERF runs from the sans over the slab to the serif; wght is free.
 */

import type { AxisSpec, DesignSpec, Location } from '../../src/face.ts';
import type { Pen } from '../../src/kit/anatomy.ts';
import { archJoin } from './parts.ts';

export const AXES: AxisSpec[] = [
  {
    tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900,
    stops: [
      { name: 'Thin', value: 100 }, { name: 'Light', value: 300 }, { name: 'Regular', value: 400, elidable: true },
      { name: 'Medium', value: 500 }, { name: 'Bold', value: 700 }, { name: 'Black', value: 900 },
    ],
  },
  { tag: 'SERF', name: 'Serif', min: 0, default: 0, max: 200, morph: true, stops: [{ name: 'Sans', value: 0, elidable: true }, { name: 'Slab', value: 100 }, { name: 'Serif', value: 200 }] },
  { tag: 'opsz', name: 'Optical size', min: 16, default: 16, max: 120, stops: [{ name: 'Text', value: 16, elidable: true }, { name: 'Display', value: 120 }] },
  { tag: 'GRAD', name: 'Grade', min: -100, default: 0, max: 100, stops: [{ name: 'Normal', value: 0, elidable: true }] },
  { tag: 'ROND', name: 'Roundness', min: 0, default: 0, max: 100, stops: [{ name: 'Sharp', value: 0, elidable: true }, { name: 'Round', value: 100 }] },
  {
    tag: 'APRT', name: 'Aperture', min: 0, default: 25, max: 100,
    stops: [{ name: 'Closed', value: 0 }, { name: 'Normal', value: 25, elidable: true }, { name: 'Open', value: 100 }],
  },
  {
    tag: 'CNTR', name: 'Contrast', min: 0, default: 20, max: 100,
    stops: [{ name: 'Monoline', value: 0 }, { name: 'Normal', value: 20, elidable: true }, { name: 'High', value: 100 }],
  },
];

export interface Design {
  xHeight: number;
  capHeight: number;
  ascender: number;
  descender: number;
  /** Thin strokes against stems, at Regular. */
  contrast: number;
  /** Tension of outer curves: 0.55 is a circle, higher is squarer. */
  superness: number;
  /**
   * How much squarer than its outline a counter runs, squarer still as the weight rises: at 1,
   * its tension is the outline's plus 0.005 at Thin, 0.01 at Regular and 0.02 at Black; at 0,
   * the outline's. A counter rounder than its bowl loses its shoulders, so it never goes below 0.
   */
  firmness: number;
  /** Stress, degrees: each counter turns counter-clockwise against its bowl, as a nib held at an angle. */
  stress: number;
  /** The aperture at the axis's default: 0 is Helvetica Neue's, 1 SF Pro Text's. */
  aperture: number;
  /** Terminal cut: 0 level (grotesque) … 1 square to the stroke (humanist). */
  terminal: number;
  /** Every joint's neck against the rule's (`archNeck`, `bowlNeck`, `legNeck`): 1 keeps it, less thins every joint and more fills it. */
  neck: number;
  width: number;
  spacing: number;
  overshoot: number;
  /** 1 for the italic: its arches spring lower and some of its letters are written another way. */
  italic: number;
}

export const DESIGN: Design = {
  xHeight: 520,
  capHeight: 692,
  ascender: 739,
  descender: 205,
  contrast: 0.87,
  superness: 0.6,
  firmness: 1,
  stress: 0,
  aperture: 0.8,
  terminal: 0.95,
  neck: 0.92,
  width: 1.04,
  spacing: 1,
  overshoot: 14,
  italic: 0,
};

/** Its italic: the same measures, written. The slant is no measure of a letter: it leans the finished drawings (index.ts). */
export const ITALIC: Design = { ...DESIGN, italic: 1 };

export const DESIGN_SPECS: DesignSpec<Design>[] = [
  { key: 'xHeight', name: 'x-height', min: 460, max: 600, step: 1 },
  { key: 'capHeight', name: 'cap height', min: 640, max: 760, step: 1 },
  { key: 'ascender', name: 'ascender', min: 660, max: 820, step: 1 },
  { key: 'descender', name: 'descender', min: 150, max: 280, step: 1 },
  { key: 'superness', name: 'superness', min: 0.55, max: 0.75, step: 0.005 },
  { key: 'firmness', name: 'firmness', min: 0, max: 2, step: 0.05 },
  { key: 'stress', name: 'stress', min: -4, max: 12, step: 0.1 },
  { key: 'terminal', name: 'terminal', min: 0, max: 1, step: 0.01 },
  { key: 'neck', name: 'neck', min: 0.7, max: 1.4, step: 0.01 },
  { key: 'width', name: 'width', min: 0.8, max: 1.2, step: 0.005 },
  { key: 'spacing', name: 'spacing', min: 0.7, max: 1.4, step: 0.01 },
  { key: 'overshoot', name: 'overshoot', min: 0, max: 24, step: 1 },
];

/** Every number a letter is drawn from at one place; the kit's anatomy draws with the style among them, its `Pen`. */
export interface Metrics extends Pen {
  xh: number;
  /** Capitals: their height, stem, thin, and the H's counter (what its stems leave). */
  cap: number;
  capStem: number;
  capThin: number;
  capCounter: number;
  asc: number;
  desc: number;
  /** Overshoot of round forms past the x-height and the baseline, and past the capital height (4/3 of the lowercase's: 16 at Regular). */
  o: number;
  capO: number;
  /** Straight stem; the side of a bowl; the thin of a bowl or arch; a lowercase crossbar (t, f). */
  stem: number;
  bowl: number;
  thin: number;
  bar: number;
  /** A capital's crossbar (H, E, A): heavier than its thin as the weight rises, so heavy capitals keep their bars. */
  capBar: number;
  /**
   * One neck: the narrowest ink between a counter and the outside where a curve meets a stem,
   * a function of weight and contrast, never of size. An arch's (n m h u, r's arm) is 0.52,
   * 0.45 and 0.42 of the stem at 400, 700 and 900; a bowl's (b d p q, a's foot) 0.70, 0.48 and
   * 0.42; at the default contrast neither falls under 0.40. Joints are drawn to it (`neck` in
   * parts.ts).
   */
  archNeck: number;
  bowlNeck: number;
  /**
   * A straight leg's, where it leaves another stroke (k): 0.80 of the stem at every weight, as
   * Helvetica's, Geist's and SF's k keep it. A leg is a diagonal, not a curve: thinned to an
   * arch's neck it would read as a break.
   */
  legNeck: number;
  /**
   * n's spring: its outer side leaves the stem `join` inside its edge, and the counter reaches
   * up the stem's edge to `crotch`. Neither is the neck; together they draw it.
   */
  join: number;
  crotch: number;
  /** Tension of outer curves, and of counters, which run squarer than their outline, more so as the weight rises. */
  t: number;
  ti: number;
  /** Stress, degrees. */
  stress: number;
  /** Sidebearings: beside a straight stem, beside a round. */
  sb: number;
  rb: number;
  /** The counter of n: the n's body is set by weight and width, and the counter is what the stems leave. */
  counter: number;
  /** The dot: a stem wide, taller than wide at Regular and flatter with weight, its top at the ascender. */
  dotW: number;
  dotH: number;
  dotTop: number;
  /**
   * The point: the punctuation's dot (. , : ; ! ?), square at every weight and heavier than the
   * i's, as every reference's is; the i's dot, flattened at Black to keep its room, would make a
   * dash of a full stop.
   */
  point: number;
  /** The word space, narrower as the weight rises. */
  wordSpace: number;
  /** How loosely the design is set: 1 as measured (`sides.ts`). */
  track: number;
  italic: number;
  /** How much of the slab it is: 0 the sans, 1 the slab. A letter is only ever drawn at one or the other (`corners`), and run straight between. */
  slab: number;
  /** How much of the serif, the third of the three: 0 the sans and the slab, 1 the serif. */
  flare: number;
  /** How thick a serif is, on a lowercase letter; a capital's is a little thicker. */
  serif: number;
  /** Aperture 0…1; terminal cut 0 (level) … 1 (square to the stroke). */
  ap: number;
  term: number;
  /** 0 at Regular and below, 1 at Black: what the heaviest weights do differently. */
  heavy: number;
  /** 1 at Thin, 0 at Regular and above: what the lightest weights do differently. */
  light: number;
  /** 0 at text size, 1 at display, in the serif; the sans and the slab stay at 0. */
  display: number;
  round: number;
  /** Grade: font units each side moves outward. */
  grade: number;
  /** The tabular width figures and math signs share, side to side; and the width a figure is drawn in, before its own proportion. */
  tabular: number;
  figure: number;
  /**
   * The white between the marks of one sign, at their middle, so " reads as one, not two: a
   * straight sidebearing and a tenth of a stem, about 90, 83 and 70 at Thin, Regular and Black,
   * as Helvetica's, Geist's and SF's run.
   */
  markGap: number;
  /** The same place at another weight, every other axis held. */
  at: (weight: number) => Metrics;
  /**
   * The places a letter is solved at around this one, each with its share: the ends of the span it lies in on every axis of
   * `SOLVED`, or the place itself where it lies on a level of each. What is drawn at those alone and run straight between them
   * is what a font interpolates.
   */
  corners: () => [Metrics, share: number][];
  /** The same place at Black: what `heavier` scales by. */
  black: Metrics;
}

/**
 * f(m)·(a + b·heavy), as the masters draw it: f(m)·a + b·heavy·f(at Black). Both agree at
 * Thin, Regular and Black; between Regular and Black the first is quadratic in weight, since
 * f and heavy both move with it, and only the second is what a font interpolates.
 */
export const heavier = (m: Metrics, f: (m: Metrics) => number, a: number, b: number) => f(m) * a + b * m.heavy * f(m.black);

/** The axes a letter is solved on, at the levels of its masters (`corners`): all but what the finish applies. */
const SOLVED = ['wght', 'SERF', 'opsz', 'APRT', 'CNTR'];

/** Where each axis has its masters: its ends, its default, and the slab, which stands between the sans and the serif. */
export const LEVELS: Record<string, number[]> = Object.fromEntries(
  AXES.map((a) => [a.tag, [...new Set([a.min, a.default, ...(a.tag === 'SERF' ? [100] : []), a.max])].sort((x, y) => x - y)]),
);

/**
 * How far grade moves each edge out, in font units: 5 at Regular and 4.5 at Black at GRAD 100,
 * so a heavy counter is not closed by grade. The finish applies it; a glyph whose straight end
 * must land flush on another stroke's plumb end after grade reads it here.
 */
export const gradeShift = (m: Metrics) => m.grade;

const ramp = (x: number, x0: number, x1: number, y0: number, y1: number) =>
  y0 + ((Math.max(x0, Math.min(x1, x)) - x0) / (x1 - x0)) * (y1 - y0);

/** Piecewise-linear through (100, a), (400, b), (900, c): the shape the weight masters hold exactly. */
const byWeight = (w: number, a: number, b: number, c: number) => (w <= 400 ? ramp(w, 100, 400, a, b) : ramp(w, 400, 900, b, c));

/**
 * Every metric is a sum of terms, each a piecewise-linear function of one axis or a product
 * of two, with its knees at masters, and nothing clamped: the shape a variable font's deltas
 * reproduce. A product of three axes, or a clamp that bites between masters, is something
 * the font can only approximate, however many masters it has.
 */
export function resolve(loc: Location, d: Design): Metrics {
  const w = loc.wght ?? 400;
  // The slab stands on the sans's skeleton with a lighter pen: its serifs carry ink of their own, and its crowns and bars are thinner still.
  // The serif stands on it too, with a broad pen held level: its uprights are the thickest of the three and what lies across them the thinnest,
  // thinner still at display size.
  const serf = (loc.SERF ?? 0) / 100;
  const flare = Math.max(0, serf - 1);
  const slab = serf - 2 * flare;
  // Only the serif is drawn anew for display sizes: its hairs would look coarse there. The sans and the slab are one drawing at every size.
  const z = ramp(loc.opsz ?? 16, 16, 120, 0, 1) * flare;
  const style = (sans: number, slabbed: number, flared: number) => sans * (1 - slab - flare) + slabbed * slab + flared * flare;
  const upright = style(byWeight(w, 19, 85, 176), byWeight(w, 18.3, 83, 156), byWeight(w, 34, 96, 178));
  // The serif's italic has finer stems than its roman, against rounds and capitals as thick.
  const stem = upright - style(0, 0, byWeight(w, 3, 11, 15)) * d.italic;
  // The italic is drawn with a slightly finer pen.
  const drawn = 1 - 0.08 * d.italic;
  // Thin strokes: a weight curve (lighter weights run nearer monoline) times the contrast
  // axis, less in the serif at display size. At the default contrast,
  // 0.92, 0.88 and 0.71 of the stem at Thin, Regular and Black, as Geist's and SF's run.
  const thinW = style(byWeight(w, 20.8, 88, 153) * drawn, byWeight(w, 20.9, 72.5, 111) * drawn, byWeight(w, 24, 50.5, 68)) * (d.contrast / 0.84);
  const cntr = 0.96 - ((loc.CNTR ?? 20) / 100) * 0.4;
  // The serif's italic keeps its thins at display size.
  const fine = byWeight(w, 0.2, 0.4, 0.4) * (1 - 0.9 * d.italic) * z;
  const thin = thinW * (cntr - fine);
  // Capital bars run 0.90, 0.84 and 0.80 of the capital stem at Regular, Bold and Black: heavier
  // than the thin as the weight rises, so a heavy capital is not built of uprights alone.
  const capBarW = style(byWeight(w, 22.2, 95.4, 183) * drawn, byWeight(w, 20.9, 82, 139) * drawn, byWeight(w, 27, 55, 76)) * (d.contrast / 0.84);
  const capStem = upright * style(byWeight(w, 1.06, 1.14, 1.08) * (1 - 0.05 * d.italic), byWeight(w, 1.11, 1.07, 1.03), byWeight(w, 1.18, 1.146, 1.076));
  const sb = byWeight(w, 87.4, 74.1, 51.3) * d.spacing * (1 - 0.18 * z);
  const m: Omit<Metrics, 'tabular' | 'figure' | 'markGap' | 'at' | 'corners' | 'black'> = {
    // Heavy, the tops grow up a little as well as down, as the sides grow out as well as in.
    xh: d.xHeight + style(byWeight(w, -30, 0, 10), byWeight(w, -32, -4, 7), byWeight(w, -10, 0, 15) - 6 * z),
    cap: d.capHeight,
    capStem,
    capThin: thin * 1.04,
    capCounter: d.capHeight * (530 / 700) * d.width * (byWeight(w, 0.9, 1, 1.16) - 0.03 * z) - 2 * capStem,
    asc: d.ascender,
    desc: -d.descender,
    o: d.overshoot * (byWeight(w, 0.85, 1, 1.15) - 0.15 * z),
    capO: d.overshoot * (13 / 12) * (byWeight(w, 0.85, 1, 1.15) - 0.15 * z),
    stem,
    bowl: upright * style(1.05 - 0.05 * d.italic, byWeight(w, 1.1, 1.05, 1.02), byWeight(w, 1.15, 1.12, 1.06)),
    thin,
    // t's and f's bars: 0.88 of the stem at Regular and 0.71 at Black, as Geist's and Helvetica's.
    bar: style(thin * (0.9 - 0.06 * d.italic), (byWeight(w, 21.5, 80, 131) * cntr * d.contrast) / 0.84, (byWeight(w, 25, 50.5, 86) * (cntr - fine) * d.contrast) / 0.84),
    capBar: capBarW * (cntr - fine),
    // The rule's necks, linear in weight between Regular and Black; a bowl keeps its 0.70 down to Thin.
    archNeck: byWeight(w, 16, 45.8, 79.8) * (cntr / 0.88) * d.neck,
    bowlNeck: byWeight(w, 14, 61.6, 79.8) * (cntr / 0.88) * d.neck,
    legNeck: stem * 0.8 * d.neck,
    join: 0,
    // Measured on the counter, 0.64, 0.61 and 0.59 of the x-height at 400, 700 and 900; 0.02 lower at display.
    crotch: d.xHeight * (byWeight(w, 0.7, 0.595, 0.543) - 0.02 * z),
    // Outer curves a notch tauter at display size, where the tension is what reads as Renocrypt.
    t: d.superness + 0.005 * z,
    ti: d.superness + 0.005 * z + d.firmness * byWeight(w, 0.005, 0.01, 0.02),
    stress: d.stress,
    sb,
    // Tracy's round side, 0.58 of the straight one, as Geist's and Helvetica's.
    rb: sb * 0.58,
    counter: d.xHeight * 0.802 * d.width * (byWeight(w, 0.88, 1, 1.255) - 0.03 * z) - 2 * stem,
    // A stem wide; 1.12 stems tall at Regular, falling to 0.74 at Black; Thin's after Geist's.
    dotW: style(byWeight(w, 44, 116, 194), byWeight(w, 26, 86, 154), byWeight(w, 66, 127, 169) * (1 - 0.12 * d.italic)),
    dotH: style(byWeight(w, 46, 120, 156), byWeight(w, 28, 78, 135), byWeight(w, 66, 127, 169) * (1 - 0.12 * d.italic)),
    dotTop: d.ascender + 10,
    // Geist's area at Thin and Black (59 x 65, 196 x 180); at Regular a little under Helvetica's
    // 111 and Geist's 113, and as clear as theirs at 12 px.
    point: byWeight(w, 48, 130, 204),
    wordSpace: 264.5,
    track: d.spacing,
    italic: d.italic,
    slab,
    flare,
    serif: (style(byWeight(w, 21, 68.5, 121.5), byWeight(w, 21, 68.5, 121.5), byWeight(w, 20, 37, 54)) * (cntr - fine) * d.contrast) / 0.84,
    // The axis runs from Helvetica Neue's aperture to SF Pro Text's, Geist's at its default;
    // display sizes close by ~24 units on c, as SF Pro Display closes from Text.
    ap: ((loc.APRT ?? 25) / 100) * (d.aperture / 0.25) - 0.42 * z,
    term: d.terminal * byWeight(w, 1, 1, 0.85),
    heavy: byWeight(w, 0, 0, 1),
    light: byWeight(w, 1, 0, 0),
    display: z,
    round: (loc.ROND ?? 0) / 100,
    // Grade: font units each side at Regular, tapered at Black so heavy counters stay open (a product of two axes).
    grade: ((loc.GRAD ?? 0) / 100) * byWeight(w, (5 * 20) / 88, 5, 4.5),
  };
  // n's spring, fitted to the neck: what springs without an arch of its own to fit by (r's arm).
  m.join = archJoin(m, 0, m.stem + m.counter);
  // Every figure is as wide as every other, at every weight, so a number keeps its length when it gets bold.
  const tabular = 529;
  // The width a figure is drawn in, before it is set to its own (widths.ts): what a capital leaves, for the bold's needs more room.
  const figure = (2 * m.capStem + m.capCounter) * 0.81 + 128 + 34 * m.light - 2 * 1.1 * 0.68 * (sb / 0.95);
  const out = { ...m, tabular, figure, markGap: m.sb + 0.1 * m.stem } as Metrics;
  const weights = new Map([[w, out]]);
  out.at = (weight) => {
    let k = weights.get(weight);
    if (!k) weights.set(weight, (k = resolve({ ...loc, wght: weight }, d)));
    return k;
  };
  out.black = out.at(900);
  let corners: [Metrics, number][] | undefined;
  out.corners = () => (corners ??= around(loc, out, d));
  return out;
}

function around(loc: Location, here: Metrics, d: Design): [Metrics, number][] {
  let places: [Location, number][] = [[loc, 1]];
  for (const tag of SOLVED) {
    const levels = LEVELS[tag];
    const v = loc[tag] ?? AXES.find((a) => a.tag === tag)!.default;
    const i = levels.findIndex((l) => l >= v);
    if (i <= 0 || levels[i] === v) continue;
    const [lo, hi] = [levels[i - 1], levels[i]];
    const t = (v - lo) / (hi - lo);
    places = places.flatMap(([l, share]): [Location, number][] => [[{ ...l, [tag]: lo }, share * (1 - t)], [{ ...l, [tag]: hi }, share * t]]);
  }
  return places.length === 1 ? [[here, 1]] : places.map(([l, share]) => [resolve(l, d), share]);
}
