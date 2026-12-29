/**
 * Delineate's spacing. Letters, figures and the signs that stand among them take the sides `check/space.ts` measured from
 * their drawings (sides.ts), as the sans and as the serif, and run between the two. Points, brackets and arithmetic are set here.
 */

import { between, spacer, type Policy, type Side, type Six, type Spacer, type Spacing } from '../../src/kit/spacing.ts';
import type { Metrics } from './space.ts';

/** Beside a plumb stem: what every side set by hand is a share of. */
const beside = (m: Metrics) => m.q(86, 64, 84, 78);
const policy: Policy<Metrics> = (m) => beside(m);
/** The cell tabular figures and arithmetic share. */
const cell = (m: Metrics) => m.q(590, 606, 548, 570);
const word = (m: Metrics) => m.q(250, 236, 222, 214);

const both = (k: number): Spacing<Metrics> => ({ left: ['open', k], right: ['open', k] });
const each = (names: string, s: Spacing<Metrics>) => names.split(' ').map((n) => [n, s] as const);
const cased = (names: string) => names.split(' ').flatMap((n) => [n, `${n}.case`]).join(' ');
const TABLE: Record<string, Spacing<Metrics>> = Object.fromEntries([
  ...each('.notdef', both(0.7)), ...each('space nbspace', { advance: word }),
  ...each('period comma colon semicolon quotesinglbase quotedblbase', both(0.72)), ...each('quoteright quotedblright quoteleft quotedblleft quotesingle quotedbl', both(0.6)), ...each('exclam exclamdown bar', both(0.9)), ...each('questiondown ellipsis', both(0.6)),
  ...each('bullet ' + cased('periodcentered'), both(0.8)), ...each(cased('hyphen'), both(0.62)), ...each(cased('endash'), both(0.42)), ...each(cased('emdash'), both(0.42)),
  ...each(cased('parenleft'), { left: ['round', 0.72], right: ['open', 0.32] }), ...each(cased('bracketleft'), { left: ['straight', 0.95], right: ['open', 0.4] }), ...each(cased('braceleft'), both(0.45)),
  ...each('slash', both(0.12)), ...each('underscore', both(0)), ...each(cased('guilsinglleft guillemotleft'), both(0.6)),
  ...each('plus minus multiply divide equal less plusminus asciitilde asciicircum', { advance: cell }),
  ...each('degree asterisk ordfeminine ordmasculine numbersign trademark', both(0.5)), ...each('copyright registered', both(0.55)), ...each('paragraph', { left: ['round', 0.6], right: ['straight', 0.95] }),
  ...each('arrowleft arrowright arrowup arrowdown', both(0.7)), ...each('onesuperior twosuperior threesuperior onehalf onequarter threequarters', both(0.5)), ...each('grave acute circumflex caron dieresis tilde', both(0.3)),
  ...each('zero.tnum zero.tnum.zero one.tnum two.tnum three.tnum four.tnum five.tnum six.tnum seven.tnum eight.tnum nine.tnum', { advance: cell }),
]);

/** A letter's two sides as `check/space.ts` measured them, by glyph name. */
export type Sides = Record<string, readonly [Six, Six]>;
/** A side as measured without its serifs and with them: at Thin, Regular and Bold. */
const measured = (sans: Six, serif: Six): Side<Metrics> => ({
  kind: 'straight',
  units: (m) => {
    const light = Math.max(0, 1 - 2 * m.w), bold = Math.max(0, 2 * m.w - 1), at = (v: Six) => between(v, light, bold, 0);
    return at(sans) + (at(serif) - at(sans)) * m.f;
  },
});
export const spacing = (sides: Sides, serif: Sides): Spacer<Metrics> =>
  spacer((name) => {
    if (sides[name]) return [policy, { left: measured(sides[name][0], serif[name][0]), right: measured(sides[name][1], serif[name][1]) }];
    if (TABLE[name]) return [policy, TABLE[name]];
  });
