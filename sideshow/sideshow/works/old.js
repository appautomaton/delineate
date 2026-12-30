// The Old Bank: agate, laid down band by band round the bank's own name. Pass a hand over it and time passes: the bands
// move out from the letters and new ones are laid behind them.
import { LIGHT, NOISE, PAGE_VERTEX, bind, link, page, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { mix, smooth } from "../work.js?316b76f7";
import { SPAN } from "./old.make.js?316b76f7";
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour;
uniform sampler2D uField, uColours; uniform float uTime, uUnit;
${NOISE}${LIGHT}
float field(vec2 q) {                                  // read by hand between its points: full floats do not blend everywhere
  vec2 at = q * vec2(textureSize(uField, 0)) / vec2(800., 1000.) - .5; ivec2 i = ivec2(floor(at)), top = textureSize(uField, 0) - 1; vec2 f = at - floor(at);
  #define F(x, y) texelFetch(uField, clamp(i + ivec2(x, y), ivec2(0), top), 0).r
  return mix(mix(F(0, 0), F(1, 0), f.x), mix(F(0, 1), F(1, 1), f.x), f.y);
}
// Within the letters the stone is pale, laid inward in fine bands, and hollow at the heart, where it grew into crystals.
vec3 crystal(vec2 q) {
  vec2 g = q / 10.5, c = floor(g), who = vec2(0.), by = vec2(0.); float near = 9., next = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), v = o + .12 + .76 * hash2(c + o) - fract(g); float l = dot(v, v) * (.7 + .6 * hash(c + o + 60.));
    if (l < near) { next = near; near = l; who = c + o; by = v; } else next = min(next, l);
  }
  float a = hash(who + 4.) * 6.283, side = floor((atan(by.y, by.x) + a) / 1.0472) + .5, turn = side * 1.0472 - a;
  vec2 lean = (hash2(who + 9.) - .5) * 1.1; vec3 n = normalize(vec3(-vec2(cos(turn), sin(turn)) * .95 + lean, .8));
  float lit = dot(n, normalize(vec3(-.5, -.62, .6))), tall = sqrt(near);
  vec3 s = mix(${rgb("#4a3f68")}, ${rgb("#d9d2e6")}, smoothstep(-.35, .8, lit)); s = mix(s, s * ${rgb("#f0b8d2")} * 1.5, .55 * hash(who + 21.));
  s += 1.1 * pow(max(lit, 0.), 9.) * smoothstep(.55, .1, tall); s *= mix(.35, 1.05, smoothstep(.02, .30, sqrt(next) - tall));
  return s;
}
vec3 within(vec2 q, float deep, float pixel) {
  bool plain = q.y > 740.;                             // the pebble is left smooth, to be read
  float w = deep / 5.6, k = floor(w), f = fract(w), fw = max(fwidth(w), pixel / 5.6), n = hash(vec2(k, 8.));
  vec3 a = mix(${rgb("#fff7e8")}, ${rgb("#e6e4dc")}, n), b = mix(${rgb("#fff7e8")}, ${rgb("#e6e4dc")}, hash(vec2(k + 1., 8.)));
  vec3 c = mix(a, b, smoothstep(1. - fw, 1., f)); float hair = smoothstep(fw * .9 + .10, .0, abs(f - .5 * n - .2)); c = mix(c, ${rgb("#b99c86")}, .42 * hair * step(.35, n) * (plain ? smoothstep(16., 8., deep) : 1.));
  c *= 1. + .10 * (fbm(q / 14.) - .5);
  if (plain) return mix(c, ${rgb("#fbf3e3")}, smoothstep(6., 14., deep));
  float heart = smoothstep(27., 28.4, deep); c = mix(c, ${rgb("#b9a9c6")}, smoothstep(22., 27., deep) * .7);
  if (heart > 0.) {                                    // four looks to a pixel, for the sake of the crystals' edges
    vec2 e = vec2(.125, .375) * pixel; vec3 k = .25 * (crystal(q + e) + crystal(q - e) + crystal(q + vec2(e.y, -e.x)) + crystal(q - vec2(e.y, -e.x)));
    c = mix(c, k * mix(.30, 1., smoothstep(27., 37., deep)), heart);
  }
  return c;
}
void main() {
  float d = field(p), pixel = 1. / uUnit;
  vec3 c;
  float at = d - uTime, grade = max(length(vec2(dFdx(d), dFdy(d))), pixel * .6);
  vec4 band = vec4(0.);
  for (int k = -3; k <= 3; k++) { vec4 s = textureLod(uColours, vec2((at + float(k) * grade * .2) / ${SPAN}., .5), 0.); band += vec4(lin(s.rgb), s.a); }
  band /= 7.;
  // The stone is a little clear: clouds within it, threads across the bands, and lines finer than a band along them.
  float cloud = fbm(p / 70. + 3.), thread = noise(vec2(atan(p.y - 430., p.x - 400.) * 150., at * .06));
  c = band.rgb * (1. + .34 * band.a * (cloud - .5) * 2. + .10 * band.a * (thread - .5) + .10 * (noise(vec2(at * 2.3, 3.)) - .5));
  c = mix(c, c * 1.18 + .012, smoothstep(520., 0., length(p - vec2(250., 260.))));
  float edge = smoothstep(pixel * .6, -pixel * .6, d);
  c *= 1. - .5 * smoothstep(5., 0., d);
  if (edge > 0.) c = mix(c, within(p, -d, pixel), edge);
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;
export const old = async ({ gl, make }) => {
    // The line at the foot is set on a pebble of the same pale stone, and the bands go round that as well.
    const cover = await mask([{ text: "OLD", font: '400 300px "Old"', x: 84, y: 548, width: 632, stretch: 1.3 }], 1.25, (c) => { c.beginPath(); c.roundRect(214, 798, 372, 118, 59); c.fill(); });
    const { w, h, field, colours, size } = await make("rings", cover);
    const program = await link(gl, PAGE_VERTEX, FRAGMENT);
    const stone = texture(gl, "r32f", w, h, field, { nearest: true });
    const tones = texture(gl, "rgba8", size, 1, colours, { repeat: true });
    let time = 0, owed = 0, from = null;
    return {
        step(dt, hand) {
            if (hand.on) {
                if (from)
                    owed += Math.min(60, Math.hypot(hand.x - from.x, hand.y - from.y)) * 0.12;
                from = { x: hand.x, y: hand.y };
            }
            else
                from = null;
            const paid = owed * (1 - Math.exp(-dt * 2.6));
            owed -= paid;
            time += paid;
            if (owed < 0.05)
                owed = 0;
            return owed > 0;
        },
        draw({ unit }) {
            gl.disable(gl.BLEND);
            program.use();
            bind(gl, 0, stone, program.at.uField);
            bind(gl, 1, tones, program.at.uColours);
            gl.uniform1f(program.at.uTime, time % SPAN);
            gl.uniform1f(program.at.uUnit, unit);
            page(gl);
        },
    };
};
export const oldAct = { seconds: 2.2, hand: (t) => ({ x: mix(180, 620, smooth(0, 1, t)), y: 300 + 200 * Math.sin(t * 3) }) };
