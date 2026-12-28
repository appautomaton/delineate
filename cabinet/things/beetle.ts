// A jewel beetle. Its green is not a pigment but the light itself, sorted by thin layers in the shell, so it slides to
// blue as the shell turns away, and the copper bands slide to green. Touched, it opens its cases, lets out its wings,
// and folds them away again.

import { load, texture, type Mesh } from "../gl.ts";
import { Solid, clamp, mix, smooth, type V3 } from "../shape.ts";
import type { Kit, Matter, Pass } from "../studio.ts";
import { LOW, SPAN, TALL } from "../wing.ts";
import type { Aim, Prints, Spec, Thing } from "./thing.ts";

// Parts, by the number in aSkin.z.
const CASE = 1, BODY = 2, SHIELD = 3, HEAD = 4, EYE = 5, LEG = 6, WING = 7, FEELER = 8, PIN = 9;

const PLACE = `
uniform vec4 uPose; uniform vec3 uSeat; uniform vec2 uOpen;      // turned, pitched, rolled and its scale; where; how open its cases and its wings are
give vec3 vO; give float vSide;
void place(out vec3 p, out vec3 n) {
  p = aAt; n = aNormal; vO = aAt; vSide = aSkin.w;
  float part = aSkin.z, side = sign(aSkin.w);
  if (part == ${CASE}.) {                                         // a wing case, on its hinge at the shoulder
    vec3 hinge = vec3(side * .20, .50, .20); float o = uOpen.x;
    mat3 t = about(normalize(vec3(.10, side * -.26, side)), o * 2.36); mat3 lift = about(vec3(1, 0, 0), -o * .34);
    p = hinge + t * (lift * (p - hinge)); n = t * (lift * n);
  } else if (part == ${WING}.) {                                  // a wing, swept back along the body until it is let out
    vec3 hinge = vec3(side * .24, .42, .17); float o = uOpen.y; vec3 q = p; q.x *= side;
    // Folded, its outer third lies back over the rest.
    float fold = (1. - o) * 2.9, crease = .92 - q.y * .10; if (q.x > crease) { float d = q.x - crease; q.x = crease + d * cos(fold); q.z += d * sin(fold) * .22; }
    q.y *= mix(.42, 1.12, o); q.z += .02 * sin(q.x * 5.) * o;
    float a = mix(-1.44, -.30, smoothstep(0., 1., o)); mat3 t = about(vec3(0, 0, 1), a); q = t * q; vec3 m = t * vec3(0, 0, 1);
    q.z += .20 * o * clamp(q.x, 0., 1.5) - .05; q.x *= side; p = hinge + q; n = normalize(m + vec3(-.18 * side * o, 0., 0.));
  } else if (part == ${PIN}.) { }
  if (part != ${PIN}.) {
    float cy = cos(uPose.x), sy = sin(uPose.x), cp = cos(uPose.y), sp = sin(uPose.y), cr = cos(uPose.z), sr = sin(uPose.z);
    mat3 yaw = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy), pitch = mat3(1, 0, 0, 0, cp, sp, 0, -sp, cp), roll = mat3(cr, sr, 0, -sr, cr, 0, 0, 0, 1);
    mat3 all = roll * yaw * pitch; p = all * p; n = all * n;
  }
  p = p * uPose.w + uSeat;
}`;

const SHELL = `
in vec3 vO; in float vSide; uniform float uRoomScale;
// The colour a stack of thin layers sends back, by the wavelength it is tuned to and the slant it is seen at.
vec3 layers(float nm, float c) {
  nm *= sqrt(1. - (1. - c * c) / 4.6);
  vec3 band = exp(-pow((vec3(614., 545., 466.) - nm) / vec3(56., 50., 60.), vec3(2.)));
  return band * vec3(.95, .74, .80) + vec3(.010, .016, .022);
}`;

