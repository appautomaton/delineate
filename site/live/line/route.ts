// Where the line goes. It leaves the opening's call, passes every work in that work's own medium, and ends as a rule under
// the last title, in one piece. Everything is measured from the works themselves, so it follows whatever size and shape
// they are laid out in: beside their words, or stacked, when it keeps to the margins.
//
// The first six works have a way of their own: round the film, over Moments and Mesh Gradient, which share a row, and round
// the sheet, the cabinet and the type card. The other small ones stand in rows too, two or three to each, and the line reads them as a page
// is read: across the top of each work from left to right, down the right-hand margin, and back over the bare paper to the
// start of the next row.

import type { Box } from "../place.ts";
import { Path, type Walk } from "./path.ts";
import type { Stretch } from "./ribbon.ts";

/** A row of small works, from the top of what is in it to the bottom, words and all. */
export type Row = { top: number; bottom: number; works: readonly { name: string; box: Box }[] };

export type Places = {
  width: number;
  margin: number; // the page's own, at each side
  stacked: boolean; // whether the works lie under their words, as wide as the page
  call: Box;
  cut: Box;
  low: Row; // Moments and Mesh Gradient
  assembly: Box;
  cabinet: Box;
  ductus: Box;
  rows: readonly Row[];
  garden: Box; // the words of its title
};

/** Where the line first comes up to a work, and how far along it that is. */
export type Touch = { name: string; s: number; x: number; y: number };
export type Route = { walk: Walk; stretches: Stretch[]; touches: Touch[] };

const grown = (o: Box, d: number): Box => ({ x: o.x - d, y: o.y - d, r: o.r + d, b: o.b + d, w: o.w + 2 * d, h: o.h + 2 * d });
// How near the line comes to a work before it has reached it, in px.
const NEAR = 40;

// Each small work has its stretch of the line in its own medium: Patch is sewn, Zoom engraved, Characters set in letters,
// Collage cut from stamp paper, Portraits drawn, and Monoline in leaf.
const HANDS: Record<string, Stretch["hand"]> = { patch: "thread", zoom: "burin", characters: "letters", collage: "paper", portraits: "crayon", monoline: "stem" };
// Letters would hang upside down on the way back, and folded paper lies flat on its work: these end where the work does.
const STOPS = new Set<Stretch["hand"]>(["letters", "paper"]);
// How many times the paper folds across its work.
const FOLDS = 5;

export function route(places: Places): Route {
  const { width, margin, stacked, rows, garden } = places;
  const v = width / 100;
  const inset = margin * 0.45;
  const sheet = grown(places.assembly, stacked ? inset : 18);
  const lane = { left: stacked ? margin - inset : sheet.x, right: width - margin + Math.min(32, inset) };
  const rise = stacked ? 13 : 24; // how far over a small work the line passes

  const path = new Path(places.call.r + 5, places.call.b + 2);
  down(path, places, sheet, lane.right, rows[0].top - rise - 70);
  const strung = along(path, rows, lane, rise, garden.b - 60);
  home(path, garden, v);

  const walk = path.walk();
  const { burin, thread, glass, crayon, beads, nib } = walk.marks;
  const hands: Stretch[] = [
    { hand: "crayon", from: 0, to: burin },
    { hand: "burin", from: burin, to: thread },
    { hand: "thread", from: thread, to: glass },
    { hand: "glass", from: glass, to: crayon },
    { hand: "crayon", from: crayon, to: beads },
    { hand: "beads", from: beads, to: nib },
    { hand: "nib", from: nib, to: walk.length, wide: Math.min(6.6, (places.ductus.x - lane.left) * 0.45) },
  ];
  for (const { hand, mark, folds } of strung) {
    const from = walk.marks[mark];
    hands.at(-1)!.to = from;
    hands.push({ hand, from, to: walk.length, stitched: hand === "thread", ...(folds && { folds: folds.map((f) => walk.marks[f]) }) });
  }

  const { cut, low, assembly, cabinet, ductus } = places;
  const works = [...Object.entries({ cut, assembly, cabinet, ductus }).map(([name, box]) => ({ name, box })), ...[low, ...rows].flatMap((row) => row.works)];
  const touches = works.map(({ name, box }): Touch => {
    const o = grown(box, NEAR);
    const { s, x, y } = walk.steps.find((p) => p.x > o.x && p.x < o.r && p.y > o.y && p.y < o.b) ?? walk.steps.at(-1)!;
    return { name, s, x, y };
  });
  return { walk, stretches: hands, touches: touches.sort((a, b) => a.s - b.s) };
}

