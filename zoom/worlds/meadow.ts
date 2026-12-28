// The summer in the lantern. One lies in the grass and looks up.
//
// The light stands high to the right and a little behind, so that whatever is thin is lit through: petals, blades, and
// the wing of a maple seed that a spider's thread has caught on its way down. The seed's own light is the next world.
// By night it is one of those nights that never get quite dark, and the light goes about by itself in the grass.

import { Painter, type Painting, type Pt, type Touch } from "../paint/brush.ts";
import { add, ink, run, stir, times, type Tone } from "../paint/colour.ts";
import { blade, clamp, cumulus, forest, hand, hills, leaves, lerp, lit, mixed, plus, smooth, through } from "../paint/kit.ts";
import { fbm, noise } from "../paint/noise.ts";
import { through as spline } from "../paint/solid.ts";
import type { World } from "./types.ts";

// The horizon lies low; the grass at depth 1 stands this far below it.
const LEVEL = 706;
const foot = (d: number) => LEVEL + 430 / d;
const SUN: Pt = [1480, -160];
const MOON: Pt = [1398, 128];

const SEED: Pt = [914, 420];

export const MEADOW: World = {
  id: "meadow",
  line: "In the lantern it is summer.",
  scale: 48,
  heart: [880, 480],
  ground: [ink("#7FB4D2"), ink("#0D1F28")],
  opening: {
    at: SEED,
    half: [15.6, 13],
    square: 2.1,
    liquid: 0,
    soft: [0.34, 0.02],
    widens: 0.56,
    clear: [24, 20, 24, 20],
    light: [[1.25, 1.2, 0.72], [1.5, 1.6, 1.1]],
    veil: [[1.05, 0.72, 0.18, 0.62], [0.42, 0.48, 0.16, 0.6]],
  },
};

