// Frames 160 to 179: BUT. After all that depth, none: two flat colours and one word, cut as large as the frame, so large
// that what is seen is not the letters but the five slits between them. On the first kick it is shut in one's face. On
// the second it does its one thing: the slits open, all at once. An eye is behind it.

import { type Ask, HEAD, program, type Scene, WHOLE } from "./stage.ts";

const PRINT = `${HEAD}in vec2 vUv; uniform vec2 uSize, uShift; uniform float uOpen; out vec4 c;
const vec3 GROUND = vec3(1.4, .012, .003), INK = vec3(1.9, 1.02, 1.2);
float box(vec2 p, vec2 a, vec2 b) { vec2 q = abs(p - (a + b) * .5) - (b - a) * .5; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
/** A slot from \`left\` to \`right\`, square at the stem and round at the bowl. */
float slot(vec2 p, float left, float right, float y, float r) { return p.x > right - r ? length(p - vec2(right - r, y)) - r : box(p, vec2(left, y - r), vec2(right, y + r)); }
void main() {
  // The frame is 16 wide and 9 high, and the three letters share it from edge to edge. What is worked out is the ground:
  // everything that is not letter.
  vec2 p = (vUv + uShift / uSize) * vec2(16., 9.); float o = uOpen, ground = 1e3;
  // B: two bowls, the lower one a little larger, each a half circle; between them a nick.
  if (p.x < 5.49) {
    bool above = p.y > 4.735; float r = above ? 2.1325 : 2.3675; vec2 q = vec2((above ? 5.2 : 5.42) - r, above ? 9. - r : r);
    if (p.x > q.x) ground = r - length(p - q);
    ground = min(ground, slot(p, 2.02 - .26 * o, 3.36 + .42 * o, 6.8675, .07 + .58 * o));
    ground = min(ground, slot(p, 2.02 - .26 * o, 3.46 + .52 * o, 2.3675, .07 + .68 * o));
  // U: its foot is one half circle, and so is the end of its slit.
  } else if (p.x < 10.79) {
    float x = abs(p.x - 8.14), r = 2.595, w = .08 + .8 * o, foot = 2.595;
    if (p.y < r) ground = r - length(vec2(x, p.y - r));
    ground = min(ground, p.y > foot ? x - w : length(vec2(x, p.y - foot)) - w);
  // T: a slit under each arm.
  } else {
    float x = abs(p.x - 13.42), stem = 2.42 - 1.64 * o, top = 6.62 - .3 * o;
    ground = min(ground, max(p.y - top, stem - x));
  }
  ground = min(ground, min(abs(p.x - 5.49), abs(p.x - 10.79)) - .055);
  c = vec4(mix(INK, GROUND, clamp(.5 - ground / (9. / uSize.y), 0., 1.)), 1.);
}`;

/** Thrown open: quick, a little too far, and still. */
const thrown = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-t * 0.95) * Math.cos(t * 0.95));

export default function (gl: WebGL2RenderingContext): Scene {
  const print = program(gl, WHOLE, PRINT);
  return {
    moments: (frame) => (frame > 168 && frame < 175 ? 16 : 6),
    taken: () => ({ spill: 0 }),
    draw({ t, size, shift }: Ask) {
      print.use();
      gl.uniform2f(print.at("uSize"), ...size);
      gl.uniform2f(print.at("uShift"), ...shift);
      gl.uniform1f(print.at("uOpen"), 0.1 + 0.9 * thrown(t - 169.6));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
