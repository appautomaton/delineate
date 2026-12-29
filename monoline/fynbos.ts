// Fynbos: the Cape's flowers, as a florist sells them.

import { dot, GAP, leaf, mix, OPEN, PEN, PITCH, place, poly, rad, route, run, shape, stalk, toward, type Mark, type Pt } from "./pen.ts";
import type { Inks, Stem } from "./plants.ts";

/**
 * A king protea from the side: rows of pointed bracts, long at the back and short at the foot, each cut
 * along its spine, round a dome of florets packed so close that only their tips are seen.
 */
export function protea(stem: Stem, ink: Inks, at: number): Mark[] {
  const { way, mouth } = stem, { p: foot, deg } = way.at(way.length);
  const out: Mark[] = [stalk(way, mouth, ink.stem)];
  // leathery leaves up the stem, wide toward the tip, the last pair close under the head
  let hand = 1;
  for (let u = way.length - 34; u > mouth + 40; u -= 62) {
    if (Math.abs(way.straight(u) - u) > 1) continue;   // a leaf stands on a straight
    const { p, deg: d } = way.at(u);
    out.push(...leaf(p, d + hand * 45, 138, 50, { light: ink.leaf, dark: ink.leafDeep, paper: ink.paper }, u, { belly: 0.6, neck: 0.16, turn: -hand * 40, casing: 5 }));
    hand = -hand;
  }
  const paper = ink.paper;
  // One row: `count` bracts fanned over `spread` degrees either side, the middle ones last, so they lie on top.
  const row = (k: number, count: number, spread: number, len: number, width: number, seat: number, light: string, dark: string, drop = 0) => {
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
    for (const i of order) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1, lean = t * spread;
      const [root] = place(foot, deg)([[Math.sin(rad(lean)) * seat, seat * 0.35 * (1 - Math.cos(rad(lean))) - drop]]);
      out.push(...leaf(root, deg + lean, len * (1 - 0.1 * t * t), width, { light, dark, paper }, at + k * 60, { belly: 0.56, neck: 0.42, turn: -lean * 0.85, casing: 5, span: OPEN * 1.6 }));
    }
  };
  row(0, 12, 70, 244, 52, 24, ink.mid, ink.deep);
  row(1, 11, 64, 224, 54, 24, ink.light, ink.mid);

  // the dome: fans of florets, each row a little shorter, tips to the light
  const dome = (count: number, spread: number, len: number, w: number, color: string, shade: string, k: number) => {
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
    for (const i of order) {
      const t = (i / (count - 1)) * 2 - 1, lean = t * spread;
      const l = len * (1 - 0.17 * t * t), to = place(foot, deg + lean);
      const half = (s: number): Pt[] => [[0, l], [(s * w) / 2, l - w * 0.62], [(s * w) / 2, l - w * 1.6], [s * w * 0.2, 20], [0, 20]];
      const lit = Math.sin(rad(deg + lean + 45)) > 0 ? -1 : 1;
      const whole = [...half(-1).slice(0, 4), ...half(1).slice(1, 4).reverse()];
      out.push(shape(poly(to(whole), 2), shade, at + k * 60, foot, { turn: -lean, cased: ink.mid, casing: 2 }));
      out.push(shape(poly(to(half(lit)), 1), color, at + k * 60, foot, { turn: -lean }));
    }
  };
  dome(15, 50, 196, 25, ink.heart, ink.heartDeep, 3);
  dome(14, 48, 172, 25, ink.heart, ink.heartDeep, 4);
  dome(13, 46, 148, 25, ink.heart, ink.heartDeep, 5);
  dome(12, 44, 124, 25, ink.heart, ink.heartDeep, 6);

  row(7, 8, 66, 150, 62, 46, ink.light, ink.mid, 6);
  row(8, 7, 58, 122, 62, 50, ink.mid, ink.deep, 14);
  row(9, 8, 56, 92, 54, 50, ink.light, ink.mid, 24);
  row(10, 7, 50, 64, 46, 44, ink.mid, ink.deep, 30);
  row(11, 5, 40, 42, 36, 30, ink.deep, ink.under, 34);
  return out;
}

