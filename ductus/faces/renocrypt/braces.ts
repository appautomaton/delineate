// Renocrypt's braces: masters of single glyphs, where the shared masters cannot interpolate
// a letter, in user units. Written by `npm run braces` (check/braces.ts); `npm run check`
// verifies them.

import type { Location } from '../../src/face.ts';

export const BRACES: Record<string, Location[]> = {
  J: [
    { wght: 650 },
    { wght: 650, ROND: 100 },
  ],
  a: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, opsz: 120 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  ampersand: [
    { wght: 250 },
  ],
  "ampersand.ss01": [
    { GRAD: 100, CNTR: 100 },
    { GRAD: 100, ROND: 100, CNTR: 100 },
    { wght: 900, GRAD: 100, CNTR: 100 },
    { wght: 900, GRAD: 100, ROND: 100, CNTR: 100 },
  ],
  at: [
    { wght: 650 },
  ],
  c: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  e: [
    { wght: 650 },
    { wght: 650, ROND: 100 },
  ],
  five: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, opsz: 120 },
    { wght: 650, ROND: 100, CNTR: 100 },
    { wght: 650, opsz: 120, CNTR: 100 },
    { wght: 650, opsz: 120, ROND: 100 },
    { wght: 650, opsz: 120, ROND: 100, CNTR: 100 },
  ],
  "five.pnum": [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, opsz: 120 },
    { wght: 650, ROND: 100, CNTR: 100 },
    { wght: 650, opsz: 120, CNTR: 100 },
    { wght: 650, opsz: 120, ROND: 100 },
    { wght: 650, opsz: 120, ROND: 100, CNTR: 100 },
  ],
  g: [
    { wght: 250 },
    { wght: 650 },
    { wght: 250, ROND: 100 },
    { wght: 650, ROND: 100 },
  ],
  h: [
    { wght: 250 },
    { wght: 250, CNTR: 100 },
  ],
  m: [
    { wght: 250 },
  ],
  n: [
    { wght: 250 },
    { wght: 250, CNTR: 100 },
  ],
  nine: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  "nine.pnum": [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  one: [
    { wght: 250 },
    { wght: 250, ROND: 100 },
  ],
  "one.pnum": [
    { wght: 250 },
    { wght: 250, ROND: 100 },
  ],
  question: [
    { wght: 250 },
    { wght: 250, GRAD: -100 },
    { wght: 250, ROND: 100 },
    { wght: 250, GRAD: -100, ROND: 100 },
  ],
  r: [
    { wght: 250 },
    { wght: 650 },
    { wght: 250, CNTR: 0 },
    { wght: 250, CNTR: 100 },
    { wght: 250, ROND: 100 },
    { wght: 250, opsz: 120 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 250, ROND: 100, CNTR: 0 },
    { wght: 250, ROND: 100, CNTR: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  s: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  six: [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  "six.pnum": [
    { wght: 650 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  three: [
    { wght: 250 },
    { wght: 650 },
    { wght: 250, CNTR: 0 },
    { wght: 250, CNTR: 100 },
    { wght: 250, ROND: 100 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 250, ROND: 100, CNTR: 0 },
    { wght: 250, ROND: 100, CNTR: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  "three.pnum": [
    { wght: 250 },
    { wght: 650 },
    { wght: 250, CNTR: 0 },
    { wght: 250, CNTR: 100 },
    { wght: 250, ROND: 100 },
    { wght: 650, CNTR: 100 },
    { wght: 650, ROND: 100 },
    { wght: 250, ROND: 100, CNTR: 0 },
    { wght: 250, ROND: 100, CNTR: 100 },
    { wght: 650, ROND: 100, CNTR: 100 },
  ],
  u: [
    { wght: 250 },
  ],
};
