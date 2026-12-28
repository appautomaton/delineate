/**
 * Anchor diacritic composer and Western Latin precomposed glyph specs for Ductus faces.
 *
 *   drawMark(kind, m, anchor)           reusable accent strokes scaled linearly from MarkMetrics
 *   composeDiacritic(base, spec, ...)   places accents on base glyph bodies at optical anchors
 *   WESTERN_LATIN_DIACRITICS            60 Western Latin precomposed diacritics
 *   inheritDiacriticKerning(table, ...) extends kerning classes cleanly from base glyphs to diacritics
 */

import type { Stroke } from '../glyph/stroke.ts';
import type { Drawn } from '../face.ts';
import { loop, square } from './anatomy.ts';
import type { KerningTable } from './kerning.ts';
import { S, bar, cut, ends, rib, shift, type Box } from './shapes.ts';

export type MarkKind = 'acute' | 'grave' | 'circumflex' | 'caron' | 'dieresis' | 'tilde' | 'ring' | 'cedilla';

/** Design-agnostic metric subset required to draw well-proportioned diacritic marks. */
export interface MarkMetrics {
  stem: number;
  thin: number;
  bar: number;
  cap: number;
  xh: number;
  asc: number;
  round?: number;
  /** Subtle oblique italic slant if desired; 0 for upright faces. */
  slope?: number;
  /** Use circular geometric dots for marks such as `dieresis` instead of square dots. */
  roundDot?: boolean;
  /** Compact horizontal span (~0.84×) for wide marks over narrow-stem bases (`dotlessi`, `I`). */
  narrow?: boolean;
}

export interface AnchorPoint {
  x: number;
  y: number;
}

