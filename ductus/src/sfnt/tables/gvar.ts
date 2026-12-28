/**
 * gvar and HVAR tables: the variation of outlines and advances.
 *
 * API: new GlyphModels(masterLocations, axisTags); buildGvar(glyphs, models) and
 * buildHvar(glyphs, model, axisTags): Uint8Array.
 * Contract: a glyph's points vary on the font's model, or, for a glyph with braces, on its own
 * over the font's masters and its braces, as fontTools builds a model per glyph from sparse
 * masters; its phantom points always vary on the font's, with HVAR's deltas, so gvar and HVAR
 * agree on every advance everywhere. Deltas come from getDeltas with sequential otRound, one
 * tuple per non-default region of either model, a region both share carrying both; a tuple
 * whose deltas are all zero is left out. Each tuple covers every point plus the four phantom
 * points (all-points numbering, shared); a composite's points are its component offsets, which
 * never move, so only its phantom points vary. A peak used by more than one tuple in the font
 * is a shared tuple, the rest are embedded; start and end are written where the support
 * differs from the region its peak implies. gvar uses long offsets.
 *
 * HVAR is an ItemVariationStore (varstore.ts) on the font's model, every glyph an item in glyph
 * order, its region list every region of the model, without a DeltaSetIndexMap.
 * Braces never move an advance: there it is HVAR's.
 */