const MATTER: Matter = {
  place: PLACE,
  skin: `${SHELL}
Skin skin() {
  float part = floor(vSkin.z + .5), u = vSkin.x, w = vSkin.y; Skin s = plain(vec3(.1)); vec3 v = toReader();
  float px = length(fwidth(vO.xy)) + 1e-5;
  if (part == ${CASE}. || part == ${SHIELD}. || part == ${HEAD}. || part == ${BODY}. || part == ${LEG}.) {
    float nm = 552., height = 0., deep = 1., groove = 0.; vec2 pits = vO.xy * vec2(46., 40.);
    float pit = 0.;
    { vec2 g = pits; g.x += floor(g.y) * .5; vec2 id = floor(g); vec2 c = fract(g) - .5 + (vec2(hash(id), hash(id + 7.)) - .5) * .5; pit = smoothstep(.34, .08, length(c)) * smoothstep(.62, .22, px * 46.); }
    if (part == ${CASE}.) {
      float rows = u * 8. + .5, ridge = abs(fract(rows) - .5) * 2.; float fine = smoothstep(.9, .3, px * 20.);
      float inner = smoothstep(.96, .88, u); height = -.004 * pit * smoothstep(.1, .5, ridge) * inner;
      // The grooves: how steep each side is, worked out rather than measured from pixel to pixel.
      float x = clamp(1. - ridge / .34, 0., 1.), side = sign(fract(rows) - .5); groove = .0085 * 6. * x * (1. - x) / .34 * 2. * 8. * side * fine * inner * smoothstep(0., .08, w);
      deep = mix(1., .72, smoothstep(.22, .0, ridge) * fine);
      // Two bands of copper down each case, soft at the edges.
      float band = smoothstep(.20, .07, abs(u - .50 + .10 * w * w)) * smoothstep(1.02, .84, w) * smoothstep(-.02, .10, w);
      nm = mix(537., 611., band) - 16. * smoothstep(.8, 1., u) + 10. * (noise(vO.xy * vec2(9., 5.)) - .5) - 14. * smoothstep(.1, .0, u);
    } else if (part == ${SHIELD}.) {
      float side = abs(u - .5) * 2.; nm = mix(540., 606., smoothstep(.36, .74, side) * smoothstep(1.02, .9, side)) + 12. * (noise(vO.xy * 11.) - .5);
      height = -.0055 * pit - .012 * smoothstep(.05, .0, abs(u - .5)); deep = mix(1., .8, pit * .6);
    } else if (part == ${BODY}.) {                                // under the cases: copper and violet, in rings
      float ring = fract(w * 7.); nm = mix(584., 612., smoothstep(.1, .8, ring)) - 26. * w; height = -.02 * smoothstep(.10, .0, min(ring, 1. - ring)); deep = mix(.55, 1., smoothstep(.0, .16, min(ring, 1. - ring)));
    } else if (part == ${HEAD}.) { height = -.004 * pit; nm = 544.; }
    else { nm = 556.; }
    if (groove != 0.) s.n = tipped(s.n, u, groove * uRoomScale);
    s.n = bump(s.n, height * uRoomScale);
    float c = clamp(dot(s.n, v), 0., 1.); vec3 tint = layers(nm, c);
    s.body = tint * mix(1., .55, float(part == ${LEG}.)); s.metal = .88; s.rough = .27 + .08 * pit; s.coat = .7; s.deep = deep; s.sheen = 0.;
    s.glow = tint * .055 * mix(1., .4, uNight) * c;
    // The inside of a case is not a mirror: plain brown horn.
    if (part == ${CASE}. && vSide * vSide > 2.) { s.body = hex(0x3B2416); s.metal = 0.; s.glow = vec3(0); s.rough = .5; s.coat = .3; }
    return s;
  }
  if (part == ${EYE}.) {
    vec2 g = vec2(u * 60., w * 34.); g.x += floor(g.y) * .5; float cell = smoothstep(.5, .3, length(fract(g) - .5));
    s.body = mix(hex(0x1A0E0A), hex(0x5C2A14), pow(max(dot(s.n, v), 0.), 3.)); s.rough = .2; s.coat = 1.; s.n = bump(s.n, .003 * cell * smoothstep(1.4, .4, px * 60.)); return s;
  }
  if (part == ${PIN}.) { s.body = hex(0xD8D2C4); s.metal = 1.; s.rough = .16; return s; }
  s.body = hex(0x17120F); s.rough = .35; s.coat = .6; return s;
}`,
};

