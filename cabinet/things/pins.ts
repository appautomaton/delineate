// A screen of brass pins that takes the shape of whatever is pressed into it, and keeps it. Drag, and a finger pushes
// the pins back; tap, and a hand comes through from behind. Pins are held by friction alone, so nothing springs back.

import { load, type Mesh } from "../gl.ts";
import type { Room } from "../light.ts";
import { Solid, clamp, smooth, type V3 } from "../shape.ts";
import type { Kit, Matter, Pass } from "../studio.ts";
import type { Aim, Spec, Thing } from "./thing.ts";

const PITCH = 0.047, ACROSS = 54, DOWN = 58; // the pins, in staggered rows
const WIDE = ACROSS * PITCH, HIGH = DOWN * PITCH * 0.866;
const YAW = 0.14;
const HAND: [number, number] = [0.07, 0.09]; // where it was left

const FRAME: Matter = {
  place: `
uniform vec4 uStand; give vec3 vO; give float vPart;              // where it stands, and how big
void place(out vec3 p, out vec3 n) {
  float c = cos(uStand.w), s = sin(uStand.w); vO = aAt; vPart = aSkin.z;
  p = vec3(aAt.x * c + aAt.z * s, aAt.y, aAt.z * c - aAt.x * s) * uStand.z + vec3(uStand.xy, 0.); p.z += .34;
  n = vec3(aNormal.x * c + aNormal.z * s, aNormal.y, aNormal.z * c - aNormal.x * s);
}`,
  skin: `
in vec3 vO; in float vPart;
Skin skin() {
  Skin s = plain(hex(0x1B1C20)); s.rough = .5; s.coat = .12;
  if (vPart > 1.5) {                                              // walnut, oiled; the grain runs the length of each piece
    bool up = vSkin.w > .5; vec2 g = up ? vec2(vO.y, vO.x + vO.z * .7) : vec2(vO.x, vO.y + vO.z * .7);
    float wave = g.y + .035 * noise(vec2(g.x * 1.3, g.y * 4.)); float year = noise(vec2(g.x * .8, wave * 34.)); float pore = smoothstep(.70, .86, noise(vec2(g.x * 9., wave * 230.)));
    s.body = mix(hex(0x3A2116), hex(0x7A4B2D), year * .75 + .25 * noise(vec2(g.x * 3., wave * 90.))); s.body *= 1. - .45 * pore; s.rough = .46; s.coat = .22; s.n = bump(s.n, -.0012 * pore);
  }
  return s;
}`,
};

const PINS: Matter = {
  place: `
layout(location=3) in vec4 iPin; uniform vec4 uStand; give float vUp, vSeed;
void place(out vec3 p, out vec3 n) {
  // Its head keeps its shape; only the shaft behind it is longer or shorter.
  vec3 a = vec3(iPin.xy + aAt.xy, aAt.z > 0. ? iPin.z + aAt.z - .03 : 0.); float c = cos(uStand.w), s = sin(uStand.w);
  p = vec3(a.x * c + a.z * s, a.y, a.z * c - a.x * s) * uStand.z + vec3(uStand.xy, 0.); p.z += .34;
  n = vec3(aNormal.x * c + aNormal.z * s, aNormal.y, aNormal.z * c - aNormal.x * s); vUp = a.z; vSeed = iPin.w;
}`,
  skin: `
in float vUp, vSeed;
Skin skin() {
  clear_ = .030;
  // Satin brass, worn dull, so that light and shade tell its shape. A shaft mirrors only the
  // brass beside it, and goes a deeper gold.
  float round_ = max(dot(face(), toReader()), 0.), head = smoothstep(.16, .5, round_);
  Skin s = plain(mix(hex(0xD9952F), mix(hex(0xF2A93A), hex(0xFFC766), vSeed), head)); s.metal = mix(1., .60, head); s.rough = .30 + .06 * vSeed;
  // Down in the field a head sits among the others against a black screen, and has little to mirror.
  s.body *= mix(.56, 1.10, smoothstep(.0, .30, vUp)); s.deep = mix(.16, 1., smoothstep(-.01, .26, vUp)) * mix(.42, 1., smoothstep(.05, .85, round_)); return s;
}`,
};

const bump = (d: number, flat: number) => (d >= 1 ? 0 : Math.pow(1 - Math.pow(d, flat), 1 / 1.9));
/** The higher of two, eased where they meet over `k`. */
const meet = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k);
  return a * h + b * (1 - h) + k * h * (1 - h);
};

