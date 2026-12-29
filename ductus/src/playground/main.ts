/**
 * The page where a set of faces is looked at, judged and taken away.
 *
 * One state, kept in the URL hash, moves everything: the solid at the top, every word below it,
 * the drawings and the measurements. Each face has a compiler of its own in a worker, so the two
 * build side by side and the page never waits for them; the solid is made from the drawings and
 * needs no font at all. Nothing runs while nothing changes.
 */

import { build, type AxisSpec, type Face, type GlyphDef } from '../face.ts';
import type { WorkerJob, WorkerReply } from '../compile/worker.ts';
import { FACES, SETS } from '../../faces/index.ts';
import { createDrawing, type Drawing } from './drawing.ts';
import { ribEdges } from './calipers.ts';
import { createSolid, type Inks, type Rgb, type Slice, type Stand } from './solid.ts';

type Numbers = Record<string, number>;
type Glyph = GlyphDef<any>;

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(sel: string, from: ParentNode = document) => from.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string, from: ParentNode = document) => [...from.querySelectorAll<T>(sel)];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const night = matchMedia('(prefers-color-scheme: dark)');

// ---------------------------------------------------------------- the set on show

interface Voice {
  key: string;
  face: Face<any, any>;
  /** The text a glyph is typed as, and the features that turn it into the glyph. */
  typed: Map<string, { text: string; features: string[] }>;
  worker: Worker;
  sent: number;
  shown: number;
  font: FontFace | null;
  drawing: Drawing;
}

const wanted = new URLSearchParams(location.search).get('face') ?? '';
const SET = SETS.find((s) => s.includes(wanted)) ?? (FACES[wanted] ? [wanted] : SETS[0]);
const TOKENS = { ink: '#0c0c0d', paper: '#ffffff', red: '#e8391d', deep: '#b8230c' };

function typing(face: Face<any, any>): Voice['typed'] {
  const typed: Voice['typed'] = new Map();
  for (const g of face.glyphs) if (g.unicode !== undefined) typed.set(g.name, { text: String.fromCodePoint(g.unicode), features: [] });
  // An alternate may stand on another alternate, so go round until nothing new is reached.
  for (let grew = true; grew; ) {
    grew = false;
    for (const f of face.features ?? []) {
      const reach = (name: string, from: ({ text: string; features: string[] } | undefined)[]) => {
        if (typed.has(name) || from.some((t) => !t)) return;
        typed.set(name, { text: from.map((t) => t!.text).join(''), features: [...new Set([...from.flatMap((t) => t!.features), f.tag])] });
        grew = true;
      };
      for (const [src, dst] of Object.entries(f.single ?? {})) reach(dst, [typed.get(src)]);
      for (const [parts, dst] of f.ligatures ?? []) reach(dst, parts.map((p) => typed.get(p)));
    }
  }
  return typed;
}

const drawings = $('[data-drawings]');
const VOICES: Voice[] = SET.map((key, i) => {
  const face = FACES[key];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', `${face.family}, as drawn`);
  drawings.append(svg);
  const drawing = createDrawing(svg, (tag) => face.axes.find((a) => a.tag === tag), (tag, v) => (tag === 'wght' ? (state.wght = v) : (state.own[i][tag] = v), changed(tag === 'wght' ? 'weight' : 'shape')));
  return { key, face, typed: typing(face), worker: new Worker(new URL('../compile/worker.js', import.meta.url), { type: 'module' }), sent: 0, shown: 0, font: null, drawing };
});
const LEAD = VOICES[0];
const LAST = VOICES.length - 1;
/** The page's own words are set in the last voice that stands upright. */
const PLAIN = VOICES.findLastIndex((v) => !v.face.slant);
/** Which voice stands in a place made for two: a face on its own takes both. */
const voiceAt = (i: number) => VOICES[Math.min(i, LAST)];

const axisOf = (v: Voice, tag: string) => v.face.axes.find((a) => a.tag === tag);
const WGHT = axisOf(LEAD, 'wght')!;
const OPSZ = { min: axisOf(LEAD, 'opsz')!.min, max: Math.max(...VOICES.map((v) => axisOf(v, 'opsz')!.max)) };
const GRAD = axisOf(LEAD, 'GRAD')!;
/** The axes each face keeps for itself: their normal differs from face to face. */
const ownAxes = (v: Voice): AxisSpec[] => v.face.axes.filter((a) => !['wght', 'opsz', 'GRAD'].includes(a.tag));
/** The axes that carry the whole set from one design to another: one slide moves every voice. */
const MORPHS = LEAD.face.axes.filter((a) => a.morph && VOICES.every((v) => axisOf(v, a.tag)?.morph));

document.title = SET.map((k) => FACES[k].family).join(' & ');

// ---------------------------------------------------------------- state