// The wings are glass-thin and drawn last, over the rest.
const GAUZE: Matter = {
  place: PLACE,
  skin: `${SHELL}
#define GAUZE
float gauze;
uniform sampler2D uWing;
Skin skin() {
  vec2 q = vec2(abs(vO.x), vO.y); Skin s = plain(vec3(0)); vec3 v = toReader();
  vec3 drawn = texture(uWing, vec2(q.x / ${SPAN.toFixed(3)}, 1. - (q.y - (${LOW.toFixed(3)})) / ${TALL.toFixed(3)})).rgb; float vein = smoothstep(.15, .7, drawn.r);
  float c = abs(dot(s.n, v)), thick = drawn.g + .5 * noise(q * vec2(3., 6.)) + .15 * noise(q * vec2(30., 12.)) + q.x * .35;
  vec3 film = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + 1.3 * c + 1.7 * thick));
  s.body = mix(hex(0xC79A55), hex(0x2A150B), vein); s.rough = .22; s.thin = .5; s.n = bump(s.n, .014 * vein + .010 * noise(q * vec2(24., 9.)));
  s.glow = film * mix(.24, .10, uNight) * (1. - vein);
  float rim = smoothstep(.0, .03, vSkin.y) * smoothstep(1., .97, vSkin.y);
  gauze = mix(mix(.26, .62, pow(1. - c, 2.)) + .16 * (1. - q.x / 1.5), .96, max(vein, (1. - rim) * .55));
  return s;
}`,
};

const lens = (c: V3, r: V3, u: number, v: number): V3 => {
  const a = u * Math.PI * 2, p = v * Math.PI;
  return [c[0] + r[0] * Math.cos(a) * Math.sin(p), c[1] - r[1] * Math.cos(p), c[2] + r[2] * Math.sin(a) * Math.sin(p)];
};

/** Half the width of a case, and its height, from shoulder to tip. */
const wide = (v: number) => (0.475 + 0.045 * Math.sin(v * 2.6)) * Math.pow(1 - Math.pow(v, 3.4) * 0.985, 0.62) * smooth(-0.35, 0.09, v);
const high = (v: number) => mix(0.36, 0.2, v * v) * Math.pow(1 - Math.pow(v, 5) * 0.9, 0.5) * smooth(-0.55, 0.12, v);
const LENGTH = 1.98, SHOULDER = 0.56;

