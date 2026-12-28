// What validate.py checks each glyph against: per master, its rounded points as it renders
// them (a composite's are its components', in order) and its advance; per brace, the same
// at the brace's location, where the advance is HVAR's; and every glyph model to compare with
// fontTools' own.

import { prepareGlyphs } from '../src/sfnt/glyphs.ts';
import { GlyphModels } from '../src/sfnt/tables/gvar.ts';
import type { FontSource, GlyphRecord } from '../src/sfnt/types.ts';

const round = (v: number) => Math.floor(v + 0.5);
type Point = { coords: number[]; advance: number };

export function sidecarGlyphs(glyphs: readonly GlyphRecord[]): Record<string, Point[]> {
  const byName = new Map(glyphs.map((g) => [g.name, g]));
  const coords = (g: GlyphRecord, m: number): number[] =>
    g.components ? g.components.flatMap((name) => coords(byName.get(name)!, m)) : g.masters[m].contours.flat().flatMap((p) => [round(p.x), round(p.y)]);
  return Object.fromEntries(glyphs.map((g) => [g.name, g.masters.map((master, m) => ({ coords: coords(g, m), advance: round(master.advance) }))]));
}

/** Per glyph with braces, or with components that have them, each brace's location and what renders there. */
export function sidecarBraces(src: FontSource): Record<string, ({ location: Record<string, number> } & Point)[]> {
  const locations = src.masters.map((m) => m.location);
  const prepared = prepareGlyphs(src.glyphs, locations);
  const models = new GlyphModels(locations, src.axes.map((a) => a.tag));
  const byName = new Map(src.glyphs.map((g, i) => [g.name, { g, p: prepared[i] }]));
  const out: Record<string, ({ location: Record<string, number> } & Point)[]> = {};
  src.glyphs.forEach((g, i) => {
    // A composite's components carry its braces, all at the same locations.
    const parts = (g.components ?? [g.name]).map((name) => byName.get(name)!.p);
    const own = parts[0].braces.map((b) => b.location);
    if (!own.length) return;
    const key = JSON.stringify(own);
    if (parts.some((p) => JSON.stringify(p.braces.map((b) => b.location)) !== key)) throw new Error(`Glyph "${g.name}": its components' braces differ`);
    out[g.name] = own.map((location, j) => ({
      location,
      coords: parts.flatMap((p) => [...p.braces[j].coords]),
      advance: round(models.advance(prepared[i], location)),
    }));
  });
  return out;
}

/** Each distinct model the font's glyphs vary on, with test deltas, as validate.py compares them. */
export function sidecarModels(src: FontSource): { axisOrder: string[]; locations: Record<string, number>[]; supports: unknown[]; deltas: number[][] }[] {
  const locations = src.masters.map((m) => m.location);
  const axisOrder = src.axes.map((a) => a.tag);
  const models = new GlyphModels(locations, axisOrder);
  const seen = new Map<string, ReturnType<GlyphModels['of']>>();
  for (const g of prepareGlyphs(src.glyphs, locations)) {
    const model = models.of(g);
    seen.set(JSON.stringify([...locations, ...g.braces.map((b) => b.location)]), model);
  }
  return [...seen.entries()].map(([key, model]) => {
    const locs = JSON.parse(key) as Record<string, number>[];
    const values = locs.map((_, i) => [i * 7 + 3, ((i * i) % 11) - 4.5]);
    return { axisOrder, locations: locs, supports: model.supports, deltas: model.getDeltas(values, round).map((d) => [...d]) };
  });
}
