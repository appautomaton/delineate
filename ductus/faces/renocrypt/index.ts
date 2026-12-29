/**
 * Renocrypt: a grotesque with an even stroke, made to be read by people who read a lot, from Thin to Black and from sans to slab.
 *
 * One family in two fonts, since a roman a cannot become an italic one: this one, and `renocrypt-italic`, which draws the same
 * glyphs with the italic's measures and leans them. In each the serifs grow out of the sans on an axis of their own (`SERF`),
 * kerning is measured from the outlines, and six OpenType features (tnum, zero, ss01, ss02, liga, case) reach the alternates
 * among its 244 glyphs. notes.md is its brief.
 */

import type { Face, FeatureSpec, Location } from '../../src/face.ts';
import { kerningOf, type KerningTable } from '../../src/kit/kerning.ts';
import { slant } from '../../src/kit/slant.ts';
import { BRACES } from './braces.ts';
import { KERNING } from './kerning.ts';
import { glyphs } from './glyphs.ts';
import { MASTERS } from './masters.ts';
import { SIDES, SLAB } from './sides.ts';
import { AXES, DESIGN, DESIGN_SPECS, gradeShift, resolve, type Design, type Metrics } from './space.ts';
import { spacing, type Sides } from './spacing.ts';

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
    name: 'Dotted zero',
    single: { zero: 'zero.zero', 'zero.tnum': 'zero.tnum.zero' },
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

/** What the roman and the italic do not share: their measures, and what the checks measured from their drawings. */
interface Style {
  family: string;
  design: Design;
  /** Degrees it leans. */
  lean: number;
  sides: Sides;
  slab: Sides;
  kerning: KerningTable;
  braces: Record<string, Location[]>;
}

export function style({ family, design, lean, sides, slab, kerning, braces }: Style): Face<Design, Metrics> {
  const spaced = glyphs(spacing(sides, slab));
  return {
    family,
    vendor: 'RNCR',
    version: '0.300',
    axes: AXES,
    masters: MASTERS,
    braces,
    targets: {
      // Every axis: the instrument's font, and the one for designers.
      flex: { family: 'Renocrypt Flex' },
      // The axes a page binds to its system (weight, size, scheme) and the serif, the drawing held at its
      // defaults: sharp, of normal aperture and contrast.
      web: { family: 'Renocrypt', axes: ['wght', 'SERF', 'opsz', 'GRAD'], pin: { ROND: 0, APRT: 25, CNTR: 20 } },
    },
    design,
    designSpecs: DESIGN_SPECS,
    resolve,
    finish: (m) => ({ round: m.round, bolden: gradeShift(m) }),
    vertical: (m) => ({ xHeight: m.xh, capHeight: m.cap, ascender: 950, descender: -250 }),
    ...(lean ? { slant: lean } : {}),
    glyphs: lean ? spaced.map((g) => ({ ...g, draw: (m) => slant(g.draw(m), lean, m.xh / 2, m.light) })) : spaced,
    kerning: kerningOf(kerning),
    features: FEATURES,
  };
}

export const renocrypt = style({ family: 'Renocrypt', design: DESIGN, lean: 0, sides: SIDES, slab: SLAB, kerning: KERNING, braces: BRACES });
