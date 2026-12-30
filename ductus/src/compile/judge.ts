/**
 * The judgement: a glyph's font against its code at every probe, one way for the check and the selector.
 *
 *   judge(bench, glyph, own?, stored?): Verdict    one glyph, from the shared masters and any of its own
 *   fidelity(face, design?, target?): Fidelity     every glyph with its braces, the font as compiled: the check
 *
 * A font draws a glyph between its masters twice over, and each drawing must keep to the code.
 * The code's cubics interpolated (fidelity.ts) are what the masters promise; the quadratics the
 * font stores, varied as gvar varies them (quadratic.ts), are what a renderer draws. Conversion
 * errs at each master, and a model of many masters can sum those errors with weights far greater
 * than one, so either may stray where the other holds. At every probe each is set against the
 * code under one policy and checked for faults, and the glyph's own masters for projections
 * they lack. fidelity() judges the font a face compiles to; the selector (braces.ts) judges the
 * font it would compile with a candidate's braces, its stored outline made as compile.ts makes
 * it. A brace set the selector finds clean, the check finds clean.
 *
 * Braces mend what lives between masters: a stray of either outline, and a fault the code does
 * not draw. They cannot move an advance, which HVAR keeps on the shared masters, nor mend a
 * fault the code draws; the check fails on both, and `mendable` leaves them out.
 */

import type { Face, Target } from '../face.ts';
import { braces, unclosed, type Master } from './compile.ts';
import { bench, glyphBench, TOLERANCE, type Bench, type Deviation, type GlyphBench } from './fidelity.ts';
import { where } from './folds.ts';
import { compiled, measure, storedFaults, storer, type Measure, type Stored } from './quadratic.ts';
import type { Location } from '../variation/model.ts';

/** One probe, judged. */
export interface Judged {
  p: Master;
  /** The code's cubics interpolated: how far their outline strays, and their advance. */
  cubic: Deviation;
  /** The quadratics the font stores: how far they stray. */
  stored: Measure;
  /** Faults of the cubics, each saying whether the code draws it; of the stored outline, those the code does not draw. */
  faults: { cubic: string[]; stored: string[] };
  /** The faults braces could mend: those that live between masters. */
  mendable: number;
}

/** The worse excess of the two outlines at a probe: past 1, it strays. */
export const excess = (j: Judged) => Math.max(j.cubic.excess, j.stored.excess);
/** Whether a probe has a fault of either outline, drawn so or not. */
export const faulty = (j: Judged) => j.faults.cubic.length + j.faults.stored.length > 0;
/** Whether the check fails a probe: an outline strays, its advance strays, or it has a fault. */
export const fails = (j: Judged) => excess(j) > 1 || j.cubic.advance > TOLERANCE || faulty(j);

/** A glyph, judged at every probe. */
export interface Verdict {
  /** Every probe, in the bench's order. */
  probes: Judged[];
  /** Its worst excess on either outline: 1 is the policy. */
  excess: number;
  /** How many probes have a fault. */
  faults: number;
  /** Projections of its own masters that are no master: each would leave a region of its model without its faces. */
  unclosed: Master[];
  /** Whether the check passes it: no probe fails, and its masters are closed. */
  passes: boolean;
}

/**
 * A glyph's font against its code at every probe: from the shared masters and `own`, masters of
 * its own, its cubics interpolated as gvar does and its stored outline, made as compile.ts makes
 * it unless the compiled font's is given.
 */
export function judge(b: Bench, g: GlyphBench, own: readonly Master[] = [], stored: (normal: Location) => Stored[] = storer(b, g)(own)): Verdict {
  const font = g.font(own);
  const probes = g.ps.map((p): Judged => {
    const { built, faults: drawn } = g.code(p);
    const v = font(p.normal);
    const s = stored(p.normal);
    const cubic = g.faults(v, p);
    const quads = storedFaults(s, built, drawn);
    return {
      p,
      cubic: g.deviation(v, p),
      stored: measure(s, built),
      faults: { cubic, stored: quads },
      mendable: cubic.filter((x) => x.endsWith('(from interpolation)')).length + quads.length,
    };
  });
  const open = unclosed(b.sp, b.ms, own);
  return {
    probes,
    excess: Math.max(0, ...probes.map(excess)),
    faults: probes.filter(faulty).length,
    unclosed: open,
    passes: !open.length && !probes.some(fails),
  };
}

export interface Stray {
  glyph: string;
  /** Font units. */
  deviation: number;
  /** A fraction of the stroke's width there. */
  relative: number;
  where: string;
}

