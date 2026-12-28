// Builds a small fixture font that exercises every table, for check/validate.py.
// Its kerning has two parts: a few pairs among o, n and the emoji, varying and not, and a wide
// block of empty glyphs, each its own class, too many for one subtable or for Offset16 lookups.
//   node check/engine.ts <out.ttf>

import { writeFileSync } from 'node:fs';
import { buildFont } from '../src/sfnt/font.ts';
import { cubicToQuadratic } from '../src/outline/convert.ts';
import { VariationModel } from '../src/variation/model.ts';
import type { ClassKerning, CubicContour, FontSource, GlyphRecord, MasterGlyph } from '../src/sfnt/types.ts';
import { sidecarBraces, sidecarGlyphs, sidecarModels } from './sidecar.ts';

const K = 0.5523;
function circle(cx: number, cy: number, r: number, cw: boolean): CubicContour {
  const p = (x: number, y: number) => ({ x: cx + x * r, y: cy + y * r });
  const quads = [
    [p(0, -1), p(K, -1), p(1, -K), p(1, 0)],
    [p(1, 0), p(1, K), p(K, 1), p(0, 1)],
    [p(0, 1), p(-K, 1), p(-1, K), p(-1, 0)],
    [p(-1, 0), p(-1, -K), p(-K, -1), p(0, -1)],
  ];
  const segs = quads.map(([, c1, c2, to]) => ({ type: 'cubic' as const, c1, c2, to }));
  const c: CubicContour = { start: p(0, -1), segments: segs };
  if (!cw) return c;
  const pts = [c.start, ...segs.map((s) => s.to)];
  return { start: c.start, segments: segs.map((_, i) => segs.length - 1 - i).map((i) => ({ type: 'cubic' as const, c1: segs[i].c2, c2: segs[i].c1, to: pts[i] })) };
}
const box = (x0: number, y0: number, x1: number, y1: number, cw: boolean): CubicContour => {
  const pts = cw ? [{ x: x0, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y1 }, { x: x1, y: y0 }] : [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  return { start: pts[0], segments: [...pts.slice(1), pts[0]].map((to) => ({ type: 'line' as const, to })) };
};

// Normalized locations: default, wght min, wght max, ROND max, (wght max, ROND max), wght 0.5.
const masters = ([{}, { wght: -1 }, { wght: 1 }, { ROND: 1 }, { wght: 1, ROND: 1 }, { wght: 0.5 }] as Record<string, number>[]).map((location) => ({ location }));
const stemOf = (l: Record<string, number>) => { const w = l.wght ?? 0; return w < 0 ? 80 + 60 * w + (w === -0.5 ? 7 : 0) : w === 0.5 ? 115 : 80 + 90 * w; };
const roundOf = (l: Record<string, number>) => { const r = l.ROND ?? 0; return r === 0.5 ? 26 : r * 40; };

// A glyph's own masters, closed under projection: wght −0.5, ROND 0.5, and the two together.
const BRACES: Record<string, number>[] = [{ wght: -0.5 }, { ROND: 0.5 }, { wght: -0.5, ROND: 0.5 }];

function glyph(name: string, unicodes: number[], draw: (l: Record<string, number>) => { contours: CubicContour[]; advance: number }, braces: Record<string, number>[] = []) {
  const drawn = [...masters.map((m) => m.location), ...braces].map(draw);
  const quads = cubicToQuadratic(drawn.map((d) => d.contours));
  const ms: MasterGlyph[] = drawn.slice(0, masters.length).map((d, i) => ({ contours: quads[i], advance: d.advance }));
  return { name, unicodes, masters: ms, braces: braces.map((location, j) => ({ location, contours: quads[masters.length + j] })) };
}

// The wide block: WIDE empty glyphs on private-use code points, each its own class a side. A
// format 2 subtable stores every pair of its classes, kerned or not, so a few pairs a glyph
// fill three subtables and push the lookup past Offset16; their values vary from a few delta
// rows, so devices are shared and rows repeat.
const WIDE = 180;
const wide = Array.from({ length: WIDE }, (_, i) => `k${String(i).padStart(3, '0')}`);
const wideGlyphs: GlyphRecord[] = wide.map((name, i) => glyph(name, [0xe000 + i], () => ({ contours: [], advance: 300 })));
const kerning: ClassKerning = {
  left: [['o'], ['n', 'u1F600'], ...wide.map((n) => [n])],
  right: [['o', 'n'], ['u1F600'], ['space'], ...wide.map((n) => [n])],
  pairs: [
    // Varies on both axes, past int8.
    { left: 0, right: 0, values: masters.map(({ location: l }) => -40 - 30 * (l.wght ?? 0) + 25 * (l.ROND ?? 0) - (l.wght === 0.5 ? 4 : 0)) },
    // Constant: a record without a device.
    { left: 0, right: 1, values: masters.map(() => 35) },
    // Zero at the default, nonzero elsewhere.
    { left: 1, right: 0, values: masters.map(({ location: l }) => 60 * (l.ROND ?? 0)) },
    // Zero at every master: written as no pair at all.
    { left: 1, right: 2, values: masters.map(() => 0) },
    ...wide.flatMap((_, i) =>
      [i, (i * 7 + 3) % WIDE].map((j) => ({ left: 2 + i, right: 3 + j, values: masters.map(({ location: l }) => -((i * 7 + j) % 50) - 1 + ((i + j) % 5) * 3 * (l.wght ?? 0)) })),
    ),
  ],
};

const source: FontSource = {
  familyName: 'Ductus Fixture', styleName: 'Regular', version: '0.001', vendorID: 'NONE',
  unitsPerEm: 1000, ascender: 800, descender: -200, lineGap: 0, xHeight: 500, capHeight: 700,
  axes: [
    { tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, stops: [{ name: 'Thin', value: 100 }, { name: 'Regular', value: 400, elidable: true }, { name: 'Bold', value: 700 }, { name: 'Black', value: 900 }] },
    { tag: 'ROND', name: 'Roundness', min: 0, default: 0, max: 100 },
  ],
  masters,
  instances: [{ name: 'Regular', location: { wght: 400 } }, { name: 'Black', location: { wght: 900 } }],
  palettes: [
    [
      [20, 24, 30, 255],
      [0, 130, 200, 200],
    ],
  ],
  glyphs: [
    glyph('.notdef', [], (l) => { const s = stemOf(l) / 2; return { contours: [box(50, 0, 450, 700, true), box(50 + s, s, 450 - s, 700 - s, false)], advance: 500 }; }),
    glyph('space', [0x20], (l) => ({ contours: [], advance: 250 + stemOf(l) })),
    glyph('o', [0x6f], (l) => { const s = stemOf(l); return { contours: [circle(300, 250, 250, true), circle(300, 250, 250 - s, false)], advance: 600 + s }; }, BRACES),
    {
      ...glyph('n', [0x6e], (l) => ({ contours: [], advance: 360 + stemOf(l) * 2 })),
      components: ['n.s0', 'n.s1'],
      layers: [
        { glyphName: 'n.s0', paletteIndex: 0 },
        { glyphName: 'n.s1', paletteIndex: 1 },
      ],
    },
    glyph('u1F600', [0x1f600], (l) => ({ contours: [circle(500, 300, 300 + stemOf(l) / 4, true)], advance: 1000 })),
    glyph('n.s0', [], (l) => { const s = stemOf(l); const r = roundOf(l); return { contours: [box(60, 0, 60 + s, 500 - r, true)], advance: 360 + s * 2 }; }, BRACES),
    glyph('n.s1', [], (l) => { const s = stemOf(l); return { contours: [box(300, 0, 300 + s, 500, true)], advance: 360 + s * 2 }; }, BRACES),
    // Base glyphs for GSUB tests (contiguous zero/one -> zero.pnum/one.pnum for Format 1; non-contiguous for Format 2; f/i/l for LigatureSubst).
    glyph('zero', [0x30], (l) => ({ contours: [circle(300, 350, 250, true)], advance: 620 + stemOf(l) })),
    glyph('one', [0x31], (l) => ({ contours: [box(200, 0, 200 + stemOf(l), 700, true)], advance: 620 + stemOf(l) })),
    glyph('a', [0x61], (l) => ({ contours: [circle(260, 250, 220, true)], advance: 540 + stemOf(l) })),
    glyph('f', [0x66], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 700, true)], advance: 340 + stemOf(l) })),
    glyph('i', [0x69], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 500, true)], advance: 240 + stemOf(l) })),
    glyph('l', [0x6c], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 700, true)], advance: 240 + stemOf(l) })),
    // Unencoded alternates & ligatures (varying across wght/ROND, including braces on an alternate).
    glyph('zero.pnum', [], (l) => ({ contours: [circle(280, 350, 240, true)], advance: 580 + stemOf(l) }), BRACES),
    glyph('one.pnum', [], (l) => ({ contours: [box(120, 0, 120 + stemOf(l), 700, true)], advance: 380 + stemOf(l) })),
    glyph('zero.zero', [], (l) => ({ contours: [circle(300, 350, 250, true), box(280, 330, 320, 370, true)], advance: 620 + stemOf(l) })),
    glyph('a.ss02', [], (l) => ({ contours: [circle(250, 250, 210, true)], advance: 510 + stemOf(l) })),
    glyph('n.ss02', [], (l) => ({ contours: [box(60, 0, 60 + stemOf(l), 500 - roundOf(l), true)], advance: 390 + stemOf(l) * 2 })),
    glyph('f_i', [], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 700, true)], advance: 500 + stemOf(l) })),
    glyph('f_l', [], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 700, true)], advance: 520 + stemOf(l) })),
    glyph('f_f_i', [], (l) => ({ contours: [box(80, 0, 80 + stemOf(l), 700, true)], advance: 740 + stemOf(l) })),
    ...wideGlyphs,
  ],
  kerning,
  features: [
    // SingleSubst Format 1 (contiguous delta +6 for zero->zero.pnum, one->one.pnum)
    { tag: 'pnum', single: { zero: 'zero.pnum', one: 'one.pnum' } },
    // SingleSubst Format 1 (single mapping zero->zero.zero)
    { tag: 'zero', single: { zero: 'zero.zero' } },
    // SingleSubst Format 2 (non-contiguous deltas: a->a.ss02 and n->n.ss02)
    { tag: 'ss02', single: { a: 'a.ss02', n: 'n.ss02' } },
    // LigatureSubst Format 1 (intentionally put f_i before f_f_i to verify longest-first sorting)
    {
      tag: 'liga',
      ligatures: [
        [['f', 'i'], 'f_i'],
        [['f', 'l'], 'f_l'],
        [['f', 'f', 'i'], 'f_f_i'],
      ],
    },
  ],
};
writeFileSync(process.argv[2], buildFont(source));

// The sidecar for validate.py: every master's and brace's rounded points and advance, the font's
// models, and two more models to compare.
const round = (v: number) => Math.floor(v + 0.5);
const three = [{}, { a: -1 }, { a: 1 }, { b: 1 }, { c: 1 }, { a: 1, b: 1 }, { a: 0.5 }, { a: -1, c: 1 }, { a: 1, b: 1, c: 1 }, { b: 0.3, c: 0.6 }, { b: 1, c: 1 }] as Record<string, number>[];
writeFileSync(
  process.argv[2].replace(/\.ttf$/, '.json'),
  JSON.stringify({
    masters: masters.map((m) => m.location),
    glyphs: sidecarGlyphs(source.glyphs),
    braces: sidecarBraces(source),
    kerning: source.kerning,
    features: source.features,
    models: [...sidecarModels(source), ...[masters.map((m) => m.location), three].map((locations) => {
      const model = new VariationModel(locations, ['wght', 'ROND', 'a', 'b', 'c']);
      const values = locations.map((_, i) => [i * 7 + 3, (i * i) % 11 - 4.5]);
      return { locations, supports: model.supports, deltas: model.getDeltas(values, round).map((d) => [...d]) };
    })],
  }),
);