interface State {
  glyph: string;
  wght: number;
  /** Null: the size of the type decides. */
  opsz: number | null;
  /** Null: the ground decides. */
  GRAD: number | null;
  own: Numbers[];
  design: Numbers[];
  features: Set<string>;
  kern: boolean;
  strokes: boolean;
  read: number;
  scheme: 'light' | 'dark' | null;
}

const GRADE_ON_INK = -40;
const READING = [14, 16, 19, 24, 30];
const fresh = (): State => ({
  glyph: 'ampersand',
  wght: WGHT.default,
  opsz: null,
  GRAD: null,
  own: VOICES.map((v) => Object.fromEntries(ownAxes(v).map((a) => [a.tag, a.default]))),
  design: VOICES.map((v) => ({ ...v.face.design })),
  features: new Set(['liga']),
  kern: true,
  strokes: false,
  read: 24,
  scheme: null,
});

/** Features that set one glyph as itself, whatever forms the rest of the page is in. */
const itself = (features: string[]) => (features.length ? features.map((f) => `'${f}' 1`).join(', ') : "'liga' 0");

const known = (name: string) => name !== '.notdef' && VOICES.some((v) => v.typed.has(name));

function read(): State {
  const s = fresh();
  const q = new URLSearchParams(location.hash.slice(1));
  const num = (key: string, spec: { min: number; max: number }) => {
    const n = Number(q.get(key));
    return q.has(key) && Number.isFinite(n) ? Math.min(spec.max, Math.max(spec.min, n)) : null;
  };
  if (known(q.get('g') ?? '')) s.glyph = q.get('g')!;
  s.wght = num('wght', WGHT) ?? s.wght;
  s.opsz = num('opsz', OPSZ);
  s.GRAD = num('GRAD', GRAD);
  VOICES.forEach((v, i) => {
    for (const a of ownAxes(v)) s.own[i][a.tag] = num(`${a.tag}-${i}`, a) ?? s.own[i][a.tag];
    for (const d of v.face.designSpecs) s.design[i][d.key] = num(`${d.key}-${i}`, d) ?? s.design[i][d.key];
  });
  if (q.has('feat')) s.features = new Set(q.get('feat')!.split(',').filter(Boolean));
  s.kern = q.get('kern') !== '0';
  s.strokes = q.get('strokes') === '1';
  s.read = num('read', { min: READING[0], max: READING.at(-1)! }) ?? s.read;
  s.scheme = (['light', 'dark'] as const).find((x) => x === q.get('scheme')) ?? null;
  return s;
}

let state = read();
const dark = () => (state.scheme ?? (night.matches ? 'dark' : 'light')) === 'dark';

let writing = 0;
function write(): void {
  clearTimeout(writing);
  writing = window.setTimeout(() => {
    const d = fresh();
    const q = new URLSearchParams();
    const put = (key: string, v: unknown, normal: unknown) => { if (v !== normal) q.set(key, String(v)); };
    put('g', state.glyph, d.glyph);
    put('wght', state.wght, d.wght);
    put('opsz', state.opsz, null);
    put('GRAD', state.GRAD, null);
    VOICES.forEach((_, i) => {
      for (const [k, v] of Object.entries(state.own[i])) put(`${k}-${i}`, v, d.own[i][k]);
      for (const [k, v] of Object.entries(state.design[i])) put(`${k}-${i}`, v, d.design[i][k]);
    });
    put('feat', [...state.features].sort().join(','), 'liga');
    put('kern', state.kern ? 1 : 0, 1);
    put('strokes', state.strokes ? 1 : 0, 0);
    put('read', state.read, d.read);
    put('scheme', state.scheme, null);
    const hash = q.toString();
    history.replaceState(null, '', location.pathname + location.search + (hash ? `#${hash}` : ''));
  }, 200);
}

/** Where a voice stands on its axes, at its largest size unless the size is set by hand. */
function place(i: number, patch: Numbers = {}): Numbers {
  const v = VOICES[i];
  const opsz = axisOf(v, 'opsz')!;
  return { wght: state.wght, opsz: Math.min(opsz.max, state.opsz ?? opsz.max), GRAD: state.GRAD ?? 0, ...state.own[i], ...patch };
}
const glyphOf = (v: Voice, name = state.glyph): Glyph => v.face.glyphs.find((g) => g.name === name) ?? v.face.glyphs.find((g) => g.name === 'ampersand') ?? v.face.glyphs[1];

// ---------------------------------------------------------------- the solid