// The first six: crayon, a graver round the film, a thread the controls hang from, blown glass over the plates and down the
// right-hand side at `right`, crayon again round the sheet, beads along the openings of the cabinet, let down at the left, and
// a broad nib round the type card and back to the left, as far down as `end`.
function down(path: Path, { width, stacked, margin, call, low, ...works }: Places, sheet: Box, right: number, end: number): void {
  const [{ box: moments }, { box: mesh }] = low.works;
  const v = width / 100;
  const inset = margin * 0.45;
  const cut = grown(works.cut, stacked ? inset : 14);

  // The way to the film's corner, and round it.
  if (stacked) {
    const y = call.b + Math.min(90, (cut.y - call.b) * 0.3);
    path.curve(call.r + 84, call.b - 12, call.r + 92, call.b + 40, call.x + call.w * 0.62, call.b + 42).curve(cut.x + 18, call.b + 44, cut.x, y, cut.x, y + 60).line(cut.x, cut.y - 40);
  } else {
    path
      .curve(call.r + 9 * v, call.b - 6, call.r + 17 * v, call.b + 3 * v, call.r + 20 * v, call.b + 9 * v)
      .curve(call.r + 23 * v, call.b + 15 * v, cut.x - 7 * v, cut.y, cut.x - 34, cut.y);
  }
  path.mark("burin").line(cut.x, cut.y);
  if (stacked) path.corners([[cut.x, cut.y], [cut.r, cut.y], [cut.r, cut.b], [cut.x, cut.b], [cut.x, cut.b + 60]], 0);
  else {
    path
      .corners([[cut.r, cut.y], [cut.r, cut.b], [cut.x, cut.b], [cut.x, cut.b - 3 * v]], 0)
      .curve(cut.x, cut.b - 6 * v, cut.x - 5 * v, cut.b - 5 * v, cut.x - 7 * v, cut.b - v);
  }

  // To the controls, which hang from it: pinned between each place and the next, it sags a little over each. There are as many
  // places as moments/card.ts finds room for.
  const over = stacked ? 12 : 18;
  const hang = moments.y - over;
  const pins = Math.max(1, Math.min(4, Math.round(moments.w / (moments.h * 0.9))));
  path.mark("thread");
  if (stacked) path.corners([[cut.x, hang], [moments.x + 24, hang]], 18);
  else path.curve(cut.x - 11 * v, cut.b + 6 * v, moments.x - 5 * v, moments.y - 9 * v, moments.x - 1.4 * v, hang);
  for (let k = 0; k < pins; k++) {
    const from = path.at[0];
    const to = moments.x + (moments.w * (k + 1)) / pins;
    const sag = Math.min(10, (to - from) * 0.05);
    path.curve(from + (to - from) * 0.3, hang + sag, to - (to - from) * 0.3, hang + sag, to, hang);
  }

  // Down between the two, over the plates in glass, and down past their words.
  const middle = (moments.r + mesh.x) / 2;
  const y = mesh.y - over;
  const turn = Math.min(26, (mesh.x - moments.r) / 2);
  const past = low.bottom - 40;
  path.corners([[middle, hang], [middle, (hang + y) / 2]], turn).mark("glass").corners([[middle, y], [mesh.x + 1, y]], turn).corners([[right, y], [right, past]], 26);

  path.mark("crayon");
  const cabinet = grown(works.cabinet, stacked ? inset : 17);
  const ductus = grown(works.ductus, stacked ? inset : 18);
  if (stacked) {
    path
      .corners([[sheet.r, sheet.y], [sheet.x, sheet.y], [sheet.x, sheet.b], [sheet.r, sheet.b], [sheet.r, sheet.b + 90]], 22)
      .mark("beads")
      .corners([[cabinet.r, cabinet.y], [cabinet.x, cabinet.y], [cabinet.x, cabinet.b + 50]], 26);
  } else {
    path
      .curve(right, past + (sheet.y - past) * 0.8, sheet.r + 14 * v, sheet.y, sheet.r - 20, sheet.y)
      .corners([[sheet.x, sheet.y], [sheet.x, sheet.b], [sheet.r, sheet.b]], 26)
      .curve(sheet.r + 9 * v, sheet.b, cabinet.r - 20 * v, sheet.b + 6, cabinet.r - 7 * v, sheet.b + 6)
      .mark("beads")
      .curve(cabinet.r + 2.6 * v, sheet.b + 6, cabinet.r + 2.6 * v, cabinet.y, cabinet.r - 7 * v, cabinet.y)
      .corners([[cabinet.x, cabinet.y], [cabinet.x, cabinet.y + cabinet.h * 0.7]], 34)
      .curve(cabinet.x, cabinet.y + cabinet.h * 0.98, ductus.x, cabinet.y + cabinet.h * 0.72, ductus.x, ductus.y - 56);
  }
  // There is room for a corner under the card, however near the first row stands.
  path.mark("nib").corners([[ductus.x, ductus.y], [ductus.r, ductus.y], [ductus.r, ductus.b], [ductus.x, ductus.b], [ductus.x, Math.max(end, ductus.b + 30)]], 26);
}

