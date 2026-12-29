// Measures a face's spacing from its own drawings, and writes it to faces/<face>/sides.ts, which
// the face reads. Run it after a change to a drawing, then check/kern.ts, which measures the
// kerning on top of it. Letters, figures and the signs that stand among them are measured;
// punctuation, brackets and math keep the values in the face's spacing.ts.
//   node check/space.ts <face>

import { writeFileSync } from 'node:fs';
import { FACES } from '../faces/index.ts';
import { measureSides, SIDE_OPTIONS } from '../src/compile/sides.ts';

/**
 * A face's rhythm: the white between two stems, as a share of the white inside n and H, at text
 * and at display size. In the pair, the Serif takes a sixth more, for the serifs that stand in it. `least` is
 * the nearest a side comes to its edge: a bare arm needs more room beside a stem than a serif does.
 */
type Share = { x: number; cap: number };
type Rhythm = { text: Share; display?: Share; least: number; within?: RegExp };
// Renocrypt grows from sans to slab, so it is measured at both ends, the slab a sixth wider for its serifs too.
const RENOCRYPT: { sans: Rhythm; slab: Rhythm } = {
  sans: { text: { x: 0.66, cap: 0.6 }, display: { x: 0.56, cap: 0.51 }, least: 0.18 },
  slab: { text: { x: 0.77, cap: 0.7 }, display: { x: 0.65, cap: 0.59 }, least: 0.12, within: /^[bhkl]$/ },
};
// Delineate has one size, so it is measured once and read at both.
const DELINEATE = { text: { x: 0.58, cap: 0.45 }, least: 0.12, slab: { text: { x: 0.73, cap: 0.5 }, least: 0.04, within: /^[bhkl]$/ }, named: 'SERIF' };
const RHYTHM: Record<string, Rhythm & { slab?: Rhythm; named?: string }> = {
  sans: { text: { x: 0.61, cap: 0.5 }, display: { x: 0.5, cap: 0.41 }, least: 0.12 },
  serif: { text: { x: 0.75, cap: 0.6 }, display: { x: 0.56, cap: 0.46 }, least: 0.05 },
  renocrypt: { ...RENOCRYPT.sans, slab: RENOCRYPT.slab },
  'renocrypt-italic': { ...RENOCRYPT.sans, slab: RENOCRYPT.slab },
  delineate: DELINEATE,
  // Its written letters are narrower inside, and the white between them is a larger share of that.
  'delineate-italic': { ...DELINEATE, slab: { ...DELINEATE.slab, text: { x: 0.8, cap: 0.5 } } },
};
const SIGNS = ['ampersand', 'ampersand.ss02', 'question', 'dollar', 'sterling', 'Euro', 'yen', 'cent', 'section', 'percent', 'at'];

const key = process.argv[2] ?? '';
const rhythm = RHYTHM[key];
const face = FACES[key];
if (!rhythm || !face) throw new Error(`usage: node check/space.ts <face>; faces: ${Object.keys(RHYTHM).join(', ')}`);
const { BODIES } = await import(`../faces/${key}/glyphs.ts`);
const opsz = face.axes.find((a) => a.tag === 'opsz');
const weight = face.axes.find((a) => a.tag === 'wght')!;
const WEIGHTS = [weight.min, weight.default, weight.max];
const defaults = Object.fromEntries(face.axes.map((a) => [a.tag, a.default]));

type Glyph = { name: string; unicode?: number; draw: unknown };
const letter = (g: Glyph) => /^(?:[a-zA-Z]|[A-Z]E|[ao]e|germandbls|dotlessi|[oO]slash|f_[fil_]+)(?:\.ss\d+|\.serif)?$/.test(g.name);
const figure = (g: Glyph) => /^(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:\.zero)?$/.test(g.name);
const measured = (BODIES as Glyph[]).filter((g) => typeof g.draw === 'function' && (letter(g) || figure(g) || SIGNS.includes(g.name)));
const zone = (g: Glyph): 'x' | 'cap' => (letter(g) && /^[a-z]/.test(g.name) ? 'x' : 'cap');

type Table = Record<string, [number[], number[]]>;
/** Every side at one end of the serif's axis, at each weight of the text size and then of the display size. */
function sidesAt(rhythm: Rhythm, serif: Record<string, number>): Table {
  const table: Table = Object.fromEntries(measured.map((g) => [g.name, [[], []]]));
  for (const [share, at] of [[rhythm.text, opsz?.min], [rhythm.display ?? rhythm.text, opsz?.max]] as const)
    for (const wght of WEIGHTS) {
      const loc = { wght, ...(at === undefined ? {} : { opsz: at }), ...serif };
      const m = face.resolve({ ...defaults, ...loc }, face.design) as { xh: number; cap: number };
      const r = measureSides(
        measured.map((g) => ({ name: g.name, zone: zone(g), draw: (x0: number) => (g.draw as (m: unknown, x0: number) => never)(m, x0) })),
        { x: m.xh, cap: m.cap },
        { ...SIDE_OPTIONS, rhythm: share, least: rhythm.least, within: rhythm.within },
      );
      console.log(`${Object.entries(loc).map(([t, v]) => `${t} ${v}`).join(', ')}: ${r.gap.x.toFixed(0)} between lowercase stems, ${r.gap.cap.toFixed(0)} between capitals`);
      for (const [name, [l, right]] of Object.entries(r.sides)) {
        table[name][0].push(l);
        table[name][1].push(right);
      }
    }
  return table;
}

const id = (s: string) => (/^[a-z_]\w*$/i.test(s) ? s : `'${s}'`);
const written = (name: string, table: Table) =>
  `export const ${name}: Record<string, readonly [Six, Six]> = {\n${Object.entries(table).map(([n, [l, r]]) => `  ${id(n)}: [[${l.join(', ')}], [${r.join(', ')}]],\n`).join('')}};\n`;
writeFileSync(
  `faces/${key}/sides.ts`,
  `// Sidebearings measured by check/space.ts; do not edit by hand. Left, then right, each at wght
// ${WEIGHTS.join(', ')}${opsz ? ` of opsz ${opsz.min}, then of opsz ${opsz.max}` : ', and the same again: the face has one size'}.

import type { Six } from '../../src/kit/spacing.ts';

${written('SIDES', sidesAt(rhythm, {}))}${rhythm.slab ? `\n/** The same letters with their serifs out. */\n${written(rhythm.named ?? 'SLAB', sidesAt(rhythm.slab, { SERF: 100 }))}` : ''}`,
);
console.log(`${measured.length} glyphs measured: faces/${key}/sides.ts`);
