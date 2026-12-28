// The wood in the whale's eye. It has been snowing for a long time, and nothing in it has a colour of its own but one
// lantern, which somebody has hung on a branch and left alight.
//
// It is all uprights: trunks, one behind another until the snow in the air has taken them. The lantern is the only light
// that comes from anywhere; by day it is dusk, and by night the lantern has the wood to itself.

import { Painter, type Painting, type Pt, type Touch } from "../paint/brush.ts";
import { ink, stir, times, type RGB, type Tone } from "../paint/colour.ts";
import { branch, clamp, fir, fox, hand, lerp, lit, maple, mist, mixed, plus, smooth, through } from "../paint/kit.ts";
import { fbm, noise } from "../paint/noise.ts";
import type { World } from "./types.ts";

// Everything stands on one floor of snow, seen from a man's height: at depth 1 it lies here.
const LEVEL = 452;
const FLOOR = 822;
const foot = (d: number) => LEVEL + (FLOOR - LEVEL) / d;

const LAMP: Pt = [566, 432];
const PANE: Pt = [23, 29];

export const SNOW: World = {
  id: "snow",
  line: "In the whale’s eye it is snowing.",
  scale: 42,
  heart: [600, 500],
  ground: [ink("#D3D7DD"), ink("#101A2B")],
  opening: {
    at: LAMP,
    half: [18.4, 23],
    square: 2.7,
    liquid: 0,
    soft: [0.3, 0.02],
    widens: 0.34,
    clear: [24.6, 30.6, 24.6, 30.6],
    light: [[1.5, 1.25, 0.9], [2.1, 1.75, 1.3]],
    veil: [[1.75, 1.05, 0.42, 0.72], [2.5, 1.35, 0.46, 0.7]],
  },
};

const air = (y: number): Tone => {
  const t = smooth(-300, 470, y);
  return [stir(ink("#B9BFCA"), ink("#E3E1E0"), t), stir(ink("#0B1322"), ink("#223349"), t)];
};
const clear = (d: number) => (d <= 1 ? 1 : 0.05 + 0.95 * Math.exp(-(d - 1) * 0.36));

/** The lantern's light on a place: where it is on the picture, how far off, and which way it faces. */
function warm(x: number, y: number, d: number, [nx, ny, nz]: readonly [number, number, number]): number {
  const [X, Y, Z] = [(x - 800) * d - (LAMP[0] - 800), (y - LEVEL) * d - (LAMP[1] - LEVEL), (d - 1) * 640 - 26];
  const r = Math.hypot(X, Y, Z);
  return Math.max(0, -(X * nx + Y * ny + Z * nz) / r + 0.12) / (1 + (r / 235) ** 2);
}
const DAYLIGHT: RGB = [1.0, 0.56, 0.2];
const NIGHTLIGHT: RGB = [1.25, 0.62, 0.2];
const warmed = (c: Tone, own: Tone, k: number): Tone => plus(c, [own[0][0] * DAYLIGHT[0] * k * 1.1, own[0][1] * DAYLIGHT[1] * k * 1.1, own[0][2] * DAYLIGHT[2] * k * 1.1], [NIGHTLIGHT[0] * k * 1.5 * own[0][0], NIGHTLIGHT[1] * k * 1.5 * own[0][1], NIGHTLIGHT[2] * k * 1.5 * own[0][2]]);

// The drifts, as a height, for their light: the sky is brightest behind.
const drift = (x: number, d: number) => {
  const X = (x - 800) * d;
  return fbm(X / 330 + 4, d * 2.2, 4) * 60 + fbm(X / 60, d * 9, 2) * 5;
};
function snow(x: number, y: number): Tone {
  const d = (FLOOR - LEVEL) / Math.max(12, y - LEVEL);
  const s = 5;
  const [sx, sz] = [(drift(x + s, d) - drift(x - s, d)) / (2 * s * d), (drift(x, d * 1.02) - drift(x, d * 0.98)) / (d * 26)];
  const l = clamp(0.56 - sx * 0.5 + sz * 0.75);
  const c: Tone = [stir(stir(ink("#A7B0C0"), ink("#D5D9E0"), smooth(0.1, 0.55, l)), ink("#F4F3F1"), smooth(0.5, 0.95, l)), stir(stir(ink("#0F1A2D"), ink("#22324C"), smooth(0.1, 0.6, l)), ink("#3A4E6B"), smooth(0.6, 1, l))];
  const n = [sx * -0.7, -1, sz * 0.6] as const;
  return through(air(470), warmed(c, [ink("#F4F3F1"), ink("#F4F3F1")], warm(x, y, d, n) * 1.25), clear(d));
}

const BARK: Tone = [ink("#4B4A50"), ink("#0C131F")];
const PALE: Tone = [ink("#8E8E94"), ink("#1D2A3D")];

