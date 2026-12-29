// The vessel: a bottle drawn as a loop line on the pen's three angles, in glass one step thick.
//
// It comes apart into the layers light passes through. Back to front:
//
//   back     the inside: the paper seen through glass, then through water, and the table's edge, which
//            stands one exact step higher in the water than beside it
//   stems    what stands in it: as it is down to the water, whose line cuts every stem at once, and under
//            it moved one exact step aside and broken again
//   water    the line of the water
//   front    the thick wall and the foot, which takes up the table and gathers the light; the light that
//            crosses the whole bottle on the diagonal; the outline, and the line of light in the lit wall
//
// Nothing is see-through but that crossing light. What a colour becomes behind glass or water is worked
// out in palette.ts and painted flat, so two strong colours never mix to mud.

import { dot, GAP, PEN, PITCH, poly, route, run, shape, type Mark, type Pt, type Route } from "./pen.ts";
import { ink, type Setting } from "./palette.ts";

/**
 * Bottles by their right half, from the lip down to the foot, x from the axis and y from the lip.
 * Every one has the same number of points, so one can become another.
 */
export const BOTTLES: Record<string, Pt[]> = {
  jar: [[138, 0], [138, 30], [122, 46], [122, 82], [188, 148], [188, 300], [188, 440], [168, 460]],
  tumbler: [[132, 0], [132, 90], [132, 180], [132, 270], [132, 350], [132, 408], [102, 438], [102, 460]],
  milk: [[98, 0], [98, 34], [84, 48], [84, 150], [166, 232], [166, 360], [166, 460], [146, 480]],
  carafe: [[130, 0], [90, 40], [90, 130], [190, 230], [190, 330], [190, 380], [140, 430], [140, 440]],
  egg: [[116, 0], [116, 34], [204, 122], [204, 180], [204, 240], [204, 262], [130, 336], [130, 350]],
  prism: [[100, 0], [100, 50], [110, 60], [214, 164], [214, 180], [214, 200], [118, 296], [118, 330]],
};

/** Glass is this thick, and its foot this deep. */
const WALL = PITCH, BASE = 44;
/** Its corners turn on this radius, the inside of the wall on a smaller one about the same centre; the lip is left crisp. */
const ROUND = 34, LIP = 7;
const rounds = (ps: Pt[], r: number) => ps.map((_, i) => (i === 0 || i === ps.length - 1 ? LIP : r));

export type Vessel = { axis: number; foot: number; top: number; half: Pt[]; inner: Pt[]; waterline: number; mouth: number };

/** A bottle stood on the line y = foot, about the axis, filled to `water` (0 to 1) of its height. */
export function vessel(axis: number, foot: number, half: Pt[], water: number): Vessel {
  const height = half[half.length - 1][1], top = foot - height;
  const floor = height - BASE, level = floor - floor * water;
  const wall = inset(half, WALL), inner = wall.filter(([, y]) => y < floor - 1);
  return {
    axis, foot, top, half,
    // the floor inside lies above the foot by the depth of the glass
    inner: [...inner, [across(wall, floor), floor]],
    waterline: top + level,
    // the neck's opening, and room under water for the bundle to stand its step aside
    mouth: Math.min(Math.min(...half.slice(0, 4).map((p) => p[0])) - WALL - PEN / 2 - 2, across(wall, level) - PITCH - PEN),
  };
}

/** A half outline moved in by `by`, every edge parallel to where it was. */
function inset(half: Pt[], by: number): Pt[] {
  return half.map((p, i) => {
    const a = half[i - 1] ?? [p[0], p[1] - 1], b = half[i + 1] ?? [p[0] - 1, p[1]];
    const na = normal(a, p), nb = normal(p, b), k = by / (1 + na[0] * nb[0] + na[1] * nb[1]);
    return [p[0] + (na[0] + nb[0]) * k, i ? p[1] + (na[1] + nb[1]) * k : p[1]];
  });
}
const normal = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};

/** Both walls of a half outline: down the left from its lip, across, and up the right. */
const both = (v: Vessel, half: Pt[]): Pt[] => [
  ...half.map(([x, y]): Pt => [v.axis - x, v.top + y]),
  ...half.map(([x, y]): Pt => [v.axis + x, v.top + y]).reverse(),
];

/** A stem as it stands in the glass: its line, how far along it the mouth is, and its colour. */
export type Standing = { way: Route; off: number; color: string; sunk: string };

export type Glass = { back: Mark[]; stems: Mark[]; water: Mark[]; front: Mark[] };