/** Renders one accent stroke centered horizontally around `anchor.x`, resting above/below `anchor.y`. */
export function drawMark(kind: MarkKind, m: MarkMetrics, anchor: AnchorPoint, baseCount = 0): Stroke[] {
  const { x, y } = anchor;
  const rd = m.round ?? 0;

  if (kind === 'acute' || kind === 'grave') {
    const sign = kind === 'acute' ? 1 : -1;
    const h = Math.min(134, Math.max(112, 92 + m.xh * 0.068));
    const dx = h * 0.88 * sign;
    const wTop = Math.max(28, 12 + Math.max(m.bar * 0.66, m.stem * 0.44));
    const wBot = Math.max(15, 6 + Math.min(m.thin * 0.24, wTop * 0.34));
    const y0 = y;
    const y1 = y + h;
    const bias = m.narrow ? 0.40 : 0.38;
    const x0 = x - dx * bias;
    const x1 = x + dx * (1 - bias);
    const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
    return [
      {
        role: 'diagonal',
        ribs: [
          { ...cut(x0, y0, ang, wBot, 0, { round: rd, joint: 'free', terminal: 'diagonal' }), line: true },
          cut(x1, y1, ang, wTop, 0, { round: rd, joint: 'free', terminal: 'diagonal' }),
        ],
      },
    ];
  }

  if (kind === 'circumflex' || kind === 'caron') {
    const up = kind === 'circumflex';
    const scaleW = m.narrow ? 0.84 : 1;
    const span = (210 + m.stem * 0.74) * scaleW;
    const hw = span / 2;
    const wLeg = (12 + m.bar * 0.33 + m.stem * 0.18) * (m.narrow ? 0.90 : 1);
    const roofDeg = m.narrow ? 38 : 36;
    const roofRad = (roofDeg * Math.PI) / 180;
    const tipCut = 11 + wLeg * 0.44;
    const tipDx = tipCut * 0.36;
    const h = hw * Math.tan(roofRad) + tipCut;
    const tPeak = wLeg / Math.cos(roofRad);
    if (up) {
      return [
        {
          role: 'diagonal',
          fair: false,
          ribs: [
            {
              l: S(x - hw, y + tipCut, roofDeg),
              r: S(x - hw + tipDx, y, roofDeg),
              line: true,
              round: rd,
              joint: 'free',
              terminal: 'diagonal',
            },
            {
              l: S(x, y + h, 0),
              r: S(x, y + h - tPeak, 0),
              line: true,
            },
            {
              l: S(x + hw, y + tipCut, -roofDeg),
              r: S(x + hw - tipDx, y, -roofDeg),
              round: rd,
              joint: 'free',
              terminal: 'diagonal',
            },
          ],
        },
      ];
    }
    return [
      {
        role: 'diagonal',
        fair: false,
        ribs: [
          {
            l: S(x - hw + tipDx, y + h, -roofDeg),
            r: S(x - hw, y + h - tipCut, -roofDeg),
            line: true,
            round: rd,
            joint: 'free',
            terminal: 'diagonal',
          },
          {
            l: S(x, y + tPeak, 0),
            r: S(x, y, 0),
            line: true,
          },
          {
            l: S(x + hw - tipDx, y + h, roofDeg),
            r: S(x + hw, y + h - tipCut, roofDeg),
            round: rd,
            joint: 'free',
            terminal: 'diagonal',
          },
        ],
      },
    ];
  }

  if (kind === 'dieresis') {
    const rawSize = 22 + Math.max(m.bar * 0.96, m.stem * 0.60);
    const size = Math.max(44, m.roundDot ? rawSize * 1.05 : rawSize);
    const sep = Math.max(size * 1.98, size + 66);
    const dotRound = m.roundDot ? 0.96 : rd;
    const dotAt = (cx: number): Stroke => {
      const s = square(cx, y, size);
      return dotRound > 0 ? { ...s, fair: false, ribs: s.ribs.map((r) => ({ ...r, round: dotRound })) } : { ...s, fair: false };
    };
    return [dotAt(x - sep / 2), dotAt(x + sep / 2)];
  }

  if (kind === 'tilde') {
    const span = Math.max(148, m.stem * 1.8 + 80);
    const amp = Math.max(14, m.xh * 0.045);
    const thick = Math.max(m.bar * 0.95, m.stem * 0.56);
    const midY = y + amp + Math.max(20, thick * 0.46);
    const thinEnd = Math.max(m.thin * 0.72, thick * 0.62);
    return [
      {
        role: 'spine',
        fair: false,
        ribs: [
          rib(x - span / 2, midY - amp * 0.4, 24, thinEnd, { t: 0.56, round: rd, joint: 'free', terminal: 'curve' }),
          rib(x - span * 0.18, midY + amp, 0, thick * 0.88, { t: 0.58 }),
          rib(x + span * 0.18, midY - amp, 0, thick * 0.88, { t: 0.58 }),
          rib(x + span / 2, midY + amp * 0.4, 24, thinEnd, { t: 0.56, round: rd, joint: 'free', terminal: 'curve' }),
        ],
      },
    ];
  }

  if (kind === 'ring') {
    const side = 16 + m.stem * 0.20;
    const thick = 15 + m.stem * 0.18;
    const innerD = 62 + m.stem * 0.14;
    const od = innerD + 2 * side;
    const outerBox: Box = { x0: x - od / 2, x1: x + od / 2, y0: y, y1: y + od };
    const innerBox: Box = { x0: outerBox.x0 + side, x1: outerBox.x1 - side, y0: outerBox.y0 + thick, y1: outerBox.y0 + od - thick };
    return [loop({ t: 0.58, ti: 0.56, stress: 0, join: 0, term: 0 }, outerBox, innerBox)];
  }

  // Cedilla: balanced G2-faired calligraphic hook below baseline under C / c (`0°` ccKink across corners).
  const hookW = Math.max(24, 12 + Math.min(m.thin * 0.38, m.bar * 0.42));
  const loopR = Math.max(44, hookW * 1.15 + 14);
  const botOuter = Math.max(-166, Math.min(0, y) - (108 + hookW * 0.85));
  const botCenter = botOuter + (hookW * 0.84) / 2;
  const midY = y + (botCenter - y) * 0.54;
  const topEnd = baseCount > 0 ? { round: 0, joint: 'buried' as const, meets: 0 } : { round: rd, joint: 'free' as const, terminal: 'curve' as const };
  return [
    {
      role: 'tail',
      fair: true,
      ribs: [
        cut(x - 2, y + Math.max(12, hookW * 0.36), 240, hookW * 0.90, 0, { ...topEnd, t: 0.56 }),
        rib(x + loopR * 0.52, midY, 270, hookW * 0.96, { t: 0.58 }),
        rib(x - loopR * 0.10, botCenter, 180, hookW * 0.84, { t: 0.58 }),
        cut(x - loopR * 0.72, botCenter + hookW * 0.42, 146, hookW * 0.66, 22, { round: rd, joint: 'free', terminal: 'curve' }),
      ],
    },
  ];
}

export interface DiacriticSpec {
  name: string;
  unicode: number;
  /** Base glyph name in the face (`A`, `dotlessi`, `c`, etc.). */
  base: string;
  /** Semantic base glyph name for kerning inheritance (`dotlessi` inherits `i`). */
  kernBase: string;
  mark: MarkKind;
  placement: 'top' | 'bottom';
  /** True for uppercase glyphs (`cap` anchor clearance rather than `xh`). */
  upper: boolean;
}

