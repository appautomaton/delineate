/**
 * AppAutomaton Sans spacing. Letters, figures and the signs that stand among them take the
 * sidebearings `check/space.ts` measured from their own drawings (`sides.ts`), on the rhythm the
 * Sans and the Serif share. Punctuation, brackets and math are set here by hand.
 * Default figures are proportional; `.tnum` figures are centred in `tabular` cells. A glyph drawn
 * from another (`b`, `p`, `nine`, the left quotes, the right brackets) takes that glyph's spacing.
 */

import { between, spacer, type Kind, type Policy, type Side, type Six, type Spacer, type Spacing } from '../../src/kit/spacing.ts';
import { SIDES } from './sides.ts';
import { sbW, type Metrics } from './space.ts';

const tabular = (m: Metrics) => m.tabular;

const policy: Policy<Metrics> = (m, kind) =>
  kind === 'round' ? m.rb : kind === 'arch' ? m.sb * 0.955 : m.sb;

const byStraight = (kind: Kind, k: number): Side<Metrics> => ({ kind, units: (m) => m.sb * k });
const at = (kind: Kind, light: number, reg: number, bold: number): Side<Metrics> => ({
  kind,
  units: (m) => sbW(m, light, reg, bold),
});

const TABLE: Record<string, Spacing<Metrics>> = {
  '.notdef': { left: 'straight', right: 'straight' },
  space: { advance: (m) => m.wordSpace },
  nbspace: { advance: (m) => m.wordSpace },

  // Punctuation
  exclam: { left: at('straight', 115, 110, 80), right: at('straight', 115, 110, 80) },
  exclamdown: { left: at('straight', 115, 110, 80), right: at('straight', 115, 110, 80) },
  quotesingle: { left: at('straight', 107, 102, 80), right: at('straight', 107, 102, 81) },
  comma: { left: at('straight', 70, 66, 73), right: at('straight', 93, 88, 72) },
  hyphen: { left: at('open', 89, 84, 76), right: at('open', 89, 84, 76) },
  'hyphen.case': { left: at('open', 89, 84, 76), right: at('open', 89, 84, 76) },
  endash: { left: ['open', 0.78], right: ['open', 0.78] },
  'endash.case': { left: ['open', 0.78], right: ['open', 0.78] },
  emdash: { left: ['open', 0.74], right: ['open', 0.74] },
  'emdash.case': { left: ['open', 0.74], right: ['open', 0.74] },
  period: { left: at('straight', 93, 88, 73), right: at('straight', 93, 88, 72) },
  periodcentered: { left: ['straight', 0.95], right: ['straight', 0.95] },
  'periodcentered.case': { left: ['straight', 0.95], right: ['straight', 0.95] },
  bullet: { left: ['straight', 0.95], right: ['straight', 0.95] },
  ellipsis: { left: ['straight', 0.75], right: ['straight', 0.75] },
  colon: { left: at('straight', 98, 93, 78), right: at('straight', 98, 93, 77) },
  semicolon: { left: at('straight', 75, 71, 78), right: at('straight', 98, 93, 77) },
  quoteright: { left: at('straight', 86, 82, 71), right: at('straight', 93, 88, 76) },
  quotedblright: { left: at('straight', 86, 82, 71), right: at('straight', 90, 88, 73) },
  guilsinglleft: { left: at('open', 70, 65, 55), right: at('open', 75, 70, 57) },
  'guilsinglleft.case': { left: at('open', 70, 65, 55), right: at('open', 75, 70, 57) },
  guillemotleft: { left: at('open', 70, 65, 55), right: at('open', 75, 70, 57) },
  'guillemotleft.case': { left: at('open', 70, 65, 55), right: at('open', 75, 70, 57) },

  // Signs, brackets and math
  quotedbl: { left: at('straight', 107, 102, 80), right: at('straight', 107, 102, 81) },
  numbersign: { left: at('open', 38, 30, 23), right: at('open', 37, 30, 23) },
  parenleft: { left: at('round', 95, 90, 70), right: at('open', 69, 64, 32) },
  'parenleft.case': { left: at('round', 95, 90, 70), right: at('open', 69, 64, 32) },
  asterisk: { left: at('open', 52, 48, 25), right: at('open', 52, 48, 25) },
  plus: { left: at('open', 89, 84, 76), right: at('open', 89, 84, 76) },
  minus: { advance: tabular },
  multiply: { advance: tabular },
  divide: { advance: tabular },
  plusminus: { advance: tabular },
  slash: { left: at('diagonal', 41, 36, 19), right: at('diagonal', 47, 42, 23) },
  less: { left: at('open', 89, 84, 76), right: at('open', 99, 94, 86) },
  equal: { left: at('open', 93, 88, 81), right: at('open', 93, 88, 82) },
  questiondown: { left: at('round', 59, 59, 36), right: at('open', 83, 78, 45) },
  bracketleft: { left: at('straight', 115, 110, 80), right: at('open', 30, 25, 21) },
  'bracketleft.case': { left: at('straight', 115, 110, 80), right: at('open', 30, 25, 21) },
  asciicircum: { left: at('diagonal', 58, 50, 20), right: at('diagonal', 57, 50, 19) },
  underscore: { left: at('open', 49, 44, 25), right: at('open', 49, 44, 26) },
  grave: { left: at('diagonal', 218, 201, 168), right: at('diagonal', 218, 201, 168) },
  braceleft: { left: at('open', 49, 44, 31), right: at('open', 30, 25, 20) },
  'braceleft.case': { left: at('open', 49, 44, 31), right: at('open', 30, 25, 20) },
  bar: { left: at('straight', 125, 120, 93), right: at('straight', 125, 120, 93) },
  asciitilde: { left: at('open', 95, 90, 62), right: at('open', 95, 90, 61) },
  degree: { left: byStraight('round', 0.86), right: byStraight('round', 0.86) },
  copyright: { left: at('round', 75, 75, 55), right: at('round', 75, 75, 55) },
  registered: { left: at('round', 53, 53, 42), right: at('round', 53, 53, 42) },
  trademark: { left: ['open', 0.42], right: ['straight', 0.72] },
  arrowleft: { left: ['open', 0.74], right: ['open', 0.74] },
  arrowup: { left: ['open', 0.74], right: ['open', 0.74] },

  // Tabular figures (`tnum`), centred in one cell
  ...Object.fromEntries(
    ['zero.tnum', 'zero.tnum.zero', 'one.tnum', 'two.tnum', 'three.tnum', 'four.tnum', 'five.tnum', 'six.tnum', 'seven.tnum', 'eight.tnum'].map(
      (f) => [f, { advance: tabular }],
    ),
  ),
};

/** A side as `check/space.ts` measured it, moved by the spacing slider. */
const measured = (v: Six): Side<Metrics> => ({
  kind: 'straight',
  units: (m) => between(v, m.light, m.heavy, m.display) + m.sb * (1 - 1 / m.track),
});

function entry(name: string): [Policy<Metrics>, Spacing<Metrics>] | undefined {
  const sides = SIDES[name];
  if (sides) return [policy, { left: measured(sides[0]), right: measured(sides[1]) }];
  if (TABLE[name]) return [policy, TABLE[name]];
}

export const SPACING: Spacer<Metrics> = spacer(entry);
