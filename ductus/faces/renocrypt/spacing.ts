/**
 * Renocrypt's spacing: Tracy's method, its numbers per glyph. A straight side takes the full
 * sidebearing, a round side less, an arch side between; diagonals and open sides take a
 * share of the straight one, glyph by glyph. Capitals stand a little wider apart than the
 * lowercase. Figures and math signs are tabular: centred in one advance, linear in weight,
 * so they align and do not reflow as a weight animates; a proportional sibling gives the
 * same drawings sides instead.
 *
 *   SPACING      the spacer Renocrypt's glyphs are spaced by
 *
 * Glyphs drawn as another turned or mirrored (u, b, p, 9, >, \, ], ), }) have no entry, and
 * the spacer refuses one: they keep the spacing of the glyph they are drawn from.
 *
 * Spacing never changes a drawing's width. A mono sibling gives every glyph one cell here and
 * redraws the letters that cannot fill it or do not fit it: m w M W, and i j l f t r.
 */

import { spacer, type Kind, type Policy, type Spacer, type Spacing } from '../../src/kit/spacing.ts';
import { stub } from './parts.ts';
import type { Metrics } from './space.ts';

/** The tabular advance every figure and math sign shares. */
const tabular = (m: Metrics) => m.tabular;

/**
 * Lowercase, figures and signs: `sb` beside a straight side, an arch a little less, a round 1.16 `rb`: the
 * lowercase rounds are tauter than the references' and need more white beside a straight than their 0.58.
 */
const lowercase: Policy<Metrics> = (m, kind) => (kind === 'round' ? m.rb * 1.16 : kind === 'arch' ? m.sb * 0.96 : m.sb);
/** Capitals: the lowercase's straight and round sidebearings, a little wider. */
const capital: Policy<Metrics> = (m, kind) => (kind === 'round' ? m.rb * 1.08 : m.sb * 1.12);

/** A side of this kind that Renocrypt spaces at k of the straight sidebearing, not at its kind's. */
const byStraight = (kind: Kind, k: number) => ({ kind, units: (m: Metrics) => m.sb * k });

