// The film: for each of its 480 frames, the picture. Three cuts, each on a kick, at 160, 240 and 310; the rest is one
// movement after another without a join, the loop's own among them. The timing sheet is in notes.md.

import { type Hairs, type Light, type Shot, type Weave, fibres } from "./burin.ts";
import { ALONE, LANDED, type Packed, type Reel, SKY, type Stock } from "./reel.ts";
import { BEAT, FRAMES, bar, drones, kick } from "./score.ts";
import { type Camera, type V3, add, chance, clamp, dot as dotted, frameOf, mix, smooth, sub, swing, unit } from "./space.ts";

const at = (reel: Reel, frame: number): Packed => reel.frames[clamp(frame - reel.first, 0, reel.frames.length - 1)];

const LAMP: Light = {
  from: [-0.38, 0.47, 0.78], key: 1, wrap: 0.1, size: 0.14, fill: 0.04, sheen: 0.25, gloss: 18, through: 0,
  about: [0, 0, 0], radius: 40, pool: [0, 0, 0], reach: [1e3, 2e3], depth: 1.8,
};
const LINE: Weave = { weft: 600, warp: 640, fine: 0.15, gap: 0.14, over: 0.9, cross: 0.35, second: 0.5, bend: 1.3, finest: 3.4 };
const move = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Slow, then quick, then slow. */
const ease = (a: number, b: number, f: number) => {
  const t = clamp((f - a) / (b - a));
  return t * t * t * (t * (6 * t - 15) + 10);
};

// ---- Bars 1 to 4. The thread, and the loom it belongs to. -----------------------------------------------------------
//
// Lengths are in threads: the middles of two neighbours lie 1 apart. The red one runs along y; the white ones cross it.

const RED_AT: V3 = [6.3, 0, 0.9];
/** The place on it that stays where it is on the screen while we come nearer. */
const HELD: V3 = [6.3, -24, 0.9];
const NEAR = { eye: [19.8, -40, 5.9] as V3, way: [-0.64, 0.765, -0.065] as V3, up: [0, 0.22, 0.975] as V3, lens: 34 };
const LOOM = { eye: [-19, -8, 7.2] as V3, way: unit([27, 10.5, -4.8]), up: [0, 0, 1] as V3, lens: 42 };
const DEEP = { eye: [-12.5, -5, 5.2] as V3, way: unit([27, 9, -3.4]), up: [0, 0, 1] as V3, lens: 42 };

/** How far off we still are, in times the nearest distance: a hair at first, then close enough to count its fibres. */
export const off = (frame: number) => 58 ** (1 - ease(6, 84, frame)) ;

/** How wide the thread swings at a frame, a beat's own swing dying within it; and how far it stands aside at a place. */
function pluck(frame: number): { wide: number; now: (y: number) => number; lift: (y: number) => number } {
  const s = off(frame);
  const since = frame % BEAT;
  const wide = 6.4 * kick(frame - since) * mix(0.55, 1, smooth(0, 30, frame - since)) * (1 - smooth(76, 92, frame)) * Math.exp(-since / 4.5) * s ** 0.8;
  const lift = (y: number) => Math.sin(Math.PI * clamp(((y - HELD[1]) / s + 24) / 900) ** 0.45) ** 1.3;
  return { wide, lift, now: (y) => wide * 0.42 * Math.cos(since * 0.35) * lift(y) };
}

/** The red thread as a hair: a line across the picture, and every place it passes through when it is plucked. */
export function hair(frame: number): Hairs {
  const s = off(frame);
  const { wide, now, lift } = pluck(frame);
  // As many as the swing of this beat can hold apart.
  const echoes = Math.round(mix(9, 34, smooth(24, 4, off(frame - (frame % BEAT)))));
  const cols = 160;
  const at = new Float32Array((echoes + 1) * cols * 4);
  const eye = add(HELD, sub(NEAR.eye, HELD), s);
  for (let k = 0; k <= echoes; k++) {
    const by = wide * Math.cos((Math.PI * (k + 0.5)) / echoes);
    for (let i = 0; i < cols; i++) {
      const y = HELD[1] + s * (-24 + 900 * (i / (cols - 1)) ** 2.4);
      const z = RED_AT[2] + (k === echoes ? now(y) : by * lift(y));
      // As wide as the thread is from here, until the thread is near enough to be drawn itself.
      const own = k === echoes
        ? (1640 / Math.hypot(...sub([RED_AT[0], y, z], eye))) * smooth(6, 13, s)
        : 0.8 * smooth(0, 0.35, lift(y)) * mix(1.4, 0.7, Math.sin((Math.PI * (k + 0.5)) / echoes)) * smooth(0.02, 0.5, wide / s);
      at.set([RED_AT[0], y, z, own], (k * cols + i) * 4);
    }
  }
  return { cols, rows: echoes + 1, at, red: true };
}

