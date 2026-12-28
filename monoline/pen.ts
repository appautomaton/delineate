// The pen: every mark in a Monoline drawing comes from here.
//
// A stem is a route on a metro map. It runs only at 0, 45 and 90 degrees and turns on an arc, and any
// number of lines may run along it side by side, PITCH apart: they turn together, on concentric arcs,
// so the gaps between them are the same round a corner as along a straight. A route is measured by
// the way travelled from its foot, which is also when a line that grows along it gets there.
//
//   route   the way: headings and lengths from a point, with round corners
//   run     a line along a route, a number of pitches to its side, whole or a piece of it
//   dot     a station: the pen set down and lifted
//   shape   any filled path, which opens from its origin when the line has reached it
//   leaf    a blade cut along its spine into a light half and a dark one: the only shading
//
// What passes over is cased: a mark in front cuts an even gap, in the paper's colour, out of what lies
// behind it, as a map does where one line crosses another. A colour here is a finished one; the pen
// never chooses it.

export type Pt = readonly [number, number];

/** The one pen, the gap two lines keep, and the step from one line to the next. */
export const PEN = 12, GAP = 8, PITCH = PEN + GAP;

const n = (v: number) => +v.toFixed(2);

export const rad = (deg: number) => (deg * Math.PI) / 180;
/** The point `len` from p, the way `deg` points: 0 is up, 90 is right. */
export const toward = ([x, y]: Pt, deg: number, len: number): Pt => [x + Math.sin(rad(deg)) * len, y - Math.cos(rad(deg)) * len];
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// ——— Routes