function body(): Solid {
  const s = new Solid();
  for (const side of [-1, 1]) {
    const shell = (inner: number) => (u: number, v: number): V3 => {
      const a = u * Math.PI * (0.53 - inner * 0.05), k = 1 - inner * 0.05;
      const lip = smooth(0.86, 1, u) * 0.008 * (1 - inner);
      return [side * (0.004 + Math.pow(Math.sin(a), 0.92) * wide(v) * k + lip), SHOULDER - v * LENGTH, Math.pow(Math.max(0, Math.cos(a)), 0.86) * high(v) * k + 0.03 - inner * 0.012];
    };
    s.sheet(34, 60, shell(0), { part: CASE, spare: side, flip: side > 0 });
    s.sheet(14, 30, shell(1), { part: CASE, spare: side * 2, flip: side < 0 });
  }
  // What the cases cover.
  s.sheet(40, 44, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.9, r = Math.pow(Math.sin(Math.PI * clamp(v * 0.93 + 0.07)), 0.42), ring = 1 + 0.02 * Math.cos(v * 7 * Math.PI * 2);
    return [Math.sin(a) * 0.43 * r * ring, 0.5 - v * 1.86, Math.cos(a) * 0.235 * r * ring - 0.02];
  }, { part: BODY });
  // The shield behind the head, drawn in at the front and flared at the back.
  s.sheet(44, 26, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.12, w = mix(0.475, 0.33, Math.pow(v, 1.25)) * (1 - 0.92 * smooth(0.9, 1.02, v)) * smooth(-0.12, 0.06, v);
    const h = mix(0.375, 0.29, v) * (1 - 0.8 * smooth(0.86, 1.02, v)) * smooth(-0.22, 0.08, v), notch = 0.06 * Math.cos((u - 0.5) * Math.PI) ** 6 * (1 - v);
    return [Math.sin(a) * w, 0.555 + v * 0.44 - notch, Math.cos(a) * h + 0.03];
  }, { part: SHIELD, flip: true });
  s.sheet(30, 20, (u, v) => {
    const p = lens([0, 1.0, 0.12], [0.265, 0.175, 0.2], u, v);
    return [p[0], p[1] - 0.05 * Math.exp(-((p[0] / 0.07) ** 2)) * smooth(1.04, 1.16, p[1]), p[2]];
  }, { part: HEAD });
  for (const side of [-1, 1]) {
    s.sheet(26, 18, (u, v) => lens([side * 0.215, 1.02, 0.135], [0.095, 0.13, 0.12], u, v), { part: EYE });
    // Feelers, saw-toothed.
    const line = Array.from({ length: 34 }, (_, k): V3 => {
      const t = k / 33;
      return [side * (0.1 + 0.52 * t + 0.1 * Math.sin(t * 2.6)), 1.13 + 0.46 * t - 0.32 * t * t, 0.12 + 0.12 * Math.sin(t * 3) - 0.1 * t];
    });
    s.tube(line, (t) => (0.012 + 0.018 * (1 - Math.abs(((t * 11) % 1) - 0.7)) * smooth(0.08, 0.3, t)) * (1 - 0.35 * t), 8, { part: FEELER });
    // Three legs a side: thigh, shin, and a foot of small joints with two claws.
    const legs: Array<[V3, V3, V3, V3, V3]> = [
      [[0.26, 0.78, 0.02], [0.56, 1.02, 0.13], [0.8, 1.3, -0.02], [0.9, 1.47, -0.13], [0.96, 1.62, -0.16]],
      [[0.36, 0.26, 0.0], [0.72, 0.3, 0.15], [1.02, 0.12, -0.01], [1.17, 0.02, -0.13], [1.31, -0.04, -0.16]],
      [[0.36, -0.12, 0.0], [0.7, -0.36, 0.14], [0.92, -0.84, 0.0], [1.0, -1.06, -0.13], [1.04, -1.23, -0.16]],
    ];
    for (const joints of legs) {
      const j = joints.map(([x, y, z]): V3 => [x * side, y, z]);
      const bone = (a: V3, b: V3, r0: number, r1: number, swell: number) => {
        const n = 10, pts = Array.from({ length: n + 1 }, (_, k): V3 => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), mix(a[2], b[2], k / n)]);
        s.tube(pts, (t) => (mix(r0, r1, t) + swell * Math.sin(Math.PI * Math.pow(t, 0.8))) * Math.sqrt(clamp(Math.min(t, 1 - t) * 14 + 0.05)), 12, { part: LEG });
      };
      bone(j[0], j[1], 0.052, 0.034, 0.03);
      bone(j[1], j[2], 0.03, 0.024, 0.006);
      for (let k = 0; k < 4; k++) {
        const at = (t: number): V3 => (t < 0.5 ? [mix(j[2][0], j[3][0], t * 2), mix(j[2][1], j[3][1], t * 2), mix(j[2][2], j[3][2], t * 2)] : [mix(j[3][0], j[4][0], t * 2 - 1), mix(j[3][1], j[4][1], t * 2 - 1), mix(j[3][2], j[4][2], t * 2 - 1)]);
        bone(at(k / 4), at((k + 1) / 4), 0.013, 0.021, 0);
      }
      const dx = j[4][0] - j[3][0], dy = j[4][1] - j[3][1], l = Math.hypot(dx, dy);
      for (const c of [-1, 1]) {
        const tip: V3 = [j[4][0] + (dx / l) * 0.07 + (dy / l) * 0.045 * c, j[4][1] + (dy / l) * 0.07 - (dx / l) * 0.045 * c, -0.19];
        s.tube([j[4], [mix(j[4][0], tip[0], 0.6) + (dy / l) * 0.012 * c, mix(j[4][1], tip[1], 0.6) - (dx / l) * 0.012 * c, j[4][2] + 0.015], tip], (t) => 0.011 * (1 - 0.8 * t), 6, { part: FEELER });
      }
    }
  }
  return s;
}

function wings(): Solid {
  const s = new Solid();
  for (const side of [-1, 1]) {
    s.sheet(48, 14, (u, v) => {
      const x = u * 1.5, lead = 0.07 + 0.13 * Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.6) - 0.24 * u ** 3.2, trail = -0.56 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u * 0.97 + 0.03), 0.62)), 0.8) - 0.09 * u;
      return [side * x, mix(trail, lead, v), 0];
    }, { part: WING, spare: side });
  }
  return s;
}

class Beetle implements Thing {
  readonly #kits: Kit[];
  readonly #body: Mesh;
  readonly #wings: Mesh;
  readonly #veins: WebGLTexture;
  readonly #calm: boolean;
  #room = { w: 3.3, h: 4, d: 1.25 };
  #want = 0;
  #cases = 0;
  #casesV = 0;
  #out = 0;
  #outV = 0;
  #turn = { x: 0, y: 0, toX: 0, toY: 0 };
  #hold: V3 | null = null;

  constructor(gl: WebGL2RenderingContext, kits: Kit[], prints: Prints, calm: boolean) {
    this.#kits = kits;
    this.#calm = calm;
    this.#veins = texture(gl, prints.wing, gl.CLAMP_TO_EDGE);
    const b = body().mesh(), w = wings().mesh();
    this.#body = load(gl, b.vertices, b.indices);
    this.#wings = load(gl, w.vertices, w.indices);
  }

