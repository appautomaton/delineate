/**
 * Automated typographic & geometric linter for Ductus faces: catches weight-scaling inversions,
 * ascender/cap-height violations, quote mismatches, sidebearing canyons/collisions, heavy-weight
 * counter collapses, extreme-corner raycast detachment, missing mandatory kerning, and specimen
 * encoding gaps before any visual sign-off.
 *
 *   node check/typography.ts [face]    default: serif
 */

import { DEFAULT_FACE, FACES } from '../faces/index.ts';
import { build as drawn, upright, type Built, type Face, type GlyphDef, type Location } from '../src/face.ts';
import { outline, type Stroke } from '../src/glyph/stroke.ts';
import { CHOOSE_OPTIONS, clearance, measurePlace } from '../src/compile/kerning.ts';
import { faults as outlineFaults } from '../src/compile/folds.ts';
import type { CubicContour, Point } from '../src/sfnt/types.ts';

interface Issue {
  severity: 'error' | 'warn';
  rule: string;
  message: string;
}

/** A letter as it is measured: standing up, if its face leans. */
function build<M>(face: Face<unknown, M>, def: GlyphDef<M>, m: M): Built {
  const b = drawn(face, def, m);
  return { ...b, contours: upright(face, b.contours, m) };
}

function flattenContour(c: CubicContour, steps = 16): Point[] {
  const pts: Point[] = [c.start];
  let p = c.start;
  for (const s of c.segments) {
    if (s.type === 'line') pts.push(s.to);
    else {
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        pts.push({
          x: u * u * u * p.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.to.x,
          y: u * u * u * p.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.to.y,
        });
      }
    }
    p = s.to;
  }
  return pts;
}

function boundsOf(contours: readonly CubicContour[]): { xMin: number; yMin: number; xMax: number; yMax: number } {
  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;
  for (const c of contours) {
    for (const p of flattenContour(c)) {
      if (p.x < xMin) xMin = p.x;
      if (p.x > xMax) xMax = p.x;
      if (p.y < yMin) yMin = p.y;
      if (p.y > yMax) yMax = p.y;
    }
  }
  return { xMin, yMin, xMax, yMax };
}

/** Sorted x-crossings [x0, x1, ...] of closed polyline contours at horizontal ray y. */
function rayCrossingsX(contours: readonly CubicContour[], y: number): number[] {
  const xs: number[] = [];
  for (const c of contours) {
    const pts = flattenContour(c);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
      }
    }
  }
  xs.sort((a, b) => a - b);
  return xs;
}

/** Filled [lo, hi] x-intervals at horizontal scanline y via even-odd rule. */
function inkRunsAtY(contours: readonly CubicContour[], y: number): [number, number][] {
  const xs = rayCrossingsX(contours, y);
  const runs: [number, number][] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) {
    if (xs[i + 1] - xs[i] > 0.1) runs.push([xs[i], xs[i + 1]]);
  }
  return runs;
}

/** Vertical stroke slice thickness near contour midpoint x. */
function verticalThicknessAtMid(contours: readonly CubicContour[]): number {
  const b = boundsOf(contours);
  if (!Number.isFinite(b.xMin)) return 0;
  const mx = (b.xMin + b.xMax) / 2;
  const ys: number[] = [];
  for (const c of contours) {
    const pts = flattenContour(c);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const q = pts[(i + 1) % pts.length];
      if ((a.x <= mx && q.x > mx) || (q.x <= mx && a.x > mx)) {
        ys.push(a.y + ((mx - a.x) * (q.y - a.y)) / (q.x - a.x));
      }
    }
  }
  ys.sort((x, y) => x - y);
  let maxSpan = 0;
  for (let i = 0; i + 1 < ys.length; i += 2) maxSpan = Math.max(maxSpan, ys[i + 1] - ys[i]);
  return maxSpan;
}

/** Typical horizontal stem width at vertical midpoint of a glyph. */
function midStemWidth(contours: readonly CubicContour[], yMin: number, yMax: number): number {
  const y = (yMin + yMax) / 2;
  const runs = inkRunsAtY(contours, y);
  if (!runs.length) return 0;
  return runs.reduce((m, [a, b]) => Math.max(m, b - a), 0);
}

function isSerifFace<D, M>(rawFace: Face<D, M>, design: D, at: Location): boolean {
  const face = rawFace as Face<unknown, M>;
  const byName = new Map(face.glyphs.map((g) => [g.name, g]));
  const nDef = byName.get('n');
  if (!nDef) return false;
  const m = face.resolve(at, design);
  const v = face.vertical(m);
  const cs = build(face, nDef, m).contours;
  const mid = inkRunsAtY(cs, v.xHeight * 0.5);
  const bot = inkRunsAtY(cs, 8);
  if (!mid.length || !bot.length) return false;
  return bot[0][1] - bot[0][0] - (mid[0][1] - mid[0][0]) > 14;
}