export type Heading = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
const HEADINGS: Heading[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
/** A stem steps by heading; inside a flower head, where lines may radiate, a step may take any angle. */
export type Step = readonly [Heading | number, number];
export const degrees = (h: Heading | number) => (typeof h === "number" ? h : HEADINGS.indexOf(h) * 45);

// A stretch of a route: straight, or round a corner. u0 is the way travelled when it begins.
type Straight = { u0: number; len: number; p: Pt; deg: number };
type Corner = { u0: number; len: number; c: Pt; r: number; turn: 1 | -1; deg: number; sweep: number };
type Stretch = Straight | Corner;

/** Where a path is written: a Path2D, or anything that takes the same three calls. */
export type Track = Pick<CanvasPath, "moveTo" | "lineTo" | "arc">;

export type Route = {
  length: number;
  /** The point at u, `off` to the right of the way, and the way it points there. */
  at(u: number, off?: number): { p: Pt; deg: number };
  /** The nearest place to u that lies on a straight: a branch leaves, and a station stands, only there. */
  straight(u: number): number;
  /** Writes the stretch from u0 to u1, `off` to the right of the way. */
  trace(to: Track, u0: number, u1: number, off?: number): void;
};

/** A route from a point by headings and lengths. `round` is the radius its middle turns on, at every corner or at each. */
export function route(from: Pt, steps: readonly Step[], round: number | readonly number[] = PITCH * 3): Route {
  const legs = steps.filter(([, len]) => len > 0.01).map(([h, len]) => ({ deg: degrees(h), len }));
  // what each corner takes from the legs either side of it
  const turns = legs.slice(1).map((leg, i) => ((leg.deg - legs[i].deg + 540) % 360) - 180);
  const cuts = turns.map((t, i) => Math.min((typeof round === "number" ? round : round[Math.min(i, round.length - 1)]) * Math.tan(rad(Math.abs(t) / 2)), legs[i].len * (i ? 0.5 : 1), legs[i + 1].len * (i < turns.length - 1 ? 0.5 : 1)));
  const stretches: Stretch[] = [];
  let u = 0, p = from;
  legs.forEach((leg, i) => {
    const before = cuts[i - 1] ?? 0, after = cuts[i] ?? 0;
    const start = toward(p, leg.deg, before), len = leg.len - before - after;
    if (len > 0.01) stretches.push({ u0: u, len, p: start, deg: leg.deg });
    u += Math.max(0, len);
    p = toward(p, leg.deg, leg.len);
    if (after) {
      const turn = turns[i] > 0 ? 1 : -1, r = after / Math.tan(rad(Math.abs(turns[i]) / 2));
      const c = toward(toward(p, leg.deg, -after), leg.deg + 90 * turn, r);
      stretches.push({ u0: u, len: r * rad(Math.abs(turns[i])), c, r, turn, deg: leg.deg, sweep: Math.abs(turns[i]) });
      u += r * rad(Math.abs(turns[i]));
    }
  });

  // The angle a canvas arc measures from is due east, and a corner's start lies square to the way.
  const angle = (s: Corner, k: number) => rad(s.deg + s.turn * s.sweep * k - 90 - 90 * s.turn);
  const on = (s: Stretch, k: number, off: number): Pt =>
    "c" in s
      ? [s.c[0] + Math.cos(angle(s, k)) * (s.r - off * s.turn), s.c[1] + Math.sin(angle(s, k)) * (s.r - off * s.turn)]
      : toward(toward(s.p, s.deg, s.len * k), s.deg + 90, off);
  return {
    length: u,
    at(v, off = 0) {
      const s = stretches.find((x) => v <= x.u0 + x.len) ?? stretches[stretches.length - 1];
      const k = (v - s.u0) / s.len;
      return { p: on(s, k, off), deg: "c" in s ? s.deg + s.turn * s.sweep * k : s.deg };
    },
    straight(v) {
      let best = v, gap = Infinity;
      for (const s of stretches) {
        if ("c" in s || s.len < 4) continue;
        const near = Math.max(s.u0 + 2, Math.min(s.u0 + s.len - 2, v));
        if (Math.abs(near - v) < gap) [best, gap] = [near, Math.abs(near - v)];
      }
      return best;
    },
    trace(to, u0, u1, off = 0) {
      let begun = false;
      for (const s of stretches) {
        const a = Math.max(0, (u0 - s.u0) / s.len), b = Math.min(1, (u1 - s.u0) / s.len);
        if (b < a || a > 1 || b < 0) continue;
        if (!begun) to.moveTo(...on(s, a, off));
        begun = true;
        if ("c" in s) to.arc(...s.c, Math.max(0.01, s.r - off * s.turn), angle(s, a), angle(s, b), s.turn < 0);
        else to.lineTo(...on(s, b, off));
      }
    },
  };
}

// ——— Marks

/** A line along a route. It is drawn from u0 to u1 as the front passes, from the moment `at`, at `rate` of its speed. */
export type Run = {
  kind: "run"; way: Route; u0: number; u1: number; off: number; rate: number;
  color: string; width: number; at: number; cased?: string; casing: number; flat?: boolean; alpha?: number;
};
/**
 * A filled path, which opens about `origin` from the moment `at` until `span` later, turning from `turn`
 * degrees to its place; or, with `from`, falls there from a point that far away. `clip` keeps it inside a path.
 */
export type Shape = {
  kind: "shape"; d: string; color: string; at: number; span: number; origin: Pt; turn: number;
  cased?: string; casing: number; alpha?: number; from?: Pt; clip?: string;
};
export type Mark = Run | Shape;

/** How far the front goes while a leaf or a petal opens. */
export const OPEN = 260;

export function run(way: Route, u0: number, u1: number, off: number, color: string, at: number, more: Partial<Run> = {}): Run {
  return { kind: "run", way, u0, u1, off, rate: 1, color, width: PEN, casing: GAP, at, ...more };
}

export function shape(d: string, color: string, at: number, origin: Pt, more: Partial<Shape> = {}): Shape {
  return { kind: "shape", d, color, at, span: OPEN, origin, turn: 0, casing: GAP, ...more };
}

export function dot([x, y]: Pt, r: number, color: string, at: number, more: Partial<Shape> = {}): Shape {
  return shape(disc([x, y], r), color, at, [x, y], { span: OPEN * 0.6, ...more });
}

// ——— Paths, as SVG writes them

export const disc = ([x, y]: Pt, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0z`;

/** A shape through points, each corner turned on an arc of radius `r` (one for all, or one each). */
export function poly(ps: readonly Pt[], r: number | readonly number[] = 0, closed = true): string {
  let d = "";
  ps.forEach((p, i) => {
    const a = ps[(i + ps.length - 1) % ps.length], b = ps[(i + 1) % ps.length], go = i ? "L" : "M";
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ax = (a[0] - p[0]) / la, ay = (a[1] - p[1]) / la, bx = (b[0] - p[0]) / lb, by = (b[1] - p[1]) / lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2;   // half the angle inside the corner
    const cut = !closed && (i === 0 || i === ps.length - 1) ? 0 : Math.min((typeof r === "number" ? r : r[i]) / Math.tan(half), la / 2, lb / 2);
    if (!(cut > 0.05)) return void (d += `${go}${n(p[0])} ${n(p[1])}`);
    d += `${go}${n(p[0] + ax * cut)} ${n(p[1] + ay * cut)}A${n(cut * Math.tan(half))} ${n(cut * Math.tan(half))} 0 0 ${ax * by - ay * bx < 0 ? 1 : 0} ${n(p[0] + bx * cut)} ${n(p[1] + by * cut)}`;
  });
  return closed ? d + "z" : d;
}

/** Places points given along a spine (x across it, y up it, from the foot) at a foot, leaning `deg`. */
export const place = (foot: Pt, deg: number) => (ps: readonly Pt[]): Pt[] => ps.map(([x, y]) => toward(toward(foot, deg, y), deg + 90, x));

/**
 * A blade: a point at its tip, widest at `belly` of its length from the foot, `neck` of its width at
 * the foot. It comes in two halves cut along the spine, and the half to the upper left is the light one.
 */
export function leaf(foot: Pt, deg: number, len: number, width: number, inks: { light: string; dark: string; paper?: string },
  at: number, { belly = 0.45, neck = 0.12, turn = 0, casing = GAP * 0.75, span = OPEN } = {}): Shape[] {
  const w = width / 2, to = place(foot, deg);
  const left: Pt[] = [[0, len], [-w * 0.72, len * mix(belly, 1, 0.5)], [-w, len * belly], [-w * neck, 0], [0, 0]];
  const right = left.map(([x, y]): Pt => [-x, y]);
  // the light falls from the upper left, square to the spine
  const lit = Math.sin(rad(deg + 45)) > 0 ? left : right;
  const dark = lit === left ? right : left;
  const more = { turn, span, casing };
  const whole = poly(to([...left.slice(0, 4), ...right.slice(1, 4).reverse()]), [2, 8, 12, 2, 2, 12, 8]);
  return [
    ...(inks.paper ? [shape(whole, inks.dark, at, foot, { ...more, cased: inks.paper })] : []),
    shape(poly(to(dark), [1, 8, 12, 2, 0]), inks.dark, at, foot, more),
    shape(poly(to(lit), [1, 8, 12, 2, 0]), inks.light, at, foot, more),
  ];
}

/** A flower's own stem, from the glass to its head. */
export const stalk = (way: Route, mouth: number, color: string, at = mouth): Run => run(way, mouth, way.length, 0, color, at);

/** A blade laid along a curved way: widest at `belly` of its length, a point at its end, cut along the way in two. */
export function ribbon(way: Route, width: number, belly: number, inks: { light: string; dark: string; paper?: string }, at: number, more: Partial<Shape> = {}): Shape[] {
  const N = 36, foot = way.at(0).p;
  const side = (s: number): Pt[] => Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, k = t < belly ? 0.3 + 0.7 * Math.sin((t / belly) * Math.PI / 2) : Math.cos(((t - belly) / (1 - belly)) * Math.PI / 2);
    return way.at(t * way.length, (s * width * k) / 2).p;
  });
  const [spine, left, right] = [side(0), side(-1), side(1)];
  // the light half is the one that lies nearer the upper left at the belly
  const m = Math.round(N * belly * 0.6), [lit, dark] = left[m][0] + left[m][1] < right[m][0] + right[m][1] ? [left, right] : [right, left];
  const half = (edge: Pt[]) => poly([...edge, ...[...spine].reverse()]);
  return [
    ...(inks.paper ? [shape(poly([...left, ...[...right].reverse()]), inks.dark, at, foot, { ...more, cased: inks.paper })] : []),
    shape(half(dark), inks.dark, at, foot, more), shape(half(lit), inks.light, at, foot, more),
  ];
}
