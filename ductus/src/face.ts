/**
 * The contract between a typeface and the harness.
 *
 * A face is two spaces and a set of letters. Its design parameters vary at compile time and
 * say which typeface it is; its axes vary at run time inside the font. `resolve` turns a
 * place in both into the face's own metrics, and every letter is drawn from those alone.
 * The harness compiles, checks and shows any face that keeps this contract; it knows nothing
 * of any face's metrics. A face may also kern: by class, with values that vary from place to
 * place as its letters do.
 *
 *   build(face, glyph, metrics): Built   one letter at one place: its strokes, contours, advance
 *   upright(face, contours, metrics)     a letter's outline as if its face did not lean
 */

import { outline, type Stroke } from './glyph/stroke.ts';
import type { CubicContour, Point, RgbaColor } from './sfnt/types.ts';

export type Location = Record<string, number>;

export interface AxisSpec {
  tag: string;
  name: string;
  min: number;
  default: number;
  max: number;
  stops: { name: string; value: number; elidable?: boolean }[];
  /** It runs from one design to another, not through the weights or sizes of one: each end is kerned as a face of its own. */
  morph?: boolean;
}

export interface DesignSpec<D> {
  key: keyof D & string;
  name: string;
  min: number;
  max: number;
  step: number;
}

export interface Drawn {
  strokes: Stroke[];
  advance: number;
}

export interface GlyphDef<M> {
  name: string;
  unicode?: number;
  draw(m: M): Drawn;
  /** For a letter with two forms built of other strokes, so that no drawing lies between them. */
  changes?: Change<M>;
}

/**
 * Where a letter goes over from one form to another. It carries the strokes of both everywhere, those of the form it is not in
 * tucked into the ink of the one it is, so the change is in the outline itself and shows wherever the axis is followed: a
 * substitution would leave the letter behind in every program that does not make them. It takes place between `from` and `to`,
 * in user units of `axis`, a step too short to be stopped in.
 */
export interface Change<M> {
  axis: string;
  from: number;
  to: number;
  /** The form it comes to, drawn anywhere on the axis. */
  into(m: M): Drawn;
}

/** What the harness does to every letter after it is drawn: round its open corners, and grade it. */
export interface Finish {
  /** Corner rounding 0…1 for every open end that does not set its own. */
  round: number;
  /** Grade: each side moves outward by this much, in font units; advances never change. */
  bolden: number;
}

/**
 * One font a face is built as: a family name, the axes it varies, and where it holds the rest.
 * Its masters are the face's, projected onto its axes, and drawn by the code where it holds
 * the others: a lean build samples the code, not a slice of the full font.
 */
export interface Target {
  /** The family name the font carries. */
  family: string;
  /** The axes it varies, by tag; absent, every axis of the face. */
  axes?: string[];
  /** Where it holds each axis it does not vary, in user units; absent, at the axis's default. */
  pin?: Location;
  /**
   * Each stroke a colour layer (COLR and CPAL), its palette chosen in CSS: for showing how a
   * letter is built. Absent, glyphs are plain and take the text's colour, as a font in use must:
   * renderers paint COLR layers in their palette, whatever colour the text is set in.
   */
  color?: boolean;
  /** OpenType GSUB feature tags to include; absent, every feature of the face. */
  features?: string[];
}

/**
 * An OpenType GSUB feature declared by a face.
 *
 * `single` maps input glyph names to substitute glyph names (1-to-1, SingleSubst format 1 or 2).
 * `ligatures` maps component glyph name sequences (length >= 2) to a ligature glyph name
 * (LigatureSubst format 1; longest sequences are automatically prioritized per first glyph).
 */
