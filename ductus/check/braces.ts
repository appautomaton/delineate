// Chooses a face's braces, masters of single glyphs, for all its targets, and writes them to
// faces/<face>/braces.ts, which the face reads. Run it after a change to a face's drawing or
// masters; `npm run check` verifies what it wrote, judging as the selector judged.
//   node check/braces.ts [face] [cap]    default: the first face, 48 braces a glyph

import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { DEFAULT_FACE, FACES } from '../faces/index.ts';
import { chooseBraces, type Chosen } from '../src/compile/braces.ts';
import { braces as projected, masters, space } from '../src/compile/compile.ts';
import { bench, type Bench } from '../src/compile/fidelity.ts';
import type { Face, GlyphDef, Location } from '../src/face.ts';
import { gently } from './gently.ts';

type WorkerRequest = { id: number; targetKey: string; glyph: string; from: Location[] };
type WorkerResponse = { id: number; glyph: string; chosen: Chosen };

if (!isMainThread) {
  const { faceKey, cap } = workerData as { faceKey: string; cap: number };
  const face = FACES[faceKey] as Face<unknown, unknown>;
  const byName = new Map(face.glyphs.map((g) => [g.name, g]));
  const benches = new Map<string, Bench<unknown, unknown>>();
  const benchFor = (targetKey: string) => {
    let b = benches.get(targetKey);
    if (!b) {
      b = bench(face, face.design, face.targets[targetKey]);
      benches.set(targetKey, b);
    }
    return b;
  };
  parentPort!.on('message', (req: WorkerRequest) => {
    const target = face.targets[req.targetKey];
    const b = benchFor(req.targetKey);
    const def = byName.get(req.glyph) as GlyphDef<unknown>;
    const res = chooseBraces({ ...face, braces: {} }, face.design, target, {
      cap,
      from: { [req.glyph]: req.from },
      only: new Set([def.name]),
      bench: b,
    });
    parentPort!.postMessage({ id: req.id, glyph: req.glyph, chosen: res[req.glyph] } satisfies WorkerResponse);
  });
}

async function chooseAllParallel(faceKey: string, face: Face<unknown, unknown>, cap: number) {
  const targets = Object.entries(face.targets);
  const spaces = new Map(targets.map(([k, t]) => [k, (sp => ({ sp, ms: masters(sp, face.masters) }))(space(face, t))]));
  const all: Record<string, Location[]> = {};
  const held = (k: string, glyph: string) => projected(spaces.get(k)!.sp, spaces.get(k)!.ms, all[glyph]).length;
  const chosen = new Map<string, Record<string, Chosen>>(targets.map(([k]) => [k, {}]));
  const pending = new Map<string, Set<string> | undefined>(targets.map(([k]) => [k, undefined]));
  const allNames = face.glyphs.map((g) => g.name);

  // Six at most: more would heat the machine for minutes and win little.
  const nWorkers = Math.min(Math.max(1, Math.floor(availableParallelism() / 2)), 6, allNames.length);
  const workers = Array.from({ length: nWorkers }, () => new Worker(new URL(import.meta.url), { workerData: { faceKey, cap } }));

  const runBatch = (targetKey: string, glyphs: string[]): Promise<Record<string, Chosen>> =>
    new Promise((resolve, reject) => {
      const out: Record<string, Chosen> = {};
      if (!glyphs.length) {
        resolve(out);
        return;
      }
      let next = 0;
      let done = 0;
      let reqId = 0;
      const cleanup = () => {
        for (const w of workers) {
          w.removeAllListeners('message');
          w.removeAllListeners('error');
        }
      };
      const dispatch = (w: Worker) => {
        if (next >= glyphs.length) return;
        const glyph = glyphs[next++];
        w.postMessage({ id: ++reqId, targetKey, glyph, from: all[glyph] ?? [] } satisfies WorkerRequest);
      };
      for (const w of workers) {
        w.on('message', (msg: WorkerResponse) => {
          out[msg.glyph] = msg.chosen;
          done++;
          if (done === glyphs.length) {
            cleanup();
            resolve(out);
          } else {
            dispatch(w);
          }
        });
        w.on('error', (err) => {
          cleanup();
          reject(err);
        });
        dispatch(w);
      }
    });

  try {
    while ([...pending.values()].some((s) => !s || s.size)) {
      for (const [k] of targets) {
        const only = pending.get(k);
        if (only && !only.size) continue;
        pending.set(k, new Set());
        const batch = only ? [...only] : allNames;
        const results = await runBatch(k, batch);
        for (const [glyph, c] of Object.entries(results)) {
          const was = chosen.get(k)![glyph];
          chosen.get(k)![glyph] = { braces: [...(was?.braces ?? []), ...c.braces], before: was?.before ?? c.before, after: c.after };
          if (!c.braces.length) continue;
          const before = targets.map(([o]) => held(o, glyph));
          (all[glyph] ??= []).push(...c.braces);
          targets.forEach(([o], i) => o !== k && held(o, glyph) > before[i] && pending.get(o)?.add(glyph));
        }
      }
    }
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }

  return { braces: all, chosen };
}

