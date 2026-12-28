// Compiles a face for one of its targets at its default design, and writes the font and the
// sidecar validate.py reads; fails first if any glyph leaves a stroke or an end untagged.
// check/fidelity.ts measures the font against the code.
//   node check/build.ts [out.ttf] [face] [target]
//   default: $TMPDIR/ductus/ductus-proof.ttf, the first face, its first target

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { DEFAULT_FACE, FACES } from '../faces/index.ts';
import { compile, defaultTarget } from '../src/compile/compile.ts';
import { tagFaults } from '../src/compile/tags.ts';
import { sidecarBraces, sidecarGlyphs, sidecarModels } from './sidecar.ts';

const out = process.argv[2] ?? join(process.env.TMPDIR ?? tmpdir(), 'ductus', 'ductus-proof.ttf');
const face = FACES[process.argv[3] ?? DEFAULT_FACE];
if (!face) throw new Error(`No face "${process.argv[3]}"; faces: ${Object.keys(FACES).join(', ')}`);
const target = process.argv[4] ? face.targets[process.argv[4]] : defaultTarget(face);
if (!target) throw new Error(`${face.family} has no target "${process.argv[4]}"; targets: ${Object.keys(face.targets).join(', ')}`);
// Every stroke tagged, every open end saying what it meets, at the default and every master.
const untagged = face.glyphs.flatMap((def) => {
  const at = [{}, ...face.masters].map((loc) => def.draw(face.resolve(loc, face.design)).strokes);
  return [...new Set(at.flatMap(tagFaults))].map((f) => `${def.name}: ${f}`);
});
if (untagged.length) throw new Error(`Glyphs not fully tagged:\n  ${untagged.join('\n  ')}`);
mkdirSync(dirname(out), { recursive: true });
const c = compile(face, face.design, target);
writeFileSync(out, c.bytes);
writeFileSync(
  out.replace(/\.ttf$/, '.json'),
  JSON.stringify({
    masters: c.source.masters.map((m) => m.location),
    glyphs: sidecarGlyphs(c.source.glyphs),
    braces: sidecarBraces(c.source),
    kerning: c.source.kerning,
    features: c.source.features,
    models: sidecarModels(c.source),
  }),
);
const axes = c.source.axes.map((a) => a.tag).join(' ');
console.log(`${out}: ${target.family} (${axes}), ${c.glyphs} glyphs, ${c.masters} masters, ${c.braces} braces, ${c.points} points, ${(c.bytes.length / 1024).toFixed(1)} kB, ${c.ms.toFixed(1)} ms`);
