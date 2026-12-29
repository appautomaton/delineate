// Measures the font a face compiles to against its code at every probe, for each of its
// targets, as the braces selector judges it (src/compile/judge.ts): the code's cubics
// interpolated through each glyph's model, and the quadratics the font stores, varied as gvar
// varies them. Fails where either strays past max(TOLERANCE units, RELATIVE × its stroke's
// width), where an advance strays past TOLERANCE, where either outline, or the code's own, has
// a fault, or where a glyph's braces lack a projection of their own.
//   node check/fidelity.ts [face] [target]    default: the first face, every target

import { setPriority } from 'node:os';
import { DEFAULT_FACE, FACES } from '../faces/index.ts';
import { RELATIVE, TOLERANCE } from '../src/compile/fidelity.ts';
import { fidelity } from '../src/compile/judge.ts';
import { CONVERSION } from '../src/compile/quadratic.ts';

setPriority(15); // Minutes of work for a face of many axes: whatever else the machine is doing goes first.
const face = FACES[process.argv[2] ?? DEFAULT_FACE];
if (!face) throw new Error(`No face "${process.argv[2]}"; faces: ${Object.keys(FACES).join(', ')}`);
const keys = process.argv[3] ? [process.argv[3]] : Object.keys(face.targets);
for (const k of keys) if (!face.targets[k]) throw new Error(`${face.family} has no target "${k}"; targets: ${Object.keys(face.targets).join(', ')}`);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const policy = `max(${TOLERANCE} units, ${pct(RELATIVE)} of the stroke)`;

for (const key of keys) {
  const target = face.targets[key];
  const f = fidelity(face, face.design, target);
  console.log(
    `${target.family}: ${f.masters} masters and ${f.braces} braces, ${f.probes} probes; worst ${f.deviation.toFixed(1)} units, ${pct(f.relative)} of a stroke; ` +
      `${f.strays.length} glyph-probes past ${policy} (${f.ms.toFixed(0)} ms)`,
  );
  for (const g of f.glyphs.filter((g) => g.deviation > TOLERANCE)) {
    const n = f.strays.filter((s) => s.glyph === g.glyph).length;
    console.log(
      `  ${g.glyph} ${g.deviation.toFixed(1)} units at ${g.where}; ${pct(g.relative)} at ${g.whereRelative}; ` +
        (g.advance > TOLERANCE ? `its advance ${g.advance.toFixed(1)} units at ${g.whereAdvance}; ` : '') +
        (n ? `past the policy at ${n} probes` : 'within the policy'),
    );
  }

  // The same fault recurs across many probes: one line per glyph and fault, with its first probe.
  const kinds = new Map<string, { n: number; where: string }>();
  for (const { glyph, where, faults } of f.faults) {
    for (const fault of faults) {
      const k = `${glyph}: ${fault}`;
      const seen = kinds.get(k);
      if (seen) seen.n++;
      else kinds.set(k, { n: 1, where });
    }
  }
  console.log(`  faults: ${f.faults.length} glyph-probes`);
  for (const [k, { n, where }] of kinds) console.log(`    ${k} at ${n} probes, e.g. ${where}`);

  for (const { glyph, where } of f.unclosed) console.log(`  ${glyph}: its braces project to ${where}, which is no master`);

  // The outline the font stores: its quadratic masters, varied as gvar varies them.
  const q = f.stored;
  console.log(
    `  stored (quadratics): worst ${q.deviation.toFixed(1)} units, ${pct(q.relative)} of a stroke; ${q.strays} glyph-probes past the policy, ` +
      `${q.beyond} past it and cu2qu's ${CONVERSION} unit; faults: ${q.faults.length} glyph-probes`,
  );
  for (const g of q.glyphs.filter((g) => g.strays)) console.log(`    ${g.glyph} ${g.deviation.toFixed(1)} units at ${g.where}; past the policy at ${g.strays} probes`);
  const stored = new Map<string, { n: number; where: string }>();
  for (const { glyph, where, faults } of q.faults) {
    for (const fault of faults) {
      const k = `${glyph}: ${fault}`;
      const seen = stored.get(k);
      if (seen) seen.n++;
      else stored.set(k, { n: 1, where });
    }
  }
  for (const [k, { n, where }] of stored) console.log(`    ${k} at ${n} probes, e.g. ${where}`);

  if (f.strays.length || f.faults.length || f.unclosed.length || q.strays || q.faults.length) {
    console.log(
      `FAIL: ${target.family}'s interpolated cubics or stored quadratics stray from its code past ${policy}, or an outline is at fault, ` +
        `or a glyph's braces are not closed. Faults "as drawn" are in the code; the rest live between masters.`,
    );
    process.exitCode = 1;
  }
}
