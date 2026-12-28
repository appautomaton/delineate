/**
 * OpenType layout common tables, shared by GPOS and GSUB: coverage, class definitions, and a
 * layout table's header with its script, feature and lookup lists.
 *
 * API: coverage(glyphs), classDef(classes): Uint8Array; layoutTable({ features, lookups,
 * extension }): Uint8Array.
 * Contract: coverage and classDef take glyph indices and write whichever format is smaller
 * (format 1, else 2 on a tie). A layout table is version 1.0: its scripts DFLT and latn, each
 * with only a default language system holding every feature in order, no required feature;
 * its features in the order given (sorted by tag, as the spec asks), each naming its lookups
 * by index. Lookups are stored in order; when an Offset16 from the lookup list to a lookup,
 * or from a lookup to its subtables, would overflow, every lookup becomes an extension lookup
 * (`extension`: 9 in GPOS, 7 in GSUB) and its subtables move past the lookup list, each
 * reached by a 32-bit offset.
 */

import { Writer } from '../binary.ts';

/** Glyph indices, any order, duplicates allowed. */
export function coverage(glyphs: readonly number[]): Uint8Array {
  const ids = [...new Set(glyphs)].sort((a, b) => a - b);
  const ranges: [number, number, number][] = [];
  ids.forEach((id, i) => {
    const last = ranges.at(-1);
    if (last && last[1] === id - 1) last[1] = id;
    else ranges.push([id, id, i]);
  });
  const w = new Writer();
  if (4 + 2 * ids.length <= 4 + 6 * ranges.length) {
    w.u16(1).u16(ids.length);
    for (const id of ids) w.u16(id);
  } else {
    w.u16(2).u16(ranges.length);
    for (const [start, end, index] of ranges) w.u16(start).u16(end).u16(index);
  }
  return w.finish();
}

/** Each classed glyph's class, by glyph index; class 0, every other glyph, is left out. */
export function classDef(classes: ReadonlyMap<number, number>): Uint8Array {
  const ids = [...classes.keys()].filter((id) => classes.get(id) !== 0).sort((a, b) => a - b);
  const w = new Writer();
  if (!ids.length) return w.u16(2).u16(0).finish();
  const ranges: [number, number, number][] = [];
  for (const id of ids) {
    const c = classes.get(id)!;
    const last = ranges.at(-1);
    if (last && last[1] === id - 1 && last[2] === c) last[1] = id;
    else ranges.push([id, id, c]);
  }
  const start = ids[0];
  const count = ids.at(-1)! - start + 1;
  if (6 + 2 * count <= 4 + 6 * ranges.length) {
    w.u16(1).u16(start).u16(count);
    for (let id = start; id < start + count; id++) w.u16(classes.get(id) ?? 0);
  } else {
    w.u16(2).u16(ranges.length);
    for (const [first, last, c] of ranges) w.u16(first).u16(last).u16(c);
  }
  return w.finish();
}

export interface Feature {
  tag: string;
  /** Indices into the lookup list. */
  lookups: number[];
}

export interface Lookup {
  type: number;
  flag: number;
  subtables: Uint8Array[];
}

const SCRIPTS = ['DFLT', 'latn'];

function scriptList(featureCount: number): Uint8Array {
  // Each script: its default LangSys right after it, no others.
  const langSys = new Writer().u16(0).u16(0xffff).u16(featureCount);
  for (let i = 0; i < featureCount; i++) langSys.u16(i);
  const script = new Writer().u16(4).u16(0).bytes(langSys.finish()).finish();
  const w = new Writer().u16(SCRIPTS.length);
  SCRIPTS.forEach((tag, i) => w.tag(tag).u16(2 + 6 * SCRIPTS.length + i * script.length));
  for (let i = 0; i < SCRIPTS.length; i++) w.bytes(script);
  return w.finish();
}

function featureList(features: readonly Feature[]): Uint8Array {
  const bodies = features.map(({ lookups }) => {
    const f = new Writer().u16(0).u16(lookups.length);
    for (const l of lookups) f.u16(l);
    return f.finish();
  });
  const w = new Writer().u16(features.length);
  let at = 2 + 6 * features.length;
  features.forEach(({ tag }, i) => {
    w.tag(tag).u16(at);
    at += bodies[i].length;
  });
  for (const b of bodies) w.bytes(b);
  return w.finish();
}

const lookupHeader = (type: number, flag: number, offsets: readonly number[]) => {
  const w = new Writer().u16(type).u16(flag).u16(offsets.length);
  for (const o of offsets) w.u16(o);
  return w.finish();
};

/** The lookup list with every subtable inline, or null where an Offset16 would overflow. */
function inlineLookups(lookups: readonly Lookup[]): Uint8Array | null {
  const bodies: Uint8Array[] = [];
  for (const { type, flag, subtables } of lookups) {
    const offsets: number[] = [];
    let at = 6 + 2 * subtables.length;
    for (const s of subtables) {
      offsets.push(at);
      at += s.length;
    }
    if (offsets.some((o) => o > 0xffff)) return null;
    const w = new Writer().bytes(lookupHeader(type, flag, offsets));
    for (const s of subtables) w.bytes(s);
    bodies.push(w.finish());
  }
  const w = new Writer().u16(lookups.length);
  let at = 2 + 2 * lookups.length;
  for (const b of bodies) {
    if (at > 0xffff) return null;
    w.u16(at);
    at += b.length;
  }
  for (const b of bodies) w.bytes(b);
  return w.finish();
}

export function layoutTable({ features, lookups, extension }: { features: readonly Feature[]; lookups: readonly Lookup[]; extension: number }): Uint8Array {
  const scripts = scriptList(features.length);
  const feats = featureList(features);
  const header = 10;
  const w = new Writer().u16(1).u16(0).u16(header).u16(header + scripts.length).u16(header + scripts.length + feats.length);
  w.bytes(scripts).bytes(feats);

  const inline = inlineLookups(lookups);
  if (inline) return w.bytes(inline).finish();

  // Extension lookups: each subtable an 8-byte stub, its body after the whole lookup list.
  const listAt = w.length;
  const stubs: { at: number; body: Uint8Array }[] = [];
  const bodies = lookups.map(({ type, flag, subtables }) => {
    const n = subtables.length;
    const l = new Writer().bytes(lookupHeader(extension, flag, subtables.map((_, i) => 6 + 2 * n + 8 * i)));
    return { l, type, subtables };
  });
  w.u16(lookups.length);
  let at = 2 + 2 * lookups.length;
  const sizes = bodies.map(({ subtables }) => 6 + 10 * subtables.length);
  for (const size of sizes) {
    w.u16(at);
    at += size;
  }
  for (const { l, type, subtables } of bodies) {
    w.bytes(l.finish());
    for (const body of subtables) {
      stubs.push({ at: w.length, body });
      w.u16(1).u16(type).u32(0);
    }
  }
  if (w.length - listAt > 0xffff) throw new RangeError('Layout lookup list exceeds Offset16 even as extension lookups');
  for (const stub of stubs) {
    w.align(2);
    w.patchU32(stub.at + 4, w.length - stub.at);
    w.bytes(stub.body);
  }
  return w.finish();
}