const DAY = run([0, ink("#1F5FA8")], [0.35, ink("#3C86C4")], [0.7, ink("#86BEDD")], [0.92, ink("#CFE4E2")], [1, ink("#E9EDD8")]);
const NIGHT = run([0, ink("#06111D")], [0.4, ink("#0D2734")], [0.72, ink("#2A5158")], [0.9, ink("#6E7F72")], [1, ink("#A08E70")]);
const near = (x: number, y: number, [cx, cy]: Pt, r: number) => 1 / (1 + ((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
function sky(x: number, y: number): Tone {
  const t = clamp((y + 520) / (LEVEL + 520));
  return [add(DAY(t), ink("#FFF0C8"), near(x, y, SUN, 460) * 0.24), add(NIGHT(t), ink("#C9D6B8"), near(x, y, MOON, 230) * 0.07)];
}
const air = (x: number): Tone => sky(x, LEVEL - 90);

// The greens there are, each from its shade to what comes through it.
type Green = readonly [shade: string, own: string, light: string, shone: string];
const GREENS: readonly Green[] = [
  ["#123D2C", "#2F7A3C", "#8CBF4A", "#C9E060"], ["#17432F", "#3E8A46", "#A6CB58", "#DCEB74"], ["#0F3A3A", "#2C7465", "#7FBBA0", "#B4DE9A"],
  ["#2A4420", "#6E8C34", "#BFC658", "#EEE57E"], ["#123528", "#246338", "#6FA644", "#AFCF52"],
];
const green = (g: Green, l: number, shone = 0): Tone => {
  const day = stir(stir(ink(g[0]), ink(g[1]), smooth(0, 0.45, l)), ink(g[2]), smooth(0.4, 1, l));
  const night = stir(stir(ink("#020B0E"), ink("#0C2827"), smooth(0, 0.5, l)), ink("#4E7A66"), smooth(0.55, 1.05, l));
  return [stir(day, times(ink(g[3]), 1.12), shone), stir(night, ink("#7FA383"), shone * 0.5)];
};

function paintSky(p: Painter): void {
  const { rand } = p;
  p.depth = 90;
  for (let y = -900; y < LEVEL + 120; y += 20) p.stroke([-700, y], [2300, y], 34, sky(800, y), { brush: "flat" });
  for (const [w, l, n] of [[100, 420, 500], [46, 260, 800]] as const) for (let i = 0; i < n; i++) {
    const [x, y] = [rand.between(-640, 2240), lerp(-880, LEVEL + 20, (i + rand()) / n)];
    p.dab(x, y, l * rand.between(0.6, 1.3), w * rand.between(0.6, 1.2), rand.normal() * 0.1 - 0.06, hand(p, sky(x, y), 0.014, 0.01), { from: 0.3, to: 0.2, dry: 0.5, streak: 0.16 }, rand.normal() * 0.06);
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = [rand.between(-600, 2200), rand.between(-860, 420)];
    const r = rand() ** 6;
    p.dab(x, y, 1.4 + r * 3, 1.4 + r * 2.8, 0, [[0, 0, 0], times(ink("#DCE9E2"), 0.5 + r * 2.4)], { brush: "disc", alpha: 0, alphaNight: smooth(430, 60, y) * rand.between(0.3, 1) * (1 - near(x, y, MOON, 60)), streak: 0 });
  }
  p.dab(SUN[0], SUN[1], 1500, 1500, 0, [times(ink("#FFE9B0"), 0.62), [0, 0, 0]], { brush: "glow", from: 1, to: 1 });
  // The moon: a paring, the rest of it just seen.
  p.dab(MOON[0], MOON[1], 460, 460, 0, [[0, 0, 0], times(ink("#C9DCC0"), 0.22)], { brush: "glow", from: 1, to: 1 });
  p.dab(MOON[0], MOON[1], 50, 50, 0, [[0, 0, 0], ink("#54716F")], { brush: "disc", alpha: 0, alphaNight: 0.5, streak: 0.3 });
  for (let i = 0; i < 40; i++) {
    const a = lerp(-1.1, 1.75, i / 39) + 0.3;
    const thick = 7.6 * Math.sin(clamp((i + 0.5) / 40) * Math.PI) ** 0.9;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    p.stroke([MOON[0] + c * 25, MOON[1] + s * 25], [MOON[0] + c * (25 - thick), MOON[1] + s * (25 - thick)], 2.6, [[0, 0, 0], times(ink("#F6F0D4"), 1.3)], { alpha: 0, alphaNight: 1, from: 1, to: 1, dry: 0, streak: 0.1 });
  }
  // Fair-weather cloud, heaped to the left, and a long way off along the edge of the land.
  const cloud = (clear: number) => (l: number, x: number, y: number): Tone => {
    const lit_ = smooth(0.5, 0.92, l);
    return through(sky(x, LEVEL - 60), [
      stir(stir(ink("#7E9BC2"), ink("#C6D3E4"), smooth(0.06, 0.5, l)), times(ink("#FFFBF0"), 1.06), lit_),
      stir(stir(ink("#0E2129"), ink("#2C474E"), smooth(0.1, 0.55, l)), ink("#8FA797"), lit_ * 0.9),
    ], Math.min(1, clear * smooth(LEVEL + 40, LEVEL - 220, y) + 0.14));
  };
  const heap = (x: number, y: number, wide: number, tall: number, count: number, clear: number, depth: number): void =>
    cumulus(p, { at: [x, y], wide, high: tall, count, billow: 0.34, from: [0.62, -0.78], tone: cloud(clear), touch: { depth }, thin: 0.2 });
  heap(1240, 690, 420, 110, 9, 0.5, 60);
  heap(1720, 660, 360, 240, 7, 0.62, 52);
  heap(60, 640, 520, 330, 9, 0.8, 46);
  heap(410, 610, 330, 470, 7, 0.94, 40);
  heap(-340, 560, 380, 560, 7, 0.9, 38);
  heap(820, 668, 260, 96, 7, 0.6, 50);
  heap(1330, -60, 260, 96, 7, 0.85, 44);
  heap(2020, 420, 330, 330, 6, 0.8, 42);
  for (let i = 0; i < 90; i++) {
    // And high up, what the wind has combed out.
    const x = rand.between(500, 2100);
    const y = 150 - (x - 1000) * 0.16 + rand.normal() * 60;
    p.dab(x, y, rand.between(120, 330), rand.between(5, 17), -0.2 + rand.normal() * 0.06, mixed(sky(x, y), [ink("#F6FAF6"), ink("#5B7C80")], 0.6), { brush: "dry", dry: 0.7, alpha: 0.5, alphaNight: 0.3, from: 0.2, to: 0.05 }, 0.06);
  }
}

function paintLand(p: Painter): void {
  const { rand } = p;
  const far = (clear: number, blue: string, lightness: string) => (x: number, y: number, light: number, down: number): Tone =>
    through(air(x), [stir(ink(blue), ink(lightness), smooth(0.35, 1, light)), stir(ink("#0A1D22"), ink("#2F514C"), smooth(0.45, 1, light))], clear * (1 - down * 0.3));
  const h1 = hills(2.3, 682, 74, 420);
  forest(p, { from: -620, to: 2220, ridge: h1, foot: LEVEL + 30, depth: 26, tree: 12, tone: far(0.5, "#5E8FAE", "#A5C4C4") });
  const h2 = hills(6.1, 704, 60, 300);
  forest(p, { from: -620, to: 2220, ridge: h2, foot: LEVEL + 30, depth: 16, tree: 17, tone: far(0.72, "#3F7F78", "#A7C98C") });
  // The meadow itself, rising to the left, where the tree stands.
  const rise = (x: number) => LEVEL - 4 - 62 * smooth(900, -100, x) + 7 * Math.sin(x / 90);
  for (let x = -640; x < 2240; x += 40) p.stroke([x - 4, rise(x) + 60], [x + 46, rise(x + 40) + 60], 128, through(air(x), green(GREENS[1], 0.7), 0.72), { brush: "flat", depth: 9 });
  for (const [y, d] of [[LEVEL + 60, 8], [LEVEL + 90, 7]] as const) for (let x = -640; x < 2240; x += 60) p.stroke([x - 6, y + 160], [x + 66, y + 160], 330, through(air(x), green(GREENS[1], 0.45), 0.66), { brush: "flat", depth: d });
  for (let i = 0; i < 5200; i++) {
    const t = rand() ** 1.4;
    const x = rand.between(-620, 2220);
    const y = rise(x) + t * 118;
    const band = fbm(x / 190 + 3, y / 24, 3);
    const d = lerp(9, 6, t);
    let c = through(air(x), green(GREENS[band > 0.52 ? 3 : 1], clamp(0.35 + band * 0.8 + rand.normal() * 0.14), 0.2), 0.66 + 0.2 * t);
    if (rand.chance(0.16)) c = through(air(x), [ink(rand.pick(["#E9573C", "#F2C93E", "#F6F4EA", "#7C86D8", "#F4F1E2"])), ink("#3E5A54")], 0.84);
    p.dab(x, y, rand.between(3, 9), rand.between(2, 4), -1.57 + rand.normal() * 0.5, hand(p, c, 0.07), { depth: d, from: 0.5, to: 0.2 });
  }
  // The maple the seed came from, by itself, with the swing that hangs on it.
  const [mx, my, d] = [322, rise(322) + 14, 8] as const;
  const bark = (l: number): Tone => through(air(mx), [stir(ink("#3A3A38"), ink("#A08C6C"), l), stir(ink("#040C0F"), ink("#2B4440"), l)], 0.86);
  p.line([[mx, my], [mx + 2, my - 40], [mx - 1, my - 92]], (t) => 17 * (1.25 - 0.6 * t), bark(0.2), { depth: d });
  p.stroke([mx + 5, my - 2], [mx + 5, my - 60], 3, bark(0.9), { depth: d, dry: 0.4 });
  for (const [x, y] of [[mx - 60, my - 118], [mx + 66, my - 112], [mx + 100, my - 104]] as const) p.curve([mx, my - 66], [lerp(mx, x, 0.5), my - 98], [x, y], 7, bark(0.24), { depth: d, from: 1, to: 0.3 });
  for (const [x, y, w, h] of [[-66, 150, 62, 44], [60, 156, 66, 46], [0, 196, 76, 54], [-30, 238, 58, 40], [42, 232, 54, 40], [96, 132, 44, 28], [-104, 124, 40, 28], [8, 142, 62, 34]] as const) leaves(p, {
    at: [mx + x, my - y], size: [w, h], count: 420, leaf: 6.4, clumps: 11, from: [0.6, -0.8], through: 0.24, maples: 0, mass: 0.5,
    tone: (l, _x, _y, shone) => through(air(mx), green(GREENS[l > 0.6 ? 0 : 4], l * 0.92, shone ? 0.7 : 0), 0.86), touch: { depth: d, sway: [0.02, 0.1] },
  });
  const cord = through(air(mx), [ink("#4B4238"), ink("#0A1614")], 0.9);
  for (const x of [98, 112]) p.stroke([mx + x, my - 112], [mx + x + 7, my - 18], 1, cord, { depth: d, brush: "line" });
  p.stroke([mx + 102, my - 17], [mx + 122, my - 19], 2.4, cord, { depth: d });
}

// ---- What grows. Each is given where its head is, and its stalk goes down out of sight.
const stalk = (p: Painter, x: number, y: number, lean: number, thick: number, c: (t: number) => Tone, d: number, sway: number): void => {
  const long = Math.max(60, 1240 - y);
  p.line([[x, y], [x + lean * 30, y + long * 0.16], [x + lean * 120, y + long * 0.5], [x + lean * 150, y + long]], (t) => thick * (0.7 + 0.6 * t), (t) => c(t), { depth: d, dry: 0.05, streak: 0.4, sway: [sway, 0] });
};
const sized = (d: number) => ({ clear: 0.42 + 0.58 * Math.exp(-(d - 1) * 0.24) });

function poppy(p: Painter, x: number, y: number, s: number, d: number, lean: number, open = 1): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const g = rand.pick(GREENS);
  const sway = 0.9 * Math.min(1, 1 / d);
  stalk(p, x, y + s * 0.2, lean, s * 0.07, (t) => see(green(g, 0.75 - t * 0.5, 0.3 * (1 - t))), d, sway);
  const touch: Touch = { depth: d, sway: [sway, sway * 1.1] };
  const red = (l: number, shone: number): Tone => see([stir(stir(ink("#7E1A20"), ink("#DB3B2A"), smooth(0, 0.6, l)), times(ink("#FF8A4E"), 1.12), shone), stir(stir(ink("#14080F"), ink("#4A1F28"), l), ink("#8F4A40"), shone * 0.6)]);
  // Four petals, seen from below and beside: two behind, lit through, two before.
  for (const [a, w, l, shone] of [[-2.35, 0.95, 0.7, 0.5], [-0.8, 0.95, 0.9, 0.85], [-1.95, 1.05, 0.45, 0.1], [-1.15, 1, 0.62, 0.3]] as const) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const b = a * lerp(1, 1, open) + u * 0.62 * w * open + lean * 0.4;
      const long = s * (0.92 - 0.2 * u * u + 0.07 * Math.sin(u * 9 + a * 5)) * rand.between(0.95, 1.04);
      p.curve([x + Math.cos(b) * s * 0.06, y + s * 0.16 + Math.sin(b) * s * 0.06], [x + Math.cos(b + u * 0.16) * long * 0.6, y + s * 0.1 + Math.sin(b + u * 0.16) * long * 0.54], [x + Math.cos(b) * long, y + Math.sin(b) * long * 0.86 + s * 0.08 * u * u], s * 0.13, hand(p, red(clamp(l - Math.abs(u) * 0.18 + rand.normal() * 0.06), clamp(shone * (1 - Math.abs(u) * 0.4))), 0.04), { ...touch, from: 0.35, to: 0.9, dry: 0.1, streak: 0.5 });
    }
    // The dark at the root of each.
    p.curve([x, y + s * 0.18], [x + Math.cos(a) * s * 0.14, y + s * 0.1 + Math.sin(a) * s * 0.12], [x + Math.cos(a) * s * 0.3, y + s * 0.1 + Math.sin(a) * s * 0.26], s * 0.16, see([ink("#3A1218"), ink("#0A060A")]), { ...touch, from: 1, to: 0.2, alpha: 0.7 });
  }
}

