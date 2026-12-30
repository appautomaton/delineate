/**
 * Delineate's space: weight, and how far the serifs have grown. A letter is drawn from four numbers at a time, one for each
 * corner of that square, and `q` reads them at a place inside it.
 */

import type { AxisSpec, DesignSpec, Location } from '../../src/face.ts';

export const AXES: AxisSpec[] = [
  {
    tag: 'wght', name: 'Weight', min: 100, default: 400, max: 700,
    stops: [
      { name: 'Thin', value: 100 }, { name: 'Light', value: 300 }, { name: 'Regular', value: 400, elidable: true },
      { name: 'Medium', value: 500 }, { name: 'Bold', value: 700 },
    ],
  },
  { tag: 'SERF', name: 'Serif', min: 0, default: 0, max: 100, morph: true, stops: [{ name: 'Sans', value: 0, elidable: true }, { name: 'Serif', value: 100 }] },
  { tag: 'GRAD', name: 'Grade', min: -100, default: 0, max: 100, stops: [{ name: 'Normal', value: 0, elidable: true }] },
];

export interface Design {
  /** Degrees the italic leans; the roman stands. */
  lean: number;
}
export const DESIGN: Design = { lean: 0 };
export const ITALIC: Design = { lean: 12 };
export const DESIGN_SPECS: DesignSpec<Design>[] = [];

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A measure at the four corners: the sans at Thin and at Bold, then the serif at Thin and at Bold. */
export type Corners = (sansThin: number, sansBold: number, serifThin: number, serifBold: number) => number;

export interface Metrics {
  /** 0 Thin … 1 Bold; 0 sans … 1 serif. */
  w: number;
  f: number;
  q: Corners;
  /** A measure only one end has, the sans or the serif, from Thin to Bold. */
  z: (thin: number, bold: number) => number;
  cap: number;
  xh: number;
  asc: number;
  desc: number;
  /** Overshoot of rounds. */
  o: number;
  /** Stems: small letters', capitals'. */
  s: number;
  S: number;
  /** Level strokes: small letters', capitals'. */
  bar: number;
  Bar: number;
  /** The side of a small bowl against its stem, of a small round that has none (o, c, e), and of a capital's. */
  side: number;
  arc: number;
  Side: number;
  /** White between n's stems. */
  c: number;
  /** A serif: its slab's thickness and reach, and the cut above it, how far out and how high. Capitals reach `K` as far. */
  t: number;
  r: number;
  a: number;
  b: number;
  K: number;
  grade: number;
  /** The italic: its small letters are written (italics.ts). */
  italic: boolean;
  /** Asks a letter that changes its form for the one it comes to, wherever on the axis it is (change.ts). */
  into?: boolean;
}

export function resolve(loc: Location, design: Design = DESIGN): Metrics {
  const w = (loc.wght - 100) / 600;
  const f = loc.SERF / 100;
  const q: Corners = (a, b, c, d) => mix(mix(a, b, w), mix(c, d, w), f);
  const roman: Metrics = {
    w, f, q, z: (a, b) => mix(a, b, w),
    cap: 700, xh: q(494, 495, 462, 464), asc: q(704, 706, 738, 741), desc: q(-198, -197, -221, -221), o: q(12, 13, 11, 12),
    s: q(27, 122, 34, 125), S: q(30, 127, 38, 148), bar: q(24, 88, 20, 46), Bar: q(25, 106, 20, 48),
    // A round is at its full thickness for a moment only, so on the serif, whose thins are thin, it is drawn a tenth thicker than a stem.
    side: q(27, 122, 39, 132), arc: q(27, 122, 40, 136), Side: q(28, 132, 43, 164), c: q(296, 198, 250, 178),
    t: q(0, 0, 17, 37), r: q(0, 0, 58, 70), a: q(0, 0, 24, 40), b: q(0, 0, 32, 50), K: 1.12,
    grade: loc.GRAD / 100, italic: design.lean > 0,
  };
  // Written letters stand closer and are a little lighter, and their serifs are shorter.
  return design.lean > 0 ? { ...roman, s: q(27, 120, 32, 115), side: q(27, 120, 36, 122), arc: q(27, 122, 37, 126), c: q(290, 194, 212, 152), r: q(0, 0, 46, 56), a: q(0, 0, 20, 33), b: q(0, 0, 30, 46) } : roman;
}
