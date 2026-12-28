// The crystal of tile 02, before any of it is drawn: the four solids as cuts, the three glasses, the two lights, and
// where everything stands at a given moment. All of it is numbers handed to shaders/prism.ts as uniforms.
//
// A solid is what is left between its cuts: flats, for the dome a ball, for the spool four hollow flutes. A ray meets
// each of those in closed form, so nothing is marched. One solid turns into the next the way glass is worked: the cuts
// of the next close in through the last, whose own cuts then draw back.

import type { PlateFrame, V2, V3 } from "./types.ts";

/** A flat: the way it faces (unit), and how far out it lies along that way. */
type Cut = readonly [number, number, number, number];
/** A hollow round cut from one side: the way it faces in plan, how far out its axis lies, how high, how large. */
type Flute = readonly [number, number, number, number, number];
/** The film on a cut: how strong it is, and which colour of the palette's three it passes from in front (0, 1, 2). */
type Coat = readonly [number, number];
type Solid = {
  cuts: readonly Cut[];
  flutes?: readonly Flute[];
  /** The film on each cut in turn, then on the flutes; and on the ball. */
  coats: readonly Coat[];
  ballCoat?: Coat;
  /** The ball the dome is cut from: how high its middle is, and its radius. */
  ball?: readonly [number, number];
  /** Its best side, turned to the camera when the clock stands at the still picture. */
  turn: number;
  /** How far its cuts must draw back to let any of the other solids through whole. */
  clear: number;
  /** How high in it a glass of two colours has come to the upper one: lower where most of the body lies low. */
  high: number;
};

const rad = Math.PI / 180;

/** A flat facing `turn` round and `rise` up, `far` from the point `y` up the axis. */
const flat = (turn: number, rise: number, far: number, y = 0): Cut => {
  const c = Math.cos(rise * rad), s = Math.sin(rise * rad);
  return [c * Math.sin(turn * rad), s, c * Math.cos(turn * rad), far + s * y];
};
const round = (n: number, at: number, make: (turn: number) => Cut): Cut[] =>
  Array.from({ length: n }, (_, k) => make(at + (360 / n) * k));
const top = (y: number): Cut => [0, 1, 0, y];

const FLUTES: readonly Flute[] = [0, 90, 180, 270].map((a) => {
  const waist = 0.25, lip = 0.5, half = 0.57;
  const r = (half * half + (lip - waist) ** 2) / (2 * (lip - waist));
  return [Math.sin(a * rad), Math.cos(a * rad), waist + r, half, r];
});

const bare: Coat = [0, 0];

/** In the order of PRISM_SHAPES. */
export const SOLIDS: readonly Solid[] = [
  // Spool: a square block hollowed from all four sides to a waist.
  {
    cuts: [...round(4, 0, (a) => flat(a, 0, 0.455)), top(1.14)], flutes: FLUTES,
    coats: [bare, bare, bare, bare, [0.35, 0.3], [0.8, 0.1], [0.75, 1.7], [0.85, 0.6], [0.7, 2.3]], turn: 28, clear: 2.5, high: 0.95,
  },
  // Dome: cut like a buff-top gem, a smooth lens above six facets that lean in to the foot.
  {
    cuts: round(6, 0, (a) => flat(a, -18, 0.505, 0.34)), ball: [0.34, 0.62],
    coats: [[0.8, 0], [0.8, 1.9], [0.7, 0.8], [0.8, 0.2], [0.8, 1.4], [0.7, 0.7]], ballCoat: [0.3, 1], turn: 20, clear: 2.4, high: 0.95,
  },
  // Diamond: a lozenge of four facets up and four down, its lower tip ground off to stand on.
  {
    cuts: [...round(4, 0, (a) => flat(a, 33, 0.43, 0.54)), ...round(4, 0, (a) => flat(a, -27, 0.455, 0.54)), top(1.24)],
    coats: [[0.6, 0], [0.35, 1.4], [0.75, 0.9], [0.35, 0.4], [0.85, 0], [0.8, 1.85], [0.7, 0.6], [0.85, 1.6], bare], turn: 33, clear: 3.9, high: 0.95,
  },
  // Tetra: three tall faces and a ground tip.
  {
    cuts: [...round(3, 0, (a) => flat(a, 19, 0.41)), top(1.2)],
    coats: [[0.8, 0.1], [0.8, 1.2], [0.8, 2], [0.4, 1]], turn: 16, clear: 2.7, high: 0.62,
  },
];

/** As many cuts as two or three solids have between them, half way from one to the next. */
export const MOST_CUTS = 32;
/** The moment ?still shows (STILL_TIME in show.ts): the crystal then turns its best side to the camera. */
const BEST = 1.35;

/** What a glass is made of. */
type Glass = {
  /** What the body lets through at the foot and at the top, from the plate's palette; and how strongly it is coloured. */
  foot: (c: readonly V3[]) => V3;
  head: (c: readonly V3[]) => V3;
  dense: number;
  /** How strongly it parts the colours. */
  split: number;
  /** How much of the film on its facets there is, which passes one colour and throws back the rest. */
  film: number;
  /** How rough its skin is, as the width of the cone a ray leaves in; and how softly its inner seams run. */
  frost: number;
  seam: number;
  /** Milk in the body, which light fills. */
  milk: number;
  /** A drop of colour cast inside it. */
  ember: number;
};