const hero = $('[data-hero]');
const shape = $('[data-shape]');
const drawer = $<HTMLDialogElement>('[data-drawer]');
const canvas = $<HTMLCanvasElement>('[data-solid]');
const solid = createSolid(canvas);
/** How many weights the solid is lofted through: every 25, or every 50 where the axis is long. */
const ROWS = (WGHT.max - WGHT.min) / ((WGHT.max - WGHT.min) > 400 ? 50 : 25) + 1;

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
// Each letter is built of the other's colour: the black one of paper, the white one of ink.
const INKS: Inks = {
  ground: rgb(TOKENS.red),
  shade: rgb(TOKENS.deep),
  letters: [
    { face: rgb(TOKENS.ink), lit: rgb('#ffffff'), dim: rgb('#bdb3af'), line: rgb(TOKENS.ink) },
    { face: rgb(TOKENS.paper), lit: rgb('#58585c'), dim: rgb('#0c0c0d'), line: rgb('#ffffff') },
  ],
};

let slices: Slice[][] = [];

function carve(isNew: boolean): void {
  if (!solid) return;
  slices = VOICES.map((v, i) => {
    const def = glyphOf(v);
    return Array.from({ length: ROWS }, (_, r) =>
      build(v.face, def, v.face.resolve(place(i, { wght: WGHT.min + ((WGHT.max - WGHT.min) * r) / (ROWS - 1) }), state.design[i])));
  });
  solid.shape(slices, isNew);
  arrange(isNew);
}

/** Stands the letters on one baseline, as large as the canvas lets the bigger of them be. */
function arrange(now = false): void {
  if (!solid || !slices.length) return;
  // Whatever is open beside the letters, they make room for it.
  const beside = innerWidth > 820 ? Math.max(0, ...[shape, drawer].map((el) => el.offsetWidth)) : 0;
  const w = canvas.clientWidth - beside;
  const h = canvas.clientHeight;
  let top = -1e9, bottom = 1e9, half = 0;
  for (const letter of slices) {
    const { contours, advance } = letter[letter.length - 1];
    for (const c of contours) for (const p of [c.start, ...c.segments.map((s) => s.to)]) {
      top = Math.max(top, p.y);
      bottom = Math.min(bottom, p.y);
      half = Math.max(half, Math.abs(p.x - advance / 2));
    }
  }
  const n = slices.length;
  const stacked = n > 1 && w < h * 0.9;
  const [cols, rows] = stacked ? [1, n] : [n, 1];
  const cell = { w: w / cols, h: (h * 0.94) / rows };
  const em = Math.min((cell.h * 0.72) / ((top - bottom) / 1000), (cell.w * 0.43) / (half / 1000), cell.h * 1.7);
  const stands: Stand[] = slices.map((_, i) => ({
    x: cell.w * ((stacked ? 0 : i) + 0.5) - em * 0.02,
    y: h * 0.05 + cell.h * ((stacked ? i : 0) + 0.5) + (((top + bottom) / 2000) * em),
    em,
  }));
  solid.stand(stands, now);
}

const cutAt = () => (state.wght - WGHT.min) / (WGHT.max - WGHT.min);
let seen = true;
let stale: false | 'shape' | 'glyph' = false;

/** The solid is only made again when someone can see it. */
function recarve(why: 'shape' | 'glyph'): void {
  if (seen) carve(why === 'glyph');
  else stale = stale === 'glyph' ? stale : why;
}

if (solid) {
  solid.ink(INKS);
  solid.still(calm.matches);
  calm.addEventListener('change', () => solid.still(calm.matches));
  new ResizeObserver(() => { solid.resize(); arrange(true); }).observe(canvas);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    solid.watch(seen);
    if (seen && stale) { const why = stale; stale = false; recarve(why); }
  }).observe(canvas);
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !cutting) solid.light((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2);
  });
} else {
  canvas.hidden = true;
  $('[data-plain]').hidden = false;
}

let cutting: { x: number; from: number } | null = null;
hero.addEventListener('pointerdown', (e) => {
  if ((e.target as Element).closest('a, button, input')) return;
  cutting = { x: e.clientX, from: state.wght };
  hero.setPointerCapture(e.pointerId);
});
hero.addEventListener('pointermove', (e) => {
  if (!cutting) return;
  setWeight(cutting.from + ((e.clientX - cutting.x) / (innerWidth * 0.5)) * (WGHT.max - WGHT.min));
});
for (const end of ['pointerup', 'pointercancel'] as const) hero.addEventListener(end, () => { cutting = null; });

// ---------------------------------------------------------------- the fonts

/** Colours a stroke font is set in on each ground: strokes laid over one another, as inks print. */
const STROKES = {
  '--on-paper': ['#0c0c0dc8', '#e8391dc8', '#1660d8b8', '#127e62c0'],
  '--on-ink': ['#ffffffc8', '#ff5c3cc8', '#4db4ffc0', '#36daa9c0'],
  '--on-red': ['#0c0c0dd0', '#ffffffd0', '#7d1405d0', '#ffc2b3d0'],
};
const palettes = document.head.appendChild(document.createElement('style'));

const status = $('[data-status]');
const took = new Map<string, number>();