/** One trunk, from the snow up out of sight: its round, its bark, and the snow the wind has laid along it. */
function trunk(p: Painter, x: number, d: number, wide: number, lean = 0): (y: number) => number {
  const { rand } = p;
  const base = foot(d);
  const touch: Touch = { depth: d };
  const bend = rand() * 6;
  const at = (y: number) => x + lean * (base - y) + (Math.sin((y * d) / 210 + bend) * 7 + Math.sin((y * d) / 83 + bend * 2) * 2) / d;
  const w = (y: number) => (wide / d) * (1 + 0.5 * Math.exp(-(base - y) * d / 46)) * (1 - 0.14 * smooth(base, -300, y));
  const top = -480;
  const k = clear(d);
  const kind = rand();
  const pigment = (s: number, y: number, ground = false): Tone => {
    const grain = ground ? 0.5 : fbm((x + s * wide * 1.4) / 7 + 3, (y * d) / 70, 3);
    const own = mixed(BARK, PALE, clamp(grain * 1.5 - 0.42 + kind * 0.26));
    // It turns from the pale sky behind to the dusk between us and it.
    const round = 0.72 + 0.5 * Math.abs(s) ** 2.4;
    const n = [s, 0, -Math.sqrt(1 - s * s)] as const;
    return through(air(y), warmed(lit(own, round), [ink("#B9A590"), ink("#B9A590")], warm(at(y), y, d, n) * 1.1), k);
  };
  const steps = d > 3 ? 26 : d > 1.6 ? 32 : 44;
  // Shorter pieces at the foot, where it spreads; and cut at no two heights alike, or the wood would show a level line.
  const cut = 1.6 + rand() * 0.4;
  for (let i = 0; i < steps; i++) {
    const [y0, y1] = [lerp(base - 1 / d, top, (i / steps) ** cut), lerp(base - 1 / d, top, ((i + 1) / steps) ** cut)];
    const cols = d > 3 ? 1 : d > 1.6 ? 4 : 8;
    for (let c = 0; c < cols; c++) {
      const [s0, s1] = [(c / cols) * 2 - 1, ((c + 1) / cols) * 2 - 1];
      p.cell([at(y0) + (s0 * w(y0)) / 2, y0], [at(y0) + (s1 * w(y0)) / 2, y0], [at(y1) + (s1 * w(y1)) / 2, y1], pigment((s0 + s1) / 2, (y0 + y1) / 2, true), d);
    }
  }
  const px = wide / d;
  const n = d > 3 ? 0 : Math.round((px * 1500) / (d > 1.6 ? 120 : 46));
  for (let i = 0; i < n; i++) {
    const s = rand() * 1.9 - 0.95;
    const y = rand.between(-420, base);
    const long = rand.between(12, 70) / d;
    const thin = rand.between(0.9, 4.4) / d;
    const c = lit(pigment(s, y), rand.chance(0.42) ? rand.between(0.5, 0.8) : rand.between(0.95, 1.25));
    p.stroke([at(y) + (s * w(y)) / 2, y], [at(y - long) + (s * w(y - long)) / 2 + rand.normal() * thin, y - long], thin, hand(p, c, 0.05), { ...touch, dry: 0.4, from: 0.3, to: 0.15 }, rand.normal() * 0.04);
  }
  // Snow, blown on from the left, and heaped round its foot.
  const flakes = d > 4 ? 0 : Math.round(240 / d ** 0.7);
  for (let i = 0; i < flakes; i++) {
    const y = rand.between(-420, base);
    const s = -1 + rand() ** 1.7 * 0.62;
    if (fbm(3 + x, (y * d) / 60, 3) < 0.45) continue;
    p.dab(at(y) + (s * w(y)) / 2, y, rand.between(9, 34) / d, rand.between(2, 7) / d, 1.57 + rand.normal() * 0.14, hand(p, through(air(y), warmed([ink("#E6E9EE"), ink("#3B4F6C")], [ink("#F4F3F1"), ink("#F4F3F1")], warm(at(y), y, d, [s, 0, -0.5])), k), 0.03), { ...touch, dry: 0.6, brush: rand.chance(0.5) ? "dry" : "body", from: 0.4, to: 0.2 });
  }
  for (let i = 0; i < (d < 6 ? 40 : 7); i++) {
    const dx = rand.normal() * w(base) * 0.62;
    const heap = 15 * Math.exp(-((dx / w(base) + 0.35) ** 2) * 3);
    p.dab(at(base) + dx, base + (4 - heap * rand() ** 1.6) / d, w(base) * rand.between(0.3, 0.7), rand.between(6, 11) / d, dx / w(base) * 0.3 + rand.normal() * 0.08, hand(p, snow(at(base) + dx, base + 5), 0.02), { ...touch, from: 0.15, to: 0.15 });
  }
  return at;
}

/** Snow along the top of a branch. */
function laden(p: Painter, pts: readonly Pt[], deep: number, d: number): void {
  const { rand } = p;
  for (let i = 0; i + 1 < pts.length; i++) {
    for (let k = 0; k < 11; k++) {
      const t = rand();
      const [x, y] = [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)];
      const h = deep * (0.3 + 1.2 * noise(x / 17, 4)) * (1 - 0.5 * ((i + t) / pts.length));
      for (let j = 0; j < 3; j++) p.dab(x, y - h * (0.2 + 0.3 * j), rand.between(10, 24) / d, h * 0.6, Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) + rand.normal() * 0.1, hand(p, through(air(y), warmed([stir(ink("#A9B2C2"), ink("#F6F6F5"), j / 2), stir(ink("#1D2A40"), ink("#4C6180"), j / 2)], [ink("#F4F3F1"), ink("#F4F3F1")], warm(x, y, d, [0, j === 0 ? 0.9 : -0.2, -0.6])), clear(d)), 0.02), { depth: d, from: 0.25, to: 0.25, dry: 0.12 });
    }
  }
}