/** The lowercase, the signs and the figures, spaced on the lowercase policy. */
const LOWERCASE: Record<string, Spacing<Metrics>> = {
  '.notdef': { left: 'straight', right: 'straight' },
  space: { advance: (m) => m.wordSpace },
  n: { left: 'straight', right: 'arch' },
  h: { left: 'straight', right: 'arch' },
  m: { left: 'straight', right: 'arch' },
  r: { left: 'straight', right: ['open', 0.3] },
  o: { left: 'round', right: 'round' },
  d: { left: 'round', right: 'straight' },
  q: { left: 'round', right: 'straight' },
  g: { left: 'round', right: 'straight' },
  // c's advance is from its box, not its terminals, so aperture never moves it.
  c: { left: 'round', right: { kind: 'round', units: (m) => 22 - 18 * m.light + 5 * m.heavy } },
  e: { left: 'round', right: ['round', 0.92] },
  a: { left: 'round', right: ['straight', 0.92] },
  'a.ss02': { left: 'round', right: 'straight' },
  f_i: { left: ['open', 0.32], right: 'straight' },
  f_l: { left: ['open', 0.32], right: 'straight' },
  s: { left: ['round', 0.95], right: ['round', 0.95] },
  i: { left: 'straight', right: 'straight' },
  l: { left: 'straight', right: 'straight' },
  // j's stub hangs past its left side by 0.35 of a straight sidebearing at Regular, and by no more
  // heavy, where the sidebearing narrows: the side widens to keep it, so the j does not crowd.
  j: { left: { kind: 'straight', units: (m) => m.sb * 0.9 + m.heavy * (stub(m.black) - 1.25 * m.black.sb) }, right: 'straight' },
  // t's and f's bars, and the plumb end of t's hook, reach out to their open sides.
  t: { left: ['open', 0.36], right: ['open', 0.34] },
  f: { left: ['open', 0.32], right: ['open', 0.3] },
  v: { left: ['diagonal', 0.18], right: ['diagonal', 0.18] },
  y: { left: ['diagonal', 0.18], right: ['diagonal', 0.18] },
  w: { left: ['diagonal', 0.22], right: ['diagonal', 0.22] },
  x: { left: ['diagonal', 0.22], right: ['diagonal', 0.22] },
  z: { left: ['open', 0.55], right: ['open', 0.55] },
  k: { left: 'straight', right: ['diagonal', 0.2] },

  exclam: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotesingle: { left: ['straight', 0.9], right: ['straight', 0.9] },
  comma: { left: ['straight', 0.9], right: ['straight', 0.9] },
  hyphen: { left: ['open', 0.75], right: ['open', 0.75] },
  'hyphen.case': { left: ['open', 0.75], right: ['open', 0.75] },
  endash: { left: ['open', 0.42], right: ['open', 0.42] },
  'endash.case': { left: ['open', 0.42], right: ['open', 0.42] },
  emdash: { left: ['open', 0.25], right: ['open', 0.25] },
  'emdash.case': { left: ['open', 0.25], right: ['open', 0.25] },
  period: { left: ['straight', 0.9], right: ['straight', 0.9] },
  periodcentered: { left: ['straight', 1.05], right: ['straight', 1.05] },
  'periodcentered.case': { left: ['straight', 1.05], right: ['straight', 1.05] },
  ellipsis: { left: ['straight', 0.72], right: ['straight', 0.72] },
  colon: { left: ['straight', 0.9], right: ['straight', 0.9] },
  semicolon: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quoteright: { left: ['straight', 0.9], right: ['straight', 0.9] },
  quotedblright: { left: ['straight', 0.9], right: ['straight', 0.9] },

  quotedbl: { left: ['straight', 0.9], right: ['straight', 0.9] },
  numbersign: { advance: tabular },
  dollar: { advance: tabular },
  percent: { left: byStraight('round', 0.6), right: byStraight('round', 0.6) },
  ampersand: { left: byStraight('round', 0.6), right: ['open', 0.5] },
  'ampersand.ss01': { left: byStraight('round', 0.6), right: ['open', 0.45] },
  // ( measures its open side from just inside its ends' corners.
  parenleft: { left: byStraight('round', 1.1), right: ['open', 0.5] },
  'parenleft.case': { left: byStraight('round', 1.1), right: ['open', 0.5] },
  asterisk: { left: ['open', 0.6], right: ['open', 0.6] },
  plus: { advance: tabular },
  minus: { advance: tabular },
  multiply: { advance: tabular },
  slash: { left: ['diagonal', 0.3], right: ['diagonal', 0.3] },
  less: { advance: tabular },
  equal: { advance: tabular },
  question: { left: ['open', 0.7], right: byStraight('round', 0.7) },
  at: { left: byStraight('round', 0.6), right: byStraight('round', 0.6) },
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

  ...Object.fromEntries(['zero', 'zero.zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].map((f) => [f, { advance: tabular }])),
};

/** The capitals and proportional lining figures, spaced on the capital policy. */
const CAPITALS: Record<string, Spacing<Metrics>> = {
  'zero.pnum': { left: 'round', right: 'round' },
  'zero.pnum.zero': { left: 'round', right: 'round' },
  'one.pnum': { left: ['open', 0.55], right: 'straight' },
  'two.pnum': { left: ['open', 0.55], right: ['round', 0.9] },
  'three.pnum': { left: ['open', 0.55], right: 'round' },
  'four.pnum': { left: ['diagonal', 0.25], right: ['open', 0.45] },
  'five.pnum': { left: ['open', 0.55], right: 'round' },
  'six.pnum': { left: 'round', right: 'round' },
  'seven.pnum': { left: ['open', 0.45], right: ['diagonal', 0.25] },
  'eight.pnum': { left: 'round', right: 'round' },
  H: { left: 'straight', right: 'straight' },
  I: { left: 'straight', right: 'straight' },
  E: { left: 'straight', right: ['open', 0.7] },
  // F's body keeps E's width, its foot's reach; its open side a little tighter than E's.
  F: { left: 'straight', right: ['open', 0.6] },
  L: { left: 'straight', right: ['open', 0.55] },
  T: { left: ['open', 0.35], right: ['open', 0.35] },
  O: { left: 'round', right: 'round' },
  Q: { left: 'round', right: 'round' },
  G: { left: 'round', right: 'round' },
  // C's, like c's, from its box alone.
  C: { left: 'round', right: { kind: 'round', units: (m) => 18 - 17 * m.light + 6 * m.heavy } },
  D: { left: 'straight', right: 'round' },
  P: { left: 'straight', right: ['round', 0.8] },
  B: { left: 'straight', right: 'round' },
  R: { left: 'straight', right: ['diagonal', 0.3] },
  S: { left: ['round', 0.95], right: ['round', 0.95] },
  U: { left: 'straight', right: 'straight' },
  J: { left: ['round', 0.8], right: 'straight' },
  A: { left: ['diagonal', 0.12], right: ['diagonal', 0.12] },
  V: { left: ['diagonal', 0.12], right: ['diagonal', 0.12] },
  W: { left: ['diagonal', 0.36], right: ['diagonal', 0.36] },
  X: { left: ['diagonal', 0.15], right: ['diagonal', 0.15] },
  Y: { left: ['diagonal', 0.12], right: ['diagonal', 0.12] },
  K: { left: 'straight', right: ['diagonal', 0.3] },
  M: { left: 'straight', right: 'straight' },
  N: { left: 'straight', right: 'straight' },
  Z: { left: ['open', 0.5], right: ['open', 0.5] },
};

function entry(name: string): [Policy<Metrics>, Spacing<Metrics>] | undefined {
  if (CAPITALS[name]) return [capital, CAPITALS[name]];
  if (LOWERCASE[name]) return [lowercase, LOWERCASE[name]];
}

export const SPACING: Spacer<Metrics> = spacer(entry);