export interface FeatureSpec {
  /** Four-character OpenType feature tag (e.g. 'pnum', 'zero', 'ss01', 'ss02', 'liga', 'case'). */
  tag: string;
  /** Human-readable label for specimen UI and tooling. */
  name: string;
  /** Single substitutions: input glyph name -> substitute glyph name. */
  single?: Record<string, string>;
  /** Ligature substitutions: [component glyph names, ligature glyph name]. */
  ligatures?: [components: readonly string[], ligature: string][];
}

/**
 * Class kerning at one place. `left` classes the glyphs that come first in a pair, by their
 * right side; `right` those that come second, by their left; a glyph is in at most one class a
 * side. The classes are the same everywhere; only the values move.
 */
export interface Kerning {
  left: Record<string, string[]>;
  right: Record<string, string[]>;
  /** Each kerned pair of classes, left then right, and its value: font units added to the first glyph's advance. */
  pairs: [left: string, right: string, value: number][];
}

export interface Face<D = Record<string, number>, M = unknown> {
  /** The face's name; each target names its own font. */
  family: string;
  /** Four ASCII characters. */
  vendor: string;
  version: string;
  axes: AxisSpec[];
  /**
   * Where the font is sampled beyond the default and each axis's extremes, in user units,
   * absent axes at their default. `npm run check` fails when the font strays from the code
   * between them.
   */
  masters: Location[];
  /**
   * Masters of single glyphs, by glyph name, in user units: where one letter needs its code
   * sampled and the rest do not (brace masters). Each set holds, with every location, its
   * projections onto fewer axes, so no region of the glyph's model stands without its faces.
   * Chosen offline by `npm run braces`; a target projects them onto its axes as it does `masters`.
   */
  braces?: Record<string, Location[]>;
  /** The fonts the face is built as, by key. The first is the default, and the one the playground shows. */
  targets: Record<string, Target>;
  design: D;
  designSpecs: DesignSpec<D>[];
  resolve(loc: Location, design: D): M;
  finish(m: M): Finish;
  /**
   * Degrees its letters lean, for an italic. It draws them leaning, all about half their x-height; this tells the font's
   * tables, and the measures, which stand them up again (`upright`).
   */
  slant?: number;
  vertical(m: M): { xHeight: number; capHeight: number; ascender: number; descender: number };
  glyphs: GlyphDef<M>[];
  /**
   * The face's kerning at a place in user units, every axis given; absent, the font has none.
   * Asked at each master of a target, where its letters are drawn, and interpolated between
   * them as their advances are.
   */
  kerning?(loc: Location): Kerning;
  /**
   * OpenType GSUB features declared by the face (SingleSubst and LigatureSubst).
   * Unencoded alternate glyphs (`unicode: undefined`) referenced here compile through the
   * same master, brace, gvar, HVAR and COLR pipeline as encoded glyphs.
   */
  features?: FeatureSpec[];
}

export interface Built {
  contours: CubicContour[];
  advance: number;
  strokes: Stroke[];
}

/**
 * Grade: each side's edge moves out along its normal by `d`, mostly sideways, so stems darken
 * while overshoots and crowns stay where they are. A rib never loses more than half its width,
 * so thin joints survive a negative grade.
 *
 * An open stroke's ends keep their cuts: each end point slides along the line from its left
 * point to its right until it meets its moved edge. So a terminal keeps its angle, and two
 * strokes that meet on one cut (a mitred point, a flag sharing a stem's top) stay sealed.
 */
const DEG2RAD = Math.PI / 180;

