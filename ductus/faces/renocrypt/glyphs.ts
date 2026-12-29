/**
 * Renocrypt's glyphs, in the font's order, drawn by letters.ts, capitals.ts, figures.ts and signs.ts, by italics.ts where the
 * italic writes a letter its own way, and given their serifs by serifs.ts. A spacer spaces them: the roman and the italic
 * each have their own (index.ts).
 */

import type { GlyphDef } from '../../src/face.ts';
import { place, type Glyph, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { ITALICS } from './italics.ts';
import { JOINED } from './joined.ts';
import { LETTERS, PUNCTUATION } from './letters.ts';
import { accented } from './marks.ts';
import { serifed } from './serifs.ts';
import { SIGNS } from './signs.ts';
import { SYMBOLS } from './symbols.ts';
import type { Metrics } from './space.ts';

/** Every drawing before spacing, upright, for check/space.ts to measure. */
export const BODIES: Glyph<Metrics>[] = [...LETTERS, ...JOINED, ...CAPITALS, ...FIGURES, ...SIGNS, ...SYMBOLS, ...PUNCTUATION].map((g) => {
  const roman = g.draw;
  if (typeof roman !== 'function') return g;
  const italic = ITALICS[g.name];
  return { ...g, draw: serifed(g.name, italic ? (m, x0) => (m.italic ? italic : roman)(m, x0) : roman) };
});

/** The glyphs as spaced, and the accented letters on them, which keep their letters' sides. */
export function glyphs(sp: Spacer<Metrics>): GlyphDef<Metrics>[] {
  const spaced = place(sp, BODIES);
  return [...spaced, ...accented(spaced)];
}
