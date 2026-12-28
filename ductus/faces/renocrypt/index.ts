/**
 * Renocrypt: a rational neo-grotesque for screens and motion, the first face drawn with Ductus.
 *
 * Calibrated against Helvetica Neue and Geist: a large x-height, level terminals, tauter outer
 * curves, squarer heavy counters, measured GPOS class kerning, and six OpenType GSUB features
 * (pnum, zero, ss01, ss02, liga, case) across 134 glyphs.
 */

import type { Face, FeatureSpec } from '../../src/face.ts';
import { kerningOf } from '../../src/kit/kerning.ts';
import { BRACES } from './braces.ts';
import { KERNING } from './kerning.ts';
import { glyphs } from './glyphs.ts';
import { MASTERS } from './masters.ts';
import { AXES, DESIGN, DESIGN_SPECS, gradeShift, resolve, type Design, type Metrics } from './space.ts';
import { SPACING } from './spacing.ts';

const FEATURES: FeatureSpec[] = [
  {
    tag: 'pnum',
    name: 'Proportional figures',
    single: {
      zero: 'zero.pnum',
      'zero.zero': 'zero.pnum.zero',
      one: 'one.pnum',
      two: 'two.pnum',
      three: 'three.pnum',
      four: 'four.pnum',
      five: 'five.pnum',
      six: 'six.pnum',
      seven: 'seven.pnum',
      eight: 'eight.pnum',
      nine: 'nine.pnum',
    },
  },
  {
    tag: 'zero',
    name: 'Dotted zero',
    single: { zero: 'zero.zero', 'zero.pnum': 'zero.pnum.zero' },
  },
  {
    tag: 'ss01',
    name: 'Et ampersand',
    single: { ampersand: 'ampersand.ss01' },
  },
  {
    tag: 'ss02',
    name: 'Single-storey a',
    single: { a: 'a.ss02' },
  },
  {
    tag: 'liga',
    name: 'Standard ligatures',
    ligatures: [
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
    },
  },
];

export const renocrypt: Face<Design, Metrics> = {
  family: 'Renocrypt',
  vendor: 'RNCR',
  version: '0.200',
  axes: AXES,
  masters: MASTERS,
  braces: BRACES,
  targets: {
    // Every axis: the instrument's font, and the one for designers.
    flex: { family: 'Renocrypt Flex' },
    // The axes a page binds to its system (weight, size, scheme), the drawing held at its
    // defaults: sharp, of normal aperture and contrast.
    web: { family: 'Renocrypt', axes: ['wght', 'opsz', 'GRAD'], pin: { ROND: 0, APRT: 25, CNTR: 20 } },
  },
  design: DESIGN,
  designSpecs: DESIGN_SPECS,
  resolve,
  finish: (m) => ({ round: m.round, bolden: gradeShift(m) }),
  vertical: (m) => ({ xHeight: m.xh, capHeight: m.cap, ascender: 950, descender: -250 }),
  // Its drawings, spaced by its spacing: a sibling spaces the same drawings with its own.
  glyphs: glyphs(SPACING),
  kerning: kerningOf(KERNING),
  features: FEATURES,
};
