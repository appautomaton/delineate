// Measures a face's spacing from its own drawings, and writes it to faces/<face>/sides.ts, which
// the face reads. Run it after a change to a drawing, then check/kern.ts, which measures the
// kerning on top of it. Letters, figures and the signs that stand among them are measured;
// punctuation, brackets and math keep the values in the face's spacing.ts.
//   node check/space.ts <face>

import { writeFileSync } from 'node:fs';
import { FACES } from '../faces/index.ts';
import { measureSides, SIDE_OPTIONS } from '../src/compile/sides.ts';

/**
 * The pair's rhythm: the white between two stems, as a share of the white inside n and H, at text
 * and at display size. The Serif takes a sixth more, for the serifs that stand in it. `least` is
 * the nearest a side comes to its edge: a bare arm needs more room beside a stem than a serif does.
 */
type Share = { x: number; cap: number };
const RHYTHM: Record<string, { text: Share; display: Share; least: number }> = {
  sans: { text: { x: 0.61, cap: 0.5 }, display: { x: 0.5, cap: 0.41 }, least: 0.12 },
  serif: { text: { x: 0.75, cap: 0.6 }, display: { x: 0.56, cap: 0.46 }, least: 0.05 },
};
const SIGNS = ['ampersand', 'question', 'dollar', 'sterling', 'Euro', 'yen', 'cent', 'section', 'percent', 'at'];
const WEIGHTS = [300, 400, 700];

const key = process.argv[2] ?? '';
const rhythm = RHYTHM[key];
const face = FACES[key];
if (!rhythm || !face) throw new Error(`usage: node check/space.ts <face>; faces: ${Object.keys(RHYTHM).join(', ')}`);
const { BODIES } = await import(`../faces/${key}/glyphs.ts`);
const opsz = face.axes.find((a) => a.tag === 'opsz')!;
const defaults = Object.fromEntries(face.axes.map((a) => [a.tag, a.default]));

type Glyph = { name: string; unicode?: number; draw: unknown };
const letter = (g: Glyph) => /^(?:[a-zA-Z]|[A-Z]E|[ao]e|germandbls|dotlessi|[oO]slash|f_[fil_]+)(?:\.ss\d+)?$/.test(g.name);
const figure = (g: Glyph) => /^(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:\.zero)?$/.test(g.name);
const measured = (BODIES as Glyph[]).filter((g) => typeof g.draw === 'function' && (letter(g) || figure(g) || SIGNS.includes(g.name)));
const zone = (g: Glyph): 'x' | 'cap' => (letter(g) && /^[a-z]/.test(g.name) ? 'x' : 'cap');

const table: Record<string, [number[], number[]]> = Object.fromEntries(measured.map((g) => [g.name, [[], []]]));
for (const [size, at] of [['text', opsz.min], ['display', opsz.max]] as const)
  for (const wght of WEIGHTS) {
    const m = face.resolve({ ...defaults, wght, opsz: at }, face.design) as { xh: number; cap: number };
    const r = measureSides(
      measured.map((g) => ({ name: g.name, zone: zone(g), draw: (x0: number) => (g.draw as (m: unknown, x0: number) => never)(m, x0) })),
      { x: m.xh, cap: m.cap },
      { ...SIDE_OPTIONS, rhythm: rhythm[size], least: rhythm.least },
    );
    console.log(`wght ${wght}, opsz ${at}: ${r.gap.x.toFixed(0)} between lowercase stems, ${r.gap.cap.toFixed(0)} between capitals`);
    for (const [name, [l, right]] of Object.entries(r.sides)) {
      table[name][0].push(l);
      table[name][1].push(right);
    }
  }

const id = (s: string) => (/^[a-z_]\w*$/i.test(s) ? s : `'${s}'`);
writeFileSync(
  `faces/${key}/sides.ts`,
  `// Sidebearings measured by check/space.ts; do not edit by hand. Left, then right, each at wght
// ${WEIGHTS.join(', ')} of opsz ${opsz.min}, then of opsz ${opsz.max}.

import type { Six } from '../../src/kit/spacing.ts';

export const SIDES: Record<string, readonly [Six, Six]> = {
${Object.entries(table).map(([n, [l, r]]) => `  ${id(n)}: [[${l.join(', ')}], [${r.join(', ')}]],\n`).join('')}};
`,
);
console.log(`${measured.length} glyphs measured: faces/${key}/sides.ts`);
