// The Moth Post: a moth on the back of an envelope, some hundred thousand scales, and a lit window. The hand carries the light.
// The moth is lit from there, turns to it, and beats its wings after it until it has settled again.
import { LIGHT, NOISE, PAGE_VERTEX, PLACE, bind, link, page, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { Spring, clamp } from "../work.js?316b76f7";
import { EACH, MARK, SHADE } from "./moth.make.js?316b76f7";
const AT = [398, 338];
const REST = { x: 556, y: 122 };
const NAME = { top: 660, tall: 200 };
const POSE = `
uniform vec4 uPose;                                    // how it has moved, x and y; how it is turned; and time in the beat
uniform vec4 uFlap;                                    // how far each wing is raised: right and left forewing, right and left hindwing
uniform vec3 uLamp;`;
const GROUND = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour; uniform sampler2D uShade, uName; uniform float uUnit;
${POSE}${NOISE}${LIGHT}
float name(vec2 q) { q = vec2(q.x / 800., (q.y - ${NAME.top}.) / ${NAME.tall}.); return q.y < 0. || q.y > 1. ? 0. : textureLod(uName, q, 0.).r; }
float wing(vec2 q, float side, float flap) { q.x *= side; q.x /= max(cos(flap), .08); vec2 a = (q - vec2(0., ${SHADE.top}.)) / vec2(${SHADE.w / 2 * SHADE.unit}., ${SHADE.h * SHADE.unit}.); return a.x < 0. || a.x > 1. || a.y < 0. || a.y > 1. ? 0. : textureLod(uShade, a, 0.).r; }
void main() {
  float laid = fbm(p * vec2(.9, .22)) - .5, grain = noise(p * 1.4) - .5;
  vec3 c = ${rgb("#12343a")} * (1. + .16 * laid + .07 * grain);
  // The edge of an air letter.
  float in_ = min(min(p.x, 800. - p.x), min(p.y, 1000. - p.y)); float s = (p.x + p.y) / 27.; float fy = max(fwidth(s), 1e-4), k = fract(s);
  float a = smoothstep(0., fy, k) * smoothstep(.5 + fy, .5, k), odd = mod(floor(s), 2.);
  c = mix(c, (odd < .5 ? ${rgb("#d8566a")} : ${rgb("#f3e0bd")}) * (1. + .12 * laid), a * smoothstep(20.5, 19.5, in_) * .96);
  vec2 q = p - vec2(${AT.join(", ")}) - uPose.xy; float cs = cos(uPose.z), sn = sin(uPose.z); q = mat2(cs, -sn, sn, cs) * q;
  vec2 away = normalize(p - uLamp.xy + 1e-3) * clamp(length(p - uLamp.xy) / 12., 6., 26.); away = mat2(cs, -sn, sn, cs) * away;
  float high = .5 * (uFlap.x + uFlap.y); q -= away * (1. + 1.2 * high);
  float shade = max(wing(q, 1., uFlap.x), wing(q, -1., uFlap.y));
  shade = max(shade, smoothstep(9., -9., length(vec2(q.x, max(abs(q.y - 60.) - 104., 0.))) - 20.));
  c *= 1. - .74 * shade;
  float d = length(p - uLamp.xy); vec3 warm = vec3(1., .70, .34);
  c *= .50 + 1.7 * warm * exp(-d * d / 60000.) + .5 * exp(-d / 420.);
  c += vec3(1., .43, .11) * (.13 * exp(-d * d / 34000.) + .10 * exp(-d / 54.));
  // The light is somebody's window, a long way down: four panes, a sill, and a curtain not quite drawn.
  vec2 v = p - uLamp.xy; float px = .6 / uUnit, frame = max(abs(v.x) - 15., abs(v.y) - 21.), sill = max(abs(v.x) - 19., abs(v.y - 23.5) - 2.5);
  c = mix(c, ${rgb("#1b0f14")}, smoothstep(px, -px, min(frame - 3., sill)));
  vec2 pane = abs(abs(v) - vec2(7.6, 10.7)) - vec2(6.6, 9.6); float lit = smoothstep(px, -px, max(pane.x, pane.y)), drape = v.x + 11.5 - 2.6 * sin((v.y + 21.) * .11);
  c = mix(c, mix(${rgb("#ffe39a")}, ${rgb("#f0a048")}, smoothstep(px, -px, drape) * .9), lit); c = mix(c, ${rgb("#f3dfbd")}, smoothstep(px, -px, max(abs(v.x) - 19., abs(v.y - 22.2) - .8)));
  // The company's name is pressed into the envelope in gold, and takes the lamp as gold does.
  float n = name(p); if (n > 0. || name(p - 1.5) > 0.) {
    vec2 to = normalize(uLamp.xy - p); float lip = name(p + to * 1.3) - name(p - to * 1.3), grit = noise(p * 2.3) * noise(p * .7 + 9.);
    vec3 gold = mix(${rgb("#e9c27e")}, ${rgb("#fff0cf")}, .5 + .9 * (fbm(p / vec2(120., 70.) + uLamp.xy / 500.) - .5)) * (.92 + .05 * laid) + warm * (.9 * exp(-d / 150.) + .5 * grit * exp(-d / 260.));
    gold *= 1. - .42 * max(lip, 0.); gold += .20 * max(-lip, 0.);
    c = mix(c * (1. - .4 * name(p - 1.5)), gold, n);
  }
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;
const VERTEX = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 aAt; layout(location=1) in vec4 aLie; layout(location=2) in vec4 aTone; layout(location=3) in ivec4 aLean;
${POSE}
uniform float uUnit; out vec2 vAt; out vec3 vTone; flat out vec3 vLook; out vec2 vSheen;
${PLACE}${LIGHT}
void main() {
  int part = aLean.z; vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); bool hair = aLean.w == 1;
  float pad = .5 / uUnit, wide = aLie.z + pad * 2.; vec2 dir = vec2(cos(aLie.x), sin(aLie.x));
  vec2 flat_ = aAt + dir * (q.x * (aLie.y + pad) - aLie.y * .18) + vec2(-dir.y, dir.x) * (q.y - .5) * wide;
  vec3 n = vec3(vec2(aLean.xy) / 127., 0.); n.z = sqrt(max(.05, 1. - dot(n.xy, n.xy))); vec3 at = vec3(flat_, 0.);
  if (part < 4) {                                      // a wing turns about its root, and its edge comes after
    float side = part == 0 || part == 2 ? 1. : -1., flap = uFlap[part] * (.78 + .30 * aLie.w) + uPose.w * aLie.w * aLie.w * .12;
    float c = cos(flap), s = sin(flap), x = (at.x * side); at = vec3(side * x * c, at.y, x * s + 26. * sin(aLie.w * 2.2)); n = vec3(side * (n.x * side * c - n.z * s), n.y, n.x * side * s + n.z * c);
  } else at.z = 34. * n.z;
  float cs = cos(uPose.z), sn = sin(uPose.z); mat2 turn = mat2(cs, sn, -sn, cs); at.xy = turn * at.xy; n.xy = turn * n.xy;
  float near = 1. + at.z / 1500.; vec2 to = vec2(${AT.join(", ")}) + uPose.xy + at.xy * near + vec2(0., -at.z * .10);
  vec3 L = vec3(uLamp.xy - to, uLamp.z - at.z); float far = length(L); L /= far; vec3 H = normalize(L + vec3(0., 0., 1.));
  float l = clamp((dot(n, L) + .30) / 1.30, 0., 1.), reach = 1. / (1. + far * far / 105000.);
  vec3 tone = lin(aTone.rgb);
  vec3 lit = tone * (vec3(.15, .20, .30) * (.6 + .4 * n.z) + 2.35 * vec3(1., .84, .64) * l * reach);
  float glint = pow(max(dot(n, H), 0.), hair ? 14. : 34.) * reach * (.18 + aTone.a);
  vTone = lit; vSheen = vec2(glint * 1.15, 0.); vAt = vec2(q.x * (aLie.y + pad), (q.y - .5) * wide); vLook = vec3(aLie.y, aLie.z, hair ? 1. : 0.);
  gl_Position = place(to);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt; in vec3 vTone; flat in vec3 vLook; in vec2 vSheen; out vec4 colour; uniform float uUnit;
${LIGHT}
void main() {
  float t = vAt.x / vLook.x, half_ = vLook.y * .5, v = vAt.y / half_, d; float px = .55 / uUnit;
  if (vLook.z > .5) d = abs(vAt.y) - half_ * (1. - t * t);
  else { float tip = vLook.x - half_ * .75 + .22 * half_ * cos(v * 7.85); d = max(abs(vAt.y) - half_ * smoothstep(-.12, .30, t), length(vec2(max(vAt.x - tip + half_ * .5, 0.), vAt.y)) - half_); d = max(d, vAt.x - vLook.x + .15 * half_ * (1. + cos(v * 9.4))); }
  float a = smoothstep(px, -px, d); if (a < .01) discard;
  // Darker at its foot, under the row above; fine ridges down its length.
  vec3 c = vTone * (vLook.z > .5 ? .72 + .5 * t : mix(.62, 1.10, smoothstep(.15, .85, t))) * (1. + .10 * cos(v * 12.) * smoothstep(1.4, 2.6, uUnit));
  c += vec3(1., .93, .80) * vSheen.x * (vLook.z > .5 ? .35 : smoothstep(.3, .9, t));
  colour = vec4(gam(c) * a, a);
}`;
/** The two postmarks' lettering, each set round its ring. */
async function postmarks() {
    await document.fonts.load('700 30px "Plain"');
    const canvas = Object.assign(document.createElement("canvas"), { width: MARK * 2, height: MARK }), c = canvas.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '700 40px "Plain"';
    const r = (MARK / 2.2) * 0.81;
    ["NIGHT · MAIL ·", "LAMP · LIT · BY ·"].forEach((text, k) => {
        [...text].forEach((ch, i) => {
            c.save();
            c.translate(MARK * (k + 0.5), MARK / 2);
            c.rotate(((i + 0.5) / text.length) * Math.PI * 2 - Math.PI * 0.78);
            c.fillText(ch, 0, -r);
            c.restore();
        });
    });
    const { data } = c.getImageData(0, 0, MARK * 2, MARK);
    return Uint8Array.from({ length: MARK * MARK * 2 }, (_, i) => data[i * 4 + 3]);
}
export const moth = async ({ gl, make }) => {
    const { scales, count, shade, shadeW, shadeH } = await make("moth", await postmarks());
    const word = await mask([{ text: "Moth Post", font: '400 160px "Moth"', x: 56, y: 806, width: 688 }], 2, undefined, NAME);
    const [ground, body] = await Promise.all([link(gl, PAGE_VERTEX, GROUND), link(gl, VERTEX, FRAGMENT)]);
    const under = texture(gl, "r16f", shadeW, shadeH, shade), named = texture(gl, "r8", word.w, word.h, word.cover), all = gl.createVertexArray();
    gl.bindVertexArray(all);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, scales, gl.STATIC_DRAW);
    for (let k = 0; k < 4; k++) {
        gl.enableVertexAttribArray(k);
        gl.vertexAttribDivisor(k, 1);
    }
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, EACH, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, EACH, 8);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, EACH, 24);
    gl.vertexAttribIPointer(3, 4, gl.BYTE, EACH, 28);
    gl.bindVertexArray(null);
    const lamp = { x: new Spring(REST.x, 2.2), y: new Spring(REST.y, 2.2) }, body_ = { x: new Spring(0, 0.8, 0.7), y: new Spring(0, 0.8, 0.7), turn: new Spring(0.03, 0.9, 0.7) };
    let stir = 0, beat = 0;
    return {
        step(dt, hand) {
            const { x, y } = hand.on ? hand : REST;
            if (!hand.calm)
                stir = Math.min(1, stir + Math.hypot(x - lamp.x.to, y - lamp.y.to) / 420);
            lamp.x.to = x;
            lamp.y.to = y;
            const dx = x - AT[0], dy = y - AT[1];
            body_.x.to = clamp(dx / 400, -1, 1) * 16;
            body_.y.to = clamp(dy / 500, -1, 1) * 14;
            body_.turn.to = clamp(dx / 400, -1, 1) * 0.13;
            stir = Math.max(0, stir * Math.exp(-dt * 1.05) - dt * 0.07);
            beat = stir ? beat + dt * (5 + 17 * Math.min(1, stir * 1.6)) : 0;
            let still = stir === 0;
            for (const [s, near] of [[lamp.x, 0.3], [lamp.y, 0.3], [body_.x, 0.02], [body_.y, 0.02], [body_.turn, 0.0002]]) {
                s.step(dt);
                still = s.still(near) && still;
            }
            return !still;
        },
        draw({ unit }) {
            const lean = (lamp.x.x - AT[0]) / 400, wide = 0.95 * Math.min(1, stir * 1.5), lift = (late) => 0.13 + wide * (0.5 - 0.5 * Math.cos(beat - late)) - 0.05 * wide;
            const flap = [lift(0) - 0.05 * lean, lift(0) + 0.05 * lean, lift(0.5) * 0.86 - 0.05 * lean, lift(0.5) * 0.86 + 0.05 * lean];
            const pose = (at) => {
                gl.uniform4f(at.uPose, body_.x.x, body_.y.x - 5 * wide * Math.sin(beat), body_.turn.x, wide * Math.sin(beat - 0.9));
                gl.uniform4fv(at.uFlap, flap);
                gl.uniform3f(at.uLamp, lamp.x.x, lamp.y.x, 185);
                gl.uniform1f(at.uUnit, unit);
            };
            gl.disable(gl.BLEND);
            ground.use();
            bind(gl, 0, under, ground.at.uShade);
            bind(gl, 1, named, ground.at.uName);
            pose(ground.at);
            page(gl);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            body.use();
            pose(body.at);
            gl.bindVertexArray(all);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
            gl.bindVertexArray(null);
            gl.disable(gl.BLEND);
        },
    };
};
export const mothAct = { seconds: 1.5, hand: (t) => ({ x: 110 + (REST.x - 110) * t, y: 720 + (REST.y - 720) * t - 120 * Math.sin(Math.PI * t) }) };