const white: V3 = [1, 1, 1];
const GLASSES: readonly Glass[] = [
  // Dichroic: clear crystal, each facet under a film of its own colour.
  { foot: () => white, head: () => white, dense: 0, split: 0.018, film: 0.95, frost: 0.012, seam: 0.016, milk: 0, ember: 0 },
  // Opal: sandblasted sea glass with a drop of coral in it.
  { foot: (c) => c[2], head: (c) => c[3].map((v) => mix(v, 1, 0.2)) as V3, dense: 0.5, split: 0, film: 0, frost: 0.15, seam: 0.07, milk: 0.55, ember: 1 },
  // Helios: deep cast glass, gold at the top and rose at the foot.
  { foot: (c) => c[4], head: (c) => c[2], dense: 1.15, split: 0, film: 0, frost: 0.02, seam: 0.02, milk: 0.05, ember: 0 },
];

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The way to the lamp, from how far round it stands and how high. */
const toward = (turn: number, high: number): V3 => [
  Math.sin(turn * rad) * Math.cos(high * rad),
  Math.sin(high * rad),
  Math.cos(turn * rad) * Math.cos(high * rad),
];

export type Scene = {
  cuts: Float32Array;
  cutCount: number;
  flutes: Float32Array;
  fluteR: Float32Array;
  fluteCount: number;
  ball: [number, number, number];
  coats: Float32Array;
  fluteCoats: Float32Array;
  ballCoat: V2;
  high: number;
  /** The camera: where it is, how far it looks down, how long its lens is, and how far to one side the glass stands. */
  eye: V3;
  rise: number;
  focus: number;
  shift: V2;
  /** The way to the lamp, and two ways across its light. */
  lamp: V3;
  lampU: V3;
  lampV: V3;
  /** The part of the ground the light map covers: its middle, and half its side. */
  patch: V3;
  /** Half the beam's side, how large the lamp is from here, and the height it is aimed at. */
  beam: V3;
  ground: V3;
  foot: V3;
  head: V3;
  /** The three colours of the film, one after the other, and the two of the studio. */
  film: number[];
  room: number[];
  turned: V2;
  ember: V3;
  /** The light the whole body hands to the floor close by. */
  glow: V3;
  emberAt: [number, number, number, number];
  /** As uBody and uSkin in shaders/prism.ts. */
  body: [number, number, number, number];
  skin: [number, number, number, number];
  /** By Night, how much of the lamp over the floor there is. */
  pool: number;
  /** By Day, how far the floor behind goes over into the dark of the room. */
  dusk: number;
  /** How many kinds of ray look into the glass: one, or two for the ends of the colours it parts, or enough for its
      roughness. */
  looks: number;
  /** And how many walls each is followed to. */
  deep: number;
  /** All that the light on the floor depends on: while it stays the same, so does the light map. */
  cast: Float32Array;
  /** The part of a picture of this shape (wide over high) that the glass fills: left, bottom, right, top, 0..1. */
  box(aspect: number): [number, number, number, number];
};

/** How near each solid is to being the one that stands there: 1 for it, 0 for the others. */
export function standing(frame: PlateFrame): readonly number[] {
  if (frame.standing) return frame.standing;
  const m = frame.fromIndex === frame.toIndex ? 1 : frame.morph;
  return SOLIDS.map((_, k) => (k === frame.toIndex ? m : k === frame.fromIndex ? 1 - m : 0));
}

