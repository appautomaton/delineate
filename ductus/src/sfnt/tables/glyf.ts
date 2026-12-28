/**
 * glyf table, default master: simple and composite glyphs.
 *
 * API: buildGlyf(glyphs): { glyf, offsets }, where offsets (numGlyphs + 1) feed loca.
 * Contract: coordinates as compressed deltas (short vectors, same-as-previous, repeated
 * flags); no instructions; OVERLAP_SIMPLE on the first flag of every non-empty glyph, since a
 * variable font keeps the overlaps where strokes join; each record padded to 4 bytes; an
 * empty glyph has no record. A composite places each component at (0, 0), as byte offsets
 * rounded to the grid; its first component carries OVERLAP_COMPOUND, since its components
 * overlap where strokes join, and USE_MY_METRICS when its advance is the composite's at
 * every master, so a renderer takes the composite's metrics from it as they vary.
 */

import { Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';

const ON_CURVE = 0x01;
const X_SHORT = 0x02;
const Y_SHORT = 0x04;
const REPEAT = 0x08;
const X_SAME_OR_POSITIVE = 0x10;
const Y_SAME_OR_POSITIVE = 0x20;
const OVERLAP_SIMPLE = 0x40;

const ARGS_ARE_XY_VALUES = 0x0002;
const ROUND_XY_TO_GRID = 0x0004;
const MORE_COMPONENTS = 0x0020;
const USE_MY_METRICS = 0x0200;
const OVERLAP_COMPOUND = 0x0400;

function encodeGlyph(w: Writer, glyph: PreparedGlyph): void {
  const coords = glyph.coords[0];
  const b = glyph.bounds[0]!;
  w.i16(glyph.endPts.length).i16(b.xMin).i16(b.yMin).i16(b.xMax).i16(b.yMax);
  for (const end of glyph.endPts) w.u16(end);
  w.u16(0); // instructionLength

  const flags: number[] = [];
  const xs = new Writer();
  const ys = new Writer();
  let px = 0;
  let py = 0;
  for (let i = 0; i < glyph.onCurve.length; i++) {
    const dx = coords[2 * i] - px;
    const dy = coords[2 * i + 1] - py;
    px += dx;
    py += dy;
    let f = glyph.onCurve[i] ? ON_CURVE : 0;
    if (dx === 0) f |= X_SAME_OR_POSITIVE;
    else if (dx >= -255 && dx <= 255) {
      f |= X_SHORT | (dx > 0 ? X_SAME_OR_POSITIVE : 0);
      xs.u8(Math.abs(dx));
    } else xs.i16(dx);
    if (dy === 0) f |= Y_SAME_OR_POSITIVE;
    else if (dy >= -255 && dy <= 255) {
      f |= Y_SHORT | (dy > 0 ? Y_SAME_OR_POSITIVE : 0);
      ys.u8(Math.abs(dy));
    } else ys.i16(dy);
    if (i === 0) f |= OVERLAP_SIMPLE;
    flags.push(f);
  }
  for (let i = 0; i < flags.length; ) {
    let run = 1;
    while (i + run < flags.length && flags[i + run] === flags[i] && run < 256) run++;
    if (run > 1) {
      w.u8(flags[i] | REPEAT).u8(run - 1);
    } else {
      w.u8(flags[i]);
    }
    i += run;
  }
  w.bytes(xs.finish()).bytes(ys.finish());
}

function encodeComposite(w: Writer, glyph: PreparedGlyph, glyphs: readonly PreparedGlyph[]): void {
  const b = glyph.bounds[0] ?? { xMin: 0, yMin: 0, xMax: 0, yMax: 0 };
  w.i16(-1).i16(b.xMin).i16(b.yMin).i16(b.xMax).i16(b.yMax);
  const first = glyphs[glyph.components[0]];
  const metrics = first.advances.every((a, m) => a === glyph.advances[m]);
  glyph.components.forEach((gid, i) => {
    let f = ARGS_ARE_XY_VALUES | ROUND_XY_TO_GRID;
    if (i < glyph.components.length - 1) f |= MORE_COMPONENTS;
    if (i === 0) f |= OVERLAP_COMPOUND | (metrics ? USE_MY_METRICS : 0);
    w.u16(f).u16(gid).u8(0).u8(0); // dx, dy
  });
}

export function buildGlyf(glyphs: readonly PreparedGlyph[]): { glyf: Uint8Array; offsets: number[] } {
  const w = new Writer();
  const offsets: number[] = [];
  for (const glyph of glyphs) {
    offsets.push(w.length);
    if (glyph.components.length > 0) encodeComposite(w, glyph, glyphs);
    else if (glyph.endPts.length > 0) encodeGlyph(w, glyph);
    else continue;
    w.align(4);
  }
  offsets.push(w.length);
  return { glyf: w.finish(), offsets };
}