function red(frame: number): { sheet: Shot["cloths"][number]["sheet"]; weave: Weave } {
  const cols = 1300;
  const path = new Float32Array(2 * cols * 4);
  const { now } = pluck(frame);
  // Among the white ones it keeps its colour in their shade.
  const inside = smooth(100, 122, frame);
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const y = -52 + 620 * u ** 2.2;
      const a = (y / 9.6 + k / 2) * 2 * Math.PI;
      path.set([RED_AT[0] + 0.22 * Math.cos(a), y, RED_AT[2] + 0.22 * Math.sin(a) + now(y), 0.31], (k * cols + i) * 4);
    }
  return { sheet: { kind: "yarn", cols, rows: 2, path, twist: -38 }, weave: { ...LINE, weft: fibres(48), warp: 2000, second: 0, cross: 2, fine: mix(0.15, 0.3, inside), bend: mix(1.1, 0.45, inside), finest: 3.2, whole: true } };
}

/** The fibres that never lay down with the rest. */
function loose(frame: number): Hairs {
  const { now } = pluck(frame);
  const random = chance(5);
  const [cols, rows] = [32, 110];
  const at = new Float32Array(cols * rows * 4);
  for (let k = 0; k < rows; k++) {
    const from = -50 + 62 * random() ** 1.2;
    const runs = 1.6 + 4.5 * random() ** 2;
    const [a0, turn, reach, wave] = [random() * 2 * Math.PI, (random() - 0.5) * 2.2, 0.2 + 0.9 * random() ** 2, random() * 6];
    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      const a = a0 + turn * t;
      const r = 0.45 + reach * t ** 1.6 * (1 + 0.25 * Math.sin(wave + t * 5));
      at.set([RED_AT[0] + r * Math.cos(a), from + runs * t, RED_AT[2] + r * Math.sin(a) + now(from + runs * t), i === cols - 1 ? 0 : mix(1, 0.45, t)], (k * cols + i) * 4);
    }
  }
  return { cols, rows, at, red: true };
}

const WARPS = 64;
const WOVEN = 26;
const LONG = 78;
/** When each white thread comes: four on the first kick, then sixteen, then all of them. */
const comes = (i: number) => (i % 16 === 8 ? 80 : i % 4 === 0 ? 90 : 100) + ((i * 7) % 5) * 0.35;
/** How far the cloth is woven, from its far end up to the red thread. */
const woven = (frame: number) => mix(-WOVEN - 2, 1, smooth(103, 121, frame));