// A finger: where it leaves the palm, which way it goes, its three bones, how thick it is, and how hard it presses.
type Finger = { from: [number, number]; lean: number; bones: [number, number, number]; thick: number; press: number };
const FINGERS: Finger[] = [
  { from: [-0.262, 0.0], lean: -0.17, bones: [0.27, 0.2, 0.17], thick: 0.094, press: 0.5 },
  { from: [-0.082, 0.045], lean: -0.035, bones: [0.3, 0.22, 0.175], thick: 0.098, press: 0.54 },
  { from: [0.1, 0.015], lean: 0.095, bones: [0.28, 0.205, 0.17], thick: 0.092, press: 0.51 },
  { from: [0.262, -0.09], lean: 0.27, bones: [0.22, 0.155, 0.145], thick: 0.079, press: 0.45 },
];

/** How far a hand pressed from behind pushes each point out: pads that press, joints that crease, and a hollow palm. */
function hand(x: number, y: number): number {
  const mound = (cx: number, cy: number, rx: number, ry: number, turn: number, h: number, flat = 2.2) => {
    const c = Math.cos(turn), s = Math.sin(turn), dx = x - cx, dy = y - cy;
    return h * bump(Math.hypot((dx * c + dy * s) / rx, (-dx * s + dy * c) / ry), flat);
  };
  // The palm: the heel, the ball of the thumb, the side of the hand, and a pad under each finger.
  let palm = mound(0.0, -0.36, 0.37, 0.46, 0, 0.31, 3.4);
  palm = meet(palm, mound(-0.185, -0.45, 0.2, 0.36, 0.36, 0.44), 0.07);
  palm = meet(palm, mound(0.215, -0.42, 0.155, 0.4, -0.08, 0.41), 0.07);
  for (const [cx, cy, r] of [[-0.255, -0.055, 0.125], [-0.085, -0.015, 0.125], [0.09, -0.045, 0.122], [0.245, -0.135, 0.115]]) palm = meet(palm, mound(cx, cy, r, r * 0.95, 0, 0.4), 0.05);
  // The wrist, going back behind the screen.
  const wrist = Math.abs(x) < 0.23 && y < -0.6 ? 0.38 * bump(Math.abs(x) / (0.225 + (y + 0.95) * 0.06), 2.6) * smooth(-1.16, -0.82, y) : 0;
  palm = meet(palm, wrist, 0.05);
  // The lines of the palm, where it folds.
  const crease = (cx: number, cy: number, r: number, from: number, to: number) => {
    const a = Math.atan2(y - cy, x - cx);
    return a > from && a < to ? Math.exp(-(((Math.hypot(x - cx, y - cy) - r) / 0.022) ** 2)) * smooth(from, from + 0.3, a) * smooth(to, to - 0.3, a) : 0;
  };
  palm *= 1 - 0.3 * crease(-0.36, -0.42, 0.33, -1.0, 1.15) - 0.22 * crease(0.1, 0.32, 0.44, -2.5, -0.75);

  let out = palm;
  const bone = (ax: number, ay: number, bx: number, by: number, r0: number, r1: number, h0: number, h1: number) => {
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    return (h0 + (h1 - h0) * t) * bump(Math.hypot(x - ax - dx * t, y - ay - dy * t) / (r0 + (r1 - r0) * t), 2.3);
  };
  for (const { from, lean, bones, thick, press } of FINGERS) {
    let [px, py] = from, whole = 0;
    const ux = Math.sin(lean), uy = Math.cos(lean);
    bones.forEach((long, k) => {
      // Each bone is a pad of its own, fullest in its middle; between two the skin folds in.
      const r = thick * (1 - k * 0.075), a = k ? 0.05 : -0.04, b = long - (k === 2 ? r * 0.55 : 0.045);
      const pad = bone(px + ux * a, py + uy * a, px + ux * b, py + uy * b, r * (k === 2 ? 1.02 : 0.98), r * (k === 2 ? 0.93 : 0.96), press * (0.84 + k * 0.05), press * (k === 2 ? 1.02 : 0.86 + k * 0.04));
      whole = k ? meet(whole, pad, 0.028) : pad;
      px += ux * long;
      py += uy * long;
    });
    out = meet(out, whole, 0.02);
  }
  // The thumb sets off from the ball of the hand and turns up.
  let thumb = bone(-0.27, -0.42, -0.455, -0.17, 0.135, 0.108, 0.42, 0.42);
  thumb = meet(thumb, bone(-0.47, -0.145, -0.585, 0.075, 0.105, 0.09, 0.43, 0.47), 0.03);
  return Math.min(meet(out, thumb, 0.04), 0.6);
}

