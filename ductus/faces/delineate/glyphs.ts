/** Delineate's glyphs, in the font's order. */

import type { GlyphDef } from '../../src/face.ts';
import { place, type Glyph, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { STEP } from './change.ts';
import { ITALICS } from './italics.ts';
import { JOINED } from './joined.ts';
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
  const italic = design.lean > 0;
  return [NOTDEF, ...LETTERS, ...JOINED, ...CAPITALS, ...FIGURES, ...SIGNS, ...SPACING_MARKS].map((g) => {
    const draw = italic && ITALICS[g.name] ? at(ITALICS[g.name]) : g.draw;
    if (typeof draw !== 'function') return g;
    const tag = tagged((m) => draw(m, 0).strokes, design);
    return { ...g, draw: (m, x0) => { const d = draw(m, x0); return { ...d, strokes: tag(d.strokes) }; } };
  });
}

export const BODIES = bodies(DESIGN);

/** The glyphs as spaced, and the accented letters on them, which keep their letters' sides. */
export function glyphs(sp: Spacer<Metrics>, design: Design): GlyphDef<Metrics>[] {
  const own = bodies(design), spaced = place(sp, own), turns = design.lean > 0 ? /^(a|ae|f|a(acute|grave|circumflex|dieresis|tilde|ring))$/ : /^g$/;
  const all = [...spaced, ...accented(spaced, own).map((g) => {
    const tag = tagged((m) => g.draw(m).strokes, design);
    return { ...g, draw: (m: Metrics) => { const d = g.draw(m); return { ...d, strokes: tag(d.strokes) }; } };
  })];
  return all.map((g) => (turns.test(g.name) ? { ...g, changes: { ...STEP, into: (m: Metrics) => g.draw({ ...m, into: true }) } } : g));
}