// Along the rows. Each hand takes over in the bare paper before its work, and where the last work of a row has a hand that
// goes no further, the crayon takes the line back. Returns who draws from which mark on.
function along(path: Path, rows: readonly Row[], lane: { left: number; right: number }, rise: number, end: number): { hand: Stretch["hand"]; mark: string; folds?: string[] }[] {
  const strung: { hand: Stretch["hand"]; mark: string; folds?: string[] }[] = [];
  const turn = 36; // of a row's first work, given to the corner
  rows.forEach(({ bottom, works }, r) => {
    works.forEach(({ name, box }, i) => {
      const y = box.y - rise;
      const hand = HANDS[name];
      const x = i ? box.x : box.x + turn;
      if (i) {
        // Down between the two, to where the next one stands.
        const before = works[i - 1].box;
        const [middle, high] = [(before.r + box.x) / 2, before.y - rise];
        path.corners([[middle, high], [middle, (high + y) / 2]], Math.min(26, (box.x - before.r) / 2)).mark(name).corners([[middle, y], [x, y]], Math.min(26, (box.x - before.r) / 2));
      } else if (!r && path.at[1] < y - 100) path.mark(name).corners([[lane.left, y], [x, y]], 26);
      else path.corners([[lane.left, y], [x, y]], 26).mark(name);
      const w = box.r - x;
      const folds: string[] = [];
      if (hand === "paper") {
        for (let k = 1; k <= FOLDS; k++) {
          path.line(x + (w * k) / FOLDS, y);
          if (k < FOLDS) {
            folds.push(`${name} fold ${k}`);
            path.mark(folds.at(-1)!);
          }
        }
      } else path.curve(x + w * 0.33, y - 4, x + w * 0.66, y + 4, box.r, y);
      strung.push({ hand, mark: name, ...(folds.length && { folds }) });
      if (i === works.length - 1 && STOPS.has(hand)) {
        path.mark(`${name} done`);
        strung.push({ hand: "crayon", mark: `${name} done` });
      }
    });

    // Down the right-hand margin; and back over the bare paper in one long stroke, as a pen is brought back to begin a line.
    const next = rows[r + 1];
    const y = path.at[1];
    if (next) {
      const { left, right } = lane;
      const gap = next.top - bottom;
      const from = Math.max(works.at(-1)!.box.b + 8, bottom - 6);
      const to = bottom + gap * (next.works[0].box.y > next.top + 40 ? 0.85 : 0.62);
      path.corners([[right, y], [right, from]], 26).curve(right, from + gap * 0.6, left, bottom + gap * 0.22, left, to);
    } else {
      path.corners([[lane.right, y], [lane.right, Math.min(end, bottom)]], 26).mark("home");
      strung.push({ hand: "crayon", mark: "home" });
    }
  });
  return strung;
}

// From wherever `path` has come to, to end as a rule under the last title.
function home(path: Path, garden: Box, v: number): void {
  const [middle, half, y] = [garden.x + garden.w / 2, garden.w / 2 + 20, garden.b + 3];
  const [x, from] = path.at;
  const near = middle + half;
  path.curve(x, from + (y - from) * 0.8, near + (x - near) * 0.5, y - 0.6 * v, near, y).curve(middle + half * 0.3, y - 3, middle - half * 0.4, y + 3, middle - half, y);
}
