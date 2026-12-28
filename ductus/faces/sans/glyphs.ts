/**
 * AppAutomaton Sans complete glyph inventory (228 glyphs):
 * Basic Latin, editorial/currency/arrow symbols, all 60 Western Latin precomposed diacritics
 * (including Ccaron/ccaron) composed with sharp rectangular dots (`roundDot: false`) and exact
 * base-locked advance widths (`i*` locked to `i`, `I*` locked to `I`), plus 6 GSUB features.
 */

import type { Drawn, GlyphDef } from '../../src/face.ts';
import {
  composeDiacritic,
  defaultAnchor,
  WESTERN_LATIN_DIACRITICS,
  type AnchorPoint,
  type DiacriticSpec,
  type MarkMetrics,
} from '../../src/kit/diacritics.ts';
import { place, type Spacer } from '../../src/kit/spacing.ts';
import { CAPITALS } from './capitals.ts';
import { FIGURES } from './figures.ts';
import { LETTERS, PUNCTUATION } from './letters.ts';
import { SIGNS } from './signs.ts';
import { heavier, type Metrics } from './space.ts';

/**
 * Accent metrics scaled linearly to optical diacritic weight with sharp rectangular dots (`roundDot: false`).
 * Narrow-stem bases (`dotlessi`, `I`) use compact proportions so marks sit gracefully over
 * base-locked `i`/`I` advances with zero white canyons and positive sidebearings.
 */
function markMetricsFor(spec: DiacriticSpec): (m: Metrics) => MarkMetrics {
  const isNarrow = spec.base === 'dotlessi' || spec.base === 'I';
  return (m) => ({
    stem: isNarrow ? heavier(m, (k) => k.stem, 0.70, -0.11) : heavier(m, (k) => k.stem, 0.78, -0.06),
    thin: isNarrow ? heavier(m, (k) => k.thin, 0.68, -0.11) : heavier(m, (k) => k.thin, 0.76, -0.06),
    bar: isNarrow ? heavier(m, (k) => k.bar, 0.64, -0.13) : heavier(m, (k) => k.bar, 0.72, -0.08),
    cap: m.cap,
    xh: m.xh,
    asc: m.asc,
    round: 0,
    roundDot: false,
    narrow: isNarrow,
  });
}

/** Optical anchor refinements for wide geometric-grotesque capitals and lowercase. */
function opticalAnchor(base: Drawn, m: Metrics, mm: MarkMetrics, spec: DiacriticSpec): AnchorPoint {
  const a = defaultAnchor(base, mm, spec);
  if (spec.placement === 'bottom') {
    return {
      x: a.x + (spec.upper ? 10 : 6),
      y: spec.upper ? -m.capO + m.capThin * 0.35 : -m.o + m.thin * 0.35,
    };
  }
  // Generous vertical clearance above cap height and x-height (especially rings/carons in Bold 700).
  const baseGap = spec.upper ? Math.max(48, m.cap * 0.068) : Math.max(52, m.xh * 0.105);
  const ringExtra = spec.mark === 'ring' ? 4 + 6 * m.heavy : 0;
  const roundOver =
    spec.upper
      ? spec.base === 'O' || spec.base === 'S' || spec.base === 'C'
        ? m.capO
        : 0
      : spec.base === 'o' || spec.base === 'a' || spec.base === 'e' || spec.base === 's' || spec.base === 'c'
        ? m.o
        : 0;
  const topY = (spec.upper ? m.cap : m.xh) + roundOver + baseGap + ringExtra;
  // Center accent visually over single-storey `a`'s circular bowl mass.
  const dx = spec.base === 'a' ? -m.stem * 0.14 : 0;
  return { x: a.x + dx, y: topY };
}

/** Every drawing before spacing, for check/space.ts to measure. */
export const BODIES = [...LETTERS, ...CAPITALS, ...FIGURES, ...SIGNS, ...PUNCTUATION];

export function glyphs(sp: Spacer<Metrics>): GlyphDef<Metrics>[] {
  const core = place(sp, BODIES);
  const byName = new Map(core.map((g) => [g.name, g]));

  const diacritics: GlyphDef<Metrics>[] = WESTERN_LATIN_DIACRITICS.map((spec) => {
    const baseDef = byName.get(spec.base);
    if (!baseDef) throw new Error(`AppAutomaton Sans: missing diacritic base glyph "${spec.base}"`);
    return {
      name: spec.name,
      unicode: spec.unicode,
      // Lock every diacritic's advance and base stem X-position strictly to its base glyph.
      draw: composeDiacritic(baseDef.draw, markMetricsFor(spec), spec, opticalAnchor),
    };
  });

  return [...core, ...diacritics];
}