function compile(i: number): void {
  const v = VOICES[i];
  v.sent++;
  v.worker.postMessage({ id: v.sent, kind: 'preview', face: v.key, design: state.design[i], color: state.strokes } satisfies WorkerJob);
}

VOICES.forEach((v, i) => {
  v.worker.onmessage = async ({ data }: MessageEvent<WorkerReply>) => {
    if ('folds' in data) {
      if (data.id === v.sent && data.folds.length) status.textContent = `${v.face.family}: an outline folds in ${data.folds.slice(0, 4).map(([g]) => g).join(', ')}.`;
      return;
    }
    if ('error' in data) {
      if (data.kind === 'export') return offered(i, `That did not compile: ${data.error}`);
      status.textContent = `${v.face.family} did not compile: ${data.error}`;
      root.classList.add('ready');
      return;
    }
    if (data.kind === 'export') return save(i, data);
    if (data.id < v.shown) return;
    const family = `Ductus ${i}.${data.id}`;
    // Told its range, the browser sets every weight from the font; untold, it stops at 400 and fakes the rest.
    const font = new FontFace(family, data.bytes, { weight: `${WGHT.min} ${WGHT.max}` });
    try {
      await font.load();
    } catch (e) {
      status.textContent = `The browser refused ${v.face.family}: ${e instanceof Error ? e.message : e}`;
      root.classList.add('ready');
      return;
    }
    if (data.id < v.shown) return;
    v.shown = data.id;
    document.fonts.add(font);
    root.style.setProperty(`--f${i}`, `'${family}'`);
    if (i === LAST) root.style.setProperty('--f1', `'${family}'`);
    // The page's own words keep the first plain font of their voice, however far the drawing is pulled.
    if (i === PLAIN && !state.strokes && !root.style.getPropertyValue('--ui')) root.style.setProperty('--ui', `'${family}'`);
    if (v.font && root.style.getPropertyValue('--ui') !== `'${v.font.family}'`) document.fonts.delete(v.font);
    v.font = font;
    took.set(v.key, Math.round(data.ms));
    palettes.textContent = Object.entries(STROKES)
      .flatMap(([name, inks]) => VOICES.filter((w) => w.font).map((w) => `@font-palette-values ${name} { font-family: '${w.font!.family}'; override-colors: ${inks.map((c, k) => `${k} ${c}`).join(', ')}; }`))
      .join('\n');
    if (VOICES.every((w) => w.shown) && !root.classList.contains('ready')) {
      root.classList.add('ready');
      sizes();
    }
    if (VOICES.every((w) => w.shown === w.sent)) status.textContent = `Compiled in ${Math.max(...took.values())} ms.`;
  };
});

// ---------------------------------------------------------------- what moves when something changes

type Change = 'weight' | 'shape' | 'glyph' | 'design' | 'forms' | 'ground' | 'all';
let pending = new Set<Change>();
let due = 0;

function changed(what: Change): void {
  pending.add(what);
  due ||= requestAnimationFrame(() => {
    due = 0;
    const now = pending;
    pending = new Set();
    const any = (...of: Change[]) => now.has('all') || of.some((c) => now.has(c));
    if (any('weight', 'shape', 'forms', 'ground')) style();
    if (any('weight')) { solid?.cut(cutAt()); dock(); }
    if (any('glyph')) { recarve('glyph'); scale(); chosen(); }
    else if (any('shape', 'design')) recarve('shape');
    if (any('weight', 'shape', 'glyph', 'design')) { bench(); measureSoon(); }
    if (any('shape', 'ground')) shapes();
    if (any('forms')) forms();
    write();
  });
}

function style(): void {
  const s = root.style;
  root.dataset.scheme = dark() ? 'dark' : 'light';
  s.setProperty('--wght', String(state.wght));
  s.setProperty('--grade-on-paper', String(state.GRAD ?? 0));
  s.setProperty('--grade-on-ink', String(state.GRAD ?? Math.max(GRAD.min, GRADE_ON_INK)));
  [0, 1].forEach((i) => {
    const k = Math.min(i, LAST);
    const opsz = axisOf(voiceAt(i), 'opsz')!;
    const settings = Object.entries(state.own[k]).map(([tag, v]) => `'${tag}' ${v}`);
    if (state.opsz !== null) settings.push(`'opsz' ${Math.min(opsz.max, state.opsz)}`);
    s.setProperty(`--fvs${i}`, settings.join(', '));
  });
  s.setProperty('--features', [`'liga' ${state.features.has('liga') ? 1 : 0}`, ...[...state.features].filter((t) => t !== 'liga').map((t) => `'${t}' 1`)].join(', '));
  s.setProperty('--read', `${state.read}px`);
  root.classList.toggle('unkerned', !state.kern);
  $('[data-scheme-toggle]').textContent = dark() ? 'Paper' : 'Ink';
}