function daisy(p: Painter, x: number, y: number, s: number, d: number, lean: number, tilt: number): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const sway = 0.8 * Math.min(1, 1 / d);
  stalk(p, x, y, lean, s * 0.07, (t) => see(green(GREENS[0], 0.8 - t * 0.5, 0.3 * (1 - t))), d, sway);
  const touch: Touch = { depth: d, sway: [sway, sway * 1.05] };
  const n = 21;
  const ray = (i: number): void => {
    const a = (i / n) * 6.283 + rand.normal() * 0.05;
    const l = s * rand.between(0.84, 1.03);
    const [c, z] = [Math.cos(a), Math.sin(a)];
    // Seen aslant: those on the far side are lit through, those near turn their backs, in shade.
    const back = z * tilt > 0;
    const day = back ? stir(ink("#AFC0D6"), ink("#F2F1E6"), rand()) : stir(ink("#FFF9EA"), times(ink("#FFFDF4"), 1.12), rand());
    p.stroke([x + c * s * 0.2, y + z * s * 0.2 * tilt], [x + c * l + lean * s * 0.1, y + z * l * tilt], s * 0.23, hand(p, see([day, stir(ink("#38545A"), ink("#A9BFB6"), back ? 0.25 : 0.9)]), 0.03), { ...touch, brush: "leaf", from: 0.62, to: 0.86 });
  };
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.sin((a / n) * 6.283) * tilt - Math.sin((b / n) * 6.283) * tilt);
  for (const i of order.slice(0, 11)) ray(i);
  for (let i = 0; i < 40; i++) {
    const [a, r] = [rand() * 6.283, Math.sqrt(rand()) * 0.27];
    p.dab(x + Math.cos(a) * r * s, y + Math.sin(a) * r * s * Math.max(0.4, Math.abs(tilt)) - s * 0.05, s * 0.09, s * 0.07, 0, hand(p, see([stir(ink("#C98A1E"), ink("#FFE05A"), clamp(0.5 + Math.cos(a) * 0.3 - Math.sin(a) * 0.4)), stir(ink("#2B2A18"), ink("#8C8850"), rand())]), 0.05), { ...touch, brush: "disc", streak: 0.2 });
  }
  for (const i of order.slice(11)) ray(i);
}

function cornflower(p: Painter, x: number, y: number, s: number, d: number, lean: number): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const sway = 0.9 * Math.min(1, 1 / d);
  stalk(p, x, y + s * 0.5, lean, s * 0.09, (t) => see(green(GREENS[2], 0.8 - t * 0.5, 0.2 * (1 - t))), d, sway);
  const touch: Touch = { depth: d, sway: [sway, sway * 1.1] };
  const blue = (l: number): Tone => see([stir(stir(ink("#1E2C86"), ink("#3F62DC"), smooth(0, 0.6, l)), ink("#A9B8FF"), smooth(0.6, 1.1, l)), stir(ink("#070C22"), ink("#4C5F94"), l)]);
  for (let i = 0; i < 13; i++) {
    const a = -1.57 + ((i - 6) / 6) * 1.5 + rand.normal() * 0.08;
    const l = s * rand.between(0.8, 1.08);
    const [ex, ey] = [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.74];
    p.curve([x + Math.cos(a) * s * 0.1, y + s * 0.1], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5], [ex, ey], s * 0.13, hand(p, blue(0.4 + rand() * 0.4), 0.06), { ...touch, from: 0.3, to: 1, dry: 0 });
    for (let k = -2; k <= 2; k++) p.stroke([lerp(x, ex, 0.72), lerp(y, ey, 0.72)], [ex + Math.cos(a + k * 0.42) * s * 0.3, ey + Math.sin(a + k * 0.42) * s * 0.26], s * 0.12, hand(p, blue(0.62 + rand() * 0.45), 0.06), { ...touch, brush: "leaf" });
  }
  for (let i = 0; i < 12; i++) p.stroke([x + rand.normal() * s * 0.08, y], [x + rand.normal() * s * 0.26, y - s * rand.between(0.3, 0.52)], s * 0.05, see([stir(ink("#5B2C8C"), ink("#C6A2F0"), rand()), ink("#59608A")]), { ...touch, from: 0.8, to: 1 });
  // The cup, scaled like a small pine cone.
  for (let i = 0; i < 14; i++) p.dab(x + (((i % 4) - 1.5) / 1.5) * s * 0.13, y + s * (0.52 - Math.floor(i / 4) * 0.12), s * 0.19, s * 0.13, -1.57, hand(p, see(green(GREENS[2], 0.3 + (i % 4) * 0.2)), 0.08), { ...touch, brush: "leaf" });
}

function buttercup(p: Painter, x: number, y: number, s: number, d: number, lean: number): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const sway = 0.9 * Math.min(1, 1 / d);
  stalk(p, x, y + s * 0.3, lean, s * 0.09, (t) => see(green(GREENS[3], 0.85 - t * 0.5, 0.4 * (1 - t))), d, sway);
  for (const [a, l] of [[-2.6, 0.5], [-0.5, 0.9], [-1.57, 1], [-2.1, 0.62], [-1.0, 0.8]] as const) {
    for (let i = -2; i <= 2; i++) p.curve([x, y + s * 0.26], [x + Math.cos(a) * s * 0.4 + i * s * 0.07, y + s * 0.18 + Math.sin(a) * s * 0.3], [x + Math.cos(a) * s * 0.78 + i * s * 0.13, y + Math.sin(a) * s * 0.7 + Math.abs(i) * s * 0.05], s * 0.26, hand(p, see([stir(ink("#D29A12"), times(ink("#FFEE6A"), 1.12), clamp(l + i * 0.1)), stir(ink("#2E2E16"), ink("#A5A25A"), l * 0.8)]), 0.03), { depth: d, sway: [sway, sway * 1.1], from: 0.3, to: 0.9, dry: 0, streak: 0.2 });
  }
}

/** Cow parsley: rays from one point, and from each again, and at the end of each a crumb of white. */
function lace(p: Painter, x: number, y: number, s: number, d: number, lean: number): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const sway = 0.7 * Math.min(1, 1 / d);
  const root: Pt = [x - lean * s * 0.3, y + s * 0.72];
  stalk(p, ...root, lean, s * 0.05, (t) => see(green(GREENS[4], 0.8 - t * 0.5, 0.3 * (1 - t))), d, sway);
  const touch: Touch = { depth: d, sway: [sway, sway * 1.15] };
  const n = 15;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1;
    const back = i % 2;
    const [ex, ey] = [x + u * s, y - s * 0.16 * (1 - u * u) - back * s * 0.1 + rand.normal() * s * 0.03];
    p.curve(root, [lerp(root[0], ex, 0.45), lerp(root[1], ey, 0.62)], [ex, ey + s * 0.12], s * 0.018, see(green(GREENS[4], 0.75, 0.4)), { ...touch, brush: "line", from: 1, to: 0.8 });
    for (let k = 0; k < 13; k++) {
      const v = ((k + 0.5) / 13) * 2 - 1;
      const [fx, fy] = [ex + v * s * 0.17, ey - s * 0.035 * (1 - v * v) + rand.normal() * s * 0.018];
      if (k % 2 === 0) p.stroke([ex, ey + s * 0.12], [fx, fy], s * 0.01, see(green(GREENS[3], 0.8, 0.5)), { ...touch, brush: "line" });
      const white = clamp(0.42 + u * 0.24 + v * 0.26 + rand.normal() * 0.2 - back * 0.1);
      for (let j = 0; j < 3; j++) p.dab(fx + rand.normal() * s * 0.018, fy + rand.normal() * s * 0.016, s * rand.between(0.022, 0.046), s * rand.between(0.018, 0.034), rand() * 3, see([stir(ink("#A9BFC4"), times(ink("#FFFEF4"), 1.1), white), stir(ink("#31504F"), ink("#B3C7B8"), white)]), { ...touch, brush: "disc", streak: 0.1 });
    }
  }
}