import { otRound, Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';
import { supportScalar, VariationModel, type Location, type Support } from '../../variation/model.ts';
import { itemVariationStore } from './varstore.ts';

const SHARED_POINT_NUMBERS = 0x8000;
const EMBEDDED_PEAK_TUPLE = 0x8000;
const INTERMEDIATE_REGION = 0x4000;
/** fontTools' limit: a tuple index has 12 bits. */
const MAX_SHARED_TUPLES = 0x1000;

interface RegionPlan {
  support: Support;
  peak: Uint8Array;
  peakKey: string;
  ends: Uint8Array | null;
  ownIndex: number;
  sharedIndex: number;
}

interface ModelPlan {
  model: VariationModel;
  regions: RegionPlan[];
}

function tupleBytes(support: Support, tags: readonly string[], at: 0 | 1 | 2): Uint8Array {
  const w = new Writer();
  for (const tag of tags) w.f2dot14(support[tag]?.[at] ?? 0);
  return w.finish();
}

function bytesKey(b: Uint8Array): string {
  let k = '';
  for (let i = 0; i < b.length; i++) k += (i ? ',' : '') + b[i];
  return k;
}

function supportKey(support: Support, tags: readonly string[]): string {
  let out = '';
  for (let i = 0; i < tags.length; i++) {
    const tr = support[tags[i]];
    if (i) out += ',';
    if (tr) out += `${Math.round(tr[0] * 16384)} ${Math.round(tr[1] * 16384)} ${Math.round(tr[2] * 16384)}`;
    else out += '0 0 0';
  }
  return out;
}

function needsIntermediate(support: Support): boolean {
  for (const tag of Object.keys(support)) {
    const [lo, peak, hi] = support[tag];
    if (lo !== Math.min(peak, 0) || hi !== Math.max(peak, 0)) return true;
  }
  return false;
}

function makeRegionMeta(support: Support, tags: readonly string[]) {
  const peak = tupleBytes(support, tags, 1);
  const ends = needsIntermediate(support)
    ? new Writer().bytes(tupleBytes(support, tags, 0)).bytes(tupleBytes(support, tags, 2)).finish()
    : null;
  return { peak, peakKey: bytesKey(peak), ends };
}

function bracesKey(braces: readonly { location: Record<string, number> }[], tags: readonly string[]): string {
  let key = '';
  for (let b = 0; b < braces.length; b++) {
    if (b) key += ';';
    const loc = braces[b].location;
    for (let t = 0; t < tags.length; t++) {
      const v = loc[tags[t]];
      if (v) key += `${tags[t]}=${v},`;
    }
  }
  return key;
}

/** Every glyph's variation model: the font's, or one of its own over the font's masters and its braces. */
export class GlyphModels {
  readonly locations: readonly Location[];
  readonly tags: readonly string[];
  readonly shared: VariationModel;
  readonly #own = new Map<string, VariationModel>();
  readonly #plans = new Map<VariationModel, ModelPlan>();
  readonly #sharedKeys: string[];
  readonly #sharedMeta: { peak: Uint8Array; peakKey: string; ends: Uint8Array | null }[];

  constructor(locations: readonly Location[], tags: readonly string[]) {
    this.locations = locations;
    this.tags = tags;
    this.shared = new VariationModel(locations, tags);
    this.#sharedKeys = this.shared.supports.map((s) => supportKey(s, tags));
    this.#sharedMeta = this.shared.supports.map((s) => makeRegionMeta(s, tags));
  }

  /** The model g varies on; its masters are the font's, in order, then g's braces. */
  of(g: PreparedGlyph): VariationModel {
    if (!g.braces.length) return this.shared;
    const key = bracesKey(g.braces, this.tags);
    let model = this.#own.get(key);
    if (!model) {
      const locs = g.braces.map((b) => b.location);
      this.#own.set(key, (model = new VariationModel([...this.locations, ...locs], this.tags)));
    }
    return model;
  }

  /** Cached region merge plan for `g`'s model and `shared`. */
  planOf(g: PreparedGlyph): ModelPlan {
    const model = this.of(g);
    let plan = this.#plans.get(model);
    if (plan) return plan;
    const regions: RegionPlan[] = [];
    if (model === this.shared) {
      for (let i = 1; i < model.supports.length; i++) {
        const meta = this.#sharedMeta[i];
        regions.push({ support: model.supports[i], peak: meta.peak, peakKey: meta.peakKey, ends: meta.ends, ownIndex: i, sharedIndex: i });
      }
    } else {
      const byKey = new Map<string, number>();
      for (let i = 1; i < model.supports.length; i++) {
        const support = model.supports[i];
        const key = supportKey(support, this.tags);
        const meta = makeRegionMeta(support, this.tags);
        byKey.set(key, regions.length);
        regions.push({ support, peak: meta.peak, peakKey: meta.peakKey, ends: meta.ends, ownIndex: i, sharedIndex: -1 });
      }
      for (let j = 1; j < this.shared.supports.length; j++) {
        const key = this.#sharedKeys[j];
        const idx = byKey.get(key);
        if (idx !== undefined) {
          regions[idx].sharedIndex = j;
        } else {
          const meta = this.#sharedMeta[j];
          regions.push({ support: this.shared.supports[j], peak: meta.peak, peakKey: meta.peakKey, ends: meta.ends, ownIndex: -1, sharedIndex: j });
        }
      }
    }
    plan = { model, regions };
    this.#plans.set(model, plan);
    return plan;
  }

  /** g's advance where HVAR is asked for it: the font's model through its rounded deltas. */
  advance(g: PreparedGlyph, location: Location): number {
    const deltas = this.shared.getScalarDeltas(g.advances, otRound);
    let sum = 0;
    for (let i = 0; i < this.shared.supports.length; i++) sum += supportScalar(location, this.shared.supports[i]) * deltas[i];
    return sum;
  }

  /**
   * g's variations as gvar stores them: per region, the deltas of every point (a composite's
   * component offsets), then of the phantom points (origin, advance, top, bottom). The points
   * vary on g's model; the phantom points on the font's, with HVAR's deltas, so the two agree
   * everywhere. Where the models share a region, its tuple carries both.
   */
  variations(g: PreparedGlyph): Variation[] {
    const n = g.coords[0].length;
    const plan = this.planOf(g);
    const allCoords = g.braces.length ? [...g.coords, ...g.braces.map((b) => b.coords)] : g.coords;
    const own = plan.model.getDeltas(allCoords, otRound);
    const advances = this.shared.getScalarDeltas(g.advances, otRound);
    const out: Variation[] = [];
    for (let r = 0; r < plan.regions.length; r++) {
      const reg = plan.regions[r];
      const deltas = new Float64Array(n + 8);
      if (reg.ownIndex >= 0) deltas.set(own[reg.ownIndex]);
      if (reg.sharedIndex >= 0) deltas[n + 2] = advances[reg.sharedIndex];
      out.push({ support: reg.support, deltas });
    }
    return out;
  }
}

/** One region of a glyph's variation, and its deltas there. */
export interface Variation {
  support: Support;
  deltas: Float64Array;
}

function packDeltas(w: Writer, values: ArrayLike<number>): void {
  let i = 0;
  const n = values.length;
  while (i < n) {
    const start = i;
    if (values[i] === 0) {
      while (i < n && values[i] === 0 && i - start < 64) i++;
      w.u8(0x80 | (i - start - 1));
    } else if (values[i] >= -128 && values[i] <= 127) {
      while (i < n && values[i] !== 0 && values[i] >= -128 && values[i] <= 127 && i - start < 64) i++;
      w.u8(i - start - 1);
      for (let k = start; k < i; k++) w.u8(values[k] & 0xff);
    } else {
      while (i < n && (values[i] < -128 || values[i] > 127) && i - start < 64) i++;
      w.u8(0x40 | (i - start - 1));
      for (let k = start; k < i; k++) w.i16(values[k]);
    }
  }
}

/** One tuple variation of a glyph: its peak, its start and end if it needs them, and its packed slice in `arena`. */
interface Tuple {
  peak: Uint8Array;
  peakKey: string;
  ends: Uint8Array | null;
  dataStart: number;
  dataLen: number;
}

class DeltaWorkspace {
  #rows = new Map<number, Float64Array[]>();
  #cap = 0;
  xs = new Int32Array(64);
  ys = new Int32Array(64);

  rowsFor(masterCount: number, size: number): Float64Array[] {
    let rows = this.#rows.get(masterCount);
    if (!rows || size > this.#cap) {
      if (size > this.#cap) {
        this.#cap = Math.max(size, this.#cap * 2, 64);
        this.#rows.clear();
      }
      rows = new Array<Float64Array>(masterCount);
      for (let i = 0; i < masterCount; i++) rows[i] = new Float64Array(this.#cap);
      this.#rows.set(masterCount, rows);
    }
    return rows;
  }

  points(totalPts: number): void {
    if (totalPts <= this.xs.length) return;
    const cap = Math.max(totalPts, this.xs.length * 2);
    this.xs = new Int32Array(cap);
    this.ys = new Int32Array(cap);
  }
}

function tuplesOf(g: PreparedGlyph, models: GlyphModels, arena: Writer, work: DeltaWorkspace): Tuple[] {
  const n = g.coords[0].length;
  const ptCount = n / 2;
  const totalPts = ptCount + 4;
  const isComposite = g.components.length > 0;
  const plan = models.planOf(g);
  let own: Float64Array[] | null = null;
  if (!isComposite) {
    const inputs = g.braces.length ? [...g.coords, ...g.braces.map((b) => b.coords)] : g.coords;
    own = work.rowsFor(inputs.length, n);
    plan.model.getDeltasInto(inputs, otRound, own, n);
  }
  const advances = models.shared.getScalarDeltas(g.advances, otRound);

  work.points(totalPts);
  const xs = work.xs.subarray(0, totalPts);
  const ys = work.ys.subarray(0, totalPts);
  xs.fill(0);
  ys.fill(0);
  const out: Tuple[] = [];

  for (let r = 0; r < plan.regions.length; r++) {
    const reg = plan.regions[r];
    const adv = reg.sharedIndex >= 0 ? advances[reg.sharedIndex] : 0;
    const row = own && reg.ownIndex >= 0 ? own[reg.ownIndex] : null;

    if (adv === 0) {
      if (!row) continue;
      let nonZero = false;
      for (let k = 0; k < n; k++) {
        if (row[k] !== 0) {
          nonZero = true;
          break;
        }
      }
      if (!nonZero) continue;
    }

    if (row) {
      for (let k = 0; k < ptCount; k++) {
        xs[k] = row[2 * k];
        ys[k] = row[2 * k + 1];
      }
    } else {
      xs.fill(0, 0, ptCount);
      ys.fill(0, 0, ptCount);
    }
    xs[ptCount + 1] = adv;
    const dataStart = arena.length;
    packDeltas(arena, xs);
    packDeltas(arena, ys);
    out.push({ peak: reg.peak, peakKey: reg.peakKey, ends: reg.ends, dataStart, dataLen: arena.length - dataStart });
  }
  return out;
}

/** Peaks used more than once, most used first (ties by their bytes), as fontTools' compileSharedTuples. */
function sharedTuples(tuples: readonly Tuple[][]): Tuple[] {
  const count = new Map<string, { n: number; peak: Uint8Array }>();
  for (let i = 0; i < tuples.length; i++) {
    const list = tuples[i];
    for (let j = 0; j < list.length; j++) {
      const t = list[j];
      const c = count.get(t.peakKey);
      if (c) c.n++;
      else count.set(t.peakKey, { n: 1, peak: t.peak });
    }
  }
  const bytes = (a: Uint8Array, b: Uint8Array) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  return [...count.entries()]
    .filter(([, c]) => c.n > 1)
    .sort(([, a], [, b]) => b.n - a.n || bytes(a.peak, b.peak))
    .slice(0, MAX_SHARED_TUPLES)
    .map(([peakKey, { peak }]) => ({ peak, peakKey, ends: null, dataStart: 0, dataLen: 0 }));
}

function glyphVariations(
  tuples: readonly Tuple[],
  shared: ReadonlyMap<string, number>,
  arenaView: Uint8Array,
  headers: Writer,
  data: Writer,
  out: Writer,
): Uint8Array {
  if (tuples.length === 0) return new Uint8Array(0);
  // The count shares its word with the flags: 12 bits.
  if (tuples.length > 0x0fff) throw new Error(`gvar: ${tuples.length} tuples in one glyph, past the 4,095 a glyph can hold`);
  headers.reset();
  data.reset();
  data.u8(0); // shared point numbers: all points
  for (let i = 0; i < tuples.length; i++) {
    const t = tuples[i];
    const index = shared.get(t.peakKey);
    headers.u16(t.dataLen).u16((index ?? EMBEDDED_PEAK_TUPLE) | (t.ends ? INTERMEDIATE_REGION : 0));
    if (index === undefined) headers.bytes(t.peak);
    if (t.ends) headers.bytes(t.ends);
    data.bytes(arenaView.subarray(t.dataStart, t.dataStart + t.dataLen));
  }
  out.reset();
  out.u16(SHARED_POINT_NUMBERS | tuples.length).u16(4 + headers.length).bytes(headers.view()).bytes(data.view());
  return out.align(2).finish();
}

export function buildGvar(glyphs: readonly PreparedGlyph[], models: GlyphModels): Uint8Array {
  const arena = new Writer(65536);
  const work = new DeltaWorkspace();
  const tuples = glyphs.map((g) => tuplesOf(g, models, arena, work));
  const shared = sharedTuples(tuples);
  const index = new Map(shared.map((t, i) => [t.peakKey, i]));
  const arenaView = arena.view();
  const headers = new Writer(4096);
  const data = new Writer(16384);
  const out = new Writer(16384);
  const bodies = tuples.map((t) => glyphVariations(t, index, arenaView, headers, data, out));
  const axisCount = models.tags.length;
  const sharedOffset = 20 + 4 * (glyphs.length + 1);
  const arrayOffset = sharedOffset + 2 * axisCount * shared.length;
  const w = new Writer(arrayOffset + bodies.reduce((sum, b) => sum + b.length, 0));
  w.u16(1).u16(0).u16(axisCount).u16(shared.length).u32(sharedOffset).u16(glyphs.length).u16(1).u32(arrayOffset);
  let offset = 0;
  for (const body of bodies) {
    w.u32(offset);
    offset += body.length;
  }
  w.u32(offset);
  for (const t of shared) w.bytes(t.peak);
  for (const body of bodies) w.bytes(body);
  return w.finish();
}

export function buildHvar(glyphs: readonly PreparedGlyph[], model: VariationModel, tags: readonly string[]): Uint8Array {
  const deltas = glyphs.map((g) => model.getScalarDeltas(g.advances, otRound).subarray(1));
  const w = new Writer();
  w.u16(1).u16(0).u32(20).u32(0).u32(0).u32(0);
  return w.bytes(itemVariationStore(model.supports.slice(1), tags, deltas)).finish();
}
