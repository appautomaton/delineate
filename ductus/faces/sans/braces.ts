// AppAutomaton Sans's braces: masters of single glyphs, where the shared masters cannot interpolate
// a letter, in user units. Written by `npm run braces` (check/braces.ts); `npm run check`
// verifies them.

import type { Location } from '../../src/face.ts';

export const BRACES: Record<string, Location[]> = {
  Acircumflex: [
    { opsz: 72, GRAD: -100 },
    { opsz: 72, GRAD: 100 },
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 300, opsz: 72, GRAD: 100 },
    { wght: 700, opsz: 72, GRAD: -100 },
  ],
  Adieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Atilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Ccaron: [
    { opsz: 72, GRAD: -100 },
    { wght: 300, APRT: 0, CNTR: 100 },
    { wght: 300, opsz: 72, GRAD: -100 },
    { wght: 300, opsz: 72, APRT: 0 },
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 300, opsz: 72, APRT: 100 },
  ],
  Ccedilla: [
    { wght: 300, opsz: 72, APRT: 0 },
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, APRT: 100 },
    { opsz: 72, APRT: 100, CNTR: 100 },
    { wght: 700, opsz: 72, APRT: 0 },
    { wght: 700, opsz: 72, APRT: 100 },
  ],
  Ecircumflex: [
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 700, opsz: 72, CNTR: 100 },
  ],
  Edieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
  ],
  Icircumflex: [
    { wght: 700, opsz: 72, CNTR: 100 },
  ],
  Idieresis: [
    { CNTR: 60 },
  ],
  Ntilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Ocircumflex: [
    { wght: 300, opsz: 72, CNTR: 0 },
  ],
  Odieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Otilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Scaron: [
    { wght: 300, opsz: 72, APRT: 0 },
    { wght: 300, opsz: 72, CNTR: 0 },
  ],
  Ucircumflex: [
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 700, opsz: 72, CNTR: 100 },
  ],
  Udieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  Ydieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
  ],
  "a.ss02": [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  adieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
  ],
  ae: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  atilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  ccaron: [
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 300, opsz: 72, APRT: 100 },
  ],
  ccedilla: [
    { wght: 300, APRT: 100, CNTR: 0 },
    { wght: 300, APRT: 100, CNTR: 100 },
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 700, APRT: 100, CNTR: 100 },
  ],
  edieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  iacute: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  idieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
  ],
  igrave: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  ntilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  odieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
  ],
  oe: [
    { wght: 300, APRT: 100, CNTR: 100 },
  ],
  otilde: [
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  scaron: [
    { GRAD: -100, CNTR: 100 },
    { wght: 300, opsz: 72, APRT: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { wght: 300, opsz: 72, APRT: 100 },
    { wght: 700, opsz: 72, APRT: 0 },
  ],
  ucircumflex: [
    { wght: 300, opsz: 72, CNTR: 0 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  udieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  ydieresis: [
    { CNTR: 60 },
    { wght: 700, CNTR: 60 },
    { wght: 300, opsz: 72, CNTR: 100 },
  ],
  "zero.zero": [
    { GRAD: -100, CNTR: 100 },
    { opsz: 72, GRAD: -100 },
    { wght: 300, GRAD: -100, CNTR: 100 },
    { wght: 300, opsz: 72, GRAD: -100 },
    { wght: 300, opsz: 72, CNTR: 100 },
    { opsz: 72, GRAD: -100, CNTR: 100 },
    { wght: 700, opsz: 72, CNTR: 100 },
    { wght: 300, opsz: 72, GRAD: -100, CNTR: 100 },
  ],
};