/** Grass in flower: a plume of small husks on hairs. */
function plume(p: Painter, x: number, y: number, high: number, d: number, lean: number, kind: number): void {
  const { rand } = p;
  const { clear } = sized(Math.max(1, d));
  const see = (c: Tone): Tone => through(air(x), c, clear);
  const sway = 1.3 * Math.min(1, 1 / d);
  const own: readonly [string, string, string] = kind < 0.4 ? ["#7A5A66", "#C79AA0", "#F3D3BE"] : kind < 0.75 ? ["#6E6A2E", "#C2AE5C", "#FBE9A6"] : ["#3F6A3A", "#93B45A", "#E4F09A"];
  const c = (l: number): Tone => see([stir(stir(ink(own[0]), ink(own[1]), smooth(0, 0.5, l)), times(ink(own[2]), 1.08), smooth(0.45, 1, l)), stir(ink("#0B1D1D"), ink("#8BA48A"), l * 0.9)]);
  stalk(p, x + lean * high * 0.12, y + high * 0.88, lean, Math.max(1.4, high * 0.02), (t) => see(green(GREENS[3], 0.8 - t * 0.5, 0.4 * (1 - t))), d, sway);
  const spine = (t: number): Pt => [x + lean * high * 0.5 * (1 - t) ** 2 * -1 + lean * high * 0.12, y + high * 0.9 * t];
  p.line(Array.from({ length: 8 }, (_, i) => spine(1 - i / 7)), high * 0.012, c(0.6), { depth: d, brush: "line", sway: [sway, sway * 1.4] });
  const tiers = 15;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const [sx, sy] = spine(t);
    const w = high * 0.3 * Math.sin(Math.min(1, t * 1.1 + 0.1) * 2.6);
    for (const s of [-1, 1]) {
      const [ex, ey] = [sx + s * w * rand.between(0.5, 1), sy - high * rand.between(0.0, 0.1)];
      p.curve([sx, sy], [lerp(sx, ex, 0.6), sy - high * 0.09], [ex, ey], high * 0.008, c(0.5), { depth: d, brush: "line", sway: [sway * 1.2, sway * 1.35] });
      for (let k = 0; k < 4; k++) {
        const q = 0.35 + 0.65 * ((k + rand() * 0.5) / 4);
        p.dab(lerp(sx, ex, q), lerp(sy, ey, q) - high * 0.05 * Math.sin(q * 3) + rand() * high * 0.02, high * 0.062, high * 0.02, 1.2 * s * -1 + rand.normal() * 0.4 - 1.57, hand(p, c(clamp(0.5 + s * 0.24 + rand.normal() * 0.24)), 0.08), { depth: d, brush: "leaf", sway: [sway * 1.25, sway * 1.4] });
      }
    }
  }
}

/** A dandelion gone to seed: a globe of stars. */
function clock(p: Painter, x: number, y: number, r: number, d: number, lean: number): void {
  const { rand } = p;
  const sway = 0.7;
  stalk(p, x, y, lean, r * 0.12, (t) => [stir(ink("#C78A72"), ink("#7FA24A"), t), stir(ink("#4A6A5C"), ink("#0D2422"), t)], d, sway);
  const touch: Touch = { depth: d, sway: [sway, sway * 1.05] };
  for (let i = 0; i < 24; i++) p.dab(x + rand.normal() * r * 0.09, y + rand.normal() * r * 0.09, r * 0.16, r * 0.06, rand() * 3, [stir(ink("#5B4632"), ink("#B79A6C"), rand()), stir(ink("#0E1B1A"), ink("#4E6152"), rand())], { ...touch, brush: "leaf" });
  const stars = Array.from({ length: 108 }, (_, i) => {
    // Evenly over a ball.
    const z = 1 - (2 * (i + 0.5)) / 108;
    const a = i * 2.39996;
    const q = Math.sqrt(1 - z * z);
    return { x: Math.cos(a) * q, y: Math.sin(a) * q, z };
  }).sort((a, b) => a.z - b.z);
  for (const s of stars) {
    if (s.x < -0.5 && s.y < -0.1 && s.z > -0.3 && rand.chance(0.6)) continue; // some have gone
    const [cx, cy] = [x + s.x * r * 0.9, y + s.y * r * 0.9];
    const l = clamp(0.5 + s.x * 0.36 - s.y * 0.34 + s.z * 0.1);
    const c: Tone = [stir(ink("#A9BED0"), times(ink("#FFFDF2"), 1.14), l), stir(ink("#26444A"), ink("#C3D5C4"), l)];
    p.stroke([x + s.x * r * 0.12, y + s.y * r * 0.12], [cx, cy], r * 0.008, c, { ...touch, brush: "line", alpha: 0.55 });
    const turn = Math.atan2(s.y, s.x);
    const flat = Math.abs(s.z);
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * 6.283;
      const [u, v] = [Math.cos(a) * flat * r * 0.2, Math.sin(a) * r * 0.2];
      p.curve([cx, cy], [cx + (u * Math.cos(turn) - v * Math.sin(turn)) * 0.6 + s.x * r * 0.04, cy + (u * Math.sin(turn) + v * Math.cos(turn)) * 0.6 + s.y * r * 0.04], [cx + u * Math.cos(turn) - v * Math.sin(turn) + s.x * r * 0.11, cy + u * Math.sin(turn) + v * Math.cos(turn) + s.y * r * 0.11], r * 0.0062, c, { ...touch, brush: "line", alpha: 0.7, from: 1, to: 0.3 });
    }
  }
}

function butterfly(p: Painter, x: number, y: number, s: number, d: number, turn: number, wing: readonly [string, string, string]): void {
  const [c, n] = [Math.cos(turn), Math.sin(turn)];
  const q = (u: number, v: number): Pt => [x + (u * c - v * n) * s, y + (u * n + v * c) * s];
  const see = (t: Tone): Tone => through(air(x), t, sized(Math.max(1, d)).clear);
  const tone = (l: number): Tone => see([stir(ink(wing[0]), ink(wing[1]), l), stir(ink("#1E3436"), ink("#C9D4C0"), l)]);
  for (const [k, l] of [[0.5, 0.35], [1, 1]] as const) {
    // The far wing narrow, the near one open.
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      p.stroke(q(0.1, 0), q((0.1 + 0.95 * Math.sin(u * 1.9 + 0.2)) * (k === 1 ? 1 : -0.42), -0.95 * Math.cos(u * 1.6) * (1 - 0.1 * u) - 0.1), s * 0.17, hand(p, tone(clamp(l - u * 0.2)), 0.05), { depth: d, from: 0.4, to: 0.9, dry: 0, sway: [0.5, 0.7] });
      p.stroke(q(0.05, 0.05), q((0.1 + 0.62 * Math.sin(u * 2 + 0.4)) * (k === 1 ? 1 : -0.42), 0.6 * Math.sin(u * 1.8) + 0.1), s * 0.15, hand(p, tone(clamp(l * 0.86 - u * 0.1)), 0.05), { depth: d, from: 0.4, to: 0.9, dry: 0, sway: [0.5, 0.7] });
    }
    p.dab(...q((0.72) * (k === 1 ? 1 : -0.42), -0.42), s * 0.16, s * 0.14, 0, see([ink(wing[2]), ink("#2A4040")]), { depth: d, brush: "disc", sway: [0.6, 0.6] });
  }
  p.stroke(q(0.02, -0.34), q(-0.02, 0.46), s * 0.12, see([ink("#3A2E2A"), ink("#0B1716")]), { depth: d, dry: 0, sway: [0.5, 0.5] });
  for (const k of [-0.16, 0.2]) p.curve(q(0, -0.3), q(k * 0.6, -0.6), q(k, -0.8), s * 0.03, see([ink("#3A2E2A"), ink("#7E958A")]), { depth: d, brush: "line", sway: [0.5, 0.5] });
}