function setWeight(v: number): void {
  const next = Math.round(Math.min(WGHT.max, Math.max(WGHT.min, v)));
  if (next === state.wght) return;
  state.wght = next;
  changed('weight');
}

function choose(name: string): void {
  if (!known(name)) return;
  state.glyph = name;
  changed('glyph');
}

// ---------------------------------------------------------------- the dock

const weight = $<HTMLInputElement>('#wght');
Object.assign(weight, { min: String(WGHT.min), max: String(WGHT.max) });
weight.addEventListener('input', () => setWeight(Number(weight.value)));

const MARKS = 17;
const markAt = (k: number) => WGHT.min + ((WGHT.max - WGHT.min) * k) / (MARKS - 1);
$('[data-scale]').innerHTML = Array.from({ length: MARKS }, (_, k) => `<span style="font-weight:${markAt(k)}"></span>`).join('');
const marks = $$('[data-scale] span');

/** The ruler is the letter on show at every weight it has. */
function scale(): void {
  const t = LEAD.typed.get(state.glyph);
  for (const m of marks) {
    m.textContent = t?.text ?? '&';
    m.style.fontFeatureSettings = itself(t?.features ?? []);
  }
  const plain = $('[data-plain]');
  if (!plain.hidden) plain.innerHTML = VOICES.map((v, i) => `<span class="f${i}">${esc(v.typed.get(state.glyph)?.text ?? '&')}</span>`).join('');
  canvas.setAttribute('aria-label', `${t?.text ?? state.glyph} in ${VOICES.map((v) => v.face.family).join(' and ')}, cut from every weight at once`);
}

function dock(): void {
  weight.value = String(state.wght);
  $('[data-wght]').textContent = String(state.wght);
  const near = WGHT.stops.reduce((a, b) => (Math.abs(b.value - state.wght) < Math.abs(a.value - state.wght) ? b : a));
  $('[data-wght-name]').textContent = near.value === state.wght ? near.name : '';
  weight.setAttribute('aria-valuetext', near.value === state.wght ? `${state.wght}, ${near.name}` : String(state.wght));
  // What is lighter than the cut has been cut away.
  marks.forEach((m, k) => m.classList.toggle('gone', markAt(k) < state.wght));
}

$('[data-scheme-toggle]').addEventListener('click', () => { state.scheme = dark() ? 'light' : 'dark'; changed('ground'); });
night.addEventListener('change', () => changed('ground'));

// ---------------------------------------------------------------- shape: size, grade, and what each face keeps for itself

interface Slide { input: HTMLInputElement; show(v: number, auto?: boolean): void }
function slide(host: Element, id: string, name: string, spec: { min: number; max: number; step?: number }, set: (v: number) => void, auto?: () => void): Slide {
  host.insertAdjacentHTML('beforeend', `<div class="slide"><label for="${id}">${esc(name)}</label><span><output for="${id}"></output>${auto ? '<button type="button">Auto</button>' : ''}</span><input id="${id}" type="range" min="${spec.min}" max="${spec.max}" step="${spec.step ?? 1}"></div>`);
  const el = host.lastElementChild!;
  const input = $<HTMLInputElement>('input', el);
  const output = $('output', el);
  const back = el.querySelector('button');
  input.addEventListener('input', () => set(Number(input.value)));
  if (auto) back!.addEventListener('click', auto);
  const digits = (spec.step ?? 1) >= 1 ? 0 : (spec.step ?? 1) >= 0.01 ? 2 : 3;
  return { input, show(v, isAuto = false) { input.value = String(v); output.textContent = isAuto ? 'Auto' : v.toFixed(digits); if (back) back.hidden = isAuto; } };
}

const opszSlide = slide(shape, 'opsz', 'Optical size', OPSZ, (v) => { state.opsz = v; changed('shape'); }, () => { state.opsz = null; changed('shape'); });
const gradSlide = slide(shape, 'GRAD', 'Grade', GRAD, (v) => { state.GRAD = v; changed('shape'); }, () => { state.GRAD = null; changed('shape'); });
const morphSlides = MORPHS.map((a) => ({ tag: a.tag, ui: slide(shape, a.tag, a.name, a, (n) => { for (const own of state.own) own[a.tag] = n; changed('shape'); }) }));
const ownSlides = VOICES.flatMap((v, i) => {
  shape.insertAdjacentHTML('beforeend', `<h3>${esc(v.face.family)}</h3>`);
  return ownAxes(v).filter((a) => !MORPHS.some((m) => m.tag === a.tag)).map((a) => ({ i, tag: a.tag, ui: slide(shape, `${a.tag}-${i}`, a.name, a, (n) => { state.own[i][a.tag] = n; changed('shape'); }) }));
});
function shapes(): void {
  opszSlide.show(state.opsz ?? OPSZ.max, state.opsz === null);
  gradSlide.show(state.GRAD ?? (dark() ? GRADE_ON_INK : 0), state.GRAD === null);
  for (const { tag, ui } of morphSlides) ui.show(state.own[0][tag]);
  for (const { i, tag, ui } of ownSlides) ui.show(state.own[i][tag]);
}