const UPPER_LIST: [string, number, string, MarkKind, 'top' | 'bottom'][] = [
  ['Aacute', 0x00c1, 'A', 'acute', 'top'],
  ['Agrave', 0x00c0, 'A', 'grave', 'top'],
  ['Acircumflex', 0x00c2, 'A', 'circumflex', 'top'],
  ['Adieresis', 0x00c4, 'A', 'dieresis', 'top'],
  ['Atilde', 0x00c3, 'A', 'tilde', 'top'],
  ['Aring', 0x00c5, 'A', 'ring', 'top'],
  ['Ccedilla', 0x00c7, 'C', 'cedilla', 'bottom'],
  ['Ccaron', 0x010c, 'C', 'caron', 'top'],
  ['Eacute', 0x00c9, 'E', 'acute', 'top'],
  ['Egrave', 0x00c8, 'E', 'grave', 'top'],
  ['Ecircumflex', 0x00ca, 'E', 'circumflex', 'top'],
  ['Edieresis', 0x00cb, 'E', 'dieresis', 'top'],
  ['Iacute', 0x00cd, 'I', 'acute', 'top'],
  ['Igrave', 0x00cc, 'I', 'grave', 'top'],
  ['Icircumflex', 0x00ce, 'I', 'circumflex', 'top'],
  ['Idieresis', 0x00cf, 'I', 'dieresis', 'top'],
  ['Ntilde', 0x00d1, 'N', 'tilde', 'top'],
  ['Oacute', 0x00d3, 'O', 'acute', 'top'],
  ['Ograve', 0x00d2, 'O', 'grave', 'top'],
  ['Ocircumflex', 0x00d4, 'O', 'circumflex', 'top'],
  ['Odieresis', 0x00d6, 'O', 'dieresis', 'top'],
  ['Otilde', 0x00d5, 'O', 'tilde', 'top'],
  ['Uacute', 0x00da, 'U', 'acute', 'top'],
  ['Ugrave', 0x00d9, 'U', 'grave', 'top'],
  ['Ucircumflex', 0x00db, 'U', 'circumflex', 'top'],
  ['Udieresis', 0x00dc, 'U', 'dieresis', 'top'],
  ['Yacute', 0x00dd, 'Y', 'acute', 'top'],
  ['Ydieresis', 0x0178, 'Y', 'dieresis', 'top'],
  ['Scaron', 0x0160, 'S', 'caron', 'top'],
  ['Zcaron', 0x017d, 'Z', 'caron', 'top'],
];

const LOWER_LIST: [string, number, string, string, MarkKind, 'top' | 'bottom'][] = [
  ['aacute', 0x00e1, 'a', 'a', 'acute', 'top'],
  ['agrave', 0x00e0, 'a', 'a', 'grave', 'top'],
  ['acircumflex', 0x00e2, 'a', 'a', 'circumflex', 'top'],
  ['adieresis', 0x00e4, 'a', 'a', 'dieresis', 'top'],
  ['atilde', 0x00e3, 'a', 'a', 'tilde', 'top'],
  ['aring', 0x00e5, 'a', 'a', 'ring', 'top'],
  ['ccedilla', 0x00e7, 'c', 'c', 'cedilla', 'bottom'],
  ['ccaron', 0x010d, 'c', 'c', 'caron', 'top'],
  ['eacute', 0x00e9, 'e', 'e', 'acute', 'top'],
  ['egrave', 0x00e8, 'e', 'e', 'grave', 'top'],
  ['ecircumflex', 0x00ea, 'e', 'e', 'circumflex', 'top'],
  ['edieresis', 0x00eb, 'e', 'e', 'dieresis', 'top'],
  ['iacute', 0x00ed, 'dotlessi', 'i', 'acute', 'top'],
  ['igrave', 0x00ec, 'dotlessi', 'i', 'grave', 'top'],
  ['icircumflex', 0x00ee, 'dotlessi', 'i', 'circumflex', 'top'],
  ['idieresis', 0x00ef, 'dotlessi', 'i', 'dieresis', 'top'],
  ['ntilde', 0x00f1, 'n', 'n', 'tilde', 'top'],
  ['oacute', 0x00f3, 'o', 'o', 'acute', 'top'],
  ['ograve', 0x00f2, 'o', 'o', 'grave', 'top'],
  ['ocircumflex', 0x00f4, 'o', 'o', 'circumflex', 'top'],
  ['odieresis', 0x00f6, 'o', 'o', 'dieresis', 'top'],
  ['otilde', 0x00f5, 'o', 'o', 'tilde', 'top'],
  ['uacute', 0x00fa, 'u', 'u', 'acute', 'top'],
  ['ugrave', 0x00f9, 'u', 'u', 'grave', 'top'],
  ['ucircumflex', 0x00fb, 'u', 'u', 'circumflex', 'top'],
  ['udieresis', 0x00fc, 'u', 'u', 'dieresis', 'top'],
  ['yacute', 0x00fd, 'y', 'y', 'acute', 'top'],
  ['ydieresis', 0x00ff, 'y', 'y', 'dieresis', 'top'],
  ['scaron', 0x0161, 's', 's', 'caron', 'top'],
  ['zcaron', 0x017e, 'z', 'z', 'caron', 'top'],
];