function loom(frame: number): Shot["cloths"] {
  const cols = 420;
  const beat = Math.floor(frame / BEAT);
  // They part at the kick, half up and half down, and change places at the next.
  const t = frame % BEAT;
  const open = frame < 120 ? 0 : smooth(-0.6, 3.2, t) * (1 - smooth(6.2, 10.4, t));
  const side = beat % 2 ? -1 : 1;
  const done = woven(frame);
  const r = 0.36;
  const warp = new Float32Array(WARPS * cols * 4);
  for (let i = 0; i < WARPS; i++) {
    // Each is shot across from the right, past us, and is there within three frames.
    const reach = mix(LONG + 4, -WOVEN - 2, 1 - (1 - clamp((frame + 0.8 - comes(i)) / 3.4)) ** 2);
    const over = i % 2 ? 1 : -1;
    for (let c = 0; c < cols; c++) {
      const x = mix(-WOVEN, LONG, (c / (cols - 1)) ** 1.35);
      const rise = x / 40;
      const z = x < 0
        ? r * Math.sin((x + 0.5) * Math.PI) * -over * 0.98 * smooth(1.5, -1.5, x - done)
        : over * side * open * 25 * (rise < 1 ? rise : Math.max(0, 1 - (rise - 1) / 2.2)) * smooth(0, 1.2, x + 0.4);
      warp.set([x, i - (WARPS - 1) / 2, z, x < reach ? 0 : r * smooth(0, 1.2, x - reach)], (i * cols + c) * 4);
    }
  }
  const spun: Weave = { ...LINE, weft: fibres(24), warp: 1200, second: 0, cross: 2, bend: 1.15, finest: 3 };
  const cloths: Shot["cloths"] = [{ sheet: { kind: "yarn", cols, rows: WARPS, path: warp, twist: 16 }, weave: spun }];
  if (frame < 102) return cloths;
  const rows = WOVEN - 1;
  const weft = new Float32Array(rows * cols * 4);
  for (let k = 0; k < rows; k++) {
    // The shuttle goes to and fro.
    const gone = clamp((done + 2.2 + k + 1) / 3) * 1.1;
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const y = mix(-WARPS / 2 - 1, WARPS / 2 + 1, u);
      const i = y + (WARPS - 1) / 2;
      const here = k % 2 ? 1 - u : u;
      weft.set([-k - 1, y, -r * 0.98 * Math.cos(i * Math.PI) * (k % 2 ? 1 : -1), here < gone ? r * smooth(0, 0.02, gone - here) : 0], (k * cols + c) * 4);
    }
  }
  return [...cloths, { sheet: { kind: "yarn", cols, rows, path: weft, twist: 14 }, weave: spun }];
}

function threads(frame: number): Shot {
  const s = off(frame);
  const turn = ease(80, 122, frame);
  const on = ease(118, 164, frame);
  const from = add(HELD, sub(NEAR.eye, HELD), s);
  // Over the thread and round, rising a little on the way.
  const eye = move(move(from, LOOM.eye, turn), DEEP.eye, on);
  eye[2] += 5 * Math.sin(Math.PI * turn);
  const way = swing(swing(NEAR.way, LOOM.way, turn), DEEP.way, on);
  const camera: Camera = { eye, at: add(eye, way, 30 * mix(s, 1, turn)), up: unit(move(NEAR.up, LOOM.up, turn)), lens: mix(NEAR.lens, LOOM.lens, turn) };
  const light: Light = {
    ...LAMP, from: unit(move([-0.05, -0.5, 0.86], [-0.15, 0.85, 0.5], turn)), fill: 0.047, about: move([6, -14, 0], [6, 0, 4], turn), radius: mix(36, 48, turn),
    pool: [-2, 2, 2], reach: [mix(400, 16, turn), mix(800, 58, turn)], size: mix(0.1, 0.06, turn),
  };
  const hairs = [hair(frame)];
  if (s < 5) hairs.push(loose(frame));
  return { cloths: [...(s < 14 ? [red(frame)] : []), ...(frame >= 80 ? loom(frame) : [])], hairs, camera, light };
}

// ---- Bars 5 and 6. The sheet, from down in it. ----------------------------------------------------------------------
//
// The blow runs from left to right and we stand just past its crest; the lamp is on the far side, so the face of the wave
// is lit and each fold throws the next into the dark. In bar 6 it sinks, and the folds go deeper.

function sheet(frame: number, net: Packed): Shot {
  const on = (frame - bar(5)) / (2 * 40);
  const low = ease(bar(6) - 6, bar(7), frame);
  return {
    cloths: [{ sheet: { kind: "packed", net }, weave: { ...LINE, weft: 520, warp: 760, bend: 1.3, cross: 0.4, red: 300 } }],
    camera: { eye: [mix(62, 40, on), mix(-154, -112, on), mix(31, 12, on)], at: [mix(-13, -8, on), 20, mix(-23, -19, on)], up: [0, 0, 1], lens: 32 },
    light: { ...LAMP, from: unit([0.72, 0.52, mix(0.4, 0.2, low)]), key: mix(0.98, 1.1, low), fill: mix(0.055, 0.035, low), sheen: 0.3, gloss: 16, about: [0, 0, -10], radius: 190, pool: [14, 0, -15], reach: [55, 165] },
  };
}

// ---- Bars 7 and 8. The hand. -----------------------------------------------------------------------------------------
//
// The cloth is stretched and nearly dark: the lamp rakes it, and only what moves behind it is lit. When the hand comes,
// the light comes round to it.

