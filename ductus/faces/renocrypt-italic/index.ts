/**
 * Renocrypt's italic: the roman's glyphs drawn with the italic's measures and the letters it writes its own way
 * (../renocrypt/italics.ts), then leant ten degrees. What is measured from the drawings is its own.
 */

import { style } from '../renocrypt/index.ts';
import { ITALIC } from '../renocrypt/space.ts';
import { BRACES } from './braces.ts';
import { KERNING } from './kerning.ts';
import { FLARE, SIDES, SLAB } from './sides.ts';

export const renocryptItalic = style({ family: 'Renocrypt Italic', design: ITALIC, lean: 10, sides: SIDES, slab: SLAB, flare: FLARE, kerning: KERNING, braces: BRACES });
