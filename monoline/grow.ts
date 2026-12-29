// A card grows as a line is opened: every stem sets out from the foot of the vessel at one speed, a
// bundle turns its corners together, and what stands on a line opens as the line passes it, in order.
// The hero opens slowly from the moment its stem arrives and is the last to be done; then it lets one
// petal fall. Growing has one number, `front`, how far the lines have come, and a card is a picture of
// it, so taking a card back is the same journey made the other way, faster.
//
// Each plant is drawn on its own. While it grows it is drawn afresh; once whole it is kept as a picture
// and only laid down, so a frame costs what is moving and no more.

import { type Arrangement, H, HORIZON, vase, W, type Stand } from "./arrange.ts";
import { ink } from "./palette.ts";
import type { Mark } from "./pen.ts";
import { finish, press } from "./press.ts";

const SPEED = 0.64;       // how far the front goes in a millisecond, in card units: a pace, the same on every card
const AWAY = 280, STOP = 620;  // ms in which it gathers speed, and in which it comes to rest
const LAST = 260;         // how far the front goes between the last of the others being done and the hero
const FALL = 620;         // and while the petal falls

type Layer = { marks: Mark[]; begins: number; ends: number; kept?: HTMLCanvasElement };
export type Scene = {
  stand: Stand;
  vase: ReturnType<typeof vase>;
  plants: Layer[];
  /** The front at which all is done, and how long it takes to come there. */
  length: number;
  ms: number;
};

export function scene(a: Arrangement): Scene {
  const others = Math.max(...a.planted.filter((p) => p.part !== "hero").map((p) => finish(p.marks)));
  const plants = a.planted.map(({ part, marks, arrives, fallen }): Layer => {
    if (part === "hero") {
      const slow = Math.max(1, (others + LAST - arrives) / (finish(marks) - arrives));
      for (const m of marks) {
        if (m.at < arrives) continue;
        m.at = arrives + (m.at - arrives) * slow;
        if (m.kind === "run") m.rate /= slow;
        else m.span *= slow;
      }
      const done = finish(marks);
      for (const m of fallen) if (m.kind === "shape") Object.assign(m, { at: done, span: FALL });
      marks = [...marks, ...fallen];
    }
    return { marks, begins: marks.reduce((t, m) => Math.min(t, m.at), Infinity), ends: finish(marks) };
  });
  const length = Math.max(...plants.map((p) => p.ends));
  return { stand: a.stand, vase: vase(a.stand, a.planted.flatMap((p) => p.standing)), plants, length, ms: length / SPEED + (AWAY + STOP) / 2 };
}

/** Where the front is at a moment of the growing: away gently, at one pace, and gently to a stand. */
export function frontAt(s: Scene, ms: number): number {
  const left = s.ms - ms;
  if (left <= 0) return s.length;
  if (ms < AWAY) return (SPEED * ms * ms) / (2 * AWAY);
  if (left < STOP) return s.length - (SPEED * left * left) / (2 * STOP);
  return SPEED * (ms - AWAY / 2);
}

/** The card with its front at `front`. `shown` picks layers, for judging one alone; `rise` shows that much of the vessel. */
export function draw(c: CanvasRenderingContext2D, s: Scene, front: number, { rise = 1, shown = () => true }: { rise?: number; shown?: (layer: string) => boolean } = {}): void {
  const { stand: { setting }, vase: v } = s, size = c.canvas.width / W;
  const part = (name: string, marks: Mark[], at = Infinity) => shown(name) && press(c, marks, at);
  c.setTransform(size, 0, 0, size, 0, 0);
  c.fillStyle = ink(setting.paper);
  c.fillRect(0, 0, W, H);
  if (shown("table")) {
    c.fillStyle = ink(setting.table);
    c.fillRect(0, HORIZON, W, H - HORIZON);
  }
  part("light", v.light, rise < 1 ? rise * 900 : Infinity);
  c.save();
  if (rise < 1) {
    c.beginPath();
    c.rect(0, mixed(H - 110, v.top - 10, rise), W, H);
    c.clip();
  }
  part("glass back", v.back);
  part("stems", v.stems, front);
  part("water", v.water);
  part("glass front", v.front);
  c.restore();
  for (const p of s.plants) if (shown("plants") && front > p.begins) lay(c, p, front, size);
}
const mixed = (a: number, b: number, k: number) => a + (b - a) * k;

function lay(c: CanvasRenderingContext2D, p: Layer, front: number, size: number): void {
  if (front < p.ends) return press(c, p.marks, front);
  if (p.kept?.width !== c.canvas.width) {
    p.kept = document.createElement("canvas");
    p.kept.width = c.canvas.width;
    p.kept.height = c.canvas.height;
    const k = p.kept.getContext("2d")!;
    k.setTransform(size, 0, 0, size, 0, 0);
    press(k, p.marks);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(p.kept, 0, 0);
  c.setTransform(size, 0, 0, size, 0, 0);
}

/** Lets go of the pictures kept of its plants. */
export const rest = (s: Scene): void => s.plants.forEach((p) => delete p.kept);

/**
 * One empty vessel on its way to being the next, `k` of the way: every point of its outline, its water and
 * its place on the table go over together, and the next card's colours come in behind an edge at 45 degrees,
 * so for a moment one bottle stands in two posters.
 */
export function turn(c: CanvasRenderingContext2D, from: Stand, to: Stand, k: number): void {
  const go = (a: number, b: number) => mixed(a, b, k);
  const shape = { axis: go(from.axis, to.axis), water: go(from.water, to.water), half: from.half.map(([x, y], i) => [go(x, to.half[i][0]), go(y, to.half[i][1])] as const) };
  const size = c.canvas.width / W, edge = (W + H) * k;
  for (const [side, setting] of [[0, from.setting], [1, to.setting]] as const) {
    c.setTransform(size, 0, 0, size, 0, 0);
    c.save();
    c.beginPath();
    // the next card lies above and to the left of the line x + y = edge
    const ps = side ? [[0, 0], [edge, 0], [0, edge]] : [[edge, 0], [W + H, 0], [W + H, H], [0, W + H], [0, edge]];
    ps.forEach(([x, y]) => c.lineTo(x, y));
    c.clip();
    draw(c, { stand: { ...shape, setting }, vase: vase({ ...shape, setting }), plants: [], length: 0, ms: 0 }, 0);
    c.restore();
  }
}