function bolden(s: Stroke, d: number): Stroke {
  if (d === 0 || s.ungraded) return s;
  const ribs = s.ribs;
  const n = ribs.length;
  const last = n - 1;
  const outRibs = new Array<typeof ribs[number]>(n);
  const closed = !!s.closed;
  for (let i = 0; i < n; i++) {
    const r = ribs[i];
    const lx = r.l.x;
    const ly = r.l.y;
    const rx = r.r.x;
    const ry = r.r.y;
    const cx = rx - lx;
    const cy = ry - ly;
    const width = Math.sqrt(cx * cx + cy * cy);
    const k = d > -width / 4 ? d : -width / 4;

    const al = r.l.a * DEG2RAD;
    const elx = Math.cos(al);
    const ely = Math.sin(al);
    const dlx = -ely * k;
    const dly = elx * k * 0.25;

    const ar = r.r.a * DEG2RAD;
    const erx = Math.cos(ar);
    const ery = Math.sin(ar);
    const drx = ery * k;
    const dry = -erx * k * 0.25;

    if (closed || s.evenEnds || (i !== 0 && i !== last)) {
      outRibs[i] = {
        ...r,
        l: { ...r.l, x: lx + dlx, y: ly + dly },
        r: { ...r.r, x: rx + drx, y: ry + dry },
      };
      continue;
    }

    const denL = cx * ely - cy * elx;
    const nlx = Math.abs(denL) < 1e-9 * width ? lx + dlx : lx + cx * ((dlx * ely - dly * elx) / denL);
    const nly = Math.abs(denL) < 1e-9 * width ? ly + dly : ly + cy * ((dlx * ely - dly * elx) / denL);

    const denR = cx * ery - cy * erx;
    const nrx = Math.abs(denR) < 1e-9 * width ? rx + drx : rx + cx * ((drx * ery - dry * erx) / denR);
    const nry = Math.abs(denR) < 1e-9 * width ? ry + dry : ry + cy * ((drx * ery - dry * erx) / denR);

    outRibs[i] = {
      ...r,
      l: { ...r.l, x: nlx, y: nly },
      r: { ...r.r, x: nrx, y: nry },
    };
  }
  return { ...s, ribs: outRibs };
}

export function build<M>(face: Face<unknown, M>, def: GlyphDef<M>, m: M): Built {
  const drawn = def.draw(m);
  const f = face.finish(m);
  const srcStrokes = drawn.strokes;
  const strokes = new Array<Stroke>(srcStrokes.length);
  const contours: CubicContour[] = [];
  for (let i = 0; i < srcStrokes.length; i++) {
    let s = srcStrokes[i];
    if (s.round === undefined && f.round !== 0) s = { ...s, round: f.round };
    if (f.bolden !== 0) s = bolden(s, f.bolden);
    strokes[i] = s;
    const cs = outline(s);
    for (let j = 0; j < cs.length; j++) contours.push(cs[j]);
  }
  return { contours, advance: Math.round(drawn.advance), strokes };
}

/**
 * A letter's outline as if its face did not lean. The white between two letters that lean alike is what it would be between
 * them upright, but across the slant neither has a side to measure, so what is measured is measured so.
 */
export function upright<M>(face: Face<unknown, M>, contours: CubicContour[], m: M): CubicContour[] {
  if (!face.slant) return contours;
  const k = Math.tan((face.slant * Math.PI) / 180);
  const about = face.vertical(m).xHeight / 2;
  const at = (p: Point): Point => ({ x: p.x - (p.y - about) * k, y: p.y });
  return contours.map((c) => ({
    start: at(c.start),
    segments: c.segments.map((s) => (s.type === 'cubic' ? { type: 'cubic', c1: at(s.c1), c2: at(s.c2), to: at(s.to) } : { type: 'line', to: at(s.to) })),
  }));
}

/** Default stroke palettes, four slots each: ink, overprint, anatomy, riso. */
export const PALETTES: RgbaColor[][] = [
  [[22, 24, 29, 255], [22, 24, 29, 255], [22, 24, 29, 255], [22, 24, 29, 255]],
  [[22, 26, 34, 196], [0, 122, 195, 184], [214, 69, 39, 184], [18, 130, 102, 184]],
  [[22, 26, 34, 255], [0, 130, 200, 255], [218, 68, 42, 255], [24, 142, 108, 255]],
  [[45, 38, 175, 195], [242, 72, 62, 195], [0, 152, 136, 195], [235, 158, 20, 195]],
];
