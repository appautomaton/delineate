// A map folded the way maps are best folded, all its creases moving as one: pull a side and the whole sheet opens, in
// height as well as width, and every panel stays flat. The fold is worked out exactly (Miura's, 1970; the lengths as
// Schenk and Guest give them, 2013), so what looks like paper is paper: nothing in it stretches.

import { load, texture, type Mesh } from "../gl.ts";
import type { Room } from "../light.ts";
import { clamp } from "../shape.ts";
import type { Kit, Matter, Pass } from "../studio.ts";
import type { Aim, Prints, Spec, Thing } from "./thing.ts";

const COLUMNS = 10, ROWS = 6, A = 0.41, B = 0.5, LEAN = 1.31; // panels, their two sides, and the angle between them
const FLAT_W = COLUMNS * A, FLAT_H = ROWS * B * Math.sin(LEAN);
const OPEN = 0.13, SHUT = 1.24, REST = 0.74;
/** How wide the sheet stands when each panel is turned by `t` out of its plane. */
const width = (t: number) => COLUMNS * A * Math.sqrt(1 - (Math.sin(t) * Math.sin(LEAN)) ** 2);
const turnFor = (w: number) => Math.asin(clamp(Math.sqrt(Math.max(0, 1 - (w / (COLUMNS * A)) ** 2)) / Math.sin(LEAN), 0, 1));

const MATTER: Matter = {
  place: `
uniform vec4 uFold; give vec2 vSheet, vPanel; give float vBack;   // how far folded, where it stands, how big
const float A = ${A}, B = ${B}, G = ${LEAN};
// The corner where column j meets row i, with every panel turned by t.
vec3 corner(float j, float i, float t) {
  float st = sin(t), ct = cos(t), sg = sin(G), tg = tan(G), k = sqrt(1. + ct * ct * tg * tg);
  float across = A * sqrt(1. - st * st * sg * sg), up = B * ct * tg / k, slip = B / k, out_ = A * st * sg;
  return vec3(j * across + mod(i, 2.) * slip, i * up, out_ * (1. - abs(mod(j, 2.) - 1.)));
}
void place(out vec3 p, out vec3 n) {
  float t = uFold.x, j = aAt.x, i = aAt.y; vec2 panel = aSkin.xy;
  p = corner(j, i, t); vec3 flat_ = corner(j, i, 0.);
  vec3 a = corner(panel.x, panel.y, t), b = corner(panel.x + 1., panel.y, t), c = corner(panel.x, panel.y + 1., t);
  n = normalize(cross(b - a, c - a)); if (n.z < 0.) n = -n;
  p -= n * aSkin.w * .016; vBack = aSkin.w;
  float half_ = corner(${COLUMNS}., 0., t).x * .5 + corner(0., 1., t).x * .5, slip = corner(0., 1., 0.).x;
  p.x -= half_; vSheet = vec2((flat_.x - slip) / (${FLAT_W} - slip), 1. - flat_.y / ${FLAT_H});
  vPanel = aSkin.xy + aNormal.xy;
  // It leans a little on the wall.
  float s = sin(-.055), co = cos(-.055); p.yz = vec2(p.y * co + p.z * s * 0., p.z * co + p.y * s); n.yz = vec2(n.y * co - n.z * s, n.z * co + n.y * s);
  p = p * uFold.w + vec3(uFold.y, .004, uFold.z);
}`,
  skin: `
in vec2 vSheet, vPanel; in float vBack; uniform sampler2D uChart; uniform vec4 uFold;
Skin skin() {
  vec3 ink = lin(texture(uChart, vSheet).rgb); vec2 q = vSheet * vec2(${FLAT_W}, ${FLAT_H});
  Skin s = plain(ink); float fibre = noise(q * vec2(60., 120.)) * .5 + noise(q * vec2(260., 190.)) * .5;
  s.body *= .95 + .09 * fibre; s.rough = .82; s.thin = .34; s.sheen = .05;
  // Along the creases the ink has cracked and the white of the paper shows.
  vec2 d = min(fract(vPanel), 1. - fract(vPanel)) * vec2(A_, B_); float edge = min(d.x, d.y);
  float worn = smoothstep(.013, .002, edge) * smoothstep(.25, .8, noise(q * 38.) * .7 + .3 * noise(q * 9.)); s.body = mix(s.body, vec3(.80, .74, .62), worn * .75);
  // A panel is not a board: it gives a little between its creases.
  vec2 m = fract(vPanel) - .5; s.n = normalize(s.n + vec3(m.x * -.10, m.y * -.06, 0.) + vec3(noise(q * 5.) - .5, noise(q * 5. + 9.) - .5, 0.) * .05);
  if (vBack > .02) s.body = vec3(.72, .66, .53);
  return s;
}`.replace("A_", String(A)).replace("B_", String(B)),
};