const shapeButton = $('[data-shape-open]');
const openShape = (open: boolean) => { shape.hidden = !open; shapeButton.setAttribute('aria-expanded', String(open)); arrange(); };
shapeButton.addEventListener('click', () => openShape(Boolean(shape.hidden)));
document.addEventListener('pointerdown', (e) => {
  if (!shape.hidden && !(e.target as Element).closest('[data-shape], [data-shape-open], .dock, [data-hero]')) openShape(false);
});

// ---------------------------------------------------------------- forms

/** What each form is shown by; a stylistic set, by the first character the face swaps in it. */
const SAMPLES: Record<string, string> = { kern: 'AV', liga: 'ffi', tnum: '11', pnum: '11', zero: '0', case: '(H)', strokes: 'k' };
for (const { tag, single } of LEAD.face.features ?? []) {
  const code = tag.startsWith('ss') && LEAD.face.glyphs.find((g) => g.name === Object.keys(single ?? {})[0])?.unicode;
  if (code) SAMPLES[tag] = String.fromCodePoint(code);
}
const FORMS = ['kern', ...new Set(VOICES.flatMap((v) => (v.face.features ?? []).map((f) => f.tag))), 'strokes'];
const nameOf = (tag: string) => {
  if (tag === 'kern') return 'Kerning';
  if (tag === 'strokes') return 'Strokes in colour';
  const names = [...new Set(VOICES.map((v) => v.face.features?.find((f) => f.tag === tag)?.name).filter(Boolean))] as string[];
  return names.length > 1 ? `The other ${SAMPLES[tag] ?? tag}` : names[0];
};
const isOn = (tag: string) => (tag === 'kern' ? state.kern : tag === 'strokes' ? state.strokes : state.features.has(tag));

const formsHost = $('[data-forms]');
formsHost.innerHTML = FORMS.map((tag) =>
  `<button type="button" class="form" data-form="${tag}"><span class="pair">${VOICES.map((_, i) => `<span class="f${VOICES.length > 1 ? i : 0}">${esc(SAMPLES[tag] ?? tag)}</span>`).join('')}</span><span class="what"><b>${esc(nameOf(tag))}</b><span></span></span></button>`).join('');
formsHost.addEventListener('click', (e) => {
  const tag = (e.target as Element).closest<HTMLElement>('[data-form]')?.dataset.form;
  if (!tag) return;
  if (tag === 'kern') state.kern = !state.kern;
  else if (tag === 'strokes') { state.strokes = !state.strokes; VOICES.forEach((_, i) => compile(i)); }
  else if (!state.features.delete(tag)) state.features.add(tag);
  changed('forms');
});
function forms(): void {
  for (const b of $$('[data-form]')) {
    const on = isOn(b.dataset.form!);
    b.setAttribute('aria-pressed', String(on));
    $('.what span', b).textContent = on ? 'On' : 'Off';
  }
}

// ---------------------------------------------------------------- words

for (const p of $$('[data-echo]')) p.addEventListener('input', () => {
  for (const other of $$(`[data-echo="${p.dataset.echo}"]`)) if (other !== p) other.textContent = p.textContent;
});

const sizesHost = $('[data-sizes]');
sizesHost.innerHTML = READING.map((px) => `<button type="button" data-read="${px}" style="font-size:${px}px" aria-label="${px} pixels">${px}</button>`).join('');
const readAt = () => { for (const b of $$('[data-read]')) b.setAttribute('aria-pressed', String(Number(b.dataset.read) === state.read)); };
sizesHost.addEventListener('click', (e) => {
  const px = (e.target as Element).closest<HTMLElement>('[data-read]')?.dataset.read;
  if (!px) return;
  state.read = Number(px);
  root.style.setProperty('--read', `${px}px`);
  readAt();
  write();
});

/** Each line of the falling passage says the size it is set at. */
function sizes(): void {
  for (const p of $$('[data-size]')) p.dataset.px = String(Math.round(parseFloat(getComputedStyle(p).fontSize)));
}
let sizing = 0;
addEventListener('resize', () => { clearTimeout(sizing); sizing = window.setTimeout(sizes, 120); });

// ---------------------------------------------------------------- the widths of strokes, measured

const STOPS = WGHT.stops.map((s) => s.value);
$('[data-measure-head]').innerHTML = `<tr><th scope="col">Weight</th>${VOICES.flatMap((v) => {
  const [stem, thin] = VOICES.length > 1 ? [`${v.face.family.split(' ').pop()} stem`, 'thin'] : ['Stem', 'Thin'];
  return [`<th scope="col">${esc(stem)}</th>`, `<th scope="col">${thin}</th>`];
}).join('')}</tr>`;