  fit(room: { w: number; h: number; d: number }): void {
    this.#room = room;
  }

  step(dt: number): boolean {
    let moved = false;
    const spring = (at: number, speed: number, to: number, stiff: number, damp: number): [number, number] => {
      if (Math.abs(to - at) < 0.0015 && Math.abs(speed) < 0.004) return [to, 0];
      moved = true;
      if (this.#calm) return [to, 0];
      // Small steps, so a slow frame does not throw it.
      for (let left = dt; left > 1e-6; left -= 0.008) {
        const h = Math.min(left, 0.008);
        speed += ((to - at) * stiff - speed * damp) * h;
        at += speed * h;
      }
      return [at, speed];
    };
    // The cases lift first and the wings follow; closing, the wings go in first.
    const cases = this.#want ? 1 : this.#out > 0.35 ? 1 : 0, out = this.#want && this.#cases > 0.45 ? 1 : 0;
    [this.#cases, this.#casesV] = spring(this.#cases, this.#casesV, cases, 95, 13);
    [this.#out, this.#outV] = spring(this.#out, this.#outV, out, 70, 12.5);
    const t = this.#turn, ease = 1 - Math.exp(-dt * 7);
    for (const [at, to] of [["x", "toX"], ["y", "toY"]] as const) {
      const gap = t[to] - t[at];
      if (Math.abs(gap) < 0.0015) t[at] = t[to];
      else {
        t[at] += gap * ease;
        moved = true;
      }
    }
    return moved;
  }

  pass(aim: Aim | null): void {
    if (this.#hold) return;
    if (!aim) {
      this.#turn.toX = this.#turn.toY = 0;
      return;
    }
    const p = aim.at(0.4), { w, h } = this.#room;
    this.#turn.toX = clamp(p[0] / (w / 2), -1, 1) * 0.34;
    this.#turn.toY = clamp((h / 2 - p[1]) / (h / 2), -1, 1) * 0.24;
  }

  press(aim: Aim): void {
    this.#hold = aim.at(0.4);
  }

  drag(aim: Aim): void {
    if (!this.#hold) return;
    const p = aim.at(0.4);
    this.#turn.toX = clamp((p[0] - this.#hold[0]) * 0.75, -0.95, 0.95);
    this.#turn.toY = clamp((this.#hold[1] - p[1]) * 0.6, -0.6, 0.6);
  }

  release(tapped: boolean): void {
    this.#hold = null;
    this.#turn.toX = this.#turn.toY = 0;
    if (tapped) this.act();
  }

  greet(here: boolean): void {
    this.#want = here ? 1 : 0;
  }

  act(): void {
    this.#want = this.#want ? 0 : 1;
  }

  nudge(x: number, y: number): void {
    this.#turn.toX = clamp(this.#turn.toX + x * 0.25, -0.9, 0.9);
    this.#turn.toY = clamp(this.#turn.toY - y * 0.2, -0.6, 0.6);
  }

  draw(pass: Pass): void {
    const { gl } = pass, { w, h } = this.#room, scale = Math.min(w / 3.55, h / 3.9);
    const tell = (kit: Kit) => {
      const at = pass.use(kit);
      gl.uniform4f(at.uPose, this.#turn.x, this.#turn.y, 0.16 - 0.13 * this.#cases, scale);
      gl.uniform3f(at.uSeat, -0.04, h / 2 + 0.02 * scale, 0.36);
      gl.uniform2f(at.uOpen, this.#cases, this.#out);
      gl.uniform1f(at.uRoomScale, scale);
    };
    tell(this.#kits[0]);
    pass.draw(this.#body);
    if (this.#out < 0.01 || pass.dark) return;
    tell(this.#kits[1]);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.#veins);
    gl.uniform1i(this.#kits[1].body.at.uWing, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    pass.draw(this.#wings);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
}

export const beetle: Spec = {
  slug: "beetle",
  name: "Beetle",
  verb: "Touch it",
  says: "A jewel beetle, green and copper. Turned, its colours slide to blue; touched, it opens its cases and lets out its wings.",
  room: [3.3, 3.9, 1.2],
  lining: { paper: "#E3AFA0", ink: "#CC8677", print: "sprig", across: 0.66 },
  needs: ["wing"],
  matters: [MATTER, GAUZE],
  make: (studio, kits, prints, calm) => new Beetle(studio.gl, kits, prints, calm),
};
