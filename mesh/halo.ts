// Tile 01, as numbers: a ring of glass that stands on the studio floor, frosted in front and polished round its edges, in four
// outlines and three glasses, with the lamp and the camera by Day and by Night. shaders/veil.ts draws from what haloOf() gives.

import type { PlateFrame, V2, V3 } from "./types.ts";

const rad = Math.PI / 180;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toward = (way: number, high: number): V3 => [Math.sin(way * rad) * Math.cos(high * rad), Math.sin(high * rad), Math.cos(way * rad) * Math.cos(high * rad)];

/** The outline is a circle with a few waves round it. These many times round, and no others: enough for soft corners. */
export const WAVES = [3, 4, 5, 6, 8, 9, 10, 12] as const;

type Form = { waves: readonly number[]; turn: number };
/** An outline from the height of each wave that it has, on a circle of 1. Its corner looks along the first axis. */
const form = (high: Partial<Record<(typeof WAVES)[number], number>>, turn: number): Form => ({ waves: WAVES.map((k) => high[k] ?? 0), turn });

/** In the order of VEIL_SHAPES. The waves of the squircle are those of x^4 + y^4 = 1; the others are as strong as they
    can be before a side turns hollow. */
const FORMS: readonly Form[] = [
  form({ 4: -0.086, 8: 0.0092, 12: -0.0012 }, 0),
  form({}, 0),
  form({ 3: 0.108, 6: 0.021, 9: 0.0045, 12: 0.001 }, 90),
  form({ 5: 0.047, 10: 0.0065 }, 90),
];

/** One kind of glass, from the palette's stops. */
type Glass = {
  /** What is left of white light after one unit of it, at the foot and at the top. */
  foot: (c: readonly V3[]) => V3; head: (c: readonly V3[]) => V3;
  /** The light that its milk throws back, and how much milk there is. */
  milk: (c: readonly V3[]) => V3; milky: number;
  /** How rough the frosted face is. */
  frost: number;
};
const pale = (c: V3, t: number): V3 => c.map((v) => mix(v, 1, t)) as V3;
const deep = (c: V3, k: number): V3 => c.map((v) => v ** k) as V3;

/** In the order of PALETTES.veil. */
const GLASSES: readonly Glass[] = [
  // Celadon is sea glass: clear as water across, green where one looks along it.
  { foot: (c) => pale(c[2], 0.22), head: (c) => pale(c[2], 0.5), milk: (c) => c[1], milky: 0.05, frost: 0.08 },
  // Periwinkle is opaline: what it holds throws back blue and lets the warm light by, so it is blue against the dark and rose
  // against a lamp, and one glass shows both.
  { foot: (c) => deep(c[1], 2.6), head: (c) => c[1], milk: (c) => c[0], milky: 0.7, frost: 0.12 },
  // Sienna changes its colour with its depth: honey where it is thin and ember where it is thick, since it takes blue first,
  // then green, and hardly any red.
  { foot: (c) => [c[0][0] ** 0.8, c[0][1] ** 1.3, c[0][2] ** 2.6], head: (c) => [1, c[1][1] ** 0.9, c[1][2] ** 1.8], milk: (c) => c[2], milky: 0.1, frost: 0.12 },
];

export type Halo = {
  /** The outline: a pair of numbers for each of WAVES. */
  wave: Float32Array;
  /** The radius of the ring's middle line, half its width, half its depth, the width of its polished edge. */
  ring: [number, number, number, number];
  /** Which way it faces, seen from above, and how high its middle is. */
  stand: V3;
  eye: V3; rise: number; focus: number; shift: V2;
  lamp: V3; lampU: V3; lampV: V3; patch: V3; beam: V3;
  ground: V3; room: number[]; pool: number; dusk: number;
  /** What a unit of the glass takes away, at the foot and at the top; the colour of its milk and how much there is. */
  foot: V3; head: V3; milk: [number, number, number, number];
  frost: number;
  glow: V3;
  cast: Float32Array;
  box(aspect: number): [number, number, number, number];
};

