/**
 * Renocrypt's spacing, the roman's and the italic's alike. Letters, figures and the signs that stand among them take the
 * sidebearings in each face's `sides.ts`, set letter by letter as the sans, the slab and the serif, and run between them.
 * Punctuation, brackets and math are set here by hand, as shares of a straight side's (`sb`). Default figures are proportional; `.tnum` figures and
 * math signs are centred in one `tabular` cell, linear in weight, so they align and do not reflow as a weight animates.
 *
 * A glyph drawn as another turned or mirrored (u, b, p, >, \, ], ), }) has no entry, and the spacer refuses one: it keeps the
 * spacing of the glyph it is drawn from. Spacing never changes a drawing's width.
 */

import { between, spacer, type Kind, type Policy, type Side, type Six, type Spacer, type Spacing } from '../../src/kit/spacing.ts';
import type { Metrics } from './space.ts';

/** The tabular advance every tabular figure and math sign shares. */
const tabular = (m: Metrics) => m.tabular;

const policy: Policy<Metrics> = (m, kind) => (kind === 'round' ? m.rb * 1.16 : kind === 'arch' ? m.sb * 0.96 : m.sb);

/** A side of this kind that Renocrypt spaces at k of the straight sidebearing, not at its kind's. */
const byStraight = (kind: Kind, k: number) => ({ kind, units: (m: Metrics) => m.sb * k });

/** An advance of its own at Thin, Regular and Black, the sign in the middle of it. */
const wide = (thin: number, regular: number, black: number): Spacing<Metrics> => ({ advance: (m) => regular + (thin - regular) * m.light + (black - regular) * m.heavy });

const TABLE: Record<string, Spacing<Metrics>> = {
  '.notdef': { left: 'straight', right: 'straight' },
  space: { advance: (m) => m.wordSpace },
  nbspace: { advance: (m) => m.wordSpace },

  exclam: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotesingle: wide(188, 264, 264),
  comma: wide(264, 264, 264),
  hyphen: wide(264, 264, 264),
  'hyphen.case': { left: ['open', 0.75], right: ['open', 0.75] },
  endash: { left: ['open', 0.42], right: ['open', 0.42] },
  'endash.case': { left: ['open', 0.42], right: ['open', 0.42] },
  emdash: { left: ['open', 0.25], right: ['open', 0.25] },
  'emdash.case': { left: ['open', 0.25], right: ['open', 0.25] },
  period: wide(264, 264, 264),
  periodcentered: { left: ['straight', 1.05], right: ['straight', 1.05] },
  'periodcentered.case': { left: ['straight', 1.05], right: ['straight', 1.05] },
  ellipsis: { left: ['straight', 0.72], right: ['straight', 0.72] },
  colon: wide(264, 264, 264),
  semicolon: wide(264, 264, 264),
  quoteright: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotedblright: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotesinglbase: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotedblbase: { left: ['straight', 0.9], right: ['straight', 0.9] },

  quotedbl: { left: ['straight', 0.9], right: ['straight', 0.9] },
  numbersign: { left: ['open', 0.45], right: ['open', 0.45] },
  'ampersand.ss01': { left: byStraight('round', 0.6), right: ['open', 0.45] },
  // ( measures its open side from just inside its ends' corners.
  parenleft: wide(305, 333, 348),
  'parenleft.case': { left: byStraight('round', 1.1), right: ['open', 0.5] },
  asterisk: { left: ['open', 0.6], right: ['open', 0.6] },
  plus: { advance: tabular },
  minus: { advance: tabular },
  multiply: { advance: tabular },
  slash: wide(376, 376, 402),
  less: { advance: tabular },
  equal: { advance: tabular },
  bracketleft: { left: ['straight', 1.05], right: ['open', 0.45] },
  'bracketleft.case': { left: ['straight', 1.05], right: ['open', 0.45] },
  asciicircum: { advance: tabular },
  // _ runs edge to edge, so a row of them joins.
  underscore: { left: { kind: 'open', units: () => 0 }, right: { kind: 'open', units: () => 0 } },
  grave: { left: ['diagonal', 0.8], right: ['diagonal', 0.8] },
  braceleft: { left: ['open', 0.8], right: ['open', 0.5] },
  'braceleft.case': { left: ['open', 0.8], right: ['open', 0.5] },
  bar: { left: ['straight', 1.05], right: ['straight', 1.05] },
  asciitilde: { advance: tabular },
  arrowleft: { left: ['open', 0.75], right: ['open', 0.75] },
  arrowup: { left: ['open', 0.75], right: ['open', 0.75] },
  divide: { advance: tabular },
  plusminus: { advance: tabular },
  degree: { left: byStraight('round', 0.8), right: byStraight('round', 0.8) },
  copyright: { left: byStraight('round', 0.85), right: byStraight('round', 0.85) },
  registered: { left: byStraight('round', 0.85), right: byStraight('round', 0.85) },
  trademark: { left: ['open', 0.5], right: ['straight', 0.8] },
  bullet: { left: ['straight', 1.05], right: ['straight', 1.05] },
  guilsinglleft: { left: ['open', 0.7], right: ['open', 0.8] },
  'guilsinglleft.case': { left: ['open', 0.7], right: ['open', 0.8] },
  guillemotleft: { left: ['open', 0.7], right: ['open', 0.8] },
  'guillemotleft.case': { left: ['open', 0.7], right: ['open', 0.8] },

  // Tabular figures (`tnum`), centred in one cell
  ...Object.fromEntries(
    ['zero.tnum', 'zero.tnum.zero', 'one.tnum', 'two.tnum', 'three.tnum', 'four.tnum', 'five.tnum', 'six.tnum', 'seven.tnum', 'eight.tnum', 'nine.tnum'].map(
      (f) => [f, { advance: tabular }],
    ),
  ),
};

/** A letter's two sides, by glyph name. */
export type Sides = Record<string, readonly [Six, Six]>;

/** A side as measured in the sans, the slab and the serif, moved by the spacing slider. */
const measured = (sans: Six, slab: Six, flare: Six): Side<Metrics> => ({
  kind: 'straight',
  units: (m) => {
    const at = (v: Six) => between(v, m.light, m.heavy, m.display);
    return at(sans) + (at(slab) - at(sans)) * m.slab + (at(flare) - at(sans)) * m.flare + m.sb * (1 - 1 / m.track);
  },
});

/** What spaces a face whose sides measure `sides` in the sans, `slab` in the slab and `flare` in the serif. */
export const spacing = (sides: Sides, slab: Sides, flare: Sides): Spacer<Metrics> =>
  spacer((name) => {
    if (sides[name]) return [policy, { left: measured(sides[name][0], slab[name][0], (flare[name] ?? sides[name])[0]), right: measured(sides[name][1], slab[name][1], (flare[name] ?? sides[name])[1]) }];
    if (TABLE[name]) return [policy, TABLE[name]];
  });