if (isMainThread) {
  gently();
  const key = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : DEFAULT_FACE;
  const face = FACES[key];
  if (!face) throw new Error(`No face "${key}"; faces: ${Object.keys(FACES).join(', ')}`);
  const capArg = process.argv.find((a, i) => i >= 2 && a !== key && !a.startsWith('-'));
  const cap = Number(capArg ?? (face.axes.length >= 4 ? 240 : 48));
  const dryRun = process.argv.includes('--dry');
  const t0 = performance.now();

  // Per target, every glyph that gained braces there or still fails, as the check will judge it.
  const { braces, chosen } = await chooseAllParallel(key, face, cap);
  let failing = 0;
  for (const [k, target] of Object.entries(face.targets)) {
    const sp = space(face, target);
    const ms = masters(sp, face.masters);
    const held = Object.values(braces).reduce((n, b) => n + projected(sp, ms, b).length, 0);
    console.log(`${target.family}: ${held} braces`);
    const state = (s: { excess: number; faults: number }) => `${s.excess.toFixed(2)}× the policy, ${s.faults} faults`;
    for (const [glyph, c] of Object.entries(chosen.get(k)!)) {
      if (!c.braces.length && c.after.passes) continue;
      if (!c.after.passes) failing++;
      console.log(
        `  ${glyph} +${c.braces.length}: ${state(c.before)} → ${state(c.after)}` + (c.after.passes ? '' : `, FAILS${c.after.where ? ` at ${c.after.where}` : ''}`),
      );
    }
  }

  // Each glyph's locations in a reading order: fewest axes first, then by the face's axes.
  const tags = face.axes.map((a) => a.tag);
  const order = (l: Location) => [Object.keys(l).length, ...tags.map((t) => l[t] ?? face.axes.find((a) => a.tag === t)!.default)];
  const compare = (a: Location, b: Location) => {
    const [x, y] = [order(a), order(b)];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const loc = (l: Location) => `{ ${tags.filter((t) => t in l).map((t) => `${t}: ${l[t]}`).join(', ')} }`;
  const body = Object.keys(braces)
    .sort()
    .map((glyph) => `  ${/^[a-z_]\w*$/i.test(glyph) ? glyph : JSON.stringify(glyph)}: [\n${braces[glyph].toSorted(compare).map((l) => `    ${loc(l)},\n`).join('')}  ],\n`)
    .join('');
  const out = `faces/${key}/braces.ts`;
  if (!dryRun) {
    writeFileSync(
      out,
      `// ${face.family}'s braces: masters of single glyphs, where the shared masters cannot interpolate
// a letter, in user units. Written by \`npm run braces\` (check/braces.ts); \`npm run check\`
// verifies them.

import type { Location } from '../../src/face.ts';

export const BRACES: Record<string, Location[]> = {
${body}};
`,
    );
  }
  const n = Object.values(braces).reduce((s, b) => s + b.length, 0);
  console.log(
    `${dryRun ? `${out} (dry-run)` : out}: ${n} braces for ${Object.keys(braces).length} glyphs (${((performance.now() - t0) / 1000).toFixed(1)} s)` +
      (failing ? `; ${failing} glyph-targets still fail` : ''),
  );
}