function lantern(p: Painter): void {
  const { rand } = p;
  const [lx, ly] = LAMP;
  const [w, h] = PANE;
  const q = (x: number, y: number): Pt => [lx + x, ly + y];
  const iron = (l: number): Tone => [stir(ink("#23252B"), ink("#A79A8C"), l), stir(ink("#070A10"), ink("#6C5A48"), l)];
  const rust = (l: number): Tone => [stir(ink("#3A2A24"), ink("#C98B52"), l), stir(ink("#0E0908"), ink("#B9742F"), l)];
  // Its own light in the air, and on the snow that falls through it.
  for (const [r, day, night] of [[900, 0.08, 0.15], [420, 0.17, 0.24], [190, 0.36, 0.46]] as const) p.dab(lx, ly, r * 2, r * 2, 0, [times(ink("#FFB458"), day), times(ink("#FF9F40"), night)], { brush: "glow", from: 1, to: 1 });
  // The pane at its side, going back.
  const [sx, sy] = [15, -5];
  for (let j = 0; j < 9; j++) {
    const x = w + 1 + ((j + 0.5) / 9) * (sx + 2);
    for (let i = 0; i < 26; i++) {
      const [u, v] = [(j + 0.5) / 9, (i + 0.5) / 26];
      const k = clamp(1.05 - Math.hypot((u - 0.2) * 0.9, (v - 0.55) * 1.7) * 1.1);
      const y = lerp(-h - 1, h + 2, v) + sy * u;
      p.stroke(q(x, y - 1.6), q(x, y + 1.6), 2.6, hand(p, [stir(ink("#C98A4A"), times(ink("#FFD999"), 1.35), k), stir(ink("#7E431A"), times(ink("#FFC670"), 2), k)], 0.03), { from: 1, to: 1, dry: 0, joined: 3, depth: 0.993 });
    }
  }
  for (let i = 0; i < 200; i++) {
    const [u, v] = [rand(), 1 - rand() ** 2.4];
    p.dab(...q(w + 3 + sx * u, lerp(-h, h, v) + sy * u), rand.between(1, 3), rand.between(0.3, 0.8), rand() * 3, [times(ink("#FFEBCB"), 1.05), times(ink("#FFCF90"), 1.2)], { alpha: 0.7, brush: "dry", depth: 0.993 });
  }
  // What is behind the front one, before the summer in it has cleared it.
  for (let i = 0; i < 40; i++) p.stroke(q(-w - 2, -h - 1 + (i / 39) * (2 * h + 2)), q(w + 2, -h - 1 + (i / 39) * (2 * h + 2)), 2.4, [stir(ink("#E8A95C"), times(ink("#FFE0A6"), 1.3), Math.sin((i / 39) * 3.1)), stir(ink("#C46A24"), times(ink("#FFCB78"), 1.9), Math.sin((i / 39) * 3.1))], { brush: "flat" });
  p.opening();

  // Frost has grown in ferns from the corners and the edges, and melted back from the middle.
  const fern = (x: number, y: number, a: number, long: number, order: number, bow: number): void => {
    const pts: Pt[] = [];
    const n = 7;
    let [px, py, turn] = [x, y, a];
    for (let i = 0; i <= n; i++) {
      pts.push(q(px, py));
      px += (Math.cos(turn) * long) / n;
      py += (Math.sin(turn) * long) / n;
      turn += bow / n;
    }
    const pale = rand();
    const c: Tone = [stir(times(ink("#FFE3B8"), 1.08), ink("#FDF6EC"), pale), stir(times(ink("#FFB968"), 1.1), times(ink("#FFE2B4"), 1.15), pale)];
    const t_: Touch = { depth: 0.987, dry: 0, alpha: 0.9 };
    p.line(pts, (t) => (order === 2 ? 0.55 : order === 1 ? 0.26 : 0.13) * (1 - t * 0.8), c, { ...t_, from: 1, to: 0.2 });
    if (order <= 0) return;
    const barbs = Math.round(long / (order === 2 ? 0.95 : 0.55));
    for (let i = 1; i < barbs; i++) {
      const t = i / barbs;
      const [ax, ay] = pts[Math.min(n, Math.floor(t * n))];
      const [bx, by] = pts[Math.min(n, Math.floor(t * n) + 1)];
      const f = (t * n) % 1;
      const l = long * (order === 2 ? 0.36 : 0.4) * Math.sin(Math.min(1, t + 0.16) * 2.6) * rand.between(0.7, 1.15);
      for (const s of [-1, 1]) fern(lerp(ax, bx, f) - lx, lerp(ay, by, f) - ly, a + bow * t + s * 1.02, l, order - 1, s * -0.24);
    }
  };
  for (const [x, y, a, l, b] of [
    [-w, h, -1.0, 21, 0.5], [-w, h, -0.32, 17, -0.4], [-w, h, -1.42, 19, 0.24], [w, h, -2.2, 20, -0.5], [w, h, -2.86, 16, 0.4], [w, h, -1.7, 17, -0.3],
    [-w, -h, 0.9, 12, -0.4], [w, -h, 2.3, 13, 0.4], [-w, 4, -0.3, 9, 0.5], [w, 8, -2.8, 9, -0.5], [-4, h, -1.8, 11, 0.4], [7, h, -1.3, 12, -0.4], [-w, -12, 0.2, 7, 0.4], [w, -10, 3, 7, -0.4], [2, -h, 1.5, 6, 0.3],
  ] as const) fern(x, y, a, l, 2, b);
  // Along the very edge it is thick and white.
  for (let i = 0; i < 1500; i++) {
    const s = rand() * 4;
    const [x, y] = s < 1 ? [-w, lerp(-h, h, s)] : s < 2 ? [w, lerp(-h, h, s - 1)] : s < 3 ? [lerp(-w, w, s - 2), h] : [lerp(-w, w, s - 3), -h];
    const in_ = rand() ** 2 * (y > 0 ? 5 : 3);
    p.dab(lx + x - Math.sign(x) * (Math.abs(x) === w ? in_ : 0), ly + y - Math.sign(y) * (Math.abs(y) === h ? in_ : 0), rand.between(0.6, 2), rand.between(0.14, 0.4), rand() * 3, hand(p, [stir(ink("#FFDDA8"), ink("#FBF6EE"), rand()), times(stir(ink("#E8964A"), ink("#FFDCA8"), rand()), 1.05)], 0.05), { depth: 0.989, alpha: 0.8 });
  }

  // The iron of it: posts, sill, and roof, thin, a little bent; the light finds its inner edges.
  const front: Touch = { depth: 0.992, from: 1, to: 1, dry: 0.04 };
  p.stroke(q(w + 2 + sx, -h - 2 + sy), q(w + 2 + sx, h + 2 + sy), 2.6, iron(0.12), front);
  p.stroke(q(w + 2, h + 2), q(w + 2 + sx, h + 2 + sy), 3, iron(0.1), front);
  for (const s of [-1, 1]) {
    p.stroke(q(s * (w + 1.6), -h - 3), q(s * (w + 1.6), h + 3), 4, iron(0.14), front);
    p.stroke(q(s * (w + 0.1), -h), q(s * (w + 0.1), h), 0.8, rust(1), { ...front, dry: 0.2 });
    p.stroke(q(s * (w + 2.9), -h), q(s * (w + 2.9), h), 0.7, iron(0.5), { ...front, dry: 0.4 });
  }
  for (let i = 0; i < 46; i++) p.dab(lx + (rand.chance(0.5) ? -1 : 1) * (w + rand.between(0.6, 3)), ly + rand.between(-h, h), rand.between(1, 5), rand.between(0.3, 0.9), 1.57, rust(rand() * 0.8), { ...front, brush: "dry", alpha: 0.8 });
  p.stroke(q(-w - 4, h + 2.4), q(w + 4, h + 2.4), 4.6, iron(0.12), front);
  p.stroke(q(-w - 1, h + 0.5), q(w + 1, h + 0.5), 0.8, rust(1), front);
  p.stroke(q(-w - 6, h + 6.4), q(w + 6, h + 6.4), 4.4, iron(0.08), front);
  p.stroke(q(w + 5, h + 6.4), q(w + 3 + sx, h + 2.6 + sy), 5, iron(0.05), front);
  p.stroke(q(-w - 5, h + 4.7), q(w + 5, h + 4.7), 0.7, iron(0.7), front);
  // The roof: four slopes to a chimney with its cap.
  const [e0, e1]: [Pt, Pt] = [q(-w - 7, -h - 2), q(w + 7, -h - 2)];
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    p.stroke([lerp(e0[0], lx - 7, t), lerp(e0[1], ly - h - 19, t)], [lerp(e1[0], lx + 9, t), lerp(e1[1], ly - h - 19, t)], 1.6, hand(p, iron(0.1 + 0.16 * (1 - t)), 0.08), front);
  }
  const slope = (t: number): readonly [Pt, Pt] => [[lerp(e1[0], lx + 9, t), lerp(e1[1], ly - h - 19, t)], [lerp(e1[0] + sx - 1, lx + 15, t), lerp(e1[1] + sy, ly - h - 21, t)]];
  for (let i = 0; i < 16; i++) p.cell(...slope(i / 16), slope((i + 1) / 16)[1], iron(0.05 + 0.05 * (i / 16)), 0.992);
  // Its hips, which cover where the slopes meet.
  for (const [a, b, l] of [[e0, [lx - 7, ly - h - 19], 0.34], [e1, [lx + 9, ly - h - 19], 0.3], [[e1[0] + sx - 1, e1[1] + sy], [lx + 15, ly - h - 21], 0.16]] as const) p.stroke(a as Pt, b as Pt, 1.9, iron(l), front);
  p.stroke(q(-w - 8, -h - 1.4), q(w + 8, -h - 1.4), 2, iron(0.4), front);
  p.stroke(q(-w - 6, -h - 0.2), q(w + 6, -h - 0.2), 0.9, rust(0.95), front);
  p.stroke(q(2, -h - 18), q(2, -h - 27), 12, iron(0.12), front);
  for (const x of [-2, 2, 6]) p.stroke(q(x, -h - 20), q(x, -h - 25), 1.6, [times(ink("#FFC067"), 1.2), times(ink("#FFAE50"), 2)], front);
  p.stroke(q(-7, -h - 28), q(12, -h - 28.6), 3.4, iron(0.2), front);
  // Snow on its roof and its cap, and ice from its sill.
  // One soft weight of it: round over the slope, a lip at the eave where it has begun to slide, the lantern's light under that.
  const lip = (u: number) => 2.2 * noise(u * 3.1 + 5, 4) + 1.1 * Math.sin(u * 5 + 1);
  const bank = (u: number, v: number): Pt => {
    // Up from the eave, 0 to 1, over the round of it.
    const x = 1 + u * lerp(w + 6.4, 9, v);
    return q(x, -h - 1.6 + lip(u) * (1 - v) - 16.5 * v - (3.4 + 2.4 * (1 - u * u)) * Math.sin(v * 3.1));
  };
  const lying = (u: number, v: number): Tone => {
    const l = clamp(0.3 + 0.62 * smooth(0.02, 0.6, v) - 0.24 * u - 0.3 * smooth(0.72, 1, Math.abs(u)) + (fbm(u * 3 + 2, v * 3, 3) - 0.5) * 0.5);
    const under = smooth(0.16, 0, v) * (1 - Math.abs(u) * 0.5);
    return [stir(stir(ink("#9AA6BC"), ink("#FBFAF6"), l), ink("#F3C48C"), under * 0.6), stir(stir(ink("#26324A"), ink("#8C98AE"), l), ink("#C98548"), under * 0.75)];
  };
  for (let i = 0; i < 40; i++) for (let j = 0; j < 14; j++) p.cell(bank(i / 20 - 1, j / 14), bank((i + 1) / 20 - 1, j / 14), bank((i + 1) / 20 - 1, (j + 1) / 14), lying((i + 0.5) / 20 - 1, (j + 0.5) / 14), 0.992);
  for (let i = 0; i < 420; i++) {
    const [u, v] = [(rand() * 2 - 1) * 0.98, rand() * 0.98];
    const du = rand.between(0.05, 0.16);
    p.curve(bank(Math.max(-1, u - du), v), bank(u, clamp(v + rand.normal() * 0.02)), bank(Math.min(1, u + du), v), rand.between(0.8, 2.6), hand(p, lying(u, v), 0.02), { ...front, from: 0.3, to: 0.15, dry: 0.45, streak: 0.25, alpha: 0.8 });
  }
  // Less of it on the slope turned from us, and all of that in shade.
  const far = (u: number, v: number): Pt => {
    const [a, b] = [slope(v)[0], slope(v)[1]];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 2.4 * Math.sin(clamp(v * 1.1) * 3.1) - 1.2 + 1.4 * noise(u * 4 + 9, 2) * (1 - v)];
  };
  const shaded = (u: number, v: number): Tone => lying(0.7 + u * 0.3, 0.14 + v * 0.3 + 0.1 * noise(u * 5, v * 3));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) p.cell(far(i / 12.4, j / 8), far((i + 1) / 12.4, j / 8), far((i + 1) / 12.4, (j + 1) / 8), shaded((i + 0.5) / 12, (j + 0.5) / 8), 0.992);
  for (let i = 0; i < 90; i++) {
    const [u, v] = [rand.between(0.06, 0.92), rand() * 0.96];
    p.stroke(far(u - 0.06, v), far(u + 0.06, v), rand.between(0.7, 1.8), hand(p, shaded(u, v), 0.02), { ...front, from: 0.3, to: 0.15, dry: 0.45, streak: 0.25, alpha: 0.8 });
  }
  // The cap has its own.
  const cap = (u: number, v: number): Pt => q(2.5 + u * lerp(9.4, 5, v), -h - 29.6 - 6 * Math.sin(v * 1.5) * Math.sqrt(1 - u * u * 0.8));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) p.cell(cap(i / 6 - 1, j / 5), cap((i + 1) / 6 - 1, j / 5), cap((i + 1) / 6 - 1, (j + 1) / 5), lying((i + 0.5) / 6 - 1, 0.2 + j / 6), 0.992);
  for (const [x, l] of [[-22, 9], [-15, 15], [-9, 7], [-1, 11], [6, 18], [13, 8], [20, 13], [30, 7]] as const) {
    p.stroke(q(x, h + 8), q(x + 0.2, h + 8 + l), 2.1, [ink("#C9D3DE"), ink("#5A6C86")], { ...front, to: 0.05, alpha: 0.85 });
    p.stroke(q(x - 0.4, h + 8), q(x, h + 7 + l * 0.8), 0.6, [times(ink("#FFE2B0"), 1.2), times(ink("#FFC47A"), 1.3)], { ...front, to: 0.05 });
  }
  // The ring it hangs by.
  p.line(Array.from({ length: 13 }, (_, i): Pt => { const a = lerp(-3.6, 0.5, i / 12); return q(2 + Math.cos(a) * 8, -h - 38 + Math.sin(a) * 9); }), 1.7, iron(0.3), front);
}