export function glass(v: Vessel, set: Setting, stems: Standing[], horizon: number): Glass {
  const s = Object.fromEntries(Object.entries(set).map(([k, c]) => [k, ink(c)])) as Record<keyof Setting, string>;
  const outer = both(v, v.half), inner = both(v, v.inner);
  const still = { span: 1 }, at = -1, o: Pt = [v.axis, v.foot];
  const pane = (d: string, color: string, alpha = 1): Mark => shape(d, color, at, o, { ...still, alpha });
  const outline = poly(outer, rounds(outer, ROUND)), hollow = poly(inner, rounds(inner, ROUND - WALL * 0.5));
  const { waterline: wl } = v, floor = v.foot - BASE;
  const width = (y: number) => across(v.inner, y - v.top);

  // The table's edge stands one step higher in the water than beside it.
  const back = [pane(outline, s.glass), pane(band(v, wl, floor), s.water), pane(band(v, Math.max(horizon - PITCH, wl), floor), s.sunk)];

  // The stems stand in one bundle. The surface cuts them all at once, and below it each stands a step aside.
  const marks: Mark[] = [];
  for (const { way, off, color, sunk } of stems) {
    const down = way.at(0).p[1], u = (y: number) => down - y;
    marks.push(run(way, u(wl - GAP - PEN / 2), u(v.top), off, color, u(wl)), run(way, u(v.top) - 2, u(v.top) + 2, off, color, u(v.top), { flat: true }));
    const low = u(wl + GAP + PEN / 2);
    let a = 0;
    for (const len of [0.18, 0.5, 1]) {
      const b = low * len;
      marks.push(run(way, a, b - (len < 1 ? PEN + GAP : 0), off + PITCH, sunk, a));
      a = b;
    }
  }

  const water = [
    line(v.axis - width(wl), v.axis + width(wl), wl, s.rim, 5),
    line(v.axis - width(wl + 16) + 26, v.axis - width(wl + 16) + 84, wl + 15, s.rim, 4, 0.7),
    line(v.axis + width(wl + 16) - 48, v.axis + width(wl + 16) - 24, wl + 15, s.rim, 4, 0.7),
  ];

  const front: Mark[] = [
    // the wall and the deep foot, as one ring of glass
    pane(outline + poly([...inner].reverse(), rounds(inner, ROUND - WALL * 0.5)), s.wall),
    pane(footing(v, horizon - PITCH), s.base),
    // light crosses the whole bottle on the diagonal: one broad band, one narrow
    ...slants(v, hollow, s.shine),
    line2(outline, s.rim, 6), line2(hollow, s.rim, 3, 0.75),
    ...lit(v, s.shine),
  ];
  // the foot gathers the light
  const [fx] = v.half[v.half.length - 1];
  front.push(line(v.axis - fx + 34, v.axis - fx + 34 + fx * 0.5, floor + BASE / 2, s.shine, 7), line(v.axis - fx + 34 + fx * 0.5 + 26, v.axis - fx + 34 + fx * 0.5 + 60, floor + BASE / 2, s.shine, 7),
    dot([v.axis - fx + 34 + fx * 0.5 + 84, floor + BASE / 2], 3.5, s.shine, at, still));
  return { back, stems: marks, water, front };

  function line(x0: number, x1: number, y: number, color: string, w: number, alpha = 1): Mark {
    return run(route([x0, y], [["e", x1 - x0]]), 0, x1 - x0, 0, color, -9999, { width: w, alpha });
  }
  function line2(d: string, color: string, w: number, alpha = 1): Mark {
    return shape(d, "none", at, o, { ...still, cased: color, casing: w / 2, alpha });
  }
}

/** Half the width of a half outline at height y. */
function across(half: Pt[], y: number): number {
  for (let i = 1; i < half.length; i++) {
    const [ax, ay] = half[i - 1], [bx, by] = half[i];
    if (y >= ay && y <= by && by > ay) return ax + ((bx - ax) * (y - ay)) / (by - ay);
  }
  return half[half.length - 1][0];
}

/** The inside of the bottle between two heights. */
function band(v: Vessel, y0: number, y1: number): string {
  const t0 = y0 - v.top, t1 = y1 - v.top;
  const half: Pt[] = [[across(v.inner, t0), t0], ...v.inner.filter(([, y]) => y > t0 + 1 && y < t1 - 1), [across(v.inner, t1), t1]];
  const r = [0, ...half.slice(1).map(() => ROUND - WALL * 0.5)];
  return poly(both(v, half), [...r, ...[...r].reverse()]);
}

/** The part of the wall and the foot below y: what of the glass stands before the table. */
function footing(v: Vessel, y: number): string {
  const cut = (half: Pt[]): Pt[] => [[across(half, y - v.top), y - v.top], ...half.filter((p) => p[1] > y - v.top + 1)];
  const outer = cut(v.half), hollow = cut(v.inner);
  const r = outer.map((_, i) => (i ? ROUND : 0)), q = hollow.map((_, i) => (i ? ROUND - WALL * 0.5 : 0));
  return poly(both(v, outer), [...r, ...[...r].reverse()]) + poly([...both(v, hollow)].reverse(), [...q, ...[...q].reverse()]);
}

/** Two slanted panes of light, cut by the inner wall. */
function slants(v: Vessel, hollow: string, shine: string): Mark[] {
  const h = v.foot - BASE - v.top, out: Mark[] = [];
  for (const [a, b] of [[0.3, 0.62], [0.7, 0.78]]) {
    const c0 = v.top + h * a * 1.2 + v.axis - 60, c1 = v.top + h * b * 1.2 + v.axis - 60, y0 = v.top, y1 = v.foot;
    out.push(shape(poly([[c0 - y0, y0], [c1 - y0, y0], [c1 - y1, y1], [c0 - y1, y1]]), shine, -1, [v.axis, v.foot], { span: 1, alpha: 0.2, clip: hollow }));
  }
  return out;
}

/** The lit side: a line of light inside the thickness of the wall, that breaks where the water begins. */
function lit(v: Vessel, shine: string): Mark[] {
  const piece = (y0: number, y1: number): Mark => {
    const ps: Pt[] = [y0, ...v.half.map((p) => p[1]).filter((y) => y > y0 + 1 && y < y1 - 1), y1].map((y): Pt => [v.axis - (across(v.half, y) + across(v.inner, y)) / 2, v.top + y]);
    return shape(poly(ps, ROUND, false), "none", -1, [v.axis, v.foot], { span: 1, cased: shine, casing: 2.5 });
  };
  const wl = v.waterline - v.top, start = Math.max(60, wl * 0.45);
  return [piece(start, wl - 10), piece(wl + 10, wl + 34)];
}