/** A bract the protea has let fall. */
export const shed = (p: Pt, deg: number, ink: Inks, at: number): Mark[] => leaf(p, deg, 128, 46, { light: ink.light, dark: ink.mid }, at, { belly: 0.5, neck: 0.1 });

/**
 * Cape thatching reed: a sheaf of jointed culms. The joints of a sheaf stand on one diagonal, a dark
 * sheath over each, and the culms end in steps, each with its comb of spikelets on the side left free.
 */
export function reed(stem: Stem, ink: Inks, _at: number, r: () => number): Mark[] {
  const { way, offs, tones, mouth } = stem, out: Mark[] = [];
  const lean = stem.free;                        // the side the sheaf steps down toward
  const order = [...offs].sort((a, b) => (a - b) * lean);  // tallest first
  const joint = 190 + r() * 40;
  // the steps are as deep as the last straight allows, so every culm ends on it
  const step = Math.max(58, Math.min(116, (way.length - stem.last - 130) / Math.max(1, offs.length - 1))), blades = step > 100 ? 5 : step > 78 ? 4 : 3;
  // the joints of the whole sheaf stand together on a straight, never in a turn
  const row = offs.length * PITCH, joints: number[] = [];
  for (let u = mouth + 80; u < way.length - 170; u += 10) {
    if (way.at(u - 50).deg !== way.at(u + row + 50).deg) continue;
    joints.push(u);
    u += joint;
  }
  order.forEach((off, i) => {
    const end = way.length - i * step, color = tones[offs.indexOf(off)];
    let u = mouth;
    for (const j of joints) {
      const v = j + i * PITCH;
      if (v > end - 170) break;
      out.push(run(way, u, v - PEN, off, color, u), run(way, v + GAP, v + GAP + 18, off, ink.dark, v));
      u = v + GAP + 18 + PEN + GAP;
    }
    out.push(run(way, u, end - 20, off, color, u));
    // the comb: spikelets on the free side only, short at the tip
    for (let k = blades - 1; k >= 0; k--) {
      const v = end - 26 - k * 19, { p, deg } = way.at(v, off);
      out.push(...leaf(p, deg + lean * 45, 34 + k * 6, 15, { light: ink.mid, dark: ink.dark, paper: ink.paper }, v, { belly: 0.55, neck: 0.5, casing: 3 }));
    }
    const { p, deg } = way.at(end - 20, off);
    out.push(...leaf(p, deg, 52, 16, { light: ink.mid, dark: ink.dark, paper: ink.paper }, end, { belly: 0.45, neck: 0.6, casing: 3 }));
  });
  return out;
}

/** A pincushion: styles flung out from a low cushion, each turned in at its end, where the pollen is. */
export function pincushion(stem: Stem, ink: Inks, at: number): Mark[] {
  const { way: up, mouth } = stem, { p: foot, deg } = up.at(up.length), paper = ink.paper;
  const out: Mark[] = [stalk(up, mouth, ink.stem)];
  // small stiff leaves close to the stem
  let hand = 1;
  for (let u = up.length - 60; u > Math.max(mouth + 60, up.length - 330); u -= 34) {
    if (Math.abs(up.straight(u) - u) > 1) continue;   // a leaf stands on a straight
    const { p, deg: d } = up.at(u);
    out.push(...leaf(p, d + hand * 45, 66, 22, { light: ink.leaf, dark: ink.leafDeep, paper }, u, { belly: 0.6, neck: 0.3, turn: -hand * 40, casing: 3.5 }));
    hand = -hand;
  }
  const fan = (count: number, spread: number, len: number, color: string, tip: string, k: number) => {
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
    for (const i of order) {
      const t = (i / (count - 1)) * 2 - 1, lean = t * spread;
      const way = route(foot, [[deg + lean, len * 0.74], [deg + lean * 0.42, len * 0.3]], 60);
      const when = at + k * 70 + Math.abs(t) * 40;
      out.push(run(way, 24, way.length, 0, color, when, { width: 9, cased: paper, casing: 4 }));
      out.push(dot(way.at(way.length).p, 9.5, tip, when + way.length - 24, { cased: paper, casing: 4 }));
    }
  };
  fan(15, 108, 176, ink.deep, ink.light, 0);
  fan(14, 98, 146, ink.mid, ink.light, 1);
  fan(11, 84, 114, ink.deep, ink.light, 2);
  fan(8, 70, 82, ink.mid, ink.light, 3);
  // the cushion the styles stand in, and its collar
  for (const [k, len, w, count, spread] of [[4, 62, 26, 9, 92], [5, 42, 26, 7, 78]] as const) {
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      out.push(...leaf(foot, deg + t * spread, len, w, { light: ink.deep, dark: ink.under, paper }, at + k * 60, { belly: 0.6, neck: 0.4, turn: -t * spread, casing: 3 }));
    }
  }
  for (const lean of [-118, 118, -84, 84, -48, 48, 0]) {
    const root = toward(foot, deg + 180, 22);
    out.push(...leaf(root, deg + lean, 58, 26, { light: ink.leaf, dark: ink.leafDeep, paper }, at - 80, { belly: 0.55, neck: 0.4, casing: 4 }));
  }
  return out;
}