export function haloOf(frame: PlateFrame): Halo {
  const { time: t, night, compact } = frame, steer = frame.hover;
  // It sways where it stands, never quite evenly, and never so far that one sees it from the side.
  const yaw = 0.56 + 0.13 * Math.sin(0.17 * (t - 2.2)) + 0.07 * Math.sin(0.29 * (t - 2.2)) + (frame.pointer[0] - 0.5) * steer * 0.7;
  const rise = (15 + (0.5 - frame.pointer[1]) * steer * -9) * rad;

  // Every form's waves lie on the one circle, each as high as that form is near, so any mixture of them is a soft form too.
  const near = (k: number): number => frame.standing?.[k] ?? (k === frame.toIndex ? frame.morph : 0) + (k === frame.fromIndex ? 1 - frame.morph : 0);
  const ring: Halo["ring"] = [0.47, 0.215, 0.175, 0.12], wave = new Float32Array(WAVES.length * 2);
  FORMS.forEach((form, f) => WAVES.forEach((k, i) => {
    const high = near(f) * form.waves[i], a = k * form.turn * rad;
    wave[2 * i] += high * Math.cos(a);
    wave[2 * i + 1] += high * Math.sin(a);
  }));
  // It stands on the lowest place of its outline.
  let low = 0;
  for (let i = 0; i <= 64; i++) {
    const a = (1 + i / 64) * Math.PI;
    let r = 1;
    WAVES.forEach((k, j) => { r += wave[2 * j] * Math.cos(k * a) + wave[2 * j + 1] * Math.sin(k * a); });
    low = Math.min(low, r * Math.sin(a) * (ring[0] + ring[1]));
  }

  const lamp = toward(mix(-128, -158, night), mix(45, 40, night));
  const flatU = Math.hypot(lamp[0], lamp[2]);
  const lampU: V3 = [lamp[2] / flatU, 0, -lamp[0] / flatU];
  const lampV: V3 = [lamp[1] * lampU[2], lamp[2] * lampU[0] - lamp[0] * lampU[2], -lamp[1] * lampU[0]];
  const away = 5.2, aim = 0.6;
  const eye: V3 = [0, aim + away * Math.sin(rise), away * Math.cos(rise)];
  const focus = mix(0.56, 0.49, compact) * away, shift: V2 = [mix(-0.05, -0.06, compact), mix(-0.01, 0, compact)];

  const colors = frame.colors.map((c) => c.map(linear) as V3);
  const kinds = frame.glass ?? [0, 1, 2].map((k) => (k === (frame.paletteIndex ?? 0) ? 1 : 0));
  const sum = (pick: (g: Glass) => number): number => GLASSES.reduce((s, g, k) => s + kinds[k] * pick(g), 0);
  const taken = (pick: "foot" | "head"): V3 => [0, 1, 2].map((k) => sum((g) => -Math.log(Math.max(g[pick](colors)[k], 0.01)))) as V3;
  const foot = taken("foot"), head = taken("head");
  const milk: Halo["milk"] = [0, 1, 2].map((k) => sum((g) => g.milk(colors)[k])).concat(sum((g) => g.milky)) as Halo["milk"];
  const frost = sum((g) => g.frost), glow = colors[0].map((v) => 0.12 * v) as V3;
  const stand: V3 = [Math.sin(yaw), Math.cos(yaw), -low];
  const patch: V3 = [mix(0.55, 0.3, night), mix(0.45, 0.7, night), 1.75];
  const ground = frame.ground.map(linear) as V3;
  return {
    wave, ring, stand, eye, rise, focus, shift, lamp, lampU, lampV, patch, beam: [0.98, 0.07, 0.6], ground, foot, head, milk, frost, glow,
    pool: 1, dusk: 0.8,
    room: [...colors[3], ...deep(colors[0], 1.1)],
    cast: Float32Array.of(...wave, ...ring, ...stand, ...lamp, ...patch, ...foot, ...head, ...milk, frost, ...glow),
    box(aspect) {
      const out: [number, number, number, number] = [1, 1, 0, 0], c = Math.cos(rise), d = Math.sin(rise), far = 0.86;
      for (const x of [-far, far]) for (const y of [-0.02, 1.62]) for (const z of [-0.3, 0.3]) {
        const up = (y - eye[1]) * c - (z - eye[2]) * d, deep_ = -(y - eye[1]) * d - (z - eye[2]) * c;
        const u = ((x / deep_) * focus + shift[0]) / Math.max(aspect, 1) + 0.5, v = ((up / deep_) * focus + shift[1]) * Math.min(aspect, 1) + 0.5;
        out[0] = Math.min(out[0], u); out[1] = Math.min(out[1], v); out[2] = Math.max(out[2], u); out[3] = Math.max(out[3], v);
      }
      return out;
    },
  };
}