/** The stem of l, and the thinnest place on o. */
function widths(i: number, wght: number): [number, number] {
  const v = VOICES[i];
  const at = (name: string) => build(v.face, glyphOf(v, name), v.face.resolve(place(i, { wght }), state.design[i])).strokes;
  const across = (s: ReturnType<typeof at>[number]) => s.ribs.map((r) => ribEdges(r).width);
  const stem = at('l').find((s) => s.role === 'stem') ?? at('l')[0];
  return [Math.max(...across(stem)), Math.min(...at('o').flatMap(across))].map(Math.round) as [number, number];
}
function measure(): void {
  $('[data-measures]').innerHTML = STOPS.map((w) => `<tr${w === state.wght ? ' class="now"' : ''}><td>${w}</td>${VOICES.flatMap((_, i) => widths(i, w)).map((n) => `<td>${n}</td>`).join('')}</tr>`).join('');
}
let measuring = 0;
const measureSoon = () => { clearTimeout(measuring); measuring = window.setTimeout(measure, 80); };

// ---------------------------------------------------------------- every letter, and the one on the bench

const SHELF: [string, (g: Glyph, ch: string) => boolean][] = [
  ['Lowercase', (_, ch) => /^[a-z]$/.test(ch)],
  ['Capitals', (_, ch) => /^[A-Z]$/.test(ch)],
  ['Figures', (_, ch) => /^[0-9]$/.test(ch)],
  ['Accents', (_, ch) => /^\p{L}$/u.test(ch)],
  ['Signs', (g) => g.unicode !== undefined],
  ['Other forms', () => true],
];
{
  const all = new Map<string, Glyph>();
  for (const v of VOICES) for (const g of v.face.glyphs) if (v.typed.has(g.name) && !/space/.test(g.name) && !all.has(g.name)) all.set(g.name, g);
  const shelves = SHELF.map(([name]) => ({ name, sorts: [] as Glyph[] }));
  for (const g of all.values()) {
    const ch = g.unicode === undefined ? '' : String.fromCodePoint(g.unicode);
    shelves[SHELF.findIndex(([, fits]) => fits(g, ch))].sorts.push(g);
  }
  $('[data-sorts]').innerHTML = shelves.filter((s) => s.sorts.length).map(({ name, sorts }) =>
    `<h3>${name}</h3><div class="group">${sorts.map((g) => `<button type="button" class="sort" data-sort="${g.name}" aria-label="${esc(g.name)}">${VOICES.map((v, i) => {
      const t = v.typed.get(g.name);
      if (!t) return '';
      return `<span class="f${i}" style="font-feature-settings:${itself(t.features)}">${esc(t.text)}</span>`;
    }).join('')}</button>`).join('')}</div>`).join('');
}
$('[data-sorts]').addEventListener('click', (e) => {
  const name = (e.target as Element).closest<HTMLElement>('[data-sort]')?.dataset.sort;
  if (name) choose(name);
});
function chosen(): void {
  $('[data-sort][aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  document.querySelector(`[data-sort="${CSS.escape(state.glyph)}"]`)?.setAttribute('aria-pressed', 'true');
}

let benchSeen = false;
new IntersectionObserver(([e]) => { benchSeen = e.isIntersecting; if (benchSeen) bench(); }, { rootMargin: '200px' }).observe($('.case'));
function bench(): void {
  if (!benchSeen) return;
  const wide = VOICES.map((v, i) => v.drawing.draw(v.face, glyphOf(v), place(i), state.design[i]));
  const g = glyphOf(LEAD);
  const how = LEAD.typed.get(g.name)?.features ?? [];
  const code = g.unicode !== undefined ? `U+${g.unicode.toString(16).toUpperCase().padStart(4, '0')}` : `by ${how.join(' and ')}`;
  $('[data-about]').innerHTML = `<b>${esc(g.name)}</b>, ${code}, ${wide.join(' and ')} wide. Pull a red point to change its shape.`;
}

// ---------------------------------------------------------------- keys

const keyed = $<HTMLInputElement>('[data-key]');
const byKey = (key: string) => LEAD.face.glyphs.find((g) => g.unicode !== undefined && g.name !== 'space' && String.fromCodePoint(g.unicode) === key)?.name;
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target;
  if (t instanceof HTMLElement && (t.isContentEditable || t === keyed)) return;
  if (e.key === 'Escape' && !shape.hidden) { openShape(false); shapeButton.focus(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (t instanceof HTMLInputElement) return; // a slider in hand moves itself
    e.preventDefault();
    return setWeight(state.wght + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 100 : 25));
  }
  const name = e.key.length === 1 ? byKey(e.key) : undefined;
  if (name) choose(name);
});
keyed.value = '&';
keyed.addEventListener('input', () => {
  const ch = [...keyed.value].pop() ?? '';
  keyed.value = ch;
  const name = byKey(ch);
  if (name) choose(name);
});
keyed.addEventListener('focus', () => keyed.select());

