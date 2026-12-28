/**
 * AppAutomaton Serif's complete glyph roster (~226 glyphs):
 * - Special (.notdef, space, nbspace) + all 94 printable ASCII + dotlessi
 * - Editorial punctuation, currency, math, arrows, and extended Latin ligatures
 * - All 58 Western Latin precomposed diacritics composed cleanly via `src/kit/diacritics.ts`
 *   with bespoke optical serif anchors
 * - 31 unencoded GSUB alternate & ligature glyphs (`pnum`, `zero`, `ss01`, `ss02`, `liga`, `case`).
 */

import type { Drawn, GlyphDef } from '../../src/face.ts';
import {
  WESTERN_LATIN_DIACRITICS,
  composeDiacritic,
  defaultAnchor,
  type AnchorPoint,
  type DiacriticSpec,
  type MarkMetrics,
} from '../../src/kit/diacritics.ts';
import { place, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { LETTERS, PUNCTUATION } from './letters.ts';
import { SIGNS } from './signs.ts';
import type { Metrics } from './space.ts';

function markMetrics(m: Metrics): MarkMetrics {
  return {
    stem: m.stem * 0.48 + 20,
    thin: m.thin * 0.7 + 10,
    bar: m.bar * 0.66 + 10,
    cap: m.cap,
    xh: m.xh,
    asc: m.asc,
    round: 0,
    roundDot: true,
  };
}

/**
 * Optical serif diacritic anchor: centers marks cleanly over asymmetrical bowls/stems, lifts
 * cap marks cleanly above `capHeight 702` (`ymin >= 752` under `ascender 1040`), and clears
 * `dotlessi`'s rising oblique head-wedge crest by `>= 50u` across all weights & corners.
 */
function serifAnchor(base: Drawn, m: Metrics, mm: MarkMetrics, spec: DiacriticSpec): AnchorPoint {
  const def = defaultAnchor(base, mm, spec);
  if (spec.placement === 'bottom') {
    const cx = spec.upper ? def.x - m.capBowl * 0.14 : def.x - m.bowl * 0.1;
    return { x: cx, y: 0 };
  }
  const gap = spec.upper ? Math.max(50, m.cap * 0.072) : Math.max(52, m.xh * 0.1);
  const yBase = spec.upper ? m.cap + m.capO : m.xh + m.wedgeCrest;
  let cx = def.x;
  if (spec.base === 'a') cx -= m.serifOH * 0.3;
  else if (spec.base === 'u') cx -= m.serifOH * 0.12;
  else if (spec.base === 'dotlessi') cx = base.advance * 0.5;
  return { x: cx, y: yBase + gap };
}

/** Every drawing before spacing, for check/space.ts to measure. */
export const BODIES = [...LETTERS, ...CAPITALS, ...FIGURES, ...SIGNS, ...PUNCTUATION];

export const glyphs = (sp: Spacer<Metrics>): GlyphDef<Metrics>[] => {
  const core = place(sp, BODIES);
  const byName = new Map(core.map((g) => [g.name, g]));

  const diacritics: GlyphDef<Metrics>[] = WESTERN_LATIN_DIACRITICS.map((spec) => {
    const base = byName.get(spec.base);
    if (!base) throw new Error(`AppAutomaton Serif: missing diacritic base "${spec.base}" for "${spec.name}"`);
    return {
      name: spec.name,
      unicode: spec.unicode,
      draw: composeDiacritic(base.draw, markMetrics, spec, serifAnchor),
    };
  });

  return [...core, ...diacritics];
};