function paintGrass(p: Painter): void {
  const { rand } = p;
  const rows: readonly (readonly [d: number, n: number, high: number])[] = [[6.4, 700, 0.92], [5, 760, 0.96], [4, 780, 0.98], [3.2, 760, 1], [2.6, 700, 1], [2.1, 640, 1], [1.72, 560, 1.02], [1.42, 480, 1.02], [1.2, 420, 1.04], [1.04, 330, 1]];
  for (const [k, [d, n, high]] of rows.entries()) {
    const { clear } = sized(d);
    const base = foot(d);
    const h = (430 / d) * high;
    // The dark between the stems, so that no blade stands on nothing.
    for (let x = -640; x < 2240; x += 44 / d + 9) {
      const top = base - h * (0.5 + 0.34 * noise(x / 26 + k * 5, 3));
      const c = through(air(x), green(GREENS[k % 5], 0.12 + 0.24 * noise(x / 40, k)), clear * 0.96);
      p.stroke([x, base + 700], [x + rand.normal() * 10, top], 90 / d + 16, hand(p, c, 0.06), { depth: d, from: 1, to: 0.02, dry: 0.3 });
    }
    for (let i = 0; i < n; i++) {
      const x = rand.between(-620, 2220);
      const g = GREENS[Math.floor(noise(x / 130 + k * 7, k) * 4.99)];
      const l = clamp(0.42 + rand.normal() * 0.34);
      const shone = rand.chance(0.32) ? rand() : 0;
      const tall = h * rand.between(0.55, 1.22);
      const from = base + 260 / d;
      const lean = rand.between(-0.42, 0.34) + 0.12 * Math.sin(x / 200);
      blade(p, x, from, tall + 260 / d, lean * 0.6, rand.between(5, 11) / d ** 0.86, (t) => through(air(x), green(g, clamp(l * (0.24 + 0.86 * t)), shone * smooth(0.35, 1, t)), clear), { depth: d, sway: [0, (14 / d) * 0.09] }, rand.between(0.2, 1.1));
    }
    // And among them what is in flower, by the hundred far off and one by one near to.
    const flowers = Math.round([150, 150, 130, 100, 74, 52, 34, 20, 11, 5][k]);
    for (let i = 0; i < flowers; i++) {
      const x = rand.between(-560, 2160);
      const y = base - h * rand.between(0.86, 1.26);
      const s = 34 / d;
      const patch = noise(x / 170 + k * 1.3, 9);
      const lean = rand.between(-0.3, 0.3);
      // Where the seed hangs, nothing stands in front of it.
      if (d < 1.5 && Math.abs(x - 900) < 210) continue;
      if (d < 2.1 && Math.abs(x - 1296) < 74) continue;
      if (d > 3) {
        const c = patch < 0.4 ? "#EC4B33" : patch < 0.55 ? "#F7D348" : patch < 0.7 ? "#FBF8EC" : "#6F84E6";
        for (let j = 0; j < 4; j++) p.dab(x + rand.normal() * s * 0.3, y + rand.normal() * s * 0.24, s * 0.8, s * 0.5, rand() * 3, hand(p, through(air(x), [ink(c), ink("#4B6660")], clear), 0.1), { depth: d, sway: [0.2, 0.2] });
      } else if (patch < 0.36) poppy(p, x, y, s * 1.5, d, lean);
      else if (patch < 0.5) buttercup(p, x, y, s * 0.8, d, lean);
      else if (patch < 0.7) daisy(p, x, y, s * 1.05, d, lean, rand.between(-0.6, 0.45));
      else if (patch < 0.84) cornflower(p, x, y, s, d, lean);
      else plume(p, x, y - 60 / d, 150 / d, d, lean * 1.4, rand());
    }
    if (k === 5) {
      ears(p, 1296, d);
      p.depth = 1;
      butterfly(p, 470, 566, 20, 2, -0.5, ["#4C7CC8", "#A9D0FF", "#26356A"]);
    }
  }
}

// It has gone ahead here too: two ears, and a look back over the grass.
function ears(p: Painter, x: number, d: number): void {
  const y = LEVEL - 34;
  const touch: Touch = { depth: d * 1.02, dry: 0.1 };
  const fur = (l: number): Tone => through(air(x), [stir(stir(ink("#6A2C1C"), ink("#C9632C"), smooth(0, 0.5, l)), times(ink("#FFB568"), 1.08), smooth(0.5, 1, l)), stir(ink("#0B1112"), ink("#6E6E56"), l)], 0.9);
  const pale = (l: number): Tone => through(air(x), [stir(ink("#C4BFB8"), ink("#FFF8EA"), l), stir(ink("#26393A"), ink("#A9B8A4"), l)], 0.92);
  for (const [s, l] of [[-1, 0.4], [1, 0.9]] as const) {
    for (let i = 0; i < 9; i++) p.stroke([x + s * (6 + i * 1.7), y + 4], [x + s * (15 + i * 0.35), y - 34], 4, hand(p, fur(i > 6 ? l : l - 0.1), 0.05), { ...touch, from: 1, to: 0.2 });
    p.stroke([x + s * 12, y + 2], [x + s * 15.4, y - 25], 7, through(air(x), [stir(ink("#4A2420"), ink("#F09A74"), l), ink("#1B2422")], 0.9), { ...touch, from: 1, to: 0.1 });
    p.stroke([x + s * 14, y - 24], [x + s * 15.6, y - 35], 4, fur(-0.4), { ...touch, from: 1, to: 0.1 });
  }
  for (let i = 0; i < 60; i++) {
    const [u, v] = [p.rand() * 2 - 1, p.rand()];
    p.dab(x + u * 22 * (1 - v * 0.4), y + 4 + v * 40, 11, 6, 1.57 + u * 0.7, hand(p, Math.abs(u) > 0.5 && v > 0.5 ? pale(0.5 + u * 0.4) : fur(0.5 + u * 0.36 - v * 0.1), 0.05), { ...touch, from: 0.7, to: 0.2 });
  }
  for (const s of [-1, 1]) p.dab(x + s * 9.4, y + 17, 5.4, 4, s * 0.35, [ink("#20140F"), ink("#C9B45E")], { ...touch, brush: "leaf" });
  for (const s of [-1, 1]) p.dab(x + s * 9.4 + 1, y + 16, 1.4, 1.4, 0, [[1.3, 1.2, 1], [1.4, 1.3, 0.8]], { ...touch, brush: "disc" });
  p.dab(x, y + 36, 7, 5, 0, [ink("#1B1412"), ink("#05090A")], { ...touch, brush: "disc" });
}

