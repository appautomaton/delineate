/**
 * head table, version 1.0.
 *
 * API: buildHead(input): Uint8Array; CHECKSUM_ADJUSTMENT_OFFSET locates the field the sfnt
 * assembler patches. Contract: checkSumAdjustment is written as 0; flags set baseline at y=0 and
 * left sidebearing point at x=0; indexToLocFormat is 1 (long loca); dates are LONGDATETIME
 * converted from Unix seconds.
 */

import { Writer } from '../binary.ts';
import type { Bounds } from '../glyphs.ts';

export const CHECKSUM_ADJUSTMENT_OFFSET = 8;

const SECONDS_FROM_1904_TO_1970 = 2082844800;

export interface HeadInput {
  unitsPerEm: number;
  fontRevision: number;
  timestamp: number; // Unix seconds
  bounds: Bounds; // default master, every glyph
  italic?: boolean;
}

export function buildHead({ unitsPerEm, fontRevision, timestamp, bounds, italic }: HeadInput): Uint8Array {
  const seconds = timestamp + SECONDS_FROM_1904_TO_1970;
  const w = new Writer();
  w.u16(1).u16(0);
  w.fixed(fontRevision);
  w.u32(0); // checkSumAdjustment
  w.u32(0x5f0f3cf5); // magicNumber
  w.u16(0b11);
  w.u16(unitsPerEm);
  for (let i = 0; i < 2; i++) w.u32(Math.floor(seconds / 0x100000000)).u32(seconds % 0x100000000); // created, modified
  w.i16(bounds.xMin).i16(bounds.yMin).i16(bounds.xMax).i16(bounds.yMax);
  w.u16(italic ? 0b10 : 0); // macStyle
  w.u16(6); // lowestRecPPEM
  w.i16(2); // fontDirectionHint
  w.i16(1); // indexToLocFormat
  w.i16(0); // glyphDataFormat
  return w.finish();
}
