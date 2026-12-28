/**
 * Renocrypt's glyphs, in the font's order, drawn by letters.ts, capitals.ts, figures.ts and
 * signs.ts and spaced by a spacer: index.ts gives them Renocrypt's own, and a sibling may give
 * the same drawings its own.
 */

import type { GlyphDef } from '../../src/face.ts';
import { place, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { LETTERS, PUNCTUATION } from './letters.ts';
import { SIGNS } from './signs.ts';
import type { Metrics } from './space.ts';

export const glyphs = (sp: Spacer<Metrics>): GlyphDef<Metrics>[] => place(sp, [...LETTERS, ...CAPITALS, ...FIGURES, ...SIGNS, ...PUNCTUATION]);