/** Silver-tree leaves, set close up a stem on both sides, pointing the way it grows, a crown at the end. */
export function silverTree(stem: Stem, ink: Inks): Mark[] {
  const { way, offs, mouth } = stem, out: Mark[] = [];
  offs.forEach((off, i) => out.push(run(way, mouth, way.length, off, stem.tones[i], mouth)));
  const leaves: Mark[] = [];
  let side = 1;
  const gap = 25, top = way.length;
  for (let u = mouth + 60; u < top - 40; u += gap) {
    const { p, deg } = way.at(u), k = (u - mouth) / (top - mouth);
    leaves.push(...leaf(p, deg + side * 45, mix(128, 92, k), 34, { light: ink.light, dark: ink.mid, paper: ink.paper }, u, { belly: 0.52, casing: 3.5, turn: -side * 40 }));
    side = -side;
  }
  const { p, deg } = way.at(top);
  for (const lean of [-66, 66, -44, 44, -22, 22, 0]) leaves.push(...leaf(p, deg + lean, 112 - Math.abs(lean) * 0.3, 33, { light: ink.light, dark: ink.mid, paper: ink.paper }, top, { belly: 0.5, casing: 4, turn: -lean }));
  return [...out, ...leaves];
}

/** Everlastings: papery daisies, two rings of pointed bracts round a warm eye, each on a line of its own. */
export function everlasting(stem: Stem, ink: Inks, _at: number, _r: () => number): Mark[] {
  const { way, offs, mouth } = stem, out: Mark[] = [];
  const head = (p: Pt, deg: number, size: number, at: number) => {
    for (const [count, len, w, skew, k] of [[14, 56, 22, 0, 0], [14, 44, 20, 0.5, 1]] as const) {
      for (let i = 0; i < count; i++) {
        out.push(...leaf(p, deg + ((i + skew) / count) * 360, len * size, w * size, { light: ink.light, dark: ink.mid, paper: k ? undefined : ink.paper }, at + k * 60, { belly: 0.6, neck: 0.3, casing: 4 }));
      }
    }
    out.push(dot(p, 21 * size, ink.deep, at + 120), dot(p, 15 * size, ink.heart, at + 160));
    for (let i = 0; i < 6; i++) out.push(dot(toward(p, deg + i * 60, 9 * size), 2.6 * size, ink.deep, at + 200));
  };
  // each line leaves the sheaf in turn, to its own side, and turns back up to its flower
  const mid = (offs.length - 1) / 2;
  offs.forEach((off, i) => {
    const s = i < mid ? -1 : i > mid ? 1 : 0, k = Math.abs(i - mid);
    const stop = way.straight(way.length - k * 104);
    const { p, deg } = way.at(stop, off);
    const own = route(p, s ? [[deg, 20], [deg + s * 45, 104], [deg, 40]] : [[deg, 20]], 40);
    out.unshift(run(way, mouth, stop, off, ink.stem, mouth), run(own, 0, own.length, 0, ink.stem, stop));
    head(own.at(own.length).p, own.at(own.length).deg, s ? 1.05 : 1.25, stop + own.length);
  });
  void mouth;
  return out;
}
