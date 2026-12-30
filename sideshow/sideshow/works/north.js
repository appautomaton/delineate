// The Office of North: iron filings on paper over a magnet cut as an N, and north itself, a red disc that will not
// stay put. The hand moves it; the filings turn to it in a wave that leaves the disc and crosses the page.
import { LIGHT, NOISE, PAGE_VERTEX, PLACE, bind, link, page, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { Spring, clamp } from "../work.js?316b76f7";
import { FILINGS } from "./north.make.js?316b76f7";
const PAST = 48; // how many sixtieths of a second the page remembers of where north has been
const SPEED = 1500; // units a second, as the turning spreads
const SIZE = 40;
const GROUND = `#version 300 es
precision highp float;
in vec2 p; out vec4 colour; uniform vec2 uNorth; uniform float uUnit;
${NOISE}${LIGHT}
void main() {
  vec3 c = ${rgb("#f3b7bd")};
  c *= 1. + .035 * (fbm(p / 2.2) - .5) + .05 * (noise(p / 260.) - .5);
  vec2 q = p - uNorth - vec2(7., 11.); c *= 1. - .42 * smoothstep(20., -16., length(q) - ${SIZE}.);
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;
const VERTEX = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 aFiling; layout(location=1) in float aChance;
uniform sampler2D uPull; uniform vec2 uPast[${PAST}]; uniform float uShade, uUnit;
out vec2 vAt; flat out vec4 vLook;
${PLACE}
void main() {
  vec2 at = aFiling.xy;
  float late = clamp((distance(at, uPast[0]) - ${SIZE}.) / ${SPEED}. * 60., 0., float(${PAST - 1})); int k = int(late);
  vec2 north = mix(uPast[k], uPast[min(k + 1, ${PAST - 1})], fract(late));
  vec2 off = at - north; float far = length(off);
  vec2 pull = textureLod(uPull, at / vec2(800., 1000.), 0.).rg - 1.9 * off / (far * far + 500.);
  float hard = length(pull); vec2 dir = pull / max(hard, 1e-6);
  float turn = (aChance - .5) * .42 * (1. - smoothstep(.01, .06, hard)), c = cos(turn), s = sin(turn); dir = mat2(c, s, -s, c) * dir;
  // Close to north they stand up on end, and nearer still there is only the disc.
  float stand = smoothstep(120., 40., far) * .55, reach = aFiling.z * mix(1., .55, stand) * (.72 + .5 * smoothstep(0., .05, hard)), wide = aFiling.w * mix(1., 1.4, stand);
  if (far < ${SIZE}. - 6.) reach = 0.;
  at += dir * (stand * 5. * (aChance - .5));
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float pad = uShade > .5 ? 1.6 : .7 / uUnit, half_ = reach * .5;
  vAt = vec2(q.x * (half_ + pad), q.y * (wide * .5 + pad));
  vec2 to = at + dir * vAt.x + vec2(-dir.y, dir.x) * vAt.y + uShade * vec2(1.1, 1.7) * (1. + 1.6 * stand);
  vLook = vec4(half_, wide * .5, dot(vec2(-dir.y, dir.x), vec2(-.5, -.8)), aChance);
  gl_Position = reach > 0. ? place(to) : vec4(2.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt; flat in vec4 vLook; out vec4 colour; uniform float uShade, uUnit;
${LIGHT}
void main() {
  float r = vLook.y * sqrt(max(.12, 1. - pow(abs(vAt.x) / vLook.x, 2.6)));       // thinner to the ends
  float d = max(abs(vAt.y) - r, abs(vAt.x) - vLook.x);
  if (uShade > .5) { colour = vec4(${rgb("#6e2230")} * .0, .30 * smoothstep(1.5, -.8, d)); return; }
  float a = smoothstep(.6 / uUnit, -.6 / uUnit, d), side = clamp(vAt.y / max(r, .1), -1., 1.) * sign(vLook.z + 1e-4);
  vec3 c = mix(${rgb("#17141c")}, ${rgb("#3b3643")}, vLook.w * .6);
  c += ${rgb("#cfd3e6")} * pow(max(0., side * .75 + .2), 5.) * (.15 + .6 * abs(vLook.z));
  colour = vec4(gam(c) * a, a);
}`;
const DISC = `#version 300 es
precision highp float;
in vec2 p; out vec4 colour; uniform vec2 uNorth; uniform float uUnit;
${LIGHT}
void main() {
  vec2 q = p - uNorth; float d = length(q) - ${SIZE}.; if (d > 2.) discard;
  float lip = smoothstep(-6., -1., d), l = dot(normalize(q + 1e-4), normalize(vec2(-.5, -.8)));
  vec3 c = ${rgb("#e0301e")} * (1. + .10 * dot(q, vec2(-.5, -.8)) / ${SIZE}.); c *= 1. + lip * l * .42;
  c += .30 * lip * pow(max(l, 0.), 6.);
  float a = smoothstep(.6 / uUnit, -.6 / uUnit, d); colour = vec4(gam(c) * a, a);
}`;
const REST = [708, 212];
export const north = async ({ gl, make }) => {
    const cover = await mask([], 0.5, (c) => {
        c.beginPath();
        for (const [px, py] of [[140, 74], [300, 74], [522, 480], [522, 74], [660, 74], [660, 744], [500, 744], [278, 338], [278, 744], [140, 744]])
            c.lineTo(px, py);
        c.closePath();
        c.rect(140, 806, 520, 128); // and a bar beneath it, for the name
        c.fill();
    });
    const { w, h, pull, filings } = await make("filings", cover);
    const [ground, needles, disc] = await Promise.all([link(gl, PAGE_VERTEX, GROUND), link(gl, VERTEX, FRAGMENT), link(gl, PAGE_VERTEX, DISC)]);
    const field = texture(gl, "rg16f", w, h, pull), count = filings.length / FILINGS;
    const all = gl.createVertexArray();
    gl.bindVertexArray(all);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, filings, gl.STATIC_DRAW);
    for (const [at, size, from] of [[0, 4, 0], [1, 1, 16]]) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, FILINGS * 4, from);
        gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
    const x = new Spring(REST[0], 1.5, 0.82), y = new Spring(REST[1], 1.5, 0.82), past = new Float32Array(PAST * 2);
    for (let k = 0; k < PAST; k++)
        past.set(REST, k * 2);
    let owed = 0;
    return {
        step(dt, hand) {
            [x.to, y.to] = hand.on ? [clamp(hand.x, 30, 770), clamp(hand.y, 30, 970)] : REST;
            for (owed += dt * 60; owed >= 1; owed--) {
                x.step(1 / 60);
                y.step(1 / 60);
                past.copyWithin(2, 0, PAST * 2 - 2);
                past[0] = x.x;
                past[1] = y.x;
            }
            const a = x.still(0.02), b = y.still(0.02);
            let moved = 0;
            for (let k = 0; k < PAST; k++)
                moved = Math.max(moved, Math.abs(past[k * 2] - x.x) + Math.abs(past[k * 2 + 1] - y.x));
            return !(a && b && moved < 0.05);
        },
        draw({ unit }) {
            gl.disable(gl.BLEND);
            ground.use();
            gl.uniform2f(ground.at.uNorth, past[0], past[1]);
            page(gl);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            needles.use();
            bind(gl, 0, field, needles.at.uPull);
            gl.uniform2fv(needles.at.uPast, past);
            gl.uniform1f(needles.at.uUnit, unit);
            gl.bindVertexArray(all);
            for (const shade of [1, 0]) {
                gl.uniform1f(needles.at.uShade, shade);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
            }
            gl.bindVertexArray(null);
            disc.use();
            gl.uniform2f(disc.at.uNorth, past[0], past[1]);
            gl.uniform1f(disc.at.uUnit, unit);
            page(gl);
            gl.disable(gl.BLEND);
        },
    };
};
// North wanders off, looks round the letter, and is brought back.
export const northAct = {
    seconds: 3,
    hand: (t) => { const a = Math.sin(Math.PI * t) ** 2; return { x: REST[0] - 470 * a * Math.cos(t * 2), y: REST[1] + 560 * a * Math.sin(t * 2.4) }; },
};