// ---------------------------------------------------------------- taking them away

const targetsOf = (v: Voice) => Object.entries(v.face.targets).flatMap(([key, t]) => {
  const axes = (t.axes ?? v.face.axes.map((a) => a.tag)).map((tag) => axisOf(v, tag)!.name.toLowerCase());
  const list = `${axes.slice(0, -1).join(', ')} and ${axes.at(-1)}`;
  const plain = { key, color: false, name: t.axes ? 'For the web' : 'Everything', what: list[0].toUpperCase() + list.slice(1) };
  return t.axes ? [plain] : [plain, { key, color: true, name: 'Strokes in colour', what: 'Everything, each stroke a layer of its own' }];
});
$('[data-offers]').innerHTML = VOICES.map((v, i) =>
  `<div class="offer${i ? ' second' : ''}"><h2 class="f${i}">${esc(v.face.family.replace(/^AppAutomaton /, ''))}</h2>${targetsOf(v).map((t, k) => `<button type="button" data-offer="${i}.${k}"><b>${t.name}</b><span></span><span>${t.what}</span></button>`).join('')}</div>`).join('');
const taking = VOICES.map(() => [] as HTMLButtonElement[]);
$('[data-offers]').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-offer]');
  if (!b) return;
  const [i, k] = b.dataset.offer!.split('.').map(Number);
  const t = targetsOf(VOICES[i])[k];
  b.disabled = true;
  $('span', b).textContent = 'Compiling';
  taking[i].push(b);
  VOICES[i].worker.postMessage({ id: 0, kind: 'export', face: VOICES[i].key, design: state.design[i], target: t.key, color: t.color } satisfies WorkerJob);
});
/** Exports come back in the order they were asked for. */
function offered(i: number, text: string): string {
  const b = taking[i].shift();
  if (!b) return '';
  b.disabled = false;
  $('span', b).textContent = text;
  return b.dataset.offer!;
}
function save(i: number, data: Extract<WorkerReply, { kind: 'export' }>): void {
  const kb = Math.round(data.bytes.byteLength / 1024);
  const offer = offered(i, `${kb} kB`);
  const color = targetsOf(VOICES[i])[Number(offer.split('.')[1])]?.color;
  const url = URL.createObjectURL(new Blob([data.bytes], { type: 'font/ttf' }));
  Object.assign(document.createElement('a'), { href: url, download: `${data.family.replace(/\s+/g, '')}${VOICES[i].face.slant ? '-Italic' : ''}${color ? '-Strokes' : ''}.ttf` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

$('[data-names]').innerHTML = VOICES.map((v, i) => `<span class="f${i}">${esc(v.face.family)}</span>`).join('');
$('[data-facts]').textContent = `${LEAD.typed.size} letters and signs${VOICES.length > 1 ? ' in each' : ''}, ${WGHT.min} to ${WGHT.max}, version ${LEAD.face.version}. Drawn in code with Ductus.`;

// ---------------------------------------------------------------- the drawing itself

const designs = VOICES.flatMap((v, i) => {
  const host = $('[data-designs]');
  if (VOICES.length > 1) host.insertAdjacentHTML('beforeend', `<h3>${esc(v.face.family)}</h3>`);
  return v.face.designSpecs.map((d: { key: string; name: string; min: number; max: number; step: number }) => ({
    i, key: d.key, ui: slide(host, `d-${d.key}-${i}`, d.name[0].toUpperCase() + d.name.slice(1), d, (n) => { state.design[i][d.key] = n; redraw(i); }),
  }));
});
const showDesigns = () => { for (const { i, key, ui } of designs) ui.show(state.design[i][key]); };
function redraw(i: number): void {
  showDesigns();
  compile(i);
  changed('design');
}
for (const b of $$('[data-drawer-open]')) b.addEventListener('click', () => { openShape(false); drawer.show(); arrange(); $('[data-drawer-close]').focus(); });
drawer.addEventListener('close', () => arrange());
$('[data-drawer-close]').addEventListener('click', () => drawer.close());
drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') drawer.close(); });
$('[data-reset-design]').addEventListener('click', () => {
  state.design = VOICES.map((v) => ({ ...v.face.design }));
  VOICES.forEach((_, i) => redraw(i));
});

// ---------------------------------------------------------------- start

addEventListener('hashchange', () => {
  const before = JSON.stringify([state.design, state.strokes]);
  state = read();
  showDesigns();
  readAt();
  if (JSON.stringify([state.design, state.strokes]) !== before) VOICES.forEach((_, i) => compile(i));
  changed('all');
});

solid?.cut(cutAt(), true);
showDesigns();
readAt();
VOICES.forEach((_, i) => compile(i));
changed('all');
