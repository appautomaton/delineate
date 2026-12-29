/** Delineate's glyphs, in the font's order. */

import type { GlyphDef } from '../../src/face.ts';
import { place, type Glyph, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { ITALICS, aWritten, fWritten } from './italics.ts';
import { JOINED, aeWritten } from './joined.ts';
import { LETTERS } from './letters.ts';
import { SPACING_MARKS, accented } from './marks.ts';
import { at, box } from './parts.ts';
import { SIGNS } from './signs.ts';
import { DESIGN, type Design, type Metrics } from './space.ts';
import { tagged } from './tags.ts';

/** What a missing character shows: an empty frame. */
const NOTDEF: Glyph<Metrics> = { name: '.notdef', draw: at(() => ({ strokes: [box(0, 40, 0, 700), box(400, 440, 0, 700), box(0, 440, 0, 40), box(0, 440, 660, 700)], x1: 440 })) };

/** Every drawing before spacing, for check/space.ts to measure: the roman's, or the italic's, upright still. */
export function bodies(design: Design): Glyph<Metrics>[] {
  // Only the roman has a g of two storeys, and only the italic a written a and f; each is swapped in as the serif grows.
  const italic = design.lean > 0;
  const written: Glyph<Metrics>[] = italic ? [{ name: 'a.serif', draw: at(aWritten) }, { name: 'ae.serif', draw: at(aeWritten) }, { name: 'f.serif', draw: at(fWritten) }] : [];
  return [NOTDEF, ...LETTERS, ...JOINED, ...CAPITALS, ...FIGURES, ...SIGNS, ...SPACING_MARKS, ...written].filter((g) => !(italic && g.name === 'g.serif')).map((g) => {
    const draw = italic && ITALICS[g.name] ? at(ITALICS[g.name]) : g.draw;
    if (typeof draw !== 'function') return g;
    const tag = tagged((m) => draw(m, 0).strokes, design);
    return { ...g, draw: (m, x0) => { const d = draw(m, x0); return { ...d, strokes: tag(d.strokes) }; } };
  });
}

export const BODIES = bodies(DESIGN);

/** The glyphs as spaced, and the accented letters on them, which keep their letters' sides. */
export function glyphs(sp: Spacer<Metrics>, design: Design): GlyphDef<Metrics>[] {
  const own = bodies(design), spaced = place(sp, own);
  return [...spaced, ...accented(spaced, own).map((g) => {
    const tag = tagged((m) => g.draw(m).strokes, design);
    return { ...g, draw: (m: Metrics) => { const d = g.draw(m); return { ...d, strokes: tag(d.strokes) }; } };
  })];
}
