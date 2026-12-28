// Where the line goes. It leaves the opening's call, passes every work in that work's own medium, crosses the row, and
// ends as a rule under the last title, in one piece. Everything is measured from the works themselves, so it follows
// whatever size and shape they are laid out in: beside their words, or stacked, when it keeps to the margins.
//
// The row slides under a page that scrolls, so the line is laid in three legs: down the page, along the row, and home.
// They meet at the row's top and bottom edges. Those lie at the window's own edges for as long as the row slides, so
// nobody sees two legs part.

import { Path, type Walk } from "./path.ts";
import type { Stretch } from "./ribbon.ts";

export type Box = { x: number; y: number; r: number; b: number; w: number; h: number };

export type Places = {
  width: number;
  margin: number; // the page's own, at each side
  stacked: boolean; // whether the works lie under their words, as wide as the page
  row: Box;
  // The row's strip as the line meets it: how far down it the works start, how tall it is, how far left it has slid by the
  // time the row lets go, and the spans its works take. Null where the strip is swiped, which would clip the line.
  strip: { top: number; h: number; slid: number; works: readonly { x: number; r: number }[] } | null;
  call: Box;
  cut: Box;
  moments: Box;
  mesh: Box;
  assembly: Box;
  cabinet: Box;
  garden: Box; // the words of its title
};

export type Leg = { walk: Walk; stretches: Stretch[] };
export type Route = { down: Leg; along: Leg | null; home: Leg };

const grown = (o: Box, d: number): Box => ({ x: o.x - d, y: o.y - d, r: o.r + d, b: o.b + d, w: o.w + 2 * d, h: o.h + 2 * d });
// A stretch that carries on over the end of its leg runs on by this much, so that it does not die away there.
const ON = 200;
// How far the line keeps from the top of the window along the row, clear of the bar.
const BAR = 80;

export function route(places: Places): Route {
  const { width, margin, stacked, row, strip, garden } = places;
  const v = width / 100;
  const inset = margin * 0.45;
  const sheet = grown(places.assembly, stacked ? inset : 18);
  const lane = { left: stacked ? margin - inset : sheet.x, right: Math.min(32, inset) };
  const rule = garden.b + 3;
  // Along the row it runs midway between the bar and the works where there is not room to clear both.
  const y = strip ? Math.max(Math.min(BAR, strip.top - 20), strip.top - 46) : 0;
  const meet = {
    top: Math.max(row.y, Math.min(places.cabinet.b - 24, strip ? row.y + y - 44 : row.y)),
    bottom: Math.min(row.b, rule - 90),
  };
  const start = down(places, sheet, meet.top);

  if (!strip) {
    return { down: start, along: null, home: home(new Path(lane.left, meet.top).line(lane.left, meet.bottom), garden, v, 160) };
  }
  const { works } = strip;
  const last = works.at(-1)!.r;
  return {
    down: start,
    along: along(works, { x: lane.left, y: meet.top - row.y }, { x: last + lane.right, y: strip.h - (row.b - meet.bottom) }, y),
    // It sets out a little early: the row's edge falls between pixels, and would show as a gap.
    home: home(new Path(row.x + last + lane.right - strip.slid, meet.bottom - 3), garden, v),
  };
}

