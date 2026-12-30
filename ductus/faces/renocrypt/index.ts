/**
 * Renocrypt: a sans, a slab and a serif on one skeleton, made to be read by people who read a lot, from Thin to Black.
 *
 * One family in two fonts, since a roman a cannot become an italic one: this one, and `renocrypt-italic`, which draws the same
 * glyphs with the italic's measures and leans them. In each, one axis (`SERF`) runs from the sans at 0 to the slab at 100 and the serif at 200,
 * kerning is measured from the outlines, and five OpenType features (tnum, zero, ss01, ss02, case) reach the alternates
 * among its 239 glyphs. notes.md is its brief.
 */

import type { Drawn, Face, FeatureSpec, Location } from '../../src/face.ts';
import { kerningOf, type KerningTable } from '../../src/kit/kerning.ts';
import { slant } from '../../src/kit/slant.ts';
import { BRACES } from './braces.ts';
import { KERNING } from './kerning.ts';
import { glyphs } from './glyphs.ts';
import { MASTERS } from './masters.ts';
import { blend } from './parts.ts';
import { FLARE, SIDES, SLAB } from './sides.ts';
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
  flare: Sides;
  kerning: KerningTable;
  braces: Record<string, Location[]>;
}

/** A glyph leant over, its rounds solved anew where a letter is solved and run straight between: see `settled`. */
const leant = (draw: (m: Metrics) => Drawn, lean: number) => (m: Metrics): Drawn => {
  const at = m.corners().map(([k, share]) => [slant(draw(k), lean, k.xh / 2, k.light), share] as const);
  return { strokes: blend(at.map(([d, share]) => [d.strokes, share])), advance: at.reduce((n, [d, share]) => n + d.advance * share, 0) };
};

export function style({ family, design, lean, sides, slab, flare, kerning, braces }: Style): Face<Design, Metrics> {
  const spaced = glyphs(spacing(sides, slab, flare));
  return {
    family,
    vendor: 'RNCR',
    version: '0.300',
    axes: AXES,
    masters: MASTERS,
    braces,
    targets: {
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
    glyphs: lean ? spaced.map((g) => ({ ...g, draw: leant(g.draw, lean) })) : spaced,
    kerning: kerningOf(kerning),
    features: FEATURES,
  };
}

export const renocrypt = style({ family: 'Renocrypt', design: DESIGN, lean: 0, sides: SIDES, slab: SLAB, flare: FLARE, kerning: KERNING, braces: BRACES });
