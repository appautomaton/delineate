// Slow Freight: sand from straight above, with the company's name heaped in it. The hand is the sun: morning at the left
// of the page and evening at the right, and every shadow turns with it. It is never overhead, where the name would go out.
import { LIGHT, NOISE, PAGE_VERTEX, bind, link, page, picture, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { Spring, clamp } from "../work.js?316b76f7";
import { ACROSS, CELL, DOWN, FINE, PARCELS, parcels } from "./parcels.js?316b76f7";
const NAME = { top: 384, tall: 448 };
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour;
uniform sampler2D uHeight, uLean, uRipples, uPaint, uRelief; uniform vec3 uSun; uniform float uUnit, uAt[${PARCELS.length}];
${NOISE}${LIGHT}
const vec2 SHEET = vec2(800., 1000.);
struct Load { vec2 at, size, turn; float tall, round_; };
const Load LOADS[${PARCELS.length}] = Load[](${PARCELS.map((l) => `Load(vec2(${l.x.toFixed(1)}, ${l.y.toFixed(1)}), vec2(${l.w.toFixed(1)}, ${l.h.toFixed(1)}), vec2(${Math.cos(l.turn).toFixed(4)}, ${Math.sin(l.turn).toFixed(4)}), ${l.tall.toFixed(1)}, ${l.round ? "1." : "0."})`).join(", ")});
float high(vec2 q) { return textureLod(uHeight, q / SHEET, 0.).r; }
vec2 lean(vec2 q) { return textureLod(uLean, q / SHEET, 0.).rg; }
vec3 ramp(float l, float heaped) {                     // six inks, from the shade to the full sun, each with an edge; heaped sand is dry, and pales sooner
  float w = clamp(fwidth(l), .012, .05); vec3 c = ${rgb("#1f1640")};
  #define INK(at, ink) c = mix(c, ink, smoothstep(at - w, at + w, l))
  INK(.055, ${rgb("#54264f")}); INK(.150, ${rgb("#b4443a")}); INK(.265, ${rgb("#e8834a")}); INK(mix(.440, .315, heaped), ${rgb("#f8b66f")}); INK(.770, ${rgb("#ffe6bd")});
  return c;
}
float box(vec2 q, vec2 size, float r) { vec2 d = abs(q) - size + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
void main() {
  float pixel = 1. / uUnit, h = high(p); vec2 g = lean(p), to = normalize(uSun.xy);
  float rise = uSun.z / length(uSun.xy);
  // The loads: which one lies here, how far the nearest is, and what they throw. A box throws its own outline drawn out
  // along the light, a round one a round; over rising ground they reach less far.
  float near = 1e3, open = 1.; int which = -1; vec2 on = vec2(0.), parted = vec2(0.);
  for (int k = 0; k < ${PARCELS.length}; k++) {
    Load load = LOADS[k]; mat2 turn = mat2(load.turn.x, -load.turn.y, load.turn.y, load.turn.x); vec2 q = turn * (p - load.at), d = turn * to;
    float far = load.round_ > .5 ? length(q) - load.size.x : box(q, load.size, 1.6);
    if (far < near) { near = far; which = far < pixel ? k : -1; on = q; }
    parted += normalize(p - load.at + 1e-4) * exp(-max(far, 0.) / 13.);
    float reach = max(0., uAt[k] + load.tall - h) / rise, over; vec2 m = q + d * reach * .5;
    if (load.round_ > .5) over = length(q + d * clamp(-dot(q, d), 0., reach)) - load.size.x;
    else over = max(max(abs(m.x) - load.size.x - abs(d.x) * reach * .5, abs(m.y) - load.size.y - abs(d.y) * reach * .5), abs(dot(q, vec2(-d.y, d.x))) - dot(load.size, abs(vec2(d.y, d.x))));
    open *= smoothstep(-pixel * .7, pixel * .7, over);
  }
  // Ripples stand across the wind, and part round whatever lies in it.
  const vec2 W = vec2(.8776, -.4794);
  vec2 r = p - 9. * parted;
  float s = (dot(r, W) + 15. * noise(r / 74.) + 7. * noise(r / 31. + 5.)) / 5.6, loose = textureLod(uRipples, p / SHEET, 0.).r, some = loose * smoothstep(3.4, 1.6, pixel);
  g *= 1. - .5 * loose; // the slope is told by its ripples, not by a tone laid over them
  g += W * (cos(s * 6.2832) + .3 * cos(s * 12.566 + .8)) * .23 * some;
  float lit = max(dot(normalize(vec3(-g, 1.)), uSun), 0.);
  // Whatever sand stands between here and the sun.
  float t = 1., clear = 1.;
  for (int k = 0; k < 60 && clear > .01; k++) {
    float over = h + .30 + t * rise - high(p + to * t);
    clear = min(clear, .5 + over / (t * .012 + .10)); if (h + t * rise > 74.) break;
    t += .8 + t * .036;
  }
  open *= smoothstep(0., 1., clamp(clear, 0., 1.));
  float l = lit * open / mix(uSun.z, 1., .55) * .70 + .07 * clamp(.5 + h / 90., 0., 1.) + .05 * max(dot(normalize(vec3(-g, 1.)), vec3(-uSun.xy, .4)), 0.);
  l -= .075 * some * open * sin(s * 6.2832); // so that one tone gives way to the next line by line, and never as a cloud
  vec3 c = ramp(l, (1. - loose) * step(${NAME.top - 8}., p.y));
  c *= mix(vec3(1.), vec3(.86, .62, .52), some * open * smoothstep(.1, .8, sin(s * 6.2832))); // coarse dark grain gathers along the ripples, so they show at any hour
  if (which >= 0) {
    Load load = LOADS[which]; vec2 cell = (vec2(which % ${ACROSS}, which / ${ACROSS}) + .5 + on / ${CELL}.) / vec2(${ACROSS}., ${DOWN}.), e = vec2(.5 / ${CELL * ACROSS}., .5 / ${CELL * DOWN}.);
    float lod = log2(max(pixel * ${FINE}., 1.)); vec3 paint = lin(textureLod(uPaint, cell, lod).rgb); vec2 d = mat2(load.turn.x, -load.turn.y, load.turn.y, load.turn.x) * to;
    #define UP(o) textureLod(uRelief, cell + (o), lod).r
    float slope = (UP(d * e) - UP(-d * e)), shade = UP(d * e * 5.) - UP(vec2(0.)); // lit on the side towards the sun, and a little shade thrown behind
    paint *= 1. - .42 * smoothstep(.08, .5, shade); paint *= 1. - .55 * clamp(slope, -.5, .5);
    vec2 out_ = load.round_ > .5 ? normalize(on) : abs(on.x) - load.size.x > abs(on.y) - load.size.y ? vec2(sign(on.x), 0.) : vec2(0., sign(on.y));
    float lip = smoothstep(-2.6, -1.8, near); paint *= 1. + lip * dot(out_, d) * .34;
    c = mix(c, paint, smoothstep(pixel * .6, -pixel * .6, near));
  }
  // The last dune turns its back to the light, whatever the hour, and the line is set on its dark side.
  float brow = 868. + 17. * sin(p.x / 176. + 3.9) + 5. * sin(p.x / 61. + 1.), past = p.y - brow;
  c = mix(c, ${rgb("#ffe6bd")}, smoothstep(-3.4 - pixel, -3.4 + pixel, past)); c = mix(c, ${rgb("#1f1640")}, smoothstep(-pixel * .6, pixel * .6, past));
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;
const REST = { hour: -1, high: 0.05 };
export const freight = async ({ gl, make }) => {
    const font = '400 200px "Freight"';
    const cover = await mask([
        { text: "SLOW", font, x: 44, y: 606, width: 712, stretch: 1.36 },
        { text: "FREIGHT", font, x: 44, y: 806, width: 712, stretch: 1.62 },
    ], 2.5, undefined, NAME);
    const { w, h, height, lean, ripples, at } = await make("sand", cover, NAME.top);
    const program = await link(gl, PAGE_VERTEX, FRAGMENT);
    const sheet = texture(gl, "r16f", w, h, height), leans = texture(gl, "rg16f", w, h, lean), rippled = texture(gl, "r8", w, h, ripples);
    const [painted, raised] = Object.values(parcels()).map((canvas) => picture(gl, canvas));
    const hour = new Spring(REST.hour, 0.9), high = new Spring(REST.high, 0.9);
    return {
        step(dt, hand) {
            hour.to = hand.on ? clamp((hand.x - 400) / 400, -1, 1) : REST.hour;
            high.to = hand.on ? clamp(hand.y / 1000, 0, 1) : REST.high;
            hour.step(dt);
            high.step(dt);
            const a = hour.still(0.0008), b = high.still(0.0008);
            return !(a && b);
        },
        draw({ unit }) {
            gl.disable(gl.BLEND);
            program.use();
            bind(gl, 0, sheet, program.at.uHeight);
            bind(gl, 1, leans, program.at.uLean);
            bind(gl, 2, rippled, program.at.uRipples);
            bind(gl, 3, painted, program.at.uPaint);
            bind(gl, 4, raised, program.at.uRelief);
            const turn = hour.x * 0.85, up = 0.2 + 0.07 * high.x + 0.1 * (1 - hour.x ** 2), along = Math.sqrt(1 - up * up);
            gl.uniform3f(program.at.uSun, Math.sin(turn) * along, -Math.cos(turn) * along, up);
            gl.uniform1f(program.at.uUnit, unit);
            gl.uniform1fv(program.at.uAt, at);
            page(gl);
        },
    };
};
// Morning to evening: the sun goes over, and comes back to where the page keeps it.
export const freightAct = {
    seconds: 3.4,
    hand: (t) => { const over = Math.sin(Math.PI * t) ** 2; return { x: 400 * (1 + REST.hour + 1.9 * over), y: 1000 * REST.high + 260 * over }; },
};