export function paintSnow(): Painting {
  const p = new Painter(83);
  const { rand } = p;
  // The air, which is all that is behind them.
  p.depth = 40;
  for (let y = -480; y < 900; y += 20) p.stroke([-660, y], [2260, y], 34, air(y), { brush: "flat" });
  for (let i = 0; i < 700; i++) {
    const [x, y] = [rand.between(-600, 2200), rand.between(-460, 620)];
    p.dab(x, y, rand.between(140, 420), rand.between(30, 110), rand.normal() * 0.12, hand(p, air(y), 0.018, 0.012), { dry: 0.5, from: 0.3, to: 0.2, streak: 0.16 });
  }
  // The snow, from the back to here.
  for (let y = LEVEL + 12; y < 1560; y += Math.max(3, (y - LEVEL) * 0.05)) p.stroke([-900, y + 4], [2500, y + 4], Math.max(9, (y - LEVEL) * 0.2), snow(800, y), { brush: "flat", depth: (FLOOR - LEVEL) / (y - LEVEL) });
  for (const [fine, cover] of [[1.7, 1.6], [0.9, 1.5], [0.45, 0.8]] as const) {
    let y = LEVEL + 16;
    while (y < 1460) {
      const d = (FLOOR - LEVEL) / (y - LEVEL);
      const w = ((y - LEVEL) * 0.05 + 1.4) * fine;
      const n = (2800 / (w * 7)) * cover;
      for (let i = 0; i < n; i++) {
        const [x, yy] = [rand.between(-600, 2200), y + rand.normal() * w * 0.7];
        const slope = clamp(((drift(x + 20, d) - drift(x - 20, d)) / 40) * -0.7, -0.3, 0.3);
        p.dab(x, yy, w * rand.between(4, 10), w * rand.between(0.7, 1.4), slope + rand.normal() * 0.03, hand(p, snow(x, yy), 0.016, 0.01), { depth: d, from: 0.2, to: 0.15, dry: 0.4, streak: 0.2 }, rand.normal() * 0.06);
      }
      y += w * 0.85;
    }
  }

  // The wood, from the farthest.
  const trees: { x: number; d: number; wide: number; lean: number }[] = [];
  for (let i = 0; i < 250; i++) trees.push({ x: rand.between(-620, 2220), d: lerp(9.5, 3, (i / 250) ** 1.3), wide: rand.between(26, 66), lean: rand.normal() * 0.018 });
  for (const [x, d, wide, lean] of [
    [96, 2.7, 60, 0.01], [262, 2.3, 44, -0.02], [330, 2.9, 52, 0], [676, 2.6, 50, 0.015], [742, 2.05, 40, -0.012], [812, 2.8, 58, 0], [1000, 2.5, 46, 0.02], [1056, 1.9, 58, -0.006], [1236, 2.2, 66, 0.01], [1320, 2.9, 48, 0], [1376, 1.72, 48, 0.022], [1500, 2.4, 60, -0.01], [1610, 1.8, 66, 0], [-60, 2.2, 60, 0.01], [-220, 1.7, 70, 0], [1800, 2, 70, 0], [1990, 1.6, 74, 0.01], [-420, 2, 66, 0], [180, 1.62, 62, -0.008], [1262, 1.42, 78, -0.012],
  ] as const) trees.push({ x, d, wide, lean });
  trees.sort((a, b) => b.d - a.d);
  const limb = (x: number, y: number, a: number, long: number, thick: number, d: number, parts: number): void => {
    branch(p, x, y, a, long, thick, parts, (bx, by) => through(air(by), warmed(BARK, [ink("#B9A590"), ink("#B9A590")], warm(bx, by, d, [0, 0.5, -0.7])), clear(d)), { depth: d }, 0.24);
  };
  let sat = false;
  for (const { x, d, wide, lean } of trees) {
    if (!sat && d < 2.32) {
      sat = true;
      company(p);
    }
    const at = trunk(p, x, d, wide, lean);
    const n = d > 5 ? 2 : d > 2.4 ? 4 : 5;
    for (let i = 0; i < n; i++) {
      const y = rand.between(-260, foot(d) - 190 / d);
      const s = rand.chance(0.5) ? 1 : -1;
      limb(at(y) + (s * wide * 0.35) / d, y, s > 0 ? rand.between(-0.75, -0.05) : Math.PI + rand.between(0.05, 0.75), rand.between(60, 170) / d, rand.between(5, 12) / d, d, d > 5 ? 1 : 2);
      if (d < 2.4) laden(p, Array.from({ length: 5 }, (_, k): Pt => [at(y) + s * (wide * 0.5 + k * 16) / d, y - (k * 5) / d]), 5 / d, d);
    }
    if (d > 2.4 && rand.chance(0.22)) mist(p, [x - 300, foot(d) - 40], [x + 300, foot(d) + 6], 3, [420, 40], () => air(470), 0.4, 0.3, { depth: d - 0.02 });
  }
  // A few young firs, bowed under it.
  for (const [x, d, h] of [[1330, 1.62, 250], [1500, 1.5, 330], [32, 1.5, 300], [706, 1.9, 176], [1700, 1.36, 380], [-160, 1.4, 360]] as const) {
    fir(p, x, foot(d) + 4, h, (side, down) => {
      const top = clamp(0.62 - side * 0.12 - down * 0.2 + rand.normal() * 0.34);
      const yy = foot(d) - h * (1 - down);
      return through(air(yy), warmed([stir(stir(ink("#4C545E"), ink("#A6AFBE"), smooth(0.2, 0.5, top)), ink("#F3F4F4"), smooth(0.5, 0.8, top)), stir(stir(ink("#0A111C"), ink("#1C2A40"), smooth(0.2, 0.5, top)), ink("#465A78"), smooth(0.5, 0.85, top))], [ink("#E9E6E0"), ink("#E9E6E0")], warm(x + side * 20, yy, d, [-side, -0.3, -0.6]) * top), clear(d));
    }, { depth: d }, 1);
  }
  swing(p, limb);
  prints(p);

  // The snow still coming down, a little of it lit. What falls beyond the lantern is painted before it, for nothing may
  // stand between the eye and the next world when it is reached.
  const falling = (sheets: readonly (readonly [number, number, number, number])[]): void => {
    for (const [n, d0, d1, size] of sheets) {
      for (let i = 0; i < n; i++) {
        const d = lerp(d0, d1, rand());
        const x = 800 + ((rand() - 0.5) * 3000) / Math.min(1.3, d);
        const s = (size * rand.between(0.5, 1.2)) / d;
        const k = 0.9 / (1 + ((x - LAMP[0]) / 190) ** 2);
        p.dab(x, rand.between(-300, 1200), s, s, 0, [stir(ink("#F8F8F8"), times(ink("#FFD9A0"), 1.15), k * 0.7), stir(ink("#7F93B0"), times(ink("#FFC074"), 1.1), k)], { brush: "flake", depth: d, alpha: rand.between(0.5, 1), alphaNight: rand.between(0.4, 0.95), streak: 0.3, from: rand.between(0.1, 0.5), to: 0.5 + rand.between(0.07, 0.13) / d ** 0.7 });
      }
    }
  };
  falling([[900, 6, 3, 13], [620, 3, 1.5, 9], [260, 1.4, 1.03, 7]]);

  // The tree the lantern hangs on, near enough to touch.
  p.depth = 1;
  const at = trunk(p, 412, 1.03, 104, -0.012);
  const bough: Pt[] = [[442, 300], [488, 307], [532, 318], [570, 326], [624, 324], [684, 306], [738, 296]];
  const wood = (x: number, y: number): Tone => warmed(BARK, [ink("#C9AE92"), ink("#C9AE92")], warm(x, y, 1, [0, 0.8, -0.5]));
  p.line(bough, (t) => 24 * (1 - t * 0.74), (t) => wood(lerp(442, 738, t), 330), { dry: 0.1, streak: 0.7, joined: 1 });
  for (let i = 0; i < 90; i++) {
    const t = rand();
    const k = Math.min(5, Math.floor(t * 6));
    const [a, b] = [bough[k], bough[k + 1]];
    const f = (t * 6) % 1;
    p.dab(lerp(a[0], b[0], f), lerp(a[1], b[1], f) + rand.between(-0.2, 0.44) * 24 * (1 - t * 0.74), rand.between(8, 26), rand.between(0.8, 2.4), Math.atan2(b[1] - a[1], b[0] - a[0]), hand(p, lit(wood(lerp(a[0], b[0], f), 334), rand.between(0.5, 1.5)), 0.06), { dry: 0.4 });
  }
  for (const [x, y, a, l, w] of [[684, 306, 0.35, 70, 5], [738, 296, -0.5, 80, 5], [738, 296, 0.3, 64, 4.4], [624, 322, -0.95, 90, 6], [500, 304, -1.2, 80, 6]] as const) branch(p, x, y, a, l, w, 2, wood, {}, 0.2);
  laden(p, bough, 12, 1);
  // The leaves it has not let go of.
  for (const [x, y, s, a] of [[706, 330, 15, 1.7], [742, 342, 17, 1.3], [664, 338, 13, 1.9], [794, 322, 14, 1.5], [770, 268, 12, 0.4], [640, 262, 12, -0.5]] as const) {
    const k = warm(x, y, 1, [-0.6, 0, -0.7]);
    maple(p, x, y, s, a, warmed([ink("#8A7468"), ink("#1A1B22")], [ink("#D98A4E"), ink("#D98A4E")], k * 1.3), { sway: [0.05, 0.3] }, 1);
    p.dab(x, y - s * 0.3, s * 0.9, s * 0.24, 0.1, [ink("#EEF0F2"), ink("#4A5D7A")], { alpha: 0.85 });
  }
  p.line([[569, 318], [569, 336], [568, 368]], 1.4, [ink("#2B2B30"), ink("#0A0D13")], { brush: "line" });
  lantern(p);
  void at;

  // Two trunks we stand between.
  trunk(p, 1572, 0.56, 104, 0.01);
  trunk(p, -28, 0.62, 92, -0.012);
  falling([[260, 0.97, 0.76, 7]]);
  for (let i = 0; i < 46; i++) {
    const s = rand.between(16, 44);
    p.dab(rand.between(-200, 1800), rand.between(-300, 1200), s, s, 0, [ink("#FBFBFB"), ink("#6E82A0")], { brush: "flake", depth: rand.between(0.5, 0.72), alpha: 0.5, alphaNight: 0.3, streak: 1, from: rand.between(0.3, 0.7), to: 0.5 + rand.between(0.16, 0.26) });
  }
  return p.done();
}