// ---- The seed: a maple's, that should have spun to the ground, on a thread.
function seed(p: Painter): void {
  const { rand } = p;
  const [sx, sy] = SEED;
  // The thread, from the grass on one side to the lace on the other; the seed hangs from it by its stalk.
  const silk = (k: number): Tone => [times(ink("#FFFFFF"), k), times(ink("#CFE0CC"), k * 0.8)];
  const line = spline([[478, 262], [640, 300], [790, 330], [940, 340], [1090, 290], [1206, 206]]);
  const thread = (at: (t: number) => readonly number[], w: number, n = 34): void => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i / n), at((i + 1) / n)];
      const k = 0.7 + 0.8 * noise(i * 0.8 + w * 9, 2) ** 2;
      p.stroke([a[0], a[1]], [b[0], b[1]], w, silk(k), { brush: "line", alpha: clamp(0.45 + k * 0.5), alphaNight: clamp(0.2 + k * 0.4), from: 1, to: 1, joined: 3 });
    }
  };
  thread(line, 1.3);

  // Its two wings, green still, and rosy where the sun has been longest. Along one 0 to 1; across it from the stout edge,
  // which is turned from the stalk, to the thin one.
  const wing = (stout: (t: number) => readonly number[], thin: (t: number) => readonly number[], k: number, n: number): void => {
    const on = (u: number, v: number): Pt => {
      const [a, b] = [stout(u), thin(u)];
      const curl = Math.sin(v * 3.14) * 4 * Math.sin(u * 3.14);
      const torn = 1 + 0.022 * Math.sin(u * 37) * smooth(0.3, 0.8, u);
      return [lerp(a[0], b[0], v * torn) + curl, lerp(a[1], b[1], v * torn) - curl];
    };
    const film = (u: number, v: number): Tone => {
      const cloudy = fbm(u * 9 + v * 2, v * 6 - u * 3 + k, 3);
      const l = clamp(0.7 + (cloudy - 0.5) * 0.8 - 0.55 * clamp(1 - v * 5) - 0.55 * clamp(1 - u * 4.5) + v * 0.14) * k;
      const rose = smooth(0.34, 0.95, u * 0.75 + v * 0.35 + (cloudy - 0.5) * 0.5) * 0.62;
      const day = stir(stir(stir(ink("#4E6A22"), ink("#A9BE48"), smooth(0, 0.5, l)), ink("#F0F2A6"), smooth(0.4, 1, l)), stir(ink("#B0483E"), ink("#FFC2A0"), l), rose);
      return [times(day, 1.08), stir(stir(ink("#14211A"), ink("#647A56"), smooth(0, 0.5, l)), stir(ink("#B4C496"), ink("#C9A794"), rose), smooth(0.45, 1, l))];
    };
    const [m, w] = [48, 16];
    for (let i = 0; i < m; i++) for (let j = 0; j < w; j++) p.cell(on(i / m, j / w), on((i + 1) / m, j / w), on((i + 1) / m, (j + 1) / w), film((i + 0.5) / m, (j + 0.5) / w));
    for (let i = 0; i < n; i++) {
      const [u, v] = [rand() ** 0.9, rand()];
      const du = rand.between(0.008, 0.03);
      p.stroke(on(clamp(u - du), clamp(v - du * 2.4)), on(clamp(u + du * 0.8), clamp(v + du * 3)), rand.between(0.7, 2.6), hand(p, film(u, v), 0.04), { from: 0.4, to: 0.2, dry: 0.4, alpha: 0.75 });
    }
    // The veins leave the stout edge close together, run along it, and bend away across the film, parting as they go.
    const sap = (l: number): Tone => [stir(ink("#5E7424"), ink("#B9C65C"), l), stir(ink("#17241A"), ink("#6E8060"), l)];
    const vein = (u0: number, v0: number, u1: number, v1: number, wide: number, order: number): void => {
      const at = (t: number): Pt => on(clamp(lerp(u0, u1, t ** 0.8)), clamp(lerp(v0, v1, t ** 1.7)));
      const pts = Array.from({ length: 10 }, (_, i) => at(i / 9));
      p.line(pts, (t) => wide * (1 - t * 0.7), sap(order * 0.2 + rand() * 0.25), { brush: "line", alpha: 0.8, from: 1, to: 0.3 });
      p.line(pts.map(([x, y]): Pt => [x + wide * 0.6, y - wide * 0.5]), wide * 0.4, [times(ink("#FFFBD0"), 1.12), ink("#C9D6AC")], { brush: "line", alpha: 0.42, from: 1, to: 0.2 });
      if (order > 1) return;
      for (const t of [0.4, 0.62, 0.8]) {
        const [u, v] = [lerp(u0, u1, t ** 0.8), lerp(v0, v1, t ** 1.7)];
        vein(u, v, u + (u1 - u0) * 0.34 * (1.2 - t), Math.min(1, v + (1 - v) * rand.between(0.5, 1)), wide * 0.55, order + 1);
      }
    };
    for (let i = 0; i < 20; i++) {
      const u = 0.02 + 0.86 * (i / 20);
      vein(u, 0.04, Math.min(1, u + 0.3 * (1.15 - u) + 0.05), 1, 0.95 - 0.35 * u, 0);
    }
    const rib = (v: number, wide: number, c: Tone, alpha = 1): void => p.line(Array.from({ length: 26 }, (_, i) => on(i / 25, v)), (t) => wide * (1.15 - 0.8 * t), c, { alpha, dry: 0.12, streak: 0.5 });
    rib(0.015, 7, sap(0.05));
    rib(0.05, 2, sap(0.8), 0.9);
    rib(-0.01, 1.5, [times(ink("#FBFFD0"), 1.15), ink("#C6D6A8")], 0.8);
    p.line(Array.from({ length: 44 }, (_, i) => on(i / 43, 1)), 1.1, [times(ink("#FFF1DC"), 1.25), ink("#D6D8BC")], { dry: 0.2, alpha: 0.9 });
    p.line(Array.from({ length: 9 }, (_, i) => on(1, i / 8)), 1.1, [times(ink("#FFE3CC"), 1.2), ink("#D6D8BC")], { dry: 0.2, alpha: 0.9 });
  };
  // The farther, turned a little from us, its nut half hidden.
  wing(spline([[sx + 40, sy + 8], [sx + 66, sy + 52], [sx + 104, sy + 104], [sx + 150, sy + 146], [sx + 196, sy + 166]]), spline([[sx + 60, sy - 12], [sx + 94, sy + 14], [sx + 142, sy + 46], [sx + 190, sy + 86], [sx + 212, sy + 132], [sx + 204, sy + 164]]), 0.86, 900);
  const far = (r: number, a: number): Pt => [sx + 45 + Math.cos(a) * r * 21.5, sy - 3 + Math.sin(a) * r * 18.6];
  const husk = (r: number, a: number): Tone => {
    const l = clamp(0.56 + Math.cos(a + 0.9) * r * 0.42 - 0.34 * smooth(0.66, 1, r) + (fbm(Math.cos(a) * r * 2.6 + 3, Math.sin(a) * r * 2.6, 3) - 0.5) * 0.4);
    return [stir(stir(ink("#33481A"), ink("#7E9636"), smooth(0, 0.5, l)), ink("#D6DC7C"), smooth(0.46, 1, l)), stir(stir(ink("#0B140E"), ink("#33432A"), smooth(0, 0.5, l)), ink("#93A674"), smooth(0.5, 1, l))];
  };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 40; j++) p.cell(far(1 - i / 10, (j / 40) * 6.2832), far(1 - i / 10, ((j + 1) / 40) * 6.2832), far(0.9 - i / 10, ((j + 1) / 40) * 6.2832), husk(0.95 - i / 10, ((j + 0.5) / 40) * 6.2832));
  for (let i = 0; i < 1500; i++) {
    const [a, r] = [rand() * 6.2832, 0.985 * Math.sqrt(rand())];
    const da = rand.between(0.07, 0.22);
    p.curve(far(r, a - da), far(r * 1.01, a), far(r * (1 + rand.normal() * 0.02), a + da), rand.between(0.4, 1.5), hand(p, husk(r, a), 0.05), { from: 0.4, to: 0.15, dry: 0.4 });
  }
  p.line(Array.from({ length: 24 }, (_, i) => far(0.985, lerp(-1.9, 0.9, i / 23))), (t) => 1.1 * Math.sin(clamp(t * 0.9 + 0.05) * 3.1), [times(ink("#FBFBD0"), 1.1), ink("#B9C896")], { alpha: 0.85, dry: 0.3 });
  for (let i = 0; i < 170; i++) {
    const a = lerp(-2.7, 1.5, rand());
    p.curve(far(0.98, a), far(1.05, a + 0.02), far(rand.between(1.06, 1.15), a + rand.normal() * 0.07), 0.18, [times(ink("#FFFBD6"), 0.95), times(ink("#D6E2B4"), 0.7)], { brush: "line", alpha: 0.6, from: 1, to: 0.1 });
  }
  wing(spline([[sx + 6, sy + 20], [sx - 22, sy + 66], [sx - 66, sy + 122], [sx - 122, sy + 170], [sx - 180, sy + 196]]), spline([[sx - 22, sy - 6], [sx - 66, sy + 20], [sx - 124, sy + 50], [sx - 184, sy + 96], [sx - 212, sy + 152], [sx - 194, sy + 194]]), 1, 1700);
  // The stalk, over the thread and down between the two.
  const stem = (l: number): Tone => [stir(ink("#6E3A34"), ink("#D88A70"), l), stir(ink("#141C16"), ink("#7D8468"), l)];
  p.line([[sx + 40, sy - 92], [sx + 25, sy - 84], [sx + 20, sy - 58], [sx + 22, sy - 32], [sx + 24, sy - 12]], (t) => 3 + 2.4 * t, stem(0.3), { dry: 0.1 });
  p.line([[sx + 41, sy - 93], [sx + 26.4, sy - 84.6], [sx + 21.6, sy - 58], [sx + 23.6, sy - 32]], 1, stem(1), { dry: 0.2, alpha: 0.9 });
  p.dab(sx + 42, sy - 92, 6, 5, -0.4, stem(0.5), { brush: "disc" });

  // The nut, seen against the light: a shell one can nearly see through.
  const at = (r: number, a: number): Pt => {
    // It draws in towards the wing it bears, down to the left.
    const pull = 1 + 0.16 * Math.max(0, Math.cos(a - 2.3)) ** 3;
    return [sx + Math.cos(a) * r * 19.6 * pull, sy + Math.sin(a) * r * 16.8 * pull];
  };
  const shell = (r: number, a: number): Tone => {
    const l = clamp(0.62 + 0.26 * Math.cos(a + 0.8) - 0.5 * smooth(0.8, 1.36, r) + (fbm(Math.cos(a) * 3 + 7, Math.sin(a) * 3 + r * 2, 3) - 0.5) * 0.5 + 0.3 * smooth(0.95, 0.7, r));
    return [times(stir(stir(ink("#3C5218"), ink("#93AA38"), smooth(0, 0.45, l)), ink("#F4F2A0"), smooth(0.42, 1, l)), 1.06), stir(stir(ink("#0B150D"), ink("#435630"), smooth(0, 0.5, l)), ink("#CFDA92"), smooth(0.5, 1, l))];
  };
  const [rings, turns] = [20, 64];
  const R = (i: number) => 1.4 * (1 - i / rings);
  for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) p.cell(at(R(i), (j / turns) * 6.2832), at(R(i), ((j + 1) / turns) * 6.2832), at(R(i + 1), ((j + 1) / turns) * 6.2832), shell((R(i) + R(i + 1)) / 2, ((j + 0.5) / turns) * 6.2832));
  for (let i = 0; i < 4600; i++) {
    const [r, a] = [1.39 - rand() ** 1.5 * 1.2, rand() * 6.2832];
    const fine = rand() < 0.66;
    const da = (fine ? 0.08 : 0.18) * rand.between(0.5, 1.2);
    // Its fibres run from the stalk round to the foot.
    p.curve(at(r, a - da), at(r * 1.004, a), at(r * (1 + rand.normal() * 0.02), a + da), fine ? rand.between(0.12, 0.46) : rand.between(0.7, 1.6), hand(p, lit(shell(r, a), rand.between(0.84, 1.18)), 0.05), { from: 0.4, to: 0.15, dry: 0.4 });
  }
  p.opening();
  // Over it, only at its edge: the light on the shell's round, its shade, and hairs with the sun in them.
  for (let i = 0; i < 520; i++) {
    const a = rand() * 6.2832;
    const r = rand.between(1.33, 1.41);
    const l = rand.between(0.04, 0.17);
    const c = clamp(0.5 + 0.5 * Math.cos(a + 0.8));
    p.curve(at(r, a), at(r + l * 0.6, a + 0.02), at(r + l, a + rand.normal() * 0.07), 0.16, [times(ink("#FFFBD6"), 0.6 + c * 0.7), times(ink("#D6E2B4"), 0.35 + c * 0.7)], { brush: "line", alpha: 0.75, from: 1, to: 0.1 });
  }
  p.line(Array.from({ length: 30 }, (_, i) => at(1.38, lerp(-1.6, 1.2, i / 29))), (t) => 1.3 * Math.sin(clamp(t * 0.9 + 0.05) * 3.1), [times(ink("#FFFDD8"), 1.25), ink("#DDE8BE")], { alpha: 0.9, dry: 0.3 });
  p.line(Array.from({ length: 24 }, (_, i) => at(1.39, lerp(2.7, 4.2, i / 23))), (t) => 1.3 * Math.sin(clamp(t * 0.9 + 0.05) * 3.1), [ink("#3A4E18"), ink("#0A120C")], { alpha: 0.8 });
  // Dew, left on the thread from the morning.
  for (const [t, r] of [[0.12, 2.6], [0.16, 1.5], [0.3, 2], [0.42, 3], [0.45, 1.6], [0.72, 2.2], [0.78, 3.2], [0.81, 1.6], [0.93, 2.3]] as const) {
    const [x, y] = line(t);
    p.dab(x, y + r * 0.5, r * 2, r * 2.1, 0, [ink("#8FC0DC"), ink("#3B5E60")], { brush: "disc", alpha: 0.75, streak: 0 });
    p.dab(x, y + r * 0.9, r * 1.4, r * 0.8, 0, [ink("#EAF6F2"), ink("#93AE9C")], { brush: "disc", alpha: 0.8, streak: 0 });
    p.dab(x + r * 0.35, y - r * 0.05, r * 0.7, r * 0.6, 0, [[2, 1.9, 1.6], [1.2, 1.3, 1]], { brush: "disc", streak: 0 });
  }
}

