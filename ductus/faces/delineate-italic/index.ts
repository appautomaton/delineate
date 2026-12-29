/**
 * Delineate's italic: the roman's glyphs drawn with the italic's measures, its small letters as it writes them
 * (../delineate/italics.ts), leant twelve degrees. What is measured from the drawings is its own.
 */

import { style } from '../delineate/index.ts';
import { ITALIC } from '../delineate/space.ts';
import { BRACES } from './braces.ts';
import { KERNING } from './kerning.ts';
import { SERIF, SIDES } from './sides.ts';

export const delineateItalic = style({ family: 'Delineate Italic', design: ITALIC, sides: SIDES, serif: SERIF, kerning: KERNING, braces: BRACES });