function hand(frame: number, net: Packed): Shot {
  const on = (frame - bar(7)) / 70;
  const close = smooth(288.5, 291.5, frame);
  const come = smooth(289.5, 294, frame);
  return {
    cloths: [{ sheet: { kind: "packed", net }, weave: { ...LINE, weft: 1000, warp: 1700, bend: 1.7, finest: 3, red: 600 } }],
    camera: { eye: [mix(8, 5, on), mix(-17, -13, on), mix(59, 49, on)], at: [-0.5, 0.2, 2], up: [0, 1, 0], lens: 24 },
    light: {
      ...LAMP, from: unit(move([-0.9, 0.36, 0.13], [-0.68, 0.5, 0.52], come)), key: mix(1.4, 1.2, come), wrap: mix(0.03, 0.1, come), sheen: 0.9, gloss: 60, fill: 0.045, size: 0.1, depth: 3.6,
      about: [0, 0, 0], radius: 50, pool: move([-4, 3, 6], [-0.5, 4, 11.5], close), reach: [mix(12, 7, close), mix(46, 18, close)],
    },
  };
}

// ---- Bar 9. She. -----------------------------------------------------------------------------------------------------
//
// The last kick has thrown the cloth up and taken the hand away. It comes down on a face asleep. She lies with her head
// a little toward us, crown to the upper right; the lamp is high on her far side, so the nearer half of her face is given
// back to the dark. The red thread lies along her profile, and would be enough to know her by.

const SHE = { eye: [30, -26, 52] as V3, at: [-0.9, -1.9, 6] as V3, up: [-0.6, 0.8, 0.2] as V3, lens: 16 };
const HERS: Weave = { ...LINE, weft: 900, warp: 960, bend: 1.9, finest: 3, red: 500, redWide: 0.7, redOver: true };
const HER_LIGHT: Light = { ...LAMP, from: [-0.42, 0.4, 0.8], fill: 0.12, about: [0, -2, 12], radius: 44, pool: [2.5, -3, 9], reach: [2, 18] };

function she(frame: number, rest: Packed, moved?: Packed, sunk = 0): Shot {
  const down = smooth(bar(8) + 30, LANDED, frame);
  const { apart, turns } = drones(frame);
  // One breath, begun when everything has stopped: the cloth over her lips first, and then her breast. It has not ended
  // when the floor goes.
  const breath: [number, number] = [0.58 * ease(345, 353, frame) * (1 - 0.6 * ease(353, 362, frame)), 1.5 * ease(348, 363, frame)];
  return {
    cloths: [{ sheet: { kind: "veil", rest, moved, tremble: { apart: apart * smooth(320, 330, frame), turns }, breath, sunk }, weave: HERS }],
    camera: { ...SHE, eye: move([35, -30, 70], SHE.eye, down), lens: mix(25, SHE.lens, down) },
    light: { ...HER_LIGHT, pool: move([4, -4, 22], HER_LIGHT.pool, down), reach: [mix(6, 2, down), mix(30, 18, down)] },
  };
}

// ---- Bars 10 to 12. The floor goes, and there is nobody; then the sky. -----------------------------------------------
//
// In one move we go down after her, through the place where she lay, and out under a cloth as large as the weather. It
// is above us, and still going up.

/** The way we look when the fall is over: a little up, so that the horizon lies low. */
const level = (pitch: number): V3 => [0, Math.cos(pitch), Math.sin(pitch)];

function through(frame: number, rest: Packed): Shot {
  const t = (frame - bar(10) + 1) / (SKY - bar(10) + 1);
  const sunk = 82 * t ** 2.1;
  const before = she(frame, rest, undefined, sunk);
  const way = unit(sub(SHE.at, SHE.eye));
  const eye = move(SHE.eye, [1.5, -3, -10], t ** 1.5);
  return {
    ...before,
    camera: { eye, at: add(eye, swing(way, unit([way[0], way[1], -0.35]), t ** 2), 40), up: SHE.up, lens: mix(SHE.lens, 44, t ** 1.3) },
    light: { ...HER_LIGHT, about: [0, -2, -16], radius: 64, pool: [2.5, -2.6, 9 - sunk * 0.55], reach: [mix(2, 14, t), mix(17, 44, t)] },
  };
}

