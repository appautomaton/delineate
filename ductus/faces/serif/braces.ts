// AppAutomaton Serif's braces: masters of single glyphs, where the shared masters cannot interpolate
// a letter, in user units. Written by `npm run braces` (check/braces.ts); `npm run check`
// verifies them.

import type { Location } from '../../src/face.ts';

export const BRACES: Record<string, Location[]> = {
  Atilde: [
    { wght: 550 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  C: [
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, APRT: 100 },
  ],
  Ccaron: [
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, APRT: 100 },
  ],
  Ccedilla: [
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 100 },
  ],
  D: [
    { wght: 550 },
  ],
  Edieresis: [
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  Euro: [
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 300, opsz: 96, APRT: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  K: [
    { wght: 550 },
  ],
  Ntilde: [
    { wght: 550 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  Otilde: [
    { wght: 550 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  Q: [
    { wght: 550 },
  ],
  Udieresis: [
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  Ydieresis: [
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  Zcaron: [
    { wght: 700, opsz: 96, CNTR: 100 },
  ],
  a: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  aacute: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  acircumflex: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  adieresis: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  ae: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  agrave: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  ampersand: [
    { opsz: 56 },
    { wght: 550 },
    { opsz: 56, GRAD: -100 },
    { opsz: 96, GRAD: -100 },
    { wght: 550, opsz: 56 },
    { wght: 550, opsz: 96 },
    { wght: 700, opsz: 56 },
  ],
  aring: [
    { wght: 550 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
  ],
  at: [
    { wght: 300, opsz: 96, APRT: 0 },
    { wght: 300, opsz: 96, APRT: 100 },
  ],
  atilde: [
    { wght: 550 },
    { opsz: 96, GRAD: -100 },
    { opsz: 96, GRAD: 100 },
    { wght: 550, GRAD: -100 },
    { wght: 550, GRAD: 100 },
    { wght: 300, opsz: 96, GRAD: -100 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, GRAD: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  c: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  ccaron: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, APRT: 100, CNTR: 100 },
    { wght: 700, APRT: 100, CNTR: 100 },
    { wght: 700, opsz: 96, APRT: 100 },
  ],
  ccedilla: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, APRT: 100, CNTR: 100 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, APRT: 100 },
    { opsz: 96, APRT: 100, CNTR: 100 },
    { wght: 700, APRT: 100, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, APRT: 100 },
    { wght: 700, opsz: 96, APRT: 100, CNTR: 100 },
  ],
  cent: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 100 },
  ],
  copyright: [
    { wght: 550 },
  ],
  degree: [
    { CNTR: 25 },
    { wght: 550 },
    { opsz: 96, CNTR: 25 },
    { wght: 550, CNTR: 0 },
    { wght: 550, opsz: 96 },
    { wght: 700, CNTR: 25 },
    { wght: 550, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 0 },
    { wght: 700, opsz: 96, CNTR: 25 },
  ],
  e: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  eacute: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  ecircumflex: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
  ],
  edieresis: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  egrave: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  m: [
    { wght: 300, opsz: 96, CNTR: 100 },
  ],
  ntilde: [
    { wght: 550 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  oe: [
    { wght: 300, APRT: 100, CNTR: 0 },
  ],
  otilde: [
    { wght: 550 },
    { wght: 300, opsz: 96, CNTR: 0 },
    { wght: 300, opsz: 96, CNTR: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
  s: [
    { wght: 300, opsz: 96, APRT: 0 },
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  scaron: [
    { wght: 300, opsz: 96, APRT: 0 },
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  sterling: [
    { wght: 550 },
    { wght: 550, CNTR: 0 },
  ],
  udieresis: [
    { wght: 300, opsz: 96, CNTR: 0 },
  ],
  w: [
    { wght: 550 },
    { opsz: 96, GRAD: 100 },
    { wght: 550, GRAD: 100 },
    { wght: 700, opsz: 96, CNTR: 0 },
  ],
};