export function paintMeadow(): Painting {
  const p = new Painter(131);
  const { rand } = p;
  paintSky(p);
  paintLand(p);
  paintGrass(p);
  butterfly(p, 1046, 690, 30, 1.3, 0.35, ["#E8772A", "#FFC463", "#4A2420"]);
  p.depth = 1;
  // The two the thread is tied to.
  plume(p, 486, 206, 230, 1.02, -0.5, 0.5);
  lace(p, 1226, 262, 128, 1, 0.24);
  lace(p, 1400, 420, 92, 1.12, 0.3);
  lace(p, 1108, 640, 70, 1.3, -0.1);
  afloat(p, true);
  seed(p);
  // Those one lies among.
  p.depth = 0.8;
  clock(p, 366, 560, 80, 0.86, -0.12);
  for (const [x, y, s, d] of [[716, 640, 17, 0.94], [68, 566, 19, 0.82], [1190, 806, 17, 0.8]] as const) {
    // A bud, its head still bowed.
    const c = (t: number): Tone => green(GREENS[1], 0.3 + 0.6 * t, 0.3 * t);
    p.line([[x + 26, 1300], [x + 22, y + 160], [x + 16, y + 10], [x + 4, y - 26], [x - 8, y - 14], [x - 9, y]], 3.6, (t) => c(t), { depth: d, sway: [0, 1], dry: 0 });
    for (let i = 0; i < 12; i++) p.stroke([x - 9 + (i - 5.5) * 0.8, y - 2], [x - 9 + (i - 5.5) * 0.4, y + s * 1.9], s * 0.3, hand(p, i === 7 ? [ink("#E4472E"), ink("#4A1F28")] : c(clamp(0.2 + i / 13)), 0.05), { depth: d, sway: [1, 1], from: 0.5, to: 0.3, dry: 0 }, (i - 5.5) * -0.09);
    for (let i = 0; i < 26; i++) { const t = p.rand(); p.stroke([x - 9 + (i % 2 ? 1 : -1) * s * 0.5 * Math.sin(t * 3), y + t * s * 1.9], [x - 9 + (i % 2 ? 1 : -1) * s * (0.5 * Math.sin(t * 3) + 0.34), y + t * s * 1.9 + 2], 0.6, green(GREENS[3], 0.9, 0.5), { depth: d, brush: "line", sway: [1, 1] }); }
  }
  poppy(p, 636, 742, 88, 0.9, -0.2);
  poppy(p, 122, 700, 96, 0.8, 0.2);
  daisy(p, 1500, 640, 66, 0.84, 0.3, -0.5);
  daisy(p, 1370, 806, 58, 0.9, 0.12, 0.34);
  cornflower(p, 486, 672, 50, 0.92, 0.16);
  cornflower(p, 1236, 742, 46, 0.96, -0.1);
  buttercup(p, 800, 812, 34, 0.9, 0.1);
  buttercup(p, 1010, 846, 36, 0.86, -0.2);
  poppy(p, 1130, 900, 92, 0.76, -0.1);
  plume(p, 1546, 330, 250, 0.8, 0.5, 0.2);
  plume(p, -24, 280, 260, 0.76, -0.4, 0.9);
  poppy(p, 1700, 560, 110, 0.72, 0.2);
  daisy(p, -110, 560, 90, 0.7, -0.2, -0.45);
  for (let i = 0; i < 210; i++) {
    const x = rand.between(-560, 2160);
    if (Math.abs(x - 870) < 260 && rand.chance(0.75)) continue;
    const side = Math.min(1, Math.abs(x - 860) / 800);
    const g = rand.pick(GREENS);
    const l = clamp(0.4 + rand.normal() * 0.3);
    const shone = rand.chance(0.36) ? rand() : 0;
    const d = rand.between(0.6, 0.94);
    blade(p, x, 1500, rand.between(560, 760) + side * 260, rand.between(-0.26, 0.26), rand.between(11, 22), (t) => green(g, clamp(l * (0.16 + 0.9 * t)), shone * smooth(0.4, 1, t)), { depth: d, sway: [0, 1.7] }, rand.between(0.2, 1.2));
  }
  // A ladybird, going up, for no reason but the view.
  {
    const [x, y] = [1223, 478];
    const touch: Touch = { depth: 0.975, sway: [0.5, 0.5], dry: 0 };
    blade(p, 1352, 1400, 960, -0.1, 15, (t) => green(GREENS[1], 0.2 + 0.7 * t, 0.7 * smooth(0.4, 0.9, t)), { depth: 0.9, sway: [0, 1.1] }, 0.6);
    p.dab(x, y, 17, 13, -1.2, [ink("#C7281E"), ink("#3E1A1C")], { ...touch, brush: "disc", streak: 0.3 });
    p.dab(x + 2.6, y - 2.4, 8, 5, -1.2, [ink("#FF7A54"), ink("#6E3A38")], { ...touch, alpha: 0.8 });
    p.dab(x + 2.8, y - 7.6, 8, 6, 0.3, [ink("#1C1614"), ink("#050A0A")], { ...touch, brush: "disc" });
    p.stroke([x + 2.4, y - 6], [x - 2.6, y + 7], 0.8, [ink("#1C1614"), ink("#050A0A")], touch);
    for (const [u, v] of [[-3.4, -1], [3.6, 1.4], [-2, 4], [1.6, 5]] as const) p.dab(x + u, y + v, 3, 2.7, 0, [ink("#1C1614"), ink("#050A0A")], { ...touch, brush: "disc" });
  }
  afloat(p, false);
  return p.done();
}

