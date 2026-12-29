/**
 * Input types for buildFont: a variable TrueType family described in code.
 *
 * Coordinates and metrics are font units. Axis values, stops and instances are user space;
 * FontSource.masters are normalized (−1..1, after avar) and drive gvar and HVAR directly.
 * Every glyph carries one MasterGlyph per FontSource.masters entry, point-compatible with the rest.
 * A composite glyph names its components instead of drawing contours: each is a simple glyph
 * placed at the origin, so it renders as their union and varies with them. A simple glyph may
 * also carry braces: masters of its own, at locations the font's masters do not sample. Kerning
 * is by class, with a value per FontSource.masters entry, varied on their model as advances are.
 */

export type Point = { x: number; y: number };
export type QuadPoint = { x: number; y: number; on: boolean };
export type QuadContour = QuadPoint[]; // closed; starts on-curve; consecutive off-curve points imply on-curve midpoints
export type CubicSegment = { type: 'line'; to: Point } | { type: 'cubic'; c1: Point; c2: Point; to: Point };
export type CubicContour = { start: Point; segments: CubicSegment[] }; // closed: the last segment ends exactly at start

export interface AxisStop { name: string; value: number; elidable?: boolean } // STAT axis values, user space
export interface Axis { tag: string; name: string; min: number; default: number; max: number; hidden?: boolean; stops?: AxisStop[] }
export interface Instance { name: string; location: Record<string, number> } // user space
export interface MasterGlyph { contours: QuadContour[]; advance: number }
// A glyph's own master: normalized like FontSource.masters, at none of their locations. Its advance is HVAR's there.
export interface BraceGlyph { location: Record<string, number>; contours: QuadContour[] }
export interface ColrLayer { glyphName: string; paletteIndex: number }
export type RgbaColor = [r: number, g: number, b: number, a: number]; // 0..255
export interface GlyphRecord {
  name: string;
  unicodes: number[];
  masters: MasterGlyph[]; // one per FontSource.masters, point-compatible; a composite's have no contours
  components?: string[]; // a composite's glyphs, by name, each simple and at the origin
  braces?: BraceGlyph[]; // a simple glyph's own masters, point-compatible with the rest
  layers?: ColrLayer[];
}
// Class kerning: classes of glyphs by name, `left` for a pair's first glyph and `right` for its
// second, each glyph in at most one class a side; each kerned pair of classes by index, with
// its value per FontSource.masters entry, in font units added to the first glyph's advance.
export interface ClassKerning {
  left: string[][];
  right: string[][];
  pairs: { left: number; right: number; values: number[] }[];
}
export interface GsubFeature {
  tag: string;
  single?: Record<string, string>;
  ligatures?: [components: readonly string[], ligature: string][];
  when?: { axis: number; min: number }; // rvrn: only where this axis (by index) is at `min` or past it, normalized
}
export interface FontSource {
  familyName: string; styleName: string; version: string; vendorID: string; // version like "0.001"; vendorID 4 ASCII chars
  unitsPerEm: number; ascender: number; descender: number; lineGap: number; xHeight: number; capHeight: number;
  axes: Axis[];
  masters: { location: Record<string, number> }[]; // normalized −1..1, zero axes omitted; masters[0] is the default {}
  instances: Instance[];
  glyphs: GlyphRecord[]; // glyphs[0] is .notdef
  palettes?: RgbaColor[][]; // optional CPAL palettes
  avar?: Record<string, [from: number, to: number][]>; // optional segment maps, normalized
  kerning?: ClassKerning; // optional: GPOS kern, and GDEF's variation store where it varies
  features?: GsubFeature[]; // optional: GSUB single and ligature substitutions
  italicAngle?: number; // degrees counter-clockwise from upright, so negative for a lean to the right; absent, upright
  timestamp?: number; // seconds since 1970 for head.created/modified; default a fixed constant so builds are byte-identical
}
