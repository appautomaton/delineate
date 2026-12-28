/**
 * AppAutomaton Sans (0.400): a wide architectural geometric-grotesque, with the level cuts, straight
 * legs and measured rhythm it shares with its sibling AppAutomaton Serif. What it was first drawn
 * against is in notes.md.
 *
 * Five Flex axes (wght 300–700, opsz 16–72, GRAD −100..100, APRT 0–100, CNTR 0–100),
 * harmonized stem ladder with sibling AppAutomaton Serif, full Western Latin editorial
 * inventory, proportional default figures with tabular alternates, and six OpenType GSUB
 * features (tnum, zero, ss01, ss02, liga, case).
 */

import type { Face, FeatureSpec } from '../../src/face.ts';
import { kerningOf } from '../../src/kit/kerning.ts';
import { BRACES } from './braces.ts';
import { glyphs } from './glyphs.ts';
import { KERNING } from './kerning.ts';
import { MASTERS } from './masters.ts';
import { AXES, DESIGN, DESIGN_SPECS, gradeShift, resolve, type Design, type Metrics } from './space.ts';
import { SPACING } from './spacing.ts';

const FEATURES: FeatureSpec[] = [
  {
    tag: 'tnum',
    name: 'Tabular figures',
    single: {
      zero: 'zero.tnum',
      'zero.zero': 'zero.tnum.zero',
      one: 'one.tnum',
      two: 'two.tnum',
      three: 'three.tnum',
      four: 'four.tnum',
      five: 'five.tnum',
      six: 'six.tnum',
      seven: 'seven.tnum',
      eight: 'eight.tnum',
      nine: 'nine.tnum',
    },
  },
  {
    tag: 'zero',
    name: 'Slashed zero',
    single: { zero: 'zero.zero', 'zero.tnum': 'zero.tnum.zero' },
  },
  {
    tag: 'ss01',
    name: 'Double-storey g',
    single: { g: 'g.ss01' },
  },
  {
    tag: 'ss02',
    name: 'Double-storey a',
    single: { a: 'a.ss02' },
  },
  {
    tag: 'liga',
    name: 'Standard ligatures',
    ligatures: [
      [['f', 'f', 'i'], 'f_f_i'],
      [['f', 'f', 'l'], 'f_f_l'],
      [['f', 'f'], 'f_f'],
      [['f', 'i'], 'f_i'],
      [['f', 'l'], 'f_l'],
    ],
  },
  {
    tag: 'case',
    name: 'Case-sensitive forms',
    single: {
      hyphen: 'hyphen.case',
      endash: 'endash.case',
      emdash: 'emdash.case',
      periodcentered: 'periodcentered.case',
      parenleft: 'parenleft.case',
      parenright: 'parenright.case',
      bracketleft: 'bracketleft.case',
      bracketright: 'bracketright.case',
      braceleft: 'braceleft.case',
      braceright: 'braceright.case',
      guilsinglleft: 'guilsinglleft.case',
      guilsinglright: 'guilsinglright.case',
      guillemotleft: 'guillemotleft.case',
      guillemotright: 'guillemotright.case',
    },
  },
];

export const sans: Face<Design, Metrics> = {
  family: 'AppAutomaton Sans',
  vendor: 'APAU',
  version: '0.400',
  axes: AXES,
  masters: MASTERS,
  braces: BRACES,
  targets: {
    flex: { family: 'AppAutomaton Sans Flex' },
    web: { family: 'AppAutomaton Sans', axes: ['wght', 'opsz', 'GRAD'], pin: { APRT: 35, CNTR: 20 } },
  },
  design: DESIGN,
  designSpecs: DESIGN_SPECS,
  resolve,
  finish: (m) => ({ round: 0, bolden: gradeShift(m) }),
  vertical: (m) => ({ xHeight: m.xh, capHeight: m.cap, ascender: 1030, descender: -250 }),
  glyphs: glyphs(SPACING),
  kerning: kerningOf(KERNING),
  features: FEATURES,
};
