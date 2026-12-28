/**
 * Spacing: a glyph's advance and where its body starts, from what each of its sides is.
 *
 * A drawing never computes its own advance. Every glyph is drawn as a body: from the left edge
 * it is given, saying where it ends on the right. Its face's spacing then says, glyph by glyph,
 * either what each side is — straight, round, arch, diagonal or open, at the sidebearing the
 * face's policy gives that kind, a factor of it, or a custom sidebearing that keeps its kind —
 * or that the glyph stands in a cell of fixed advance, centred. A glyph drawn as another
 * turned or mirrored within its advance is declared as such and keeps that glyph's spacing.
 * So a face changes its spacing, or a sibling spaces the same drawings its own way (proportional
 * figures, or one cell for every glyph), without touching a drawing.
 *
 *   spaced(policy, spacing, draw)   a body spaced by its sides, or centred in its cell
 *   sidebearing(policy, m, side)    what one side takes
 *   Spacer, spacer(entry)           what spaces a face's glyphs by name, from its spacing table
 *   place(spacer, glyphs)           every glyph of a face drawn and spaced, derivations last
 *
 * Spacing never changes a drawing's width: a mono face redraws its wide letters (m w M W) and
 * its narrow ones (i j l f t r) to its cell, as every monospace does; its spacer only centres.
 */

import type { Drawn, GlyphDef } from '../face.ts';
import type { Stroke } from '../glyph/stroke.ts';
import { flipInAdvance, turnInAdvance } from './shapes.ts';

/**
 * What a side is, after Tracy:
 *
 *   straight   a plumb stem's edge: the full sidebearing
 *   round      a bowl's extreme: less
 *   arch       an arch's leg: between
 *   diagonal   a diagonal's edge or foot
 *   open       nothing upright: a bar's or an arm's end, a terminal, a tip
 */
export type Kind = 'straight' | 'round' | 'arch' | 'diagonal' | 'open';

/**
 * A side: its kind, at the policy's sidebearing for it; that times a factor; or a sidebearing
 * of its own in units, which still says what kind of side it is.
 */
export type Side<M> = Kind | readonly [Kind, number] | { kind: Kind; units: (m: M) => number };

/** A sidebearing measured at the light, regular and bold ends of the text size, then of the display size. */
export type Six = readonly [number, number, number, number, number, number];

/** Reads a measured sidebearing at a place: `light` and `bold` run 0…1 away from Regular, `display` from text to display. */
export function between(v: Six, light: number, bold: number, display: number): number {
  const at = (i: 0 | 3) => v[i + 1] + (v[i] - v[i + 1]) * light + (v[i + 2] - v[i + 1]) * bold;
  return at(0) + (at(3) - at(0)) * display;
}

/** How a glyph is spaced: by its two sides, or centred in a cell of fixed advance. */
export type Spacing<M> = { left: Side<M>; right: Side<M> } | { advance: (m: M) => number };

/** A face's spacing policy: the sidebearing each kind of side takes at one place. */
export type Policy<M> = (m: M, kind: Kind) => number;

/**
 * A body drawn from its left edge x0: its strokes, and `x1`, its right edge, the line its
 * right side's kind is measured from: a straight side's stem edge, an arch's leg, a round
 * side's box (never its terminals), a diagonal's outer corner, an open side's end. The left
 * edge means the same on the left. A body is drawn to its own width whatever its spacing.
 */
export interface Body {
  strokes: Stroke[];
  x1: number;
}

/** A body, drawn from the left edge it is given. */
export type Draw<M> = (m: M, x0: number) => Body;

/** A glyph drawn as another, turned half round about the height `cy`, or mirrored, within that glyph's advance. */
export type Derived<M> = { from: string; move: 'flip' } | { from: string; move: 'turn'; cy: (m: M) => number };

/** A glyph as its face draws it, before spacing: a body, or another glyph moved. */
export interface Glyph<M> {
  name: string;
  unicode?: number;
  draw: Draw<M> | Derived<M>;
}

export function sidebearing<M>(policy: Policy<M>, m: M, side: Side<M>): number {
  if (typeof side === 'string') return policy(m, side);
  if ('units' in side) return side.units(m);
  return policy(m, side[0]) * side[1];
}

/**
 * A body spaced: by its sides, drawn from the left side's sidebearing, its advance past its
 * right edge by the right's; or in its cell, measured at 0 and drawn where it is centred.
 */
export function spaced<M>(policy: Policy<M>, spacing: Spacing<M>, draw: Draw<M>): (m: M) => Drawn {
  if ('advance' in spacing)
    return (m) => {
      const advance = spacing.advance(m);
      const width = draw(m, 0).x1;
      return { strokes: draw(m, (advance - width) / 2).strokes, advance };
    };
  return (m) => {
    const body = draw(m, sidebearing(policy, m, spacing.left));
    return { strokes: body.strokes, advance: body.x1 + sidebearing(policy, m, spacing.right) };
  };
}

/** What spaces a face's glyphs by name: a body by its entry; a derived glyph, which may have none, by the glyph it is drawn from. */
export interface Spacer<M> {
  space(name: string, draw: Draw<M>): (m: M) => Drawn;
  derive(name: string, derived: Derived<M>, from: (m: M) => Drawn): (m: M) => Drawn;
}

/** A spacer from a face's spacing table: each glyph's spacing and the policy it is spaced by, or none. */
export function spacer<M>(entry: (name: string) => [Policy<M>, Spacing<M>] | undefined): Spacer<M> {
  return {
    space(name, draw) {
      const e = entry(name);
      if (!e) throw new Error(`no spacing for "${name}"`);
      return spaced(e[0], e[1], draw);
    },
    derive(name, d, from) {
      if (entry(name)) throw new Error(`"${name}" is drawn from "${d.from}" and takes its spacing: it has no entry of its own`);
      return d.move === 'flip' ? (m) => flipInAdvance(from(m)) : (m) => turnInAdvance(from(m), d.cy(m));
    },
  };
}

/** Every glyph drawn and spaced, in the order given: bodies by their spacing, derived glyphs from what they derive from. */
export function place<M>(sp: Spacer<M>, glyphs: readonly Glyph<M>[]): GlyphDef<M>[] {
  const byName = new Map(glyphs.map((g) => [g.name, g]));
  const done = new Map<string, (m: M) => Drawn>();
  const drawn = (name: string): ((m: M) => Drawn) => {
    const ready = done.get(name);
    if (ready) return ready;
    const g = byName.get(name);
    if (!g) throw new Error(`no glyph "${name}" to draw from`);
    const d = typeof g.draw === 'function' ? sp.space(name, g.draw) : sp.derive(name, g.draw, drawn(g.draw.from));
    done.set(name, d);
    return d;
  };
  return glyphs.map((g) => ({ name: g.name, ...(g.unicode === undefined ? {} : { unicode: g.unicode }), draw: drawn(g.name) }));
}
