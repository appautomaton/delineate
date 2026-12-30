// Measures a face's kerning from its own outlines, and writes it to faces/<face>/kerning.ts,
// which the face reads. Run it after a change to a face's drawing or spacing; it reports the
// classes, the classic pairs, and how near any kerned pair comes.
//   node check/kern.ts [face]    default: the first face

import { writeFileSync } from 'node:fs';
import { DEFAULT_FACE, FACES } from '../faces/index.ts';
import { CHOOSE_OPTIONS, chooseKerning } from '../src/compile/kerning.ts';
import { gently } from './gently.ts';

gently();
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const key = args.find((a) => !a.startsWith('--')) ?? DEFAULT_FACE;
const whole = FACES[key];
if (!whole) throw new Error(`No face "${key}"; faces: ${Object.keys(FACES).join(', ')}`);
// Over the axes some font of the face has: what every one of them holds still moves nothing.
const face = { ...whole, axes: whole.axes.filter((a) => Object.values(whole.targets).some((t) => !t.axes || t.axes.includes(a.tag))) };
const t0 = performance.now();
// Renocrypt's letters were spaced one by one, so kerning opens none of its pairs that do not run into each other. Its italic n ends in a
// hook, which holds two stems wide apart, and half of that would keep the o out from under the T.
const o = { ...CHOOSE_OPTIONS, trust: key.startsWith('renocrypt'), ...(key === 'renocrypt-italic' && { clear: 0.35 }) };
const c = chooseKerning(face, face.design, o);
const { table } = c;

const where = (l: Record<string, number>) => Object.entries(l).map(([t, v]) => `${t} ${v}`).join(', ');
console.log(`${face.family}: ${c.glyphs.length} glyphs measured${c.tabular ? ', tabular figures left out' : ''}; kerning varies on ${Object.keys(table.axes).join(', ')}`);
for (const p of c.places) console.log(`  ${where(p.loc)}: depth ${p.depth.cap.toFixed(0)} (caps), ${p.depth.x.toFixed(0)} (lowercase); clear ${p.clear.toFixed(0)}, touch ${p.touch.toFixed(0)}`);
console.log('held: what the measure at each end would move a kerned pair by, at most, and how many pairs past the threshold');
for (const [t, h] of Object.entries(c.held)) console.log(`  ${t}: ${h.by.toFixed(0)} (${h.pair}), ${h.past} pairs`);
const show = (side: Record<string, string[]>) => Object.entries(side).map(([k, v]) => `  ${k}: ${v.join(' ')}`).join('\n');
console.log(`left classes (${Object.keys(table.left).length}):\n${show(table.left)}`);
console.log(`right classes (${Object.keys(table.right).length}):\n${show(table.right)}`);
const n = Object.values(table.pairs).reduce((s, r) => s + Object.keys(r).length, 0);
console.log(`${n} class pairs; a glyph pair strays from its class pair by ${c.spread.by.toFixed(0)} at most (${c.spread.pair})`);
console.log(`nearest kerned pair, at ${c.checked} places: ${c.nearest.pair} at ${c.nearest.by.toFixed(2)}× the distance it must keep, at ${where(c.nearest.loc)}`);

// The classic pairs at the weight's levels, the other axes at their defaults.
const NAMES: Record<string, string> = { '.': 'period', ',': 'comma', "'": 'quotesingle', '"': 'quotedbl', '-': 'hyphen', '(': 'parenleft', ')': 'parenright', '’': 'quoteright', '”': 'quotedblright', '?': 'question', '!': 'exclam', ']': 'bracketright' };
const CLASSIC = ['AV', 'AT', 'AY', 'LT', 'LV', "L'", 'FA', 'PA', 'Ta', 'To', 'Ty', 'T.', 'Va', 'V.', 'Wa', 'Yo', 'Y.', 'P.', 'F.', 'Fa', 'r,', 'y.', 'v.', '"A', 'ky', 'f”', 'f)', 'f?', '(j', 'OO', 'oo', 'HO', 'no'];
const levels = Object.values(table.axes);
const index = (w: number) => {
  // The grid point at this weight, every other axis at its first level.
  const tags = Object.keys(table.axes);
  return tags.reduce((i, t, k) => i * levels[k].length + (t === 'wght' ? levels[k].indexOf(w) : levels[k].indexOf(face.axes.find((a) => a.tag === t)!.default)), 0);
};
const weights = table.axes.wght ?? [];
console.log(`classic pairs at ${weights.map((w) => `wght ${w}`).join(' / ')}:`);
for (const pair of CLASSIC) {
  const [l, r] = [...pair].map((ch) => NAMES[ch] ?? ch);
  const L = c.classOf.left.get(l);
  const R = c.classOf.right.get(r);
  const v = L && R ? table.pairs[L]?.[R] : undefined;
  console.log(`  ${pair.padEnd(3)} ${weights.map((w) => String(v ? v[index(w)] : 0).padStart(5)).join('')}   (${L ?? '-'} ${R ?? '-'})`);
}

// The table, in a reading order: classes as measured, values on the grid.
const id = (s: string) => (/^[a-z_]\w*$/i.test(s) ? s : JSON.stringify(s));
const classes = (side: Record<string, string[]>) => Object.entries(side).map(([k, v]) => `    ${id(k)}: [${v.map((g) => `'${g}'`).join(', ')}],\n`).join('');
const rows = Object.entries(table.pairs)
  .map(([l, row]) => `    ${id(l)}: {\n${Object.entries(row).map(([r, v]) => `      ${id(r)}: [${v.join(', ')}],\n`).join('')}    },\n`)
  .join('');
const out = `faces/${key}/kerning.ts`;
const axes = Object.entries(table.axes).map(([t, v]) => `${t}: [${v.join(', ')}]`).join(', ');
if (!dry) {
  writeFileSync(
    out,
    `// ${face.family}'s kerning, measured from its outlines by side profiles: classes of glyphs by
// side, and each kerned pair of classes at every point of the grid of ${Object.keys(table.axes).join(' and ')}, ${Object.keys(table.axes)[0]} slowest.
// Written by \`npm run kern\` (check/kern.ts); every other axis holds it.

import type { KerningTable } from '../../src/kit/kerning.ts';

export const KERNING: KerningTable = {
  axes: { ${axes} },
  left: {
${classes(table.left)}  },
  right: {
${classes(table.right)}  },
  pairs: {
${rows}  },
};
`,
  );
}
console.log(`${out}${dry ? ' (dry-run)' : ''}: ${Object.keys(table.left).length} left and ${Object.keys(table.right).length} right classes, ${n} pairs (${((performance.now() - t0) / 1000).toFixed(1)} s); depth ${o.depth} of a stem gap, threshold ${o.threshold}, tolerance ${o.tolerance} units, marks ${o.marks}`);