function sky(frame: number, net?: Packed): Shot {
  const t = frame - SKY;
  // Falling: fast at first, and never quite done.
  const fall = 1 - Math.exp(-(t + 0.6) / 7);
  const eye: V3 = [0, 0, -mix(21, 78, fall) - 0.28 * t];
  const camera: Camera = { eye, at: add(eye, level(mix(-0.1, 0.35, 1 - Math.exp(-(t + 1) / 5.5))), 100), up: [0, 0, 1], lens: 50 };
  const out = drawn(frame);
  return {
    cloths: net ? [{ sheet: { kind: "packed", net, sky: true }, weave: { ...LINE, weft: 900, warp: 700, bend: 2, cross: 0.5, second: 0.4, finest: 3.2, gone: [out * 980, 0.62] } }] : [],
    hairs: last(frame, camera),
    camera,
    light: { ...LAMP, from: unit([0.4, 0.75, -0.55]), key: 1.3, wrap: 0.22, sheen: 0.2, gloss: 14, fill: 0.05, depth: 1.6, about: [0, -1e6, 0], radius: 1, pool: [500, 900, -40], reach: [700, 1500] },
  };
}

/** How much of the cloud has been drawn out of it, 0 to 1: more at each of the last four kicks. */
const drawn = (frame: number) => {
  const by = [0.1, 0.36, 0.5, 0.72, 1.06];
  const t = (frame - bar(12)) / BEAT;
  if (t <= 0) return t < -1 ? 0 : 0.1 * (t + 1);
  const k = Math.min(3, Math.floor(t));
  return mix(by[k], by[k + 1], 1 - (1 - clamp(t - k)) ** 2);
};

/** The red thread at the end: a loose end hanging out of the sky, so small that the sky is measured by it; then drawn
    toward us and past us, until it lies where the first bar finds it. Worked out on the plate, so that it does. */
function last(frame: number, camera: Camera): Hairs[] {
  const cols = 160;
  const pulled = ease(bar(12) - 4, ALONE, frame);
  const at = new Float32Array(cols * 4);
  const edge = new Float32Array(cols * 4);
  const first = threads(0).camera;
  const [z, x, y] = frameOf(camera);
  const tall = Math.tan((camera.lens * Math.PI) / 360);
  const eye0 = first.eye;
  const [z0, x0, y0] = frameOf(first);
  const tall0 = Math.tan((first.lens * Math.PI) / 360);
  const s = off(0);
  const beat = frame % BEAT;
  const blown = Math.exp(-beat / 5) * Math.sin(beat * 0.9) * 0.02 + 0.012 * Math.sin(frame * 0.21);
  for (let i = 0; i < cols; i++) {
    const u = i / (cols - 1);
    // Where the first bar has it.
    const p = sub([RED_AT[0], HELD[1] + s * (-24 + 900 * u ** 2.4), RED_AT[2]], eye0);
    const deep = -dotted(p, z0);
    const [px, py] = [dotted(p, x0) / (deep * tall0), dotted(p, y0) / (deep * tall0)];
    // Where it hangs.
    const [hx, hy] = [0.36 - 0.07 * (1 - u) ** 2 + blown * (1 - u) ** 1.5, mix(-0.82, -0.12, u)];
    const k = pulled;
    const [qx, qy] = [mix(hx, px, k), mix(hy, py, k)];
    const wide = mix(1.7, 1640 / Math.hypot(...p), k) * smooth(SKY, SKY + 8, frame);
    const place = add(add(add(camera.eye, z, -60), x, qx * tall * 60), y, qy * tall * 60);
    at.set([...place, wide], i * 4);
    edge.set([...add(place, z, -0.5), wide * mix(4.5, 1, pulled)], i * 4);
  }
  return [{ cols, rows: 1, at: edge, dark: true }, { cols, rows: 1, at, red: true }];
}

export function picture(frame: number, stock: Partial<Stock>): Shot {
  const f = ((frame % FRAMES) + FRAMES) % FRAMES;
  if (f < bar(5)) return threads(f);
  if (f < bar(7)) return sheet(f, at(stock.sheet!, f));
  if (f < bar(8) + 30) return hand(f, at(stock.hand!, f));
  if (f < bar(10)) return she(f, stock.veil!.frames[0], f < LANDED ? at(stock.fall!, f) : undefined);
  if (f < SKY) return through(f, stock.veil!.frames[0]);
  return sky(f, f < ALONE ? at(stock.sky!, f) : undefined);
}
