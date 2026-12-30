/**
 * Renocrypt's glyphs, in the font's order, drawn by letters.ts, capitals.ts, figures.ts and signs.ts, by italics.ts where the
 * italic writes a letter its own way, and given their serifs by serifs.ts. A spacer spaces them: the roman and the italic
 * each have their own (index.ts).
 */

import type { GlyphDef } from '../../src/face.ts';
import { between, place, type Draw, type Glyph, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { ITALICS } from './italics.ts';
import { JOINED } from './joined.ts';
import { LETTERS, PUNCTUATION } from './letters.ts';
import { accented } from './marks.ts';
import { settled, stretched } from './parts.ts';
import { serifed, squared } from './serifs.ts';
import { SIGNS } from './signs.ts';
import { SYMBOLS } from './symbols.ts';
import type { Metrics } from './space.ts';
import { FLARE_WIDTHS, HEIGHTS, SLAB_WIDTHS, WIDTHS } from './widths.ts';
import { LEANT } from '../renocrypt-italic/widths.ts';

/** Letters as wide and as tall as the ones they are made of. */
const AS: Record<string, string> = { oslash: 'o', Oslash: 'O', dotlessi: 'i', 'zero.zero': 'zero' };
/** A drawing at the width and height it is set to (widths.ts, and the italic's own). */
const fitted = (glyph: string, draw: Draw<Metrics>): Draw<Metrics> => {
  const name = AS[glyph] ?? glyph;
  const [ky, up] = HEIGHTS[name] ?? [1, 0];
  const roman = [WIDTHS[name], SLAB_WIDTHS[name], FLARE_WIDTHS[name]];
  return (m, x0) => {
    const wide = (m.italic ? LEANT[name] : roman)?.[m.flare ? 2 : m.slab ? 1 : 0];
    return wide ? stretched(draw(m, x0), x0, between(wide, m.light, m.heavy, m.display), ky, up) : draw(m, x0);
  };
};

/** Every drawing before spacing, upright, for check/space.ts to measure. */
export const BODIES: Glyph<Metrics>[] = [...LETTERS, ...JOINED, ...CAPITALS, ...FIGURES, ...SIGNS, ...SYMBOLS, ...PUNCTUATION].map((g) => {
  const roman = g.draw;
  if (typeof roman !== 'function') return g;
  const italic = ITALICS[g.name];
  const whole = serifed(g.name, fitted(g.name, italic ? (m, x0) => (m.italic ? italic : roman)(m, x0) : roman));
  // A bullet is a mark of its own, round in both.
  return { ...g, draw: settled(g.name === 'bullet' ? whole : (m, x0) => { const b = whole(m, x0); return { ...b, strokes: squared(b.strokes, m) }; }) };
});

/** The glyphs as spaced, and the accented letters on them, which keep their letters' sides. */
export function glyphs(sp: Spacer<Metrics>): GlyphDef<Metrics>[] {
  const spaced = place(sp, BODIES);
  return [...spaced, ...accented(spaced)];
}