/** Of a frame: every number the prism's shaders need. */
export function sceneOf(frame: PlateFrame): Scene {
  const { time: t, night, compact } = frame;
  const steer = frame.hover;
  // It turns on the ground, never quite evenly and never back; the pointer turns it further.
  const yaw = 0.085 * (t - BEST) + 0.16 * (Math.sin(0.19 * t) - Math.sin(0.19 * BEST)) + (frame.pointer[0] - 0.5) * steer * 1.3;
  const rise = (25 + (0.5 - frame.pointer[1]) * steer * -11) * rad;

  const cuts = new Float32Array(MOST_CUTS * 4), flutes = new Float32Array(16), fluteR = new Float32Array(4);
  const coats = new Float32Array(MOST_CUTS * 2), fluteCoats = new Float32Array(8), ballCoat: V2 = [0, 0];
  let n = 1, f = 0, high = 0, whole = 0;
  // The foot. Its film gives colour to what is seen straight down through the top.
  cuts.set([0, -1, 0, 0]);
  coats.set([0.5, 0.9]);
  const ball: [number, number, number] = [0, 0, 0];
  const here = standing(frame);
  SOLIDS.forEach((solid, k) => {
    const p = Math.min(Math.max(here[k], 0), 1);
    if (p <= 0.001) return;
    const s = 1 + (solid.clear - 1) * (1 - p) ** 3.6, a = yaw + solid.turn * rad, c = Math.cos(a), d = Math.sin(a);
    solid.cuts.forEach(([x, y, z, w], i) => {
      if (n >= MOST_CUTS) return;
      coats.set(solid.coats[i], 2 * n);
      cuts.set([x * c + z * d, y, z * c - x * d, w * s], 4 * n++);
    });
    for (const [x, z, far, high, r] of solid.flutes ?? []) {
      fluteCoats.set(solid.coats[solid.cuts.length + f], 2 * f);
      flutes.set([x * c + z * d, z * c - x * d, far * s, high * s], 4 * f);
      fluteR[f++] = r * s;
    }
    high += p * solid.high;
    whole += p;
    if (solid.ball) {
      ball.splice(0, 3, 1, solid.ball[0] * s, solid.ball[1] * s);
      ballCoat.splice(0, 2, ...(solid.ballCoat ?? bare));
    }
  });

  const lamp = toward(mix(-128, -164, night), mix(45, 38, night));
  const flatU = Math.hypot(lamp[0], lamp[2]);
  const lampU: V3 = [lamp[2] / flatU, 0, -lamp[0] / flatU];
  const lampV: V3 = [lamp[1] * lampU[2], lamp[2] * lampU[0] - lamp[0] * lampU[2], -lamp[1] * lampU[0]];

  high /= whole || 1;

  // The camera, far off with a long lens.
  const near = 5.2, scale = 0.475, aim = 0.52;
  const eye: V3 = [0, aim + near * Math.sin(rise), near * Math.cos(rise)];

  // The glass, or what is half way between two.
  const kinds = frame.glass ?? [0, 1, 2].map((k) => (k === (frame.paletteIndex ?? 0) ? 1 : 0));
  const colors = frame.colors.map((c) => c.map(linear) as V3);
  const sum = (pick: (g: Glass) => number): number => GLASSES.reduce((s, g, k) => s + kinds[k] * pick(g), 0);
  const taken = (pick: "foot" | "head"): V3 =>
    [0, 1, 2].map((k) => sum((g) => -Math.log(Math.max(g[pick](colors)[k], 0.012)) * g.dense)) as V3;

  const frosted = sum((g) => g.frost) > 0.03;
  const looks = frosted ? 6 : sum((g) => g.split) > 0.001 ? 2 : 1, deep = frosted ? 3 : 4;
  const foot = taken("foot"), head = taken("head");
  // The palette's three, a little paler than the page shows them: they are looked through twice.
  const film = [colors[2], colors[3], colors[4]].flatMap((c) => c.map((v) => mix(v, 1, 0.06)));
  const glow = foot.map((v, k) => 0.16 * mix(Math.exp(-0.7 * v), 0.4 + 0.6 * film[3 + k], 0.6 * sum((g) => g.film))) as V3;
  const body: Scene["body"] = [sum((g) => g.split), sum((g) => g.film), sum((g) => g.milk), sum((g) => g.ember)];
  const skin: Scene["skin"] = [0.02, sum((g) => g.frost), sum((g) => g.seam), 0.06];
  const patch: V3 = [mix(0.5, 0.3, night), mix(0.45, 0.8, night), 1.75];
  const turned: V2 = [Math.cos(yaw), -Math.sin(yaw)];
  const focus = scale * near, shift: V2 = [mix(-0.07, -0.09, compact), mix(-0.01, 0, compact)];
  return {
    cuts, cutCount: n, flutes, fluteR, fluteCount: f, ball, coats, fluteCoats, ballCoat, high,
    eye, rise, focus, shift, lamp, lampU, lampV, patch,
    beam: [0.98, 0.07, 0.5],
    ground: frame.ground.map(linear) as V3,
    foot, head, film, room: [...colors[0], ...colors[1]], turned, glow, body, skin, looks, deep,
    pool: 1, dusk: 0,
    // The palette's rose, warmed to coral.
    ember: colors[4].map((v, k) => mix(v, [1, 0.26, 0.13][k], 0.7)) as V3,
    emberAt: [0, 0.46, 0, 0.21],
    cast: Float32Array.of(...cuts, n, ...flutes, ...fluteR, f, ...ball, ...lamp, ...patch, ...foot, ...head, high, ...film, ...body, ...skin, ...turned),
    box(aspect) {
      const out: [number, number, number, number] = [1, 1, 0, 0], c = Math.cos(rise), d = Math.sin(rise);
      // While one solid is cut from another, what stands there is for a moment larger than either.
      const room = here.some((p) => p > 0.001 && p < 0.999) ? 1.2 : 1;
      for (const x of [-0.84, 0.84]) for (const y of [0, 1.24]) for (const z of [-0.84, 0.84]) {
        const up = (y * room - eye[1]) * c - (z * room - eye[2]) * d, far = -(y * room - eye[1]) * d - (z * room - eye[2]) * c;
        const u = (((x * room) / far) * focus + shift[0]) / Math.max(aspect, 1) + 0.5, v = ((up / far) * focus + shift[1]) * Math.min(aspect, 1) + 0.5;
        out[0] = Math.min(out[0], u); out[1] = Math.min(out[1], v); out[2] = Math.max(out[2], u); out[3] = Math.max(out[3], v);
      }
      return out;
    },
  };
}