// Down the page: crayon, a graver round the film, a thread the tiles hang from, blown glass, crayon again round the sheet,
// and beads along the openings of the cabinet, let down at the left to the row.
function down({ width, stacked, margin, ...works }: Places, sheet: Box, end: number): Leg {
  const { call, moments } = works;
  const v = width / 100;
  const inset = margin * 0.45;
  const [cut, mesh] = [grown(works.cut, stacked ? inset : 14), grown(works.mesh, stacked ? inset : 16)];
  const path = new Path(call.r + 5, call.b + 2);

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

  // To the tiles, which hang from it: pinned at each one's corner, it sags a little between them.
  const hang = moments.y - (stacked ? 12 : 20);
  const sag = stacked ? 6 : 10;
  path.mark("thread");
  if (stacked) path.corners([[cut.x, hang], [moments.x + 24, hang]], 18);
  else path.curve(cut.x - 11 * v, cut.b + 6 * v, moments.x - 5 * v, moments.y - 9 * v, moments.x - 2.2 * v, hang);
  for (let k = 0; k < 3; k++) {
    const from = k ? moments.x + (moments.w * k) / 3 : path.at[0];
    const to = moments.x + (moments.w * (k + 1)) / 3 - (stacked && k === 2 ? 24 : 0);
    path.curve(from + (to - from) * 0.3, hang + sag, to - (to - from) * 0.3, hang + sag, to, hang);
  }

  // Down the right-hand side and round the glass.
  if (stacked) {
    path.corners([[mesh.r, hang], [mesh.r, moments.y + 30]], 18).mark("glass").corners([[mesh.r, mesh.y], [mesh.x, mesh.y], [mesh.x, mesh.b], [mesh.r, mesh.b], [mesh.r, mesh.b + 70]], 26);
  } else {
    const drop = Math.max(5.4 * v, 80);
    const edge = Math.min(width - 26, Math.max(cut.r, mesh.r) + 30);
    path
      .curve(moments.r + 9 * v, moments.y - 34, edge - 5 * v, moments.y - 30, edge - 1.4 * v, moments.y + 3 * v)
      .mark("glass")
      .curve(edge + 0.6 * v, moments.y + 9 * v, edge, mesh.y - 12 * v, edge, mesh.y - 6 * v)
      .curve(edge, mesh.y - 1.2 * v, mesh.r - v, mesh.y, mesh.r - 5 * v, mesh.y)
      .corners([[mesh.x, mesh.y], [mesh.x, mesh.b], [mesh.r - 60, mesh.b]], 34)
      .curve(mesh.r + 2.4 * v, mesh.b, mesh.r + 2.4 * v, mesh.b + drop, mesh.r - 7 * v, mesh.b + drop);
  }

  path.mark("crayon");
  const cabinet = grown(works.cabinet, stacked ? inset : 17);
  if (stacked) {
    path
      .corners([[sheet.r, sheet.y], [sheet.x, sheet.y], [sheet.x, sheet.b], [sheet.r, sheet.b], [sheet.r, sheet.b + 90]], 22)
      .mark("beads")
      .corners([[cabinet.r, cabinet.y], [cabinet.x, cabinet.y], [cabinet.x, end]], 26);
  } else {
    path
      .curve(mesh.r - 16 * v, path.at[1], sheet.r + 7 * v, sheet.y, sheet.r - 20, sheet.y)
      .corners([[sheet.x, sheet.y], [sheet.x, sheet.b], [sheet.r, sheet.b]], 26)
      .curve(sheet.r + 9 * v, sheet.b, cabinet.r - 20 * v, sheet.b + 6, cabinet.r - 7 * v, sheet.b + 6)
      .mark("beads")
      .curve(cabinet.r + 2.6 * v, sheet.b + 6, cabinet.r + 2.6 * v, cabinet.y, cabinet.r - 7 * v, cabinet.y)
      .corners([[cabinet.x, cabinet.y], [cabinet.x, cabinet.y + cabinet.h * 0.7]], 34)
      .curve(cabinet.x, cabinet.y + cabinet.h * 0.98, sheet.x, cabinet.y + cabinet.h * 0.72, sheet.x, end);
  }

  const walk = path.walk();
  const { burin, thread, glass, crayon, beads } = walk.marks;
  return {
    walk,
    stretches: [
      { hand: "crayon", from: 0, to: burin },
      { hand: "burin", from: burin, to: thread },
      { hand: "thread", from: thread, to: glass },
      { hand: "glass", from: glass, to: crayon },
      { hand: "crayon", from: crayon, to: beads },
      { hand: "beads", from: beads, to: walk.length + ON },
    ],
  };
}

// From wherever `path` has come to, to end as a rule under the last title. The beads may run on into it, by `strung` px.
function home(path: Path, garden: Box, v: number, strung = 0): Leg {
  const [middle, half, y] = [garden.x + garden.w / 2, garden.w / 2 + 20, garden.b + 3];
  const [x, from] = path.at;
  const side = x > middle ? half : -half;
  const near = middle + side;
  const walk = path
    .curve(x, from + (y - from) * 0.8, near + (x - near) * 0.5, y - 0.6 * v, near, y)
    .curve(middle + side * 0.3, y - 3, middle - side * 0.4, y + 3, middle - side, y)
    .walk();
  const drawn: Stretch = { hand: "crayon", from: strung || -ON, to: walk.length };
  return { walk, stretches: strung ? [{ hand: "beads", from: -ON, to: strung }, drawn] : [drawn] };
}

// Each work in the row has its stretch of the line in its own medium: Patch is sewn, Zoom engraved, Characters set in
// letters, Collage cut from stamp paper, Portraits drawn, and Monoline in leaf.
const ALONG: Stretch["hand"][] = ["thread", "burin", "letters", "paper", "crayon", "stem"];
// How many times the paper folds across its work.
const FOLDS = 5;

// Along the row, `y` px below its top: in down the left-hand side, over the `works`, and out down the right.
function along(works: readonly { x: number; r: number }[], from: { x: number; y: number }, to: { x: number; y: number }, y: number): Leg {
  const turn = 36; // of the first and last work, given to the corners
  const path = new Path(from.x, from.y).corners([[from.x, y], [works[0].x + turn, y]], 26);
  const hands = works.map((_, i) => ALONG[i % ALONG.length]);
  works.forEach((work, i) => {
    const x = i ? work.x : work.x + turn;
    const r = i < works.length - 1 ? work.r : work.r - turn;
    const w = r - x;
    if (i) path.line((works[i - 1].r + x) / 2, y).mark(`${i}`).line(x, y);
    else path.mark("0");
    if (hands[i] === "paper") {
      for (let k = 1; k <= FOLDS; k++) {
        path.line(x + (w * k) / FOLDS, y);
        if (k < FOLDS) path.mark(`fold ${k}`);
      }
    } else path.curve(x + w * 0.33, y - 4, x + w * 0.66, y + 4, r, y);
  });
  const walk = path.mark("out").corners([[to.x, y], [to.x, to.y]], 26).walk();
  const { marks, length } = walk;
  const folds = Object.entries(marks).flatMap(([name, s]) => (name.startsWith("fold") ? [s] : []));
  return {
    walk,
    stretches: [
      { hand: "beads", from: -ON, to: marks["0"] },
      ...hands.map((hand, i) => ({ hand, from: marks[i], to: marks[i + 1] ?? marks.out, stitched: hand === "thread", ...(hand === "paper" && { folds }) })),
      { hand: "crayon", from: marks.out, to: length + ON },
    ],
  };
}