/** Who made the prints. It has stopped, and is looking back at the light. */
function company(p: Painter): void {
  const d = 2.34;
  const [x, y] = [902, foot(d) + 3];
  fox(p, x, y, 50, (l) => through(air(y), warmed([stir(ink("#54423F"), ink("#B98A72"), l), stir(ink("#0C1018"), ink("#4A4650"), l)], [ink("#D98A5A"), ink("#D98A5A")], warm(x, y - 20, d, [-0.8, 0, -0.5]) * 1.2 * l), 0.86), (l) => through(air(y), [stir(ink("#B9BCC4"), ink("#F6F5F2"), l), stir(ink("#2A3950"), ink("#6E819E"), l)], 0.9), { depth: d }, 1, 0.12);
  // Snow on its back.
  for (let i = 0; i < 16; i++) p.dab(x + 3 + p.rand() * 14, y - 34 + p.rand() * 26, 5, 2, 1, [ink("#F2F3F4"), ink("#5A6E8C")], { depth: d, alpha: 0.8 });
}

function prints(p: Painter): void {
  const { rand } = p;
  // From where we stand, under the lantern, round, and away between the trees.
  const way: Pt[] = [[1120, 1180], [1010, 1010], [860, 912], [700, 868], [596, 842], [560, 800], [622, 768], [712, 742], [790, 706], [842, 668], [884, 632], [900, 617]];
  const n = 62;
  for (let i = 0; i < n; i++) {
    // Even steps on the ground are shorter as they go off.
    const t = i / n;
    const f = t * (way.length - 1);
    const k = Math.floor(f);
    const [a, b] = [way[k], way[k + 1]];
    const [x0, y0] = [lerp(a[0], b[0], f - k), lerp(a[1], b[1], f - k)];
    const d = (FLOOR - LEVEL) / (y0 - LEVEL);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const side = i % 2 ? 1 : -1;
    const [x, y] = [x0 - ((b[1] - a[1]) / l) * side * (6 / d), y0 + ((b[0] - a[0]) / l) * side * (3 / d)];
    const s = 9.5 / d;
    const c = snow(x, y);
    const turn = Math.atan(((b[1] - a[1]) * 0.6) / (b[0] - a[0] || 1)) + rand.normal() * 0.16;
    p.dab(x, y, s * rand.between(1.4, 1.9), s * rand.between(0.66, 0.86), turn, hand(p, lit(c, 0.62, 0.5), 0.05), { depth: d, brush: "disc", streak: 0.2 });
    p.dab(x - s * 0.1, y + s * 0.44, s * 1.7, s * 0.3, turn * 0.5, lit(c, 1.16, 1.3), { depth: d, from: 0.2, to: 0.2, alpha: 0.9 });
    if (d < 1.2) for (let j = 0; j < 4; j++) p.dab(x + (j - 1.5) * s * 0.34, y - s * 0.24, s * 0.34, s * 0.2, 0, lit(c, 0.42, 0.4), { depth: d, brush: "disc", streak: 0 });
  }
}