class Pins implements Thing {
  readonly #kits: Kit[];
  readonly #frame: Mesh;
  readonly #fine: Mesh;
  readonly #rough: Mesh;
  readonly #calm: boolean;
  readonly #n: number;
  readonly #each: Float32Array;
  readonly #to: Float32Array;
  #room: Room = { w: 3.2, h: 3, d: 1.4 };
  #moving = false;
  #last: V3 | null = null;
  #dirty = true;
  // A hand on its way through, how far it has come, and where.
  #hand: { x: number; y: number; t: number; turn: number } | null = null;

  constructor(gl: WebGL2RenderingContext, kits: Kit[], calm: boolean) {
    this.#kits = kits;
    this.#calm = calm;
    const pins: number[] = [];
    let k = 0;
    for (let j = 0; j < DOWN; j++) for (let i = 0; i < ACROSS - (j % 2); i++) {
      const x = (i - (ACROSS - 1) / 2 + (j % 2) * 0.5) * PITCH, y = (j - (DOWN - 1) / 2) * PITCH * 0.866;
      pins.push(x, y, 0.05, ((k++ * 7919) % 101) / 101);
    }
    this.#each = new Float32Array(pins);
    this.#n = k;
    this.#to = new Float32Array(k).fill(0.05);
    this.#print(...HAND, 0.05, 1);
    for (let i = 0; i < k; i++) this.#each[i * 4 + 2] = this.#to[i];

    const pin = (round: number, rings: number) => {
      const r = PITCH * 0.43, profile: Array<[number, number]> = [[r * 0.8, 0], [r * 0.8, 0.012]];
      // To a light a pin is a post with a blunt end.
      if (!rings) profile.splice(1, 1, [r, 0.026], [0, 0.03]);
      else for (let q = 0; q <= rings; q++) profile.push([r * Math.cos((q / rings) * Math.PI / 2), 0.012 + 0.018 * Math.sin((q / rings) * Math.PI / 2)]);
      const s = new Solid().lathe(profile, round).mesh();
      // Turned to point at the reader. Everything at z 0 stays in the plate.
      for (let v = 0; v < s.vertices.length; v += 10) {
        const [, y, z, , ny, nz] = s.vertices.subarray(v, v + 6);
        s.vertices[v + 1] = -z; s.vertices[v + 2] = y; s.vertices[v + 4] = -nz; s.vertices[v + 5] = ny;
      }
      return load(gl, s.vertices, s.indices, [4]);
    };
    this.#fine = pin(8, 3);
    this.#rough = pin(4, 0);

    const w = WIDE / 2 + 0.05, h = HIGH / 2 + 0.05, bar = 0.085, f = new Solid();
    f.box([0, 0, -0.05], [w + 0.02, h + 0.02, 0.05], 0.004, { part: 1 });
    for (const s of [-1, 1]) {
      f.box([s * (w + bar), 0, 0.0], [bar, h + bar * 2, 0.13], 0.018, { part: 2, spare: 10 });
      f.box([0, s * (h + bar), 0.0], [w + 0.001, bar, 0.127], 0.018, { part: 2, spare: -20 });
    }
    // Feet, so it stands.
    for (const s of [-1, 1]) f.box([s * w * 0.74, -h - bar * 2 - 0.045, 0.02], [0.1, 0.046, 0.36], 0.018, { part: 2, spare: 10 });
    const m = f.mesh();
    this.#frame = load(gl, m.vertices, m.indices);
  }

  fit(room: Room): void {
    this.#room = room;
  }