export interface Fidelity {
  masters: number;
  /** Masters of single glyphs, beyond the shared ones. */
  braces: number;
  probes: number;
  /** Largest deviation of the interpolated cubics anywhere, font units, and largest as a fraction of its stroke's width. */
  deviation: number;
  relative: number;
  /** Per glyph, its cubics' largest deviation and where, its largest relative deviation and where, and its advance's; worst first. */
  glyphs: { glyph: string; deviation: number; where: string; relative: number; whereRelative: string; advance: number; whereAdvance: string }[];
  /** Every glyph and probe where the cubics or the advance stray past what the policy allows, worst first. */
  strays: Stray[];
  /** Faults of the outline the cubics render, and of the code's own, at every probe; each says which. */
  faults: { glyph: string; where: string; faults: string[] }[];
  /** The quadratics the font stores, judged the same way. */
  stored: {
    /** Largest distance from the code anywhere, font units, and largest as a fraction of its stroke's width. */
    deviation: number;
    relative: number;
    /** Per glyph, its largest distance and where, and at how many probes it strays past the policy; worst first. */
    glyphs: { glyph: string; deviation: number; relative: number; where: string; strays: number }[];
    /** Glyph-probes where it strays past the policy, and past it with cu2qu's tolerance added. */
    strays: number;
    beyond: number;
    /** Faults the code does not draw, at every probe. */
    faults: { glyph: string; where: string; faults: string[] }[];
  };
  /** Projections of a glyph's braces that are no master: each would leave a region without its faces. */
  unclosed: { glyph: string; where: string }[];
  ms: number;
}

/** The font a face compiles to for a target, every glyph judged at every probe of the target's space. */
export function fidelity<D, M>(face: Face<D, M>, design: D = face.design, target?: Target): Fidelity {
  const t0 = performance.now();
  const b = bench(face, design, target) as Bench<unknown, M>;
  const storedOf = compiled(face, design, target);
  const out: Fidelity = {
    masters: b.ms.length,
    braces: 0,
    probes: b.ps.length,
    deviation: 0,
    relative: 0,
    glyphs: [],
    strays: [],
    faults: [],
    stored: { deviation: 0, relative: 0, glyphs: [], strays: 0, beyond: 0, faults: [] },
    unclosed: [],
    ms: 0,
  };
  for (const def of face.glyphs) {
    const g = glyphBench(b, def);
    const own = braces(b.sp, b.ms, face.braces?.[def.name]);
    out.braces += own.length;
    const v = judge(b, g, own, storedOf(def.name));
    for (const m of v.unclosed) out.unclosed.push({ glyph: def.name, where: where(m) });
    const best = { glyph: def.name, deviation: 0, where: 'default', relative: 0, whereRelative: 'default', advance: 0, whereAdvance: 'default' };
    const kept = { glyph: def.name, deviation: 0, relative: 0, where: 'default', strays: 0 };
    for (const j of v.probes) {
      const at = where(j.p);
      const { absolute, relative, excess, advance } = j.cubic;
      if (advance > best.advance) [best.advance, best.whereAdvance] = [advance, at];
      if (absolute > best.deviation) [best.deviation, best.where] = [absolute, at];
      if (relative > best.relative) [best.relative, best.whereRelative] = [relative, at];
      if (excess > 1 || advance > TOLERANCE) out.strays.push({ glyph: def.name, deviation: Math.max(absolute, advance), relative, where: at });
      if (j.faults.cubic.length) out.faults.push({ glyph: def.name, where: at, faults: j.faults.cubic });
      if (j.stored.absolute > kept.deviation) [kept.deviation, kept.where] = [j.stored.absolute, at];
      kept.relative = Math.max(kept.relative, j.stored.relative);
      if (j.stored.excess > 1) out.stored.strays++, kept.strays++;
      if (j.stored.widened > 1) out.stored.beyond++;
      if (j.faults.stored.length) out.stored.faults.push({ glyph: def.name, where: at, faults: j.faults.stored });
    }
    out.glyphs.push(best);
    out.stored.glyphs.push(kept);
  }
  out.glyphs.sort((x, y) => y.deviation - x.deviation);
  out.strays.sort((x, y) => y.deviation - x.deviation);
  out.stored.glyphs.sort((x, y) => y.deviation - x.deviation);
  out.deviation = out.glyphs[0]?.deviation ?? 0;
  out.relative = Math.max(0, ...out.glyphs.map((g) => g.relative));
  out.stored.deviation = out.stored.glyphs[0]?.deviation ?? 0;
  out.stored.relative = Math.max(0, ...out.stored.glyphs.map((g) => g.relative));
  out.ms = performance.now() - t0;
  return out;
}
