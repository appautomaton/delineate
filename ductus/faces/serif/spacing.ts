/**
 * AppAutomaton Serif spacing. Letters, figures and the signs that stand among them take the
 * sidebearings `check/space.ts` measured from their own drawings (`sides.ts`), on the rhythm the
 * Sans and the Serif share. Punctuation, brackets and math are set here by hand.
 */

import { between, spacer, type Kind, type Policy, type Side, type Six, type Spacer, type Spacing } from '../../src/kit/spacing.ts';
import { SIDES } from './sides.ts';
import type { Metrics } from './space.ts';

const tabular = (m: Metrics) => m.tabular;

const policy: Policy<Metrics> = (m, kind) =>
  kind === 'round' ? m.rb : kind === 'arch' ? m.sb * 0.62 : m.sb;

const u = (kind: Kind, units: (m: Metrics) => number) => ({ kind, units });

/** Piecewise-bilinear helper across (400T, 600T, 400H, 600H), guaranteed exact with `grid(['wght','opsz'])`. */
const sb3 = (v400T: number, v600T: number, v600H: number, v400H?: number) => (m: Metrics) => {
  const h400 = v400H ?? Math.max(v400T < 0 || v600H < 0 ? -120 : 1, v400T + (v600H - v600T));
  const tVal = v400T + (v600T - v400T) * m.heavy;
  const hVal = h400 + (v600H - h400) * m.heavy;
  return tVal + (hVal - tVal) * m.display;
};

const TABLE: Record<string, Spacing<Metrics>> = {
  '.notdef': { left: 'straight', right: 'straight' },
  space: { advance: (m) => m.wordSpace },
  nbspace: { advance: (m) => m.wordSpace },

  // Punctuation
  exclam: { left: u('straight', sb3(73, 67, 42)), right: u('straight', sb3(73, 68, 42)) },
  quotesingle: { left: u('straight', sb3(55, 43, 21)), right: u('straight', sb3(55, 43, 21)) },
  comma: { left: u('straight', sb3(50, 55, 31)), right: u('straight', sb3(72, 43, 29)) },
  hyphen: { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  'hyphen.case': { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  endash: { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  'endash.case': { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  emdash: { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  'emdash.case': { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  period: { left: u('straight', sb3(69, 50, 30)), right: u('straight', sb3(69, 50, 30)) },
  periodcentered: { left: ['straight', 1.65], right: ['straight', 1.65] },
  'periodcentered.case': { left: ['straight', 1.65], right: ['straight', 1.65] },
  bullet: { left: ['straight', 1.3], right: ['straight', 1.3] },
  ellipsis: { left: ['straight', 1.2], right: ['straight', 1.2] },
  colon: { left: u('straight', sb3(69, 50, 30)), right: u('straight', sb3(69, 50, 30)) },
  semicolon: { left: u('straight', sb3(50, 50, 30)), right: u('straight', sb3(69, 43, 29)) },
  quoteright: { left: u('straight', sb3(50, 55, 36)), right: u('straight', sb3(56, 56, 38)) },
  quotedblright: { left: u('straight', sb3(50, 55, 36)), right: u('straight', sb3(56, 56, 38)) },
  guilsinglleft: { left: ['open', 1.15], right: ['open', 1.05] },
  'guilsinglleft.case': { left: ['open', 1.15], right: ['open', 1.05] },
  guillemotleft: { left: ['open', 1.15], right: ['open', 1.05] },
  'guillemotleft.case': { left: ['open', 1.15], right: ['open', 1.05] },

  // Signs, brackets and math
  quotedbl: { left: u('straight', sb3(55, 43, 21)), right: u('straight', sb3(55, 43, 21)) },
  numbersign: { left: u('open', sb3(30, 46, 23)), right: u('open', sb3(30, 46, 23)) },
  parenleft: { left: u('round', () => 60), right: u('open', sb3(30, 22, 24)) },
  'parenleft.case': { left: u('round', () => 60), right: u('open', sb3(30, 22, 24)) },
  asterisk: { left: u('open', sb3(40, 40, 39)), right: u('open', sb3(40, 40, 30)) },
  plus: { left: u('open', sb3(63, 70, 65)), right: u('open', sb3(63, 71, 65)) },
  minus: { left: u('open', sb3(63, 70, 65)), right: u('open', sb3(63, 71, 65)) },
  multiply: { left: u('diagonal', sb3(63, 65, 65)), right: u('diagonal', sb3(63, 65, 65)) },
  divide: { left: u('open', sb3(63, 70, 65)), right: u('open', sb3(63, 71, 65)) },
  plusminus: { left: u('open', sb3(63, 75, 66)), right: u('open', sb3(63, 75, 65)) },
  slash: { left: u('diagonal', sb3(20, 24, 1)), right: u('diagonal', sb3(38, 38, 14)) },
  less: { left: u('open', sb3(40, 51, 42)), right: u('open', sb3(63, 70, 65)) },
  equal: { left: u('open', sb3(68, 76, 70)), right: u('open', sb3(68, 75, 69)) },
  bracketleft: { left: u('straight', () => 85), right: u('open', sb3(45, 37, 36)) },
  'bracketleft.case': { left: u('straight', () => 85), right: u('open', sb3(45, 37, 36)) },
  asciicircum: { left: u('diagonal', sb3(40, 40, 34)), right: u('diagonal', sb3(40, 40, 34)) },
  underscore: { left: u('open', () => 20), right: u('open', () => 20) },
  grave: { left: u('diagonal', sb3(155, 129, 136)), right: u('diagonal', sb3(155, 133, 153)) },
  braceleft: { left: u('open', () => 50), right: u('open', sb3(45, 37, 33)) },
  'braceleft.case': { left: u('open', () => 50), right: u('open', sb3(45, 37, 33)) },
  bar: { left: u('straight', sb3(100, 100, 72)), right: u('straight', sb3(100, 100, 72)) },
  asciitilde: { left: u('open', sb3(50, 50, 30)), right: u('open', sb3(50, 50, 30)) },
  degree: { left: ['round', 0.9], right: ['round', 0.9] },
  copyright: { left: ['round', 0.95], right: ['round', 0.95] },
  registered: { left: u('round', sb3(50, 50, 30)), right: u('round', sb3(50, 50, 30)) },
  trademark: { left: ['open', 0.85], right: ['open', 0.85] },
  arrowleft: { left: ['open', 1.1], right: ['open', 1.1] },
  arrowup: { left: ['open', 1.3], right: ['open', 1.3] },

  // Tabular figures (`tnum`), centred in one cell
  ...Object.fromEntries(
    ['zero.tnum', 'zero.tnum.zero', 'one.tnum', 'two.tnum', 'three.tnum', 'four.tnum', 'five.tnum', 'six.tnum', 'seven.tnum', 'eight.tnum', 'nine.tnum'].map(
      (f) => [f, { advance: tabular }],
    ),
  ),
};

/** A side as `check/space.ts` measured it, moved by the spacing slider. */
const measured = (v: Six): Side<Metrics> => ({
  kind: 'straight',
  units: (m) => between(v, m.light, m.heavy / 1.25, m.display) + m.sb * (1 - 1 / m.track),
});

function entry(name: string): [Policy<Metrics>, Spacing<Metrics>] | undefined {
  const sides = SIDES[name];
  if (sides) return [policy, { left: measured(sides[0]), right: measured(sides[1]) }];
  if (TABLE[name]) return [policy, TABLE[name]];
}

export const SPACING: Spacer<Metrics> = spacer(entry);