/** Standard 60 precomposed Western Latin diacritics paired with base & kernBase mappings. */
export const WESTERN_LATIN_DIACRITICS: readonly DiacriticSpec[] = [
  ...UPPER_LIST.map(([name, unicode, base, mark, placement]) => ({ name, unicode, base, kernBase: base, mark, placement, upper: true })),
  ...LOWER_LIST.map(([name, unicode, base, kernBase, mark, placement]) => ({ name, unicode, base, kernBase, mark, placement, upper: false })),
];

/** Default optical anchor position on a base glyph: horizontal ink center + vertical clear above/below body. */
export function defaultAnchor(baseDrawn: Drawn, m: MarkMetrics, spec: DiacriticSpec): AnchorPoint {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const s of baseDrawn.strokes) {
    for (const r of s.ribs) {
      xMin = Math.min(xMin, r.l.x, r.r.x);
      xMax = Math.max(xMax, r.l.x, r.r.x);
      yMin = Math.min(yMin, r.l.y, r.r.y);
      yMax = Math.max(yMax, r.l.y, r.r.y);
    }
  }
  const cx = Number.isFinite(xMin) ? (xMin + xMax) / 2 : baseDrawn.advance / 2;
  if (spec.placement === 'bottom') {
    return { x: cx, y: Math.min(0, Number.isFinite(yMin) ? yMin : 0) };
  }
  const gap = spec.upper ? Math.max(48, m.cap * 0.068) : Math.max(52, m.xh * 0.102);
  const topBase = spec.upper ? m.cap : m.xh;
  const yTop = Math.max(topBase, Number.isFinite(yMax) ? Math.min(yMax, topBase + 40) : topBase);
  return { x: cx, y: yTop + gap };
}

/** Composes a base glyph drawing with its diacritic strokes, preserving base advance width. */
export function composeDiacritic<M>(
  drawBase: (m: M) => Drawn,
  markMetrics: (m: M) => MarkMetrics,
  spec: DiacriticSpec,
  customAnchor?: (base: Drawn, m: M, mm: MarkMetrics, spec: DiacriticSpec) => AnchorPoint,
): (m: M) => Drawn {
  return (m) => {
    const base = drawBase(m);
    const mmRaw = markMetrics(m);
    const mm: MarkMetrics =
      mmRaw.narrow === undefined && (spec.base === 'dotlessi' || spec.base === 'I')
        ? { ...mmRaw, narrow: true }
        : mmRaw;
    const anchor = customAnchor ? customAnchor(base, m, mm, spec) : defaultAnchor(base, mm, spec);
    const markStrokes = drawMark(spec.mark, mm, anchor, base.strokes.length).map((st) =>
      st.ribs[0].joint === 'buried' && st.ribs[0].meets === undefined ? ends(st, ['buried', 0]) : st,
    );
    return {
      advance: base.advance,
      strokes: [...base.strokes, ...markStrokes],
    };
  };
}

/**
 * Extends an existing KerningTable so precomposed diacritics cleanly inherit the kerning classes
 * of their base glyphs (`Aacute -> A`, `eacute -> e`, `Oslash -> O`, etc.).
 */
export function inheritDiacriticKerning(
  table: KerningTable,
  specs: readonly Pick<DiacriticSpec, 'name' | 'kernBase'>[],
  extraAliases: Record<string, string> = {},
): KerningTable {
  const inheritMap = new Map<string, string>(Object.entries(extraAliases));
  for (const s of specs) inheritMap.set(s.name, s.kernBase);

  const extendSide = (side: Record<string, string[]>): Record<string, string[]> => {
    const out: Record<string, string[]> = {};
    for (const [cls, members] of Object.entries(side)) {
      const next = [...members];
      const set = new Set(next);
      for (const [alias, base] of inheritMap) {
        if (set.has(base) && !set.has(alias)) {
          next.push(alias);
          set.add(alias);
        }
      }
      out[cls] = next;
    }
    return out;
  };

  return {
    axes: table.axes,
    left: extendSide(table.left),
    right: extendSide(table.right),
    pairs: table.pairs,
  };
}

/** Standard shifted `bar` helper re-exported for quick slanted accent construction (e.g., `Oslash`). */
export { bar, shift };
