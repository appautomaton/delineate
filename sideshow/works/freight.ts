// Slow Freight: sand from straight above, with the company's name heaped in it. The hand is the sun: morning at the left
// of the page and evening at the right, and every shadow turns with it. It is never overhead, where the name would go out.

import { LIGHT, NOISE, PAGE_VERTEX, bind, link, page, rgb, texture } from "../gl.ts";
import { mask } from "../letters.ts";
import { Spring, clamp, type Act, type Making } from "../work.ts";
import { LOADS } from "./freight.make.ts";

const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour;
uniform sampler2D uHeight, uLean; uniform vec3 uSun; uniform float uUnit, uAt[${LOADS.length}];
${NOISE}${LIGHT}
const vec2 SHEET = vec2(800., 1000.);
struct Load { vec2 at, size, turn; float tall; };
const Load LOADS[${LOADS.length}] = Load[](${LOADS.map((l) => `Load(vec2(${l.x.toFixed(1)}, ${l.y.toFixed(1)}), vec2(${l.w.toFixed(1)}, ${l.h.toFixed(1)}), vec2(${Math.cos(l.turn).toFixed(4)}, ${Math.sin(l.turn).toFixed(4)}), ${l.tall.toFixed(1)})`).join(", ")});
float high(vec2 q) { return textureLod(uHeight, q / SHEET, 0.).r; }
vec2 lean(vec2 q) { return textureLod(uLean, q / SHEET, 0.).rg; }
vec3 ramp(float l) {                                   // six inks, from the shade to the full sun
  vec3 c = mix(${rgb("#1f1640")}, ${rgb("#54264f")}, smoothstep(.02, .10, l));
  c = mix(c, ${rgb("#b4443a")}, smoothstep(.11, .20, l)); c = mix(c, ${rgb("#e8834a")}, smoothstep(.21, .33, l));
  c = mix(c, ${rgb("#f8b66f")}, smoothstep(.37, .52, l)); return mix(c, ${rgb("#ffe6bd")}, smoothstep(.70, .84, l));
}
void main() {
  float pixel = 1. / uUnit, h = high(p); vec2 g = lean(p); float steep = length(g);
  // Ripples stand across the wind. There are none where the sand is sliding, nor along a crest.
  const vec2 W = vec2(.8776, -.4794);
  float s = (dot(p, W) + 15. * noise(p / 74.) + 7. * noise(p / 31. + 5.)) / 5.6, flat_ = smoothstep(.40, .14, steep) * smoothstep(.40, .10, length(lean(p + W * 5.) - lean(p - W * 5.)));
  float some = flat_ * smoothstep(-.02, .32, noise(p / 95. + 20.)) * smoothstep(3.4, 1.6, pixel);
  g += W * (cos(s * 6.2832) + .3 * cos(s * 12.566 + .8)) * .23 * some;
  vec3 n = normalize(vec3(-g, 1.));
  float lit = max(dot(n, uSun), 0.);
  // Whatever stands between here and the sun.
  float rise = uSun.z / max(length(uSun.xy), 1e-3), open = 1., t = 1.; vec2 to = normalize(uSun.xy + 1e-5);
  for (int k = 0; k < 60 && open > .01; k++) {
    float over = h + .30 + t * rise - high(p + to * t);
    open = min(open, .5 + over / (t * .034 + .10)); if (h + t * rise > 74.) break;
    t += .8 + t * .036;
  }
  open = smoothstep(0., 1., clamp(open, 0., 1.));
  // The loads throw theirs as straight as they are square, and their tops are always in the sun.
  float crate = 0., tie = 0.; vec3 wrap = vec3(0.);
  for (int k = 0; k < ${LOADS.length}; k++) {
    Load load = LOADS[k]; mat2 turn = mat2(load.turn.x, -load.turn.y, load.turn.y, load.turn.x); vec2 q = turn * (p - load.at), d = turn * to;
    float in_ = smoothstep(pixel * .6, -pixel * .6, max(abs(q.x) - load.size.x, abs(q.y) - load.size.y));
    if (in_ > 0.) { crate = in_; tie = smoothstep(.5 + pixel * .5, .5 - pixel * .5, min(abs(q.x + load.size.x * .2), load.size.x > load.size.y * 1.3 ? min(abs(q.y), abs(q.x - load.size.x * .5)) : abs(q.y)));
      wrap = k % 4 == 1 ? ${rgb("#f3c9a0")} : k % 4 == 2 ? ${rgb("#ffffff")} : ${rgb("#fff1d6")}; }
    float ahead = dot(-q, d), aside = abs(dot(-q, vec2(-d.y, d.x))), broad = dot(load.size, abs(vec2(d.y, d.x))), deep = dot(load.size, abs(d));
    float far = (uAt[k] + load.tall - h) / rise + deep; open *= 1. - (1. - in_) * smoothstep(broad + .6, broad - .6, aside) * step(0., ahead) * smoothstep(far + 1.4, far - 1.4, ahead);
  }
  float l = lit * open / mix(uSun.z, 1., .55) * .70 + .07 * clamp(.5 + h / 90., 0., 1.) * n.z + .05 * max(dot(n, vec3(-uSun.xy, .4)), 0.);
  vec3 c = ramp(l);
  c *= mix(vec3(1.), vec3(.86, .62, .52), some * open * smoothstep(.1, .8, sin(s * 6.2832))); // coarse dark grain gathers along the ripples, so they show at any hour
  c = mix(c, mix(wrap, ${rgb("#c23b28")}, tie), crate);
  // The last dune turns its back to the light, whatever the hour, and the line is set on its dark side.
  float brow = 868. + 17. * sin(p.x / 176. + 3.9) + 5. * sin(p.x / 61. + 1.), past = p.y - brow;
  c = mix(c, ${rgb("#ffe6bd")}, smoothstep(-3.4 - pixel, -3.4 + pixel, past)); c = mix(c, ${rgb("#1f1640")}, smoothstep(-pixel * .6, pixel * .6, past));
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;

const NAME = { top: 384, tall: 448 };
const REST = { hour: -0.72, high: 0.05 };

export const freight: Making = async ({ gl, make }) => {
  const font = '400 200px "Freight"';
  const cover = await mask([
    { text: "SLOW", font, x: 44, y: 606, width: 712, stretch: 1.36 },
    { text: "FREIGHT", font, x: 44, y: 806, width: 712, stretch: 1.62 },
  ], 2.5, undefined, NAME);
  const { w, h, height, lean, at } = await make("sand", cover, NAME.top);
  const program = await link(gl, PAGE_VERTEX, FRAGMENT);
  const sheet = texture(gl, "r16f", w, h, height), leans = texture(gl, "rg16f", w, h, lean);
  const hour = new Spring(REST.hour, 0.9), high = new Spring(REST.high, 0.9);
  return {
    step(dt, hand) {
      hour.to = hand.on ? clamp((hand.x - 400) / 400, -1, 1) : REST.hour;
      high.to = hand.on ? clamp(hand.y / 1000, 0, 1) : REST.high;
      hour.step(dt); high.step(dt);
      const a = hour.still(0.0008), b = high.still(0.0008);
      return !(a && b);
    },
    draw({ unit }) {
      gl.disable(gl.BLEND);
      program.use();
      bind(gl, 0, sheet, program.at.uHeight);
      bind(gl, 1, leans, program.at.uLean);
      const turn = hour.x * 1.25, up = 0.2 + 0.16 * high.x + 0.1 * (1 - hour.x ** 2), along = Math.sqrt(1 - up * up);
      gl.uniform3f(program.at.uSun, Math.sin(turn) * along, -Math.cos(turn) * along, up);
      gl.uniform1f(program.at.uUnit, unit);
      gl.uniform1fv(program.at.uAt, at);
      page(gl);
    },
  };
};

// Morning to evening: the sun goes over, and comes back to where the page keeps it.
export const freightAct: Act = {
  seconds: 3.4,
  hand: (t) => { const over = Math.sin(Math.PI * t) ** 2; return { x: 400 * (1 + REST.hour + 1.54 * over), y: 1000 * REST.high + 260 * over }; },
};
