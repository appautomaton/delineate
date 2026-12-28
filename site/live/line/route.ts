// Where the line goes. It leaves the opening's call, passes every work in that work's own medium, crosses the row, and
// comes back to end as a rule under the last title. Everything is measured from the works themselves, so it follows
// whatever size and shape they are laid out in.

import { Path, type Walk } from "./path.ts";
import type { Stretch } from "./ribbon.ts";

export type Box = { x: number; y: number; r: number; b: number; w: number; h: number };

export type Places = {
  width: number;
  screen: number; // the window's height
  runs: boolean; // whether the row slides sideways through a pinned screen
  call: Box;
  cut: Box;
  moments: Box;
  mesh: Box;
  assembly: Box;
  row: Box;
  garden: Box; // the words of its title
};

export type Leg = { walk: Walk; stretches: Stretch[] };

const grown = (o: Box, d: number): Box => ({ x: o.x - d, y: o.y - d, r: o.r + d, b: o.b + d, w: o.w + 2 * d, h: o.h + 2 * d });

/** Down the page: crayon, a graver round the film, a thread the tiles hang from, blown glass, and crayon again, off the
    page's left edge. */
export function down(places: Places): Leg {
  const { width, call, moments } = places;
  const [cut, mesh, sheet] = [grown(places.cut, 14), grown(places.mesh, 16), grown(places.assembly, 18)];
  const v = width / 100;
  const edge = Math.min(width - 26, Math.max(cut.r, mesh.r) + 30); // the lane down the right-hand side
  const path = new Path(call.r + 5, call.b + 2)
    .curve(call.r + 9 * v, call.b - 6, call.r + 17 * v, call.b + 3 * v, call.r + 20 * v, call.b + 9 * v)
    .curve(call.r + 23 * v, call.b + 15 * v, cut.x - 7 * v, cut.y, cut.x - 34, cut.y)
    .mark("burin")
    .line(cut.x, cut.y)
    .corners([[cut.r, cut.y], [cut.r, cut.b], [cut.x, cut.b], [cut.x, cut.b - 3 * v]], 0)
    .curve(cut.x, cut.b - 6 * v, cut.x - 5 * v, cut.b - 5 * v, cut.x - 7 * v, cut.b - v)
    .mark("thread")
    .curve(cut.x - 11 * v, cut.b + 6 * v, moments.x - 5 * v, moments.y - 9 * v, moments.x - 2.2 * v, moments.y - 20);
  // Hung from a pin at each tile's corner, it sags a little between them.
  for (let k = 0; k < 3; k++) {
    const [a, b] = [moments.x + (moments.w * k) / 3, moments.x + (moments.w * (k + 1)) / 3];
    path.curve(a + (b - a) * 0.3, moments.y - 10, b - (b - a) * 0.3, moments.y - 10, b, moments.y - 20);
  }
  path
    .curve(moments.r + 9 * v, moments.y - 34, edge - 5 * v, moments.y - 30, edge - 1.4 * v, moments.y + 3 * v)
    .mark("glass")
    .curve(edge + 0.6 * v, moments.y + 9 * v, edge, mesh.y - 12 * v, edge, mesh.y - 6 * v)
    .curve(edge, mesh.y - 1.2 * v, mesh.r - v, mesh.y, mesh.r - 5 * v, mesh.y)
    .corners([[mesh.x, mesh.y], [mesh.x, mesh.b], [mesh.r - 60, mesh.b]], 34)
    .curve(mesh.r + 2 * v, mesh.b, mesh.r + v, mesh.b + 5 * v, mesh.r - 7 * v, mesh.b + 5 * v)
    .mark("crayon")
    .curve(mesh.r - 16 * v, mesh.b + 5 * v, sheet.r + 7 * v, sheet.y, sheet.r - 20, sheet.y)
    .corners([[sheet.x, sheet.y], [sheet.x, sheet.y + sheet.h * 0.55]], 26)
    .curve(sheet.x, sheet.y + sheet.h * 0.8, sheet.x - 2 * v, sheet.y + sheet.h * 0.84, -60, sheet.y + sheet.h * 0.86);
  const walk = path.walk();
  const { burin, thread, glass, crayon } = walk.marks;
  return {
    walk,
    stretches: [
      { hand: "crayon", from: 0, to: burin },
      { hand: "burin", from: burin, to: thread },
      { hand: "thread", from: thread, to: glass },
      { hand: "glass", from: glass, to: crayon },
      { hand: "crayon", from: crayon, to: walk.length },
    ],
  };
}

/** In again from the right, below the row, to end under the last title. */
export function home({ width, screen, runs, row, garden }: Places): Leg {
  const v = width / 100;
  const from = row.b - (runs ? screen * 0.16 : 0);
  const [middle, half, y] = [garden.x + garden.w / 2, garden.w / 2 + 20, garden.b + 3];
  const walk = new Path(width + 60, from)
    .curve(width - 9 * v, from, width - 6 * v, y - 6 * v, width - 20 * v, y - 3.2 * v)
    .curve(width - 29 * v, y - 1.2 * v, middle + half + 7 * v, y - 1, middle + half, y)
    .curve(middle + half * 0.3, y - 3, middle - half * 0.4, y + 3, middle - half, y)
    .walk();
  return { walk, stretches: [{ hand: "crayon", from: 0, to: walk.length }] };
}

// Each work in the row has its stretch of the line in its own medium: Patch is sewn, Zoom engraved, Characters set in
// letters, Collage cut from stamp paper, Portraits drawn, and Monoline in leaf.
const ALONG: Stretch["hand"][] = ["thread", "burin", "letters", "paper", "crayon", "stem"];
// How many times the paper folds across its work.
const FOLDS = 5;

/** Along the row, `y` px down its canvas: `works` are the spans the works take, `width` the row's own. */
export function along(works: readonly { x: number; r: number }[], width: number, y: number): Leg {
  const path = new Path(-70, y + 26);
  const hands = works.map((_, i) => ALONG[i % ALONG.length]);
  works.forEach(({ x, r }, i) => {
    const w = r - x;
    if (i) path.line((works[i - 1].r + x) / 2, y).mark(`${i}`).line(x, y);
    else path.mark("0").curve(-20, y + 26, x - 40, y, x, y);
    if (hands[i] === "paper") {
      for (let k = 1; k <= FOLDS; k++) {
        path.line(x + (w * k) / FOLDS, y);
        if (k < FOLDS) path.mark(`fold ${k}`);
      }
    } else path.curve(x + w * 0.33, y - 4, x + w * 0.66, y + 4, r, y);
  });
  path.curve(works.at(-1)!.r + 60, y - 6, width - 10, y + 20, width + 80, y + 12);
  const walk = path.walk();
  const { marks, length } = walk;
  const folds = Object.entries(marks).flatMap(([name, s]) => (name.startsWith("fold") ? [s] : []));
  return {
    walk,
    stretches: hands.map((hand, i) => ({ hand, from: marks[i], to: marks[i + 1] ?? length, stitched: hand === "thread", ...(hand === "paper" && { folds }) })),
  };
}
