/**
 * Delineate: a sans and a serif cut by one chisel, one font from Thin to Bold and from the one to the other.
 *
 * The serifs grow out of the sans along `SERF`. A `g` cannot: of one storey in the sans and two in the serif, it changes over
 * half way (`rvrn`). Its italic, `delineate-italic`, is the same drawings leant, with its small letters written (italics.ts).
 * notes.md is its brief.
 */

import type { Face, FeatureSpec, Location } from '../../src/face.ts';
import { kerningOf, type KerningTable } from '../../src/kit/kerning.ts';
import { slant } from '../../src/kit/slant.ts';
import { BRACES } from './braces.ts';
import { glyphs } from './glyphs.ts';
import { KERNING } from './kerning.ts';
import { MASTERS } from './masters.ts';
import { SERIF, SIDES } from './sides.ts';
import { AXES, DESIGN, DESIGN_SPECS, resolve, type Design, type Metrics } from './space.ts';
import { spacing, type Sides } from './spacing.ts';

const FIGURES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const CASED = ['hyphen', 'endash', 'emdash', 'periodcentered', 'parenleft', 'parenright', 'bracketleft', 'bracketright', 'braceleft', 'braceright', 'guilsinglleft', 'guilsinglright', 'guillemotleft', 'guillemotright'];
const single = (names: readonly string[]) => Object.fromEntries(names.map((n) => [n, `${n}.serif`]));
const features = (italic: boolean): FeatureSpec[] => [
  { tag: 'rvrn', name: 'The serif’s own letters', single: single(italic ? ['a', 'ae', 'f', 'aacute', 'agrave', 'acircumflex', 'adieresis', 'atilde', 'aring'] : ['g']), when: { axis: 'SERF', from: 50 } },
  { tag: 'tnum', name: 'Tabular figures', single: { ...Object.fromEntries(FIGURES.map((f) => [f, `${f}.tnum`])), 'zero.zero': 'zero.tnum.zero' } },
  { tag: 'zero', name: 'Slashed zero', single: { zero: 'zero.zero', 'zero.tnum': 'zero.tnum.zero' } },
  { tag: 'ss01', name: 'Single-storey a', single: { a: 'a.ss01' } },
  { tag: 'ss02', name: 'Ampersand as et', single: { ampersand: 'ampersand.ss02' } },
  { tag: 'case', name: 'Case-sensitive forms', single: Object.fromEntries(CASED.map((n) => [n, `${n}.case`])) },
];

/** What the roman and the italic do not share: how far they lean, and what the checks measured from their drawings. */
interface Style { family: string; design: Design; sides: Sides; serif: Sides; kerning: KerningTable; braces: Record<string, Location[]> }

export function style({ family, design, sides, serif, kerning, braces }: Style): Face<Design, Metrics> {
  const { lean } = design, all = glyphs(spacing(sides, serif), design);
  return {
    family,
    vendor: 'DLNT',
    version: '0.100',
    axes: AXES,
    masters: MASTERS,
    braces,
    targets: { web: { family: 'Delineate' } },
    design,
    designSpecs: DESIGN_SPECS,
    resolve,
    finish: (m) => ({ round: 0, bolden: m.grade * m.s * 0.055 }),
    vertical: (m) => ({ xHeight: m.xh, capHeight: m.cap, ascender: 950, descender: -250 }),
    ...(lean ? { slant: lean } : {}),
    glyphs: lean ? all.map((g) => ({ ...g, draw: (m: Metrics) => slant(g.draw(m), lean, m.xh / 2, Math.max(0, 1 - 2 * m.w)) })) : all,
    kerning: kerningOf(kerning),
    features: features(lean > 0),
  };
}

export const delineate = style({ family: 'Delineate', design: DESIGN, sides: SIDES, serif: SERIF, kerning: KERNING, braces: BRACES });