/** `at` is where the axes that are not measured along are held: a face that morphs is judged at both its ends. */
export function lintFace<D, M>(rawFace: Face<D, M>, design: D = rawFace.design, held: Location = {}): Issue[] {
  // Every axis given, or a face that reads one left out draws at no place at all.
  const at: Location = { ...Object.fromEntries(rawFace.axes.map((a) => [a.tag, a.default])), ...held };
  const face = rawFace as Face<unknown, M>;
  const issues: Issue[] = [];
  const byName = new Map(face.glyphs.map((g) => [g.name, g]));
  const wghtAxis = face.axes.find((a) => a.tag === 'wght');
  const opszAxis = face.axes.find((a) => a.tag === 'opsz');
  const weights = wghtAxis ? [...new Set([wghtAxis.min, wghtAxis.default, wghtAxis.max])].sort((a, b) => a - b) : [0];
  const opszs = opszAxis ? [...new Set([opszAxis.min, opszAxis.max])] : [0];
  const isMono = face.glyphs.every((g) => Math.abs(g.draw(face.resolve(at, design)).advance - face.glyphs[0].draw(face.resolve(at, design)).advance) < 2);
  const serif = isSerifFace(rawFace, design, at);

  // 1. Monotonic horizontal punctuation & stem weight progression across wght.
  if (wghtAxis && weights.length >= 2) {
    for (const oVal of opszs) {
      const locAt = (w: number): Location => ({ ...at, ...(wghtAxis ? { wght: w } : {}), ...(opszAxis ? { opsz: oVal } : {}) });
      for (const name of ['hyphen', 'endash', 'emdash']) {
        const g = byName.get(name);
        if (!g) continue;
        const thick = weights.map((w) => verticalThicknessAtMid(build(face, g, face.resolve(locAt(w), design)).contours));
        for (let i = 1; i < thick.length; i++) {
          if (thick[i] < thick[i - 1] - 0.5) {
            issues.push({
              severity: 'error',
              rule: 'weight-monotonic',
              message: `${name} shrinks across weight at opsz ${oVal}: wght ${weights[i - 1]}=${thick[i - 1].toFixed(1)}u -> ${weights[i]}=${thick[i].toFixed(1)}u`,
            });
          }
        }
        if (thick[thick.length - 1] <= thick[0] + 5) {
          issues.push({
            severity: 'error',
            rule: 'weight-monotonic',
            message: `${name} fails to gain weight at opsz ${oVal}: ${thick[0].toFixed(1)}u -> ${thick.at(-1)!.toFixed(1)}u`,
          });
        }
      }
      for (const [name, yFrac] of [['H', 0.5], ['N', 0.5], ['seven', 0.5], ['slash', 0.5]] as const) {
        const g = byName.get(name);
        if (!g) continue;
        const ws = weights.map((w) => {
          const m = face.resolve(locAt(w), design);
          const v = face.vertical(m);
          const cs = build(face, g, m).contours;
          const b = boundsOf(cs);
          if (name === 'N' || name === 'H') {
            // Vertical stems away from H's horizontal crossbar or N's diagonal extremes.
            const lo = inkRunsAtY(cs, v.capHeight * 0.25);
            const hi = inkRunsAtY(cs, v.capHeight * 0.75);
            return Math.min(lo[0] ? lo[0][1] - lo[0][0] : 0, hi.at(-1) ? hi.at(-1)![1] - hi.at(-1)![0] : 0);
          }
          return midStemWidth(cs, b.yMin, b.yMin + (b.yMax - b.yMin) * (yFrac * 2));
        });
        if (ws.at(-1)! <= ws[0] + 2) {
          issues.push({
            severity: 'error',
            rule: 'weight-monotonic',
            message: `${name} stroke fails to thicken with weight at opsz ${oVal}: ${ws[0].toFixed(1)}u -> ${ws.at(-1)!.toFixed(1)}u`,
          });
        }
      }
    }
  }

  // 2. Lowercase `t` strictly below capHeight, plus quote vertical symmetry.
  for (const w of weights) {
    for (const oVal of opszs) {
      const loc: Location = { ...at, ...(wghtAxis ? { wght: w } : {}), ...(opszAxis ? { opsz: oVal } : {}) };
      const m = face.resolve(loc, design);
      const v = face.vertical(m);
      const tDef = byName.get('t');
      if (tDef) {
        const bt = boundsOf(build(face, tDef, m).contours);
        const tCapLimit = serif ? v.capHeight : v.capHeight + 2.5;
        if (bt.yMax >= tCapLimit) {
          issues.push({
            severity: 'error',
            rule: 't-below-cap',
            message: `t reaches ${bt.yMax.toFixed(1)}u >= limit ${tCapLimit} at wght=${w}, opsz=${oVal}`,
          });
        }
      }
      for (const [open, close] of [['quotedblleft', 'quotedblright'], ['quoteleft', 'quoteright']] as const) {
        const gO = byName.get(open);
        const gC = byName.get(close);
        if (!gO || !gC) continue;
        const bO = boundsOf(build(face, gO, m).contours);
        const bC = boundsOf(build(face, gC, m).contours);
        if (Math.abs(bO.yMax - bC.yMax) > 1.5 || Math.abs(bO.yMin - bC.yMin) > 1.5) {
          issues.push({
            severity: 'error',
            rule: 'quote-symmetry',
            message: `${open}/${close} vertical mismatch at wght=${w}, opsz=${oVal}: y=[${bO.yMin.toFixed(1)},${bO.yMax.toFixed(1)}] vs [${bC.yMin.toFixed(1)},${bC.yMax.toFixed(1)}]`,
          });
        }
      }
    }
  }

  // 3. Unexpected negative sidebearings and giant sidebearing canyons on non-tabular letters.
  const negExceptions = new Set(['f', 'j', 'J', 'f_i', 'f_l', 'f_f', 'f_f_i', 'f_f_l', 'tilde', 'emdash', 'endash']);
  // Renocrypt's letters stand where they were measured to, one by one, and their serifs and hooks reach over their edges on purpose.
  const reaching = face.family.startsWith('Renocrypt');
  const nDef = byName.get('n');
  const hDef = byName.get('H');
  for (const w of weights) {
    for (const oVal of opszs) {
      const loc: Location = { ...at, ...(wghtAxis ? { wght: w } : {}), ...(opszAxis ? { opsz: oVal } : {}) };
      const m = face.resolve(loc, design);
      const sbRef = nDef ? boundsOf(build(face, nDef, m).contours).xMin : hDef ? boundsOf(build(face, hDef, m).contours).xMin : 70;
      const maxSb = Math.max(2.8 * sbRef, 180);
      for (const def of face.glyphs) {
        if (def.name === '.notdef' || def.name === 'space' || def.name === 'nbspace') continue;
        const ch = def.unicode !== undefined ? String.fromCodePoint(def.unicode) : '';
        const baseName = def.name.split('.')[0];
        const baseDef = byName.get(baseName);
        const baseCh = baseDef?.unicode !== undefined ? String.fromCodePoint(baseDef.unicode) : ch;
        const isLetter = baseCh ? /\p{L}/u.test(baseCh) : false;
        if (!isLetter) continue;
        const { contours, advance } = build(face, def, m);
        if (!contours.length) continue;
        const b = boundsOf(contours);
        const lsb = b.xMin;
        const rsb = advance - b.xMax;
        if (!reaching && !negExceptions.has(def.name) && !negExceptions.has(baseName) && (lsb < -2 || rsb < -2)) {
          issues.push({
            severity: 'error',
            rule: 'negative-sb',
            message: `${def.name} has negative sidebearing at wght=${w}, opsz=${oVal}: LSB=${lsb.toFixed(1)}u RSB=${rsb.toFixed(1)}u`,
          });
        }
        if (!isMono && rsb > maxSb && !['r', 'v', 'w', 'y', 'T', 'V', 'W', 'Y', 'L'].includes(def.name)) {
          issues.push({
            severity: 'error',
            rule: 'sb-canyon',
            message: `${def.name} has giant RSB=${rsb.toFixed(1)}u (> ${maxSb.toFixed(0)}u) at wght=${w}, opsz=${oVal}`,
          });
        }
      }
    }
  }

  // 4. Minimum counter width & inter-serif baseline clearance at max weight.
  const maxW = weights.at(-1)!;
  for (const oVal of opszs) {
    const loc: Location = { ...at, ...(wghtAxis ? { wght: maxW } : {}), ...(opszAxis ? { opsz: oVal } : {}) };
    const m = face.resolve(loc, design);
    const v = face.vertical(m);
    for (const name of ['m', 'n', 'a', 'e', 'g', 'f_i', 'f_l']) {
      const g = byName.get(name);
      if (!g) continue;
      const cs = build(face, g, m).contours;
      // Inspect interior gap between runs across mid-xheight [0.22..0.78] and near baseline [20u].
      const checkBands = name === 'm' || name === 'n' || name === 'f_i' || name === 'f_l' ? [0.04, 0.35, 0.5] : [0.28, 0.5, 0.72];
      let hasClearCounter = false;
      for (const f of checkBands) {
        const runs = inkRunsAtY(cs, v.xHeight * f);
        if (runs.length >= 2) {
          let maxGap = 0;
          for (let i = 1; i < runs.length; i++) maxGap = Math.max(maxGap, runs[i][0] - runs[i - 1][1]);
          if (maxGap >= 16) hasClearCounter = true;
          if (f === 0.04 && maxGap < 14) {
            issues.push({
              severity: 'error',
              rule: 'counter-collapse',
              message: `${name} baseline/serif gap collapsed to ${maxGap.toFixed(1)}u (< 14u) at wght=${maxW}, opsz=${oVal}`,
            });
          }
        }
      }
      if (!hasClearCounter) {
        issues.push({
          severity: 'error',
          rule: 'counter-collapse',
          message: `${name} interior counter fell below 16u across checked bands at wght=${maxW}, opsz=${oVal}`,
        });
      }
    }
  }

  // 5. Extreme hypercube corner raycast & self-fold / cut-pinch audit on open-curve glyphs.
  const flexTarget = face.targets.flex ?? Object.values(face.targets)[0];
  const flexAxes = (flexTarget.axes ? face.axes.filter((a) => flexTarget.axes!.includes(a.tag)) : face.axes);
  let corners: Location[] = [{}];
  for (const a of flexAxes) {
    const ends = [...new Set([a.min, a.max])];
    corners = corners.flatMap((c) => ends.map((v) => ({ ...c, [a.tag]: v })));
  }
  const openCheck = ['s', 'S', 'dollar', 'C', 'G', 'two', 'a'].filter((n) => byName.has(n));
  for (const loc of corners) {
    const m = face.resolve(loc, design);
    const where = Object.entries(loc).map(([k, v]) => `${k}=${v}`).join(' ');
    for (const name of openCheck) {
      const def = byName.get(name)!;
      const { contours, strokes } = drawn(face, def, m);
      const fs = outlineFaults(contours, strokes);
      if (fs.length) {
        issues.push({ severity: 'error', rule: 'extreme-fold', message: `${name} at (${where}): ${fs.join('; ')}` });
      }
      // Verify every stroke's open curved terminal doesn't pinch below 4u and single open strokes don't shatter.
      strokes.forEach((st: Stroke, idx: number) => {
        if (st.closed) return;
        const r0 = st.ribs[0];
        const r1 = st.ribs[st.ribs.length - 1];
        for (const [label, ribPt] of [['start', r0], ['end', r1]] as const) {
          if (ribPt.terminal === 'curve' && (!ribPt.joint || ribPt.joint === 'free')) {
            const w = Math.hypot(ribPt.l.x - ribPt.r.x, ribPt.l.y - ribPt.r.y);
            if (w < 4) {
              issues.push({ severity: 'error', rule: 'terminal-pinch', message: `${name} stroke ${idx} ${label} pinched to ${w.toFixed(1)}u at (${where})` });
            }
          }
        }
        if (st.role === 'spine' || st.role === 'bowl') {
          const stContours = outline(st);
          const b = boundsOf(stContours);
          const h = b.yMax - b.yMin;
          // Where a joined end comes to a point inside what it meets, a slice near its tip is narrow by design.
          const tips = [r0, r1].filter((r) => r.joint !== 'free').flatMap((r) => [r.l.y, r.r.y]);
          const corners = [r0.l, r0.r, r1.l, r1.r];
          for (const yf of [0.18, 0.35, 0.5, 0.65, 0.82]) {
            if (tips.some((y) => Math.abs(y - (b.yMin + h * yf)) < 6)) continue;
            const runs = inkRunsAtY(stContours, b.yMin + h * yf);
            for (const [ra, rb] of runs) {
              // A slice at the very corner of a slanted cut is as narrow as the corner is sharp, and is no break.
              if (corners.some((p) => Math.abs(p.y - (b.yMin + h * yf)) < 16 && p.x > ra - 6 && p.x < rb + 6)) continue;
              if (rb - ra < 4 && runs.length >= 2) {
                issues.push({
                  severity: 'error',
                  rule: 'contour-detachment',
                  message: `${name} stroke ${idx} splits into narrow island (${(rb - ra).toFixed(1)}u at y=${(b.yMin + h * yf).toFixed(0)}) at (${where})`,
                });
              }
            }
          }
        }
      });
    }
  }

  // 6. Mandatory kerning & anti-collision verification.
  if (face.kerning && !isMono) {
    const kernAt = face.kerning;
    const serif = isSerifFace(face, design, at);
    const mandatory = ['AV', 'VA', 'To', 'Va', 'Yo', 'F.', 'P.', ...(serif ? ['ra', 're', 'ro', 'Ka', 'Tw', 'Ty'] : [])];
    const MAP: Record<string, string> = { '.': 'period' };
    for (const w of [weights[0], wghtAxis?.default ?? weights[0], weights.at(-1)!]) {
      const loc: Location = { ...at, ...(wghtAxis ? { wght: w } : {}) };
      const kt = kernAt(loc);
      const lCls = new Map<string, string>();
      const rCls = new Map<string, string>();
      for (const [c, gs] of Object.entries(kt.left)) for (const g of gs) lCls.set(g, c);
      for (const [c, gs] of Object.entries(kt.right)) for (const g of gs) rCls.set(g, c);
      const pairVal = new Map(kt.pairs.map(([l, r, v]) => [`${l} ${r}`, v]));

      if (w === (wghtAxis?.default ?? weights[0])) {
        for (const p of mandatory) {
          const [lg, rg] = [...p].map((ch) => MAP[ch] ?? ch);
          if (!byName.has(lg) || !byName.has(rg)) continue;
          const val = pairVal.get(`${lCls.get(lg)} ${rCls.get(rg)}`) ?? 0;
          if (val >= 0) {
            issues.push({ severity: 'warn', rule: 'kern-missing', message: `mandatory pair ${p} is ${val}u at default` });
          }
        }
      }

      // Quote-cap collision check (`“A”`): must never crash into negative clearance.
      const checkPairs: [string, string][] = [['quotedblleft', 'A'], ['A', 'V'], ['T', 'c'], ['F', 'period'], ['P', 'period']];
      const activeNames = checkPairs.flat().filter((n) => byName.has(n));
      if (activeNames.length >= 2) {
        const place = measurePlace(face, design, loc, activeNames, CHOOSE_OPTIONS);
        for (const [lg, rg] of checkPairs) {
          if (!byName.has(lg) || !byName.has(rg)) continue;
          const val = pairVal.get(`${lCls.get(lg)} ${rCls.get(rg)}`) ?? 0;
          if (val !== 0) {
            const distNow = clearance(place, lg, rg, val);
            if (distNow < place.touch * 0.8) {
              issues.push({
                severity: 'error',
                rule: 'kern-collision',
                message: `pair ${lg} ${rg} (${val.toFixed(0)}u) clears only ${distNow.toFixed(1)}u (< ${place.touch.toFixed(1)}u touch) at wght=${w}`,
              });
            }
          }
        }
      }
    }
  }

  // 7. Missing essential editorial symbols warning (`– — ‘ ’ “ ”`, optionally specimen checks).
  const essential = [
    ['endash', 0x2013],
    ['emdash', 0x2014],
    ['quoteleft', 0x2018],
    ['quoteright', 0x2019],
    ['quotedblleft', 0x201c],
    ['quotedblright', 0x201d],
  ] as const;
  const encoded = new Set(face.glyphs.map((g) => g.unicode).filter((u): u is number => u !== undefined));
  for (const [name, cp] of essential) {
    if (!encoded.has(cp)) {
      issues.push({ severity: 'error', rule: 'missing-symbol', message: `missing U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${name})` });
    }
  }
  return issues;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const key = process.argv[2] ?? DEFAULT_FACE;
  const face = FACES[key];
  if (!face) throw new Error(`No face "${key}"; faces: ${Object.keys(FACES).join(', ')}`);
  const t0 = performance.now();
  const morph = face.axes.find((a) => a.morph);
  let failed = false;
  for (const at of morph ? [{ [morph.tag]: morph.min }, { [morph.tag]: morph.max }] : [{}]) {
    const issues = lintFace(face, face.design, at);
    const errors = issues.filter((i) => i.severity === 'error');
    const warns = issues.filter((i) => i.severity === 'warn');
    const where = Object.entries(at).map(([t, v]) => ` at ${t} ${v}`).join('');
    for (const i of issues) console.log(`${i.severity === 'error' ? 'FAIL' : 'WARN'} [${i.rule}] ${i.message}`);
    console.log(`${face.family}${where}: typography check ${errors.length ? `FAILED (${errors.length} error(s), ${warns.length} warning(s))` : `PASS (${warns.length} warning(s))`} in ${(performance.now() - t0).toFixed(0)} ms`);
    failed ||= errors.length > 0;
  }
  process.exit(failed ? 1 : 0);
}