  get #stand(): { x: number; y: number; k: number } {
    const wide = WIDE + 0.44, high = HIGH + 0.54, k = Math.min((this.#room.w - 0.5) / wide, (this.#room.h - 0.34) / high);
    // A little to the right: on the sheet it is seen from the left, which carries it that way.
    return { x: 0.12, y: (HIGH / 2 + 0.05 + 0.17 + 0.091) * k, k };
  }

  /** A hand at (x, y), pushed through by `far`. The pins it does not reach go back, by as much as `far` says. */
  #print(x: number, y: number, turn: number, far: number): void {
    const c = Math.cos(turn), s = Math.sin(turn), size = 1.1;
    for (let k = 0; k < this.#n; k++) {
      const dx = (this.#each[k * 4] - x) / size, dy = (this.#each[k * 4 + 1] - y) / size;
      this.#to[k] = 0.03 + hand(dx * c + dy * s, -dx * s + dy * c) * far;
    }
  }

  step(dt: number): boolean {
    if (!this.#moving) return false;
    let far = 0;
    if (this.#hand) {
      const h = this.#hand;
      h.t = Math.min(1, h.t + dt / (this.#calm ? 0.01 : 0.85));
      // The screen is tipped back flat first, and then the hand comes.
      if (h.t < 0.32) this.#to.fill(0.03);
      else this.#print(h.x, h.y, h.turn, smooth(0.32, 0.95, h.t));
      if (h.t === 1) this.#hand = null;
      far = 1;
    }
    const ease = 1 - Math.exp(-dt * (this.#hand ? 22 : 30));
    for (let k = 0; k < this.#n; k++) {
      const gap = this.#to[k] - this.#each[k * 4 + 2];
      if (gap === 0) continue;
      if (Math.abs(gap) < 4e-4) this.#each[k * 4 + 2] = this.#to[k];
      else this.#each[k * 4 + 2] += gap * ease;
      far = Math.max(far, Math.abs(gap));
    }
    this.#dirty = true;
    if (far < 4e-4) this.#moving = false;
    return true;
  }

  /** Where the pointer meets the screen, in the screen's own units. */
  #at(aim: Aim): V3 {
    const { x, y, k } = this.#stand, p = aim.at(0.34 + 0.32 * k);
    const c = Math.cos(YAW), s = Math.sin(YAW), dx = (p[0] - x) / k - 0.3 * s;
    return [dx / c, (p[1] - y) / k, 0];
  }

  /** A fingertip from one place to the next: every pin it passes is pushed in, and none comes out. */
  #push(from: V3, to: V3): void {
    const dx = to[0] - from[0], dy = to[1] - from[1], l = dx * dx + dy * dy, r = 0.27;
    for (let k = 0; k < this.#n; k++) {
      const x = this.#each[k * 4], y = this.#each[k * 4 + 1], t = l ? clamp(((x - from[0]) * dx + (y - from[1]) * dy) / l) : 0;
      const d = Math.hypot(x - from[0] - dx * t, y - from[1] - dy * t) / r;
      if (d < 1) this.#to[k] = Math.min(this.#to[k], 0.012 + 0.6 * (1 - Math.sqrt(1 - d * d)));
    }
    this.#moving = true;
  }

  press(aim: Aim): void {
    this.#last = this.#at(aim);
    this.#down = false;
  }
  #down = false;

  drag(aim: Aim): void {
    const now = this.#at(aim);
    if (!this.#last) return;
    if (!this.#down && Math.hypot(now[0] - this.#last[0], now[1] - this.#last[1]) < 0.03) return;
    this.#down = true;
    this.#hand = null;
    this.#push(this.#last, now);
    this.#last = now;
  }

  release(tapped: boolean, aim: Aim): void {
    this.#last = null;
    if (!tapped) return;
    const [x, y] = this.#at(aim);
    this.#come(clamp(x + 0.05, -0.32, 0.42), clamp(y + 0.16, -0.1, 0.24));
  }

  #come(x: number, y: number): void {
    this.#hand = { x, y, t: 0, turn: -x * 0.5 };
    this.#moving = true;
  }

  greet(here: boolean): void {
    if (here && !this.#moving) this.act();
  }

  act(): void {
    this.#come(...HAND);
  }

  draw(pass: Pass): void {
    const { gl } = pass, { x, y, k } = this.#stand;
    const frame = pass.use(this.#kits[0]);
    gl.uniform4f(frame.uStand, x, y, k, YAW);
    pass.draw(this.#frame);
    const at = pass.use(this.#kits[1]);
    gl.uniform4f(at.uStand, x, y, k, YAW);
    if (this.#dirty) {
      this.#dirty = false;
      for (const mesh of [this.#fine, this.#rough]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.instances);
        gl.bufferData(gl.ARRAY_BUFFER, this.#each, gl.DYNAMIC_DRAW);
      }
    }
    pass.draw(pass.dark ? this.#rough : this.#fine, this.#n);
  }
}

export const pins: Spec = {
  slug: "pins",
  name: "Pins",
  verb: "Press them in",
  says: "A screen of brass pins in a walnut frame, holding the shape of a hand. Drag to push pins in; tap to press a hand through from behind.",
  room: [3.3, 3.35, 1.12],
  lining: { paper: "#A9B8C9", ink: "#8C9EB4", print: "cross", across: 0.6 },
// From the left and well in front, and stronger: from above, light only grazes the heads and the hand is lost.
  lamp: ({ w, h, d }) => [w * -0.55, h * 0.85, d * 1.9, 2],
  matters: [FRAME, PINS],
  make: (studio, kits, _, calm) => new Pins(studio.gl, kits, calm),
};
