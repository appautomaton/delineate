// A path as the line needs it: built from straight runs and curves in the page's own px, named where the hand changes,
// and then taken in even steps, each knowing its direction and how far along it lies.

type XY = readonly [number, number];

/** A step along the path: where it is, which way it goes, and how far along. */
export type Step = { s: number; x: number; y: number; tx: number; ty: number };
/** A step of the ribbon's mesh; `mitre` widens it round a sharp corner. */
export type Rib = Step & { mitre: number };
export type Walk = { steps: Step[]; ribs: Rib[]; length: number; marks: Record<string, number> };

// The length of a step, in px.
export const STEP = 3;
// How far either side of a sharp corner the ribbon takes in one move, so its inner side never folds over itself.
const REACH = 24;

const apart = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export class Path {
  readonly #points: XY[];
  readonly #marks: [string, number][] = [];
  readonly #corners: number[] = [];

  constructor(x: number, y: number) {
    this.#points = [[x, y]];
  }

  /** The place the pen has reached. */
  get at(): XY {
    return this.#points.at(-1)!;
  }

  /** Names that place. */
  mark(name: string): this {
    this.#marks.push([name, this.#points.length - 1]);
    return this;
  }

  line(x: number, y: number): this {
    const from = this.#points.at(-1)!;
    const n = Math.max(1, Math.ceil(apart(from, [x, y]) / STEP));
    for (let i = 1; i <= n; i++) this.#points.push([from[0] + ((x - from[0]) * i) / n, from[1] + ((y - from[1]) * i) / n]);
    return this;
  }

  /** A cubic curve. */
  curve(x1: number, y1: number, x2: number, y2: number, x: number, y: number): this {
    const from = this.#points.at(-1)!;
    const n = Math.ceil((apart(from, [x1, y1]) + apart([x1, y1], [x2, y2]) + apart([x2, y2], [x, y])) / STEP) + 1;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      this.#points.push([a * from[0] + b * x1 + c * x2 + d * x, a * from[1] + b * y1 + c * y2 + d * y]);
    }
    return this;
  }

  /** Straight runs through `corners`, each rounded by `r`, or sharp where r is 0. */
  corners(corners: readonly XY[], r: number): this {
    let [px, py] = this.#points.at(-1)!;
    corners.forEach(([x, y], i) => {
      const next = corners[i + 1];
      if (!next || !r) {
        this.line(x, y);
        if (next) this.#corners.push(this.#points.length - 1);
      } else {
        const [d0, d1] = [apart([px, py], [x, y]) || 1, apart([x, y], next) || 1];
        const k = Math.min(r, d0 / 2, d1 / 2);
        const [ax, ay] = [x - ((x - px) / d0) * k, y - ((y - py) / d0) * k];
        const [bx, by] = [x + ((next[0] - x) / d1) * k, y + ((next[1] - y) / d1) * k];
        const round = 0.56; // of the way to the corner: a quarter circle, near enough
        this.line(ax, ay).curve(ax + (x - ax) * round, ay + (y - ay) * round, bx + (x - bx) * round, by + (y - by) * round, bx, by);
      }
      [px, py] = [x, y];
    });
    return this;
  }

  walk(): Walk {
    // Points that fell on one another are one; `kept` finds a point again among those left.
    const points: XY[] = [];
    const kept = this.#points.map((p, i) => {
      if (!i || apart(this.#points[i - 1], p) > 1e-3) points.push(p);
      return points.length - 1;
    });
    const along = [0];
    for (let i = 1; i < points.length; i++) along.push(along[i - 1] + apart(points[i - 1], points[i]));
    const length = along.at(-1)!;

    const places: { s: number; x: number; y: number }[] = [];
    for (let i = 0, j = 1; i <= Math.floor(length / STEP); i++) {
      const s = i * STEP;
      while (j < points.length - 1 && along[j] < s) j++;
      const u = (s - along[j - 1]) / (along[j] - along[j - 1] || 1);
      const [a, b] = [points[j - 1], points[j]];
      places.push({ s, x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u });
    }
    const steps = places.map((p, i): Step => {
      const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { ...p, tx: (b.x - a.x) / d, ty: (b.y - a.y) / d };
    });
    const corners = this.#corners.map((i) => kept[i]);
    return {
      steps,
      // The steps stop short of the end by less than one; the ribbon goes all the way.
      ribs: [...ribs(steps, corners.map((i) => ({ at: along[i], x: points[i][0], y: points[i][1] }))), { ...steps.at(-1)!, s: length, x: points.at(-1)![0], y: points.at(-1)![1], mitre: 1 }],
      length,
      marks: Object.fromEntries(this.#marks.map(([name, i]) => [name, along[kept[i]]])),
    };
  }
}

// The steps as the ribbon takes them: one by one, but round each sharp corner in three, the middle one mitred.
function ribs(steps: Step[], corners: { at: number; x: number; y: number }[]): Rib[] {
  const out: Rib[] = [];
  let from = 0;
  const plain = (until: number) => {
    for (; from < steps.length && steps[from].s < until; from++) out.push({ ...steps[from], mitre: 1 });
  };
  for (const { at, x, y } of corners) {
    plain(at - REACH);
    const before = steps[Math.max(0, Math.floor((at - REACH) / STEP) - 2)];
    const after = steps[Math.min(steps.length - 1, Math.ceil((at + REACH) / STEP) + 2)];
    const [d0, d1] = [Math.hypot(x - before.x, y - before.y), Math.hypot(after.x - x, after.y - y)];
    const [ux, uy, vx, vy] = [(x - before.x) / d0, (y - before.y) / d0, (after.x - x) / d1, (after.y - y) / d1];
    const l = Math.hypot(ux + vx, uy + vy);
    const [tx, ty] = [(ux + vx) / l, (uy + vy) / l];
    out.push(
      { s: at - REACH, x: x - ux * REACH, y: y - uy * REACH, tx: ux, ty: uy, mitre: 1 },
      { s: at, x, y, tx, ty, mitre: 1 / Math.max(0.3, tx * ux + ty * uy) },
      { s: at + REACH, x: x + vx * REACH, y: y + vy * REACH, tx: vx, ty: vy, mitre: 1 },
    );
    while (from < steps.length && steps[from].s <= at + REACH) from++;
  }
  plain(Infinity);
  return out;
}