/** A swing, from some other time of year. */
function swing(p: Painter, limb: (x: number, y: number, a: number, long: number, thick: number, d: number, parts: number) => void): void {
  const { rand } = p;
  const d = 1.44;
  const y0 = 92;
  // The branch it was tied to, from the tree beside it.
  const bough: Pt[] = [[1250, 70], [1200, 78], [1140, 86], [1080, 88], [1020, 78]];
  p.line(bough, (t) => 17 * (1 - 0.6 * t), (t) => through(air(90), lit(BARK, 0.9), clear(d) * (1 - t * 0.1)), { depth: d, joined: 1 });
  laden(p, bough, 9, d);
  limb(1030, 80, 3.3, 60, 5, d, 2);
  const [xa, xb, y1] = [1102, 1166, foot(d) - 96];
  const cord: Tone = through(air(300), [ink("#55514D"), ink("#0C121C")], 1);
  for (const x of [xa, xb]) {
    p.stroke([x, y0 - 6], [x + 1.5, y1], 2.6, cord, { depth: d, from: 1, to: 1, dry: 0.1 });
    for (let i = 0; i < 60; i++) { const y = lerp(y0, y1, rand()); p.dab(x - 0.9, y, rand.between(4, 16), 1.1, 1.57, [ink("#F1F2F3"), ink("#4A5D7A")], { depth: d, alpha: 0.8, dry: 0.4 }); }
    p.stroke([x + 1.4, y1 - 3], [x + 1.6, y1 + 5], 4, cord, { depth: d });
  }
  p.stroke([xa - 9, y1 + 3], [xb + 11, y1 + 3], 6, through(air(600), [ink("#5B5048"), ink("#101724")], 0.92), { depth: d, from: 1, to: 1, dry: 0.1 });
  for (let i = 0; i < 40; i++) { const u = rand(); p.dab(lerp(xa - 6, xb + 8, u), y1 - 1 - 9 * Math.sin(u * 3.14) ** 0.5 * rand(), rand.between(8, 20), 5, rand.normal() * 0.1, hand(p, [stir(ink("#C3CAD6"), ink("#FBFBFA"), rand()), stir(ink("#2A3A54"), ink("#5F7391"), rand())], 0.02), { depth: d, from: 0.4, to: 0.4 }); }
}
