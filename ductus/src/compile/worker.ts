/**
 * The compiler, off the main thread.
 *
 *   in   { id, kind?: 'preview', face, design, color? }           live preview compile (default target)
 *        { id, kind: 'export', face, design, target?, color? }    explicit target compile for .ttf export
 *   out  { id, kind: 'preview', target, family, bytes, ms, masters, braces, glyphs, points, features, targets }
 *        { id, kind: 'export', target, family, bytes, ms, masters, braces, glyphs, points }
 *        { id, folds: [glyph, where][] }                          then the fold check, which comes after
 *        { id, error, kind? }                                     when the face cannot be built
 *
 * Only the latest preview request is built: while a control moves, preview requests replace
 * one another, and the fold check waits for the controls to rest. Export requests run
 * independently and reuse the latest preview's compiled outlines when targeting the same
 * face, target and design.
 */

import { FACES } from '../../faces/index.ts';
import { compile, createCompileCache, type CompileCache, type Compiled } from './compile.ts';
import { foldReport } from './folds.ts';

export interface TargetInfo {
  key: string;
  family: string;
  axes: string[];
  color: boolean;
}

export interface FeatureInfo {
  tag: string;
  name: string;
}

export type WorkerJob =
  | { id: number; kind?: 'preview'; face: string; design: Record<string, number>; color?: boolean }
  | { id: number; kind: 'export'; face: string; design: Record<string, number>; target?: string; color?: boolean };

export type WorkerReply =
  | {
      id: number;
      kind: 'preview';
      target: string;
      family: string;
      bytes: ArrayBuffer;
      ms: number;
      masters: number;
      braces: number;
      glyphs: number;
      points: number;
      features: FeatureInfo[];
      targets: TargetInfo[];
    }
  | {
      id: number;
      kind: 'export';
      target: string;
      family: string;
      bytes: ArrayBuffer;
      ms: number;
      masters: number;
      braces: number;
      glyphs: number;
      points: number;
    }
  | { id: number; folds: [string, string][] }
  | { id: number; error: string; kind?: 'preview' | 'export' };

const post = (message: WorkerReply, transfer: Transferable[] = []) =>
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(message, transfer);

/** How long the controls must rest before the fold check runs, ms. */
const REST = 300;

let pending: (WorkerJob & { kind?: 'preview' }) | null = null;
let latest = 0;
let scheduled = false;

const caches = new Map<string, CompileCache>();
const cacheFor = (key: string): CompileCache => {
  let c = caches.get(key);
  if (!c) caches.set(key, (c = createCompileCache()));
  return c;
};

let lastPreview: { face: string; target: string; designKey: string; compiled: Compiled } | null = null;

const schedule = (task: () => void) => setTimeout(task, 0);

function targetList(faceKey: string): TargetInfo[] {
  const face = FACES[faceKey];
  if (!face) return [];
  const allAxes = face.axes.map((a) => a.tag);
  return Object.entries(face.targets).map(([key, t]) => ({
    key,
    family: t.family,
    axes: t.axes ?? allAxes,
    color: Boolean(t.color),
  }));
}

self.onmessage = (e: MessageEvent<WorkerJob>) => {
  const job = e.data;
  if (job.kind === 'export') {
    runExport(job);
    return;
  }
  pending = job;
  if (!scheduled) {
    scheduled = true;
    schedule(runPreview);
  }
};

function runExport(job: Extract<WorkerJob, { kind: 'export' }>): void {
  const face = FACES[job.face];
  if (!face) {
    post({ id: job.id, kind: 'export', error: `Unknown face "${job.face}"` });
    return;
  }
  const entries = Object.entries(face.targets);
  const targetKey = job.target ?? entries[0][0];
  const baseTarget = face.targets[targetKey];
  if (!baseTarget) {
    post({ id: job.id, kind: 'export', error: `${face.family} has no target "${targetKey}"` });
    return;
  }
  const wantColor = job.color ?? Boolean(baseTarget.color);
  const designKey = JSON.stringify(job.design);
  const cache = cacheFor(`${job.face}:${targetKey}`);

  try {
    let bytes: Uint8Array;
    let ms: number;
    let masters: number;
    let braces: number;
    let glyphs: number;
    let points: number;

    if (
      lastPreview &&
      lastPreview.face === job.face &&
      lastPreview.target === targetKey &&
      lastPreview.designKey === designKey &&
      Boolean(lastPreview.compiled.source.palettes?.length) === wantColor
    ) {
      const prev = lastPreview.compiled;
      bytes = prev.bytes.slice();
      ms = 0;
      masters = prev.masters;
      braces = prev.braces;
      glyphs = prev.glyphs;
      points = prev.points;
    } else {
      const c = compile(face, job.design, { ...baseTarget, color: wantColor }, cache);
      bytes = c.bytes;
      ms = c.ms;
      masters = c.masters;
      braces = c.braces;
      glyphs = c.glyphs;
      points = c.points;
    }

    const buf = bytes.buffer as ArrayBuffer;
    post(
      {
        id: job.id,
        kind: 'export',
        target: targetKey,
        family: baseTarget.family,
        bytes: buf,
        ms,
        masters,
        braces,
        glyphs,
        points,
      },
      [buf],
    );
  } catch (err) {
    post({ id: job.id, kind: 'export', error: err instanceof Error ? err.message : String(err) });
  }
}

function runPreview(): void {
  scheduled = false;
  const job = pending;
  pending = null;
  if (!job) return;
  latest = job.id;
  const face = FACES[job.face];
  if (!face) {
    post({ id: job.id, kind: 'preview', error: `Unknown face "${job.face}"` });
    return;
  }
  const [targetKey, baseTarget] = Object.entries(face.targets)[0];
  const cache = cacheFor(`${job.face}:${targetKey}`);
  const designKey = JSON.stringify(job.design);

  try {
    const c = compile(face, job.design, { ...baseTarget, color: Boolean(job.color) }, cache);
    const outBytes = c.bytes.slice();
    lastPreview = { face: job.face, target: targetKey, designKey, compiled: c };
    const buf = outBytes.buffer as ArrayBuffer;
    post(
      {
        id: job.id,
        kind: 'preview',
        target: targetKey,
        family: baseTarget.family,
        bytes: buf,
        ms: c.ms,
        masters: c.masters,
        braces: c.braces,
        glyphs: c.glyphs,
        points: c.points,
        features: c.features,
        targets: targetList(job.face),
      },
      [buf],
    );
  } catch (err) {
    post({ id: job.id, kind: 'preview', error: err instanceof Error ? err.message : String(err) });
    return;
  }
  // The fold check takes as long as a compile: it waits until the controls rest, and is
  // skipped when a newer font has been asked for or built.
  setTimeout(() => {
    if (pending || latest !== job.id) return;
    post({ id: job.id, folds: foldReport(face, job.design).map((f) => [f.glyph, f.where]) });
  }, REST);
}