function sheet(): { vertices: Float32Array; indices: Uint32Array } {
  const v: number[] = [], x: number[] = [];
  const trim = (B * Math.cos(LEAN)) / A;
  // The sheet is cut square, so its outer panels are cut across.
  const along = (j: number, i: number) => (j === 0 && i % 2 === 0 ? trim : j === COLUMNS && i % 2 === 1 ? COLUMNS - trim : j);
  const put = (j: number, i: number, pj: number, pi: number, back: number) => {
    v.push(along(j, i), i, 0, along(j, i) - pj, i - pi, 0, pj, pi, 0, back);
    return v.length / 10 - 1;
  };
  const quad = (a: number, b: number, c: number, d: number) => x.push(a, b, c, a, c, d);
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLUMNS; j++) {
    for (const back of [0, 1]) quad(put(j, i, j, i, back), put(j + 1, i, j, i, back), put(j + 1, i + 1, j, i, back), put(j, i + 1, j, i, back));
    const rim = (j0: number, i0: number, j1: number, i1: number) => quad(put(j0, i0, j, i, 0), put(j1, i1, j, i, 0), put(j1, i1, j, i, 1), put(j0, i0, j, i, 1));
    if (i === ROWS - 1) rim(j, i + 1, j + 1, i + 1);
    if (j === 0) rim(j, i, j, i + 1);
    if (j === COLUMNS - 1) rim(j + 1, i, j + 1, i + 1);
  }
  return { vertices: new Float32Array(v), indices: new Uint32Array(x) };
}

class Folded implements Thing {
  readonly #kit: Kit;
  readonly #mesh: Mesh;
  readonly #chart: WebGLTexture;
  readonly #calm: boolean;
  #room: Room = { w: 4.4, h: 3.6, d: 1.5 };
  #turn = REST;
  #speed = 0;
  #to = REST;
  #ease = 0; // how much it gives when the pointer is over it
  #hold: { x: number; w: number; side: number } | null = null;

  constructor(gl: WebGL2RenderingContext, kit: Kit, prints: Prints, calm: boolean) {
    this.#kit = kit;
    this.#calm = calm;
    const { vertices, indices } = sheet();
    this.#mesh = load(gl, vertices, indices);
    this.#chart = texture(gl, prints.chart, gl.CLAMP_TO_EDGE);
  }

  fit(room: Room): void {
    this.#room = room;
  }

  get #scale(): number {
    return Math.min((this.#room.w - 0.36) / FLAT_W, (this.#room.h - 0.4) / FLAT_H);
  }

  step(dt: number): boolean {
    const to = this.#to - this.#ease;
    if (Math.abs(to - this.#turn) < 6e-4 && Math.abs(this.#speed) < 2e-3) {
      this.#turn = to;
      this.#speed = 0;
      return false;
    }
    if (this.#calm) {
      this.#turn = to;
      return true;
    }
    const [stiff, damp] = this.#hold ? [420, 34] : [62, 9.5];
    for (let left = dt; left > 1e-6; left -= 0.006) {
      const h = Math.min(left, 0.006);
      this.#speed += ((to - this.#turn) * stiff - this.#speed * damp) * h;
      this.#turn += this.#speed * h;
      if (this.#turn < OPEN * 0.6 || this.#turn > 1.48) {
        this.#turn = clamp(this.#turn, OPEN * 0.6, 1.48);
        this.#speed *= -0.2;
      }
    }
    return true;
  }

  pass(aim: Aim | null): void {
    this.#ease = aim && !this.#hold ? 0.05 : 0;
  }

  press(aim: Aim): void {
    const [x] = aim.at(0.5);
    this.#ease = 0;
    this.#hold = { x, w: width(this.#turn) * this.#scale, side: x < 0 ? -1 : 1 };
  }

  drag(aim: Aim): void {
    if (!this.#hold) return;
    const { x, w, side } = this.#hold;
    this.#to = clamp(turnFor((w + (aim.at(0.5)[0] - x) * side * 2) / this.#scale), OPEN, SHUT);
  }

  release(tapped: boolean): void {
    this.#hold = null;
    // Paper remembers its folds: let go, it closes a little.
    if (tapped) this.act();
    else this.#to = clamp(this.#to + (this.#to < REST ? 0.05 : -0.05), OPEN, SHUT);
  }

  greet(here: boolean): void {
    this.#to = here ? 0.26 : REST;
  }

  act(): void {
    this.#to = this.#to > 0.5 ? OPEN : this.#to < 0.3 ? 1.12 : REST;
  }

  nudge(x: number): void {
    this.#to = clamp(this.#to - x * 0.16, OPEN, SHUT);
  }

  draw(pass: Pass): void {
    const { gl } = pass, at = pass.use(this.#kit);
    gl.uniform4f(at.uFold, this.#turn, 0, 0.36, this.#scale);
    if (!pass.dark) {
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.#chart);
      gl.uniform1i(at.uChart, 4);
    }
    pass.draw(this.#mesh);
  }
}

export const map: Spec = {
  slug: "map",
  name: "Map",
  verb: "Pull it open",
  says: "A folded map of an island standing on its creases like a screen. Pulled from either side, the whole sheet opens at once.",
  room: [4.4, 3.45, 1.35],
  lining: { paper: "#CF4B2C", ink: "#DD6A48", print: "comb", across: 0.5 },
  needs: ["chart"],
  matters: [MATTER],
  make: (studio, [kit], prints, calm) => new Folded(studio.gl, kit, prints, calm),
};