/** What floats: seeds with their sails up by day; by night, fireflies. What lies beyond the seed is painted before it, for
    nothing may stand between the eye and the next world when it is reached. */
function afloat(p: Painter, beyond: boolean): void {
  const { rand } = p;
  for (const [x, y, s, d, a] of [[620, 210, 26, 1.1, 0.3], [352, 330, 22, 1.2, -0.4], [1020, 120, 18, 1.6, 0.2], [760, 86, 14, 2, 0.5], [1330, 330, 20, 1.3, 0.1], [170, 180, 16, 1.7, -0.2]] as const) {
    if (!beyond) break;
    const touch: Touch = { depth: d, sway: [0.7, 0.7], brush: "line" };
    const c: Tone = [times(ink("#FFFFF6"), 1.1), ink("#A9C0B0")];
    const [ux, uy] = [Math.sin(a), -Math.cos(a)];
    p.stroke([x, y], [x - ux * s, y - uy * s], 0.8, c, touch);
    p.dab(x - ux * s * 1.1, y - uy * s * 1.1, s * 0.24, s * 0.08, a + 1.57, [ink("#7A5A3A"), ink("#24332C")], { ...touch, brush: "leaf" });
    for (let k = 0; k < 17; k++) { const b = a - 1.57 + ((k - 8) / 8) * 1.35; p.curve([x, y], [x + Math.cos(b) * s * 0.3, y + Math.sin(b) * s * 0.34], [x + Math.cos(b) * s * 0.6, y + Math.sin(b) * s * 0.44], 0.6, c, { ...touch, alpha: 0.8, to: 0.3 }); }
  }
  for (let i = 0; i < (beyond ? 130 : 30); i++) {
    const s = rand.between(2, 5);
    p.dab(rand.between(-300, 1900), rand.between(-300, 1200), s, s, 0, [times(ink("#FFF6CE"), 1.1), ink("#7E9A8A")], { brush: "flake", depth: beyond ? rand.between(1.05, 3) : rand.between(0.6, 0.97), alpha: rand.between(0.3, 0.8), alphaNight: 0.12, streak: 0.6, from: rand.between(0.3, 0.8), to: 0.5 - rand.between(0.01, 0.05) });
  }
  for (let i = 0; i < (beyond ? 104 : 26); i++) {
    const d = beyond ? lerp(4.6, 1.04, rand() ** 0.7) : rand.between(0.7, 0.97);
    const x = rand.between(-500, 2100);
    const y = LEVEL + (rand.normal() * 170 - 30) / d ** 0.5;
    const r = 5.6 / d ** 0.7;
    const sway = [rand.between(4, 16) / d, 0.4] as const;
    p.dab(x, y, r * 24, r * 24, 0, [[0, 0, 0], times(ink("#C9E85A"), rand.between(0.2, 0.55))], { brush: "glow", depth: d, alpha: 0, alphaNight: 1, from: 1, to: 1, sway: [sway[0], sway[0]] });
    p.dab(x, y, r, r, 0, [[0, 0, 0], times(ink("#E9FF9A"), 2.6)], { brush: "disc", depth: d, alpha: 0, alphaNight: 1, streak: 0, sway: [sway[0], sway[0]] });
  }
}
