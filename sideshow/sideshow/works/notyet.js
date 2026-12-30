// Not Yet Mutual: a tray of eggs, each from a different layer, each stamped with the thing it is insured against
// having to wait for. A hand passing over rolls them in their cups; they rock, show what they are stamped with, and come
// to rest. One has already happened.
import { LIGHT, NOISE, PAGE_VERTEX, PLACE, bind, link, page, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { Spring, clamp } from "../work.js?316b76f7";
import { ACROSS, DOWN, EACH, HATCHED, HIGH, LAID, LEFT, TOP, TRAY, WIDE } from "./notyet.make.js?316b76f7";
const STAMPS = ["rain", "twins", "a reply", "the call", "Tuesday", "snow", "yes", "an encore", "the last bus", "sorry", "spring", "the answer", "a knock", "second wind", "dinner", "goodnight", "luck", "the sequel", "home", "the moon", "applause", "a letter", "thunder", "the kettle", "us"];
const NAME = { top: 712, tall: 190 };
const CELL = [320, 96], COLS = 5;
const GROUND = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour; uniform sampler2D uName; uniform float uUnit;
${NOISE}${LIGHT}
const vec3 PULP = ${rgb("#bcb0c6")};
float rise(vec2 q) {                                   // the mould: a cup under each egg, and a stud between every four
  vec2 g = (q - vec2(${LEFT}., ${TOP}.)) / vec2(${WIDE}., ${HIGH}.), c = (g - round(g)) * vec2(${WIDE}., ${HIGH}.), k = (fract(g) - .5) * vec2(${WIDE}., ${HIGH}.);
  float r = length(c / vec2(1.09, 1.)), s = pow(pow(abs(k.x), 1.5) + pow(abs(k.y), 1.5), .6667);
  float cup = smoothstep(46., 69., r) * 30., stud = 17. * smoothstep(30., 19., s);
  return min(cup + stud, 47.) - 30. * smoothstep(${TRAY}. - 13., ${TRAY}. - 2., q.y);
}
void main() {
  float px = .6 / uUnit; vec3 c;
  if (p.y < ${TRAY}.) {
    float e = .8; vec2 lean = vec2(rise(p + vec2(e, 0.)) - rise(p - vec2(e, 0.)), rise(p + vec2(0., e)) - rise(p - vec2(0., e))) / (2. * e);
    float l = dot(normalize(vec3(-lean * .8, 1.)), normalize(vec3(-.55, -.62, .86))), h = rise(p);
    // Printed in five tones, light to dark, with hard edges between them.
    float w = max(fwidth(l), .012);
    #define TONE(at, k) mix(1., k, smoothstep(at + w, at - w, l))
    c = PULP * 1.10 * TONE(.93, .90) * TONE(.72, .80) * TONE(.50, .70) * TONE(.28, .72); c = mix(c, c * vec3(.86, .82, 1.02), smoothstep(.75, .3, l));
    c = mix(c, c * .80, smoothstep(9. + px * 4., 9. - px * 4., h));
    // It was newspaper once: here and there a fleck of somebody's ink.
    vec2 g = p / 15., k = floor(g); vec2 r = hash2(k + 3.), q = (fract(g) - .2 - .6 * r) * 15.; float a = r.x * 6.28; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
    float pick = hash(k + 40.), fleck = max(abs(q.x) - .5 - 2.6 * r.y, abs(q.y + .12 * q.x * q.x) - .38);
    c = mix(c, pick > .94 ? ${rgb("#a80f3a")} : pick > .88 ? ${rgb("#2c5d8f")} : ${rgb("#4c3f60")}, step(.80, pick) * .5 * smoothstep(px, -px, fleck));
  } else {
    c = ${rgb("#d6ccd9")}; c = mix(c, ${rgb("#8d7f9d")}, smoothstep(px, -px, p.y - ${TRAY}. - 7.)); // plain board, and the tray's shadow on it
    float ink = p.y < ${NAME.top + NAME.tall}. ? textureLod(uName, vec2(p.x / 800., (p.y - ${NAME.top}.) / ${NAME.tall}.), 0.).r : 0.;
    c = mix(c, ${rgb("#7c1138")}, ink);
  }
  colour = vec4(gam(c), 1.);
}`;
const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aEgg; layout(location=1) in vec4 aLook; layout(location=2) in mat3 aTurn;
uniform float uShade; out vec2 vAt; flat out vec4 vEgg, vLook; flat out mat3 vTurn;
${PLACE}
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  vAt = q * (aEgg.z * aEgg.w + (uShade > .5 ? 30. : 2.)); vEgg = aEgg; vLook = aLook; vTurn = aTurn;
  gl_Position = place(aEgg.xy + vAt);
}`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vAt; flat in vec4 vEgg, vLook; flat in mat3 vTurn; out vec4 colour; uniform float uShade, uUnit; uniform sampler2D uStamps;
${LIGHT}
float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1)), f.x), f.y), f.z); }
float f3(vec3 p) { return n3(p) * .56 + n3(p * 2.1 + 5.) * .28 + n3(p * 4.3 + 11.) * .16; }
vec3 bend(vec3 p, float by) { return p + by * (vec3(n3(p * 1.3), n3(p * 1.3 + 9.), n3(p * 1.3 + 17.)) - .5); }
// Blots laid where chance puts them, no two of a size, their edges a little ragged; positive within one.
float blots(vec3 p, float much, float big) {
  vec3 i = floor(p), f = fract(p); float best = -1.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z), c = i + o; float r = h3(c + 7.); if (r > much) continue;
    vec3 at = o + .15 + .7 * vec3(h3(c), h3(c + 19.), h3(c + 43.)) - f; best = max(best, big * sqrt(1. - r / much) - length(at));
  }
  return best + .14 * (n3(p * 3.7) - .5) * step(-.4, best);
}
float ink(float d) { float w = max(fwidth(d), 1e-4); return smoothstep(-.75 * w, .75 * w, d); }       // laid with a hard edge, a pixel wide
float pen(vec3 p, float wide) { return wide - abs(n3(p) - .5); }                                      // a line that wanders and comes back

// Each layer's shell as it is: a ground, and the one or two inks it is marked in.
const vec3 BARE[10] = vec3[](${LAID.map(([, , , ground]) => rgb(ground)).join(", ")});
void shell(int who, vec3 u, float s, out vec3 c, out float gloss) {
  float blunt = smoothstep(.2, -.8, u.y), wreath = exp(-pow((u.y + .42) / .26, 2.)); vec3 q = u + s, round_ = u * vec3(1., 2.6, 1.) + s; gloss = .25; c = BARE[who];
  if (who == 0) { c = mix(c, ${rgb("#1d1a24")}, ink(blots(q * 4.4, .07 + .20 * blunt, .34))); }
  else if (who == 1) { c = mix(c, ${rgb("#4f8a86")}, ink(pen(bend(round_ * 1.5 + 8., .8), .030))); c = mix(c, ${rgb("#17131a")}, ink(pen(bend(round_ * 1.15, 1.1), .012 + .050 * n3(q * 3.)))); c = mix(c, ${rgb("#17131a")}, ink(blots(q * 3.6 + 4., .12, .36))); }
  else if (who == 2) { c = mix(c, ${rgb("#a59a97")}, ink(blots(bend(q * 3.4 + 9., .5), .22 + .2 * blunt, .46))); c = mix(c, ${rgb("#2a1f1c")}, ink(blots(bend(q * 3.7, .6), .20 + .42 * blunt, .46))); }
  else if (who == 3) { c = mix(c, ${rgb("#c9532f")}, ink(f3(bend(q * 2.7, .7)) - .42)); c = mix(c, ${rgb("#8a2a1b")}, ink(f3(bend(q * 3.9 + 6., .9)) - .56)); }
  else if (who == 4) { c = mix(c, ${rgb("#c3a3b4")}, ink(pen(bend(q * 2.3 + 5., 1.2), .012))); c = mix(c, ${rgb("#3b1f33")}, ink(pen(bend(q * 2.0, 1.5), .009 + .012 * n3(q * 4.)) * step(.36, n3(q * 1.7 + 30.)) - .001)); c = mix(c, ${rgb("#3b1f33")}, ink(blots(q * 4.6, .05, .26))); }
  else if (who == 5) { c = mix(c, ${rgb("#2f8474")}, ink(f3(q * 13.) - .50)); c = mix(c, ${rgb("#7cc0a4")}, ink(f3(q * 15. + 7.) - .69)); gloss = .5; }
  else if (who == 6) { c = mix(c, ${rgb("#d98d72")}, ink(blots(q * 7.4 + 5., .10 + .5 * wreath, .36))); c = mix(c, ${rgb("#a8371f")}, ink(blots(q * 8.6, .10 + .74 * wreath, .40))); }
  else if (who == 7) { c = mix(c, ${rgb("#a9562f")}, ink(blots(q * 8.5, .22, .28))); gloss = .3; }
  else if (who == 8) { vec3 k = bend(u * vec3(2.3, 5.6, 2.3) + s, .8); c = mix(c, ${rgb("#b3a48d")}, ink(blots(k + 6., .30, .48))); c = mix(c, ${rgb("#3d2a22")}, ink(blots(k, .34 + .2 * blunt, .46))); }
  else gloss = 1.;
}
void main() {
  float B = vEgg.w, K = -vLook.w, cut = vLook.y;
  if (uShade > .5) {                                    // one flat shadow, down and to the right
    vec2 axis = normalize(vTurn[1].xy + 1e-4); float tall = mix(1., B, length(vTurn[1].xy)); vec2 q = vAt - vec2(11., 15.);
    q = vec2(dot(q, vec2(axis.y, -axis.x)), dot(q, axis) / tall) / vEgg.z; float d = length(q) - (cut != 0. ? .8 : 1.01), w = max(fwidth(d), 1e-4);
    float a = .50 * smoothstep(w, -w, d); colour = vec4(vec3(.040, .022, .085) * a, a); return;
  }
  // One straight look down at an egg lying as it has been turned.
  vec2 at = vAt / vEgg.z; vec3 o = transpose(vTurn) * vec3(at, 1.8), d = transpose(vTurn) * vec3(0., 0., -1.);
  float v0 = o.y / B, v1 = d.y / B;                     // along the look its surface is a cubic, and the least of it says hit or miss
  float c3 = K * v1 * v1 * v1, c2 = dot(d.xz, d.xz) + v1 * v1 + 3. * K * v0 * v1 * v1, c1 = 2. * dot(o.xz, d.xz) + 2. * v0 * v1 + 3. * K * v0 * v0 * v1 - K * v1, c0 = dot(o.xz, o.xz) - 1. - K * v0 + v0 * v0 + K * v0 * v0 * v0;
  float bow = sqrt(max(4. * c2 * c2 - 12. * c3 * c1, 1e-6)), mid = -2. * c1 / (2. * c2 + bow), least = ((c3 * mid + c2) * mid + c1) * mid + c0;
  float a = clamp(.5 - least / max(fwidth(least), 1e-5), 0., 1.); if (a <= 0.) discard;
  float root = sqrt(max(-2. * least, 0.) / bow), t = mid - root; for (int k = 0; k < 3; k++) t -= (((c3 * t + c2) * t + c1) * t + c0) / min((3. * c3 * t + 2. * c2) * t + c1, -.05);
  vec3 q = o + d * t; bool inside = false; float rim = 0.;
  if (cut != 0.) {                                      // broken across: past the break one sees in, to the far wall
    #define EDGE(e) (sign(cut) * ((e).y - .10 - .13 * abs(fract(atan((e).z, (e).x) * 1.7507 + .2) * 2. - 1.) - .10 * abs(fract(atan((e).z, (e).x) * 3.0239) * 2. - 1.)))
    if (root < .22 && EDGE((o + d * mid)) > -.08) discard;
    if (EDGE(q) > 0.) { t = mid + root; for (int k = 0; k < 3; k++) t -= (((c3 * t + c2) * t + c1) * t + c0) / max((3. * c3 * t + 2. * c2) * t + c1, .05); q = o + d * t; inside = true; if (EDGE(q) > 0.) discard; }
    rim = 1. - smoothstep(.0, .055, abs(EDGE(q)));       // the thickness of the shell
  }
  float v = q.y / B; vec3 no = normalize(vec3(2. * q.x, -(-2. * v * (1. + K * v) + (1. - v * v) * K) / B, 2. * q.z)), n = vTurn * no; if (inside) n = -n;
  float pix = 1. / (uUnit * vEgg.z);
  vec3 u = normalize(q / vec3(1., B, 1.)), c; float gloss; int who = int(vLook.x); shell(who, u, vEgg.x * .13 + vEgg.y * .07, c, gloss);
  if (inside) { c = ${rgb("#f6eee6")}; gloss = 0.; }
  else if (q.z > 0. && cut == 0.) {                     // the stamp, in the ink they stamp eggs with
    vec2 s = vec2(v * .60 + .535, -q.x * 1.12 + .5); if (all(greaterThan(s, vec2(0.))) && all(lessThan(s, vec2(1.)))) {
      float cell = vLook.z, lod = log2(max(pix / max(n.z, .3) * ${CELL[0]}. * .42, 1.)); vec2 g = (vec2(mod(cell, ${COLS}.), floor(cell / ${COLS}.)) + s) / vec2(${COLS}., ${STAMPS.length / COLS}.);
      vec2 word = textureLod(uStamps, g, lod).rg * smoothstep(0., .25, q.z); // the word, and the bare shell kept round it
      vec3 print = who == 5 || who == 9 ? ${rgb("#ffe3d0")} : who == 0 || who == 1 || who == 3 || who == 7 ? ${rgb("#2b1140")} : ${rgb("#a80f3a")};
      c = mix(mix(c, BARE[who], word.g), print, word.r); }
  }
  vec3 L = normalize(vec3(-.52, -.66, .74)), H = normalize(L + vec3(0., 0., 1.)); float l = dot(n, L);
  // Modelled as a lithographer would: a turning shade, a colder one under it, and one clean light on the shells that shine.
  vec3 e = c * mix(vec3(.36, .30, .50), vec3(1.05, 1.03, 1.), smoothstep(-.42, .62, l));
  if (inside) e = c * mix(vec3(.50, .42, .56), vec3(1.), smoothstep(-.2, .9, l));
  e = mix(e, vec3(1., .97, .93), rim);
  float shine = pow(max(dot(n, H), 0.), mix(60., 190., gloss)); e = mix(e, vec3(1.), gloss * .62 * smoothstep(.35, .55, shine));
  colour = vec4(gam(e) * a, a);
}`;
/** The stamps, set once on a sheet of their own. */
async function stamps() {
    await document.fonts.load('400 40px "North"');
    const rows = STAMPS.length / COLS, canvas = Object.assign(document.createElement("canvas"), { width: CELL[0] * COLS, height: CELL[1] * rows }), c = canvas.getContext("2d");
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.lineJoin = "round";
    c.lineWidth = 15;
    c.strokeStyle = "#0f0";
    c.fillStyle = "#ff0";
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.letterSpacing = "2px";
    STAMPS.forEach((word, k) => {
        let size = 84;
        do
            c.font = `400 ${size--}px "North"`;
        while (c.measureText(word.toUpperCase()).width > CELL[0] - 60);
        const [x, y] = [(k % COLS + 0.5) * CELL[0], (Math.floor(k / COLS) + 0.5) * CELL[1] + size * 0.36];
        c.strokeText(word.toUpperCase(), x, y);
        c.fillText(word.toUpperCase(), x, y);
    });
    return canvas;
}
export const notyet = async ({ gl, make }) => {
    const [eggs, print, word] = await Promise.all([make("clutch"), stamps(), mask([{ text: "Not Yet", font: '400 200px "Not Yet"', x: 50, y: 884, width: 700, weight: 1.6 }], 2, undefined, NAME)]);
    const named = texture(gl, "r8", word.w, word.h, word.cover);
    const [ground, egg] = await Promise.all([link(gl, PAGE_VERTEX, GROUND), link(gl, VERTEX, FRAGMENT)]);
    const words = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, words);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, print);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const rolls = Array.from({ length: ACROSS * DOWN }, (_, k) => {
        const [x, y, r, long, pear, who, lie] = eggs.subarray(k * EACH);
        return { x, y, r, long, pear, who, lie, k, cut: 0, lift: 0.26, turned: k % 7 === 3 ? 2.3 : ((k * 13) % 7) / 9 - 0.33, roll: new Spring(0, 0.85, 0.2), tip: new Spring(0, 1.15, 0.22), swing: new Spring(0, 0.95, 0.22) };
    });
    // What is left of the one that hatched: the cup of its shell, and the cap.
    const was = rolls[HATCHED], shell = (dx, dy, cut, lift, lie) => ({ ...was, x: was.x + dx, y: was.y + dy, r: was.r * 0.94, cut, lift, lie, roll: new Spring(0, 0.85, 0.2), tip: new Spring(0, 1.15, 0.22), swing: new Spring(0, 0.95, 0.22) });
    rolls.splice(HATCHED, 1, shell(-22, 9, 1, -0.72, 2.5), shell(33, -13, -1, 0.80, 2.2));
    const count = rolls.length, each = 17, data = new Float32Array(count * each), buffer = gl.createBuffer(), all = gl.createVertexArray();
    gl.bindVertexArray(all);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[0, 4, 0], [1, 4, 4], [2, 3, 8], [3, 3, 11], [4, 3, 14]].forEach(([at, size, from]) => {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, each * 4, from * 4);
        gl.vertexAttribDivisor(at, 1);
    });
    gl.bindVertexArray(null);
    let from = null;
    return {
        step(dt, hand) {
            if (hand.on && from && dt > 0) {
                const [vx, vy] = [(hand.x - from.x) / dt, (hand.y - from.y) / dt];
                for (const e of rolls) {
                    const near = Math.exp(-(((hand.x - e.x) ** 2 + (hand.y - e.y) ** 2) / 62 ** 2)), light = e.cut ? 0.5 : 1;
                    if (near < 0.01)
                        continue;
                    const [ax, ay] = [Math.sin(e.lie), Math.cos(e.lie)]; // the way it lies on the page
                    e.roll.v = clamp(e.roll.v + (vx * ay - vy * ax) * near * dt * 0.13 * light, -14, 14);
                    e.tip.v = clamp(e.tip.v + (vx * ax + vy * ay) * near * dt * 0.05 * light, -4.6, 4.6);
                    // Caught off its middle, it is swung round, and rolls as it swings.
                    const twist = ((hand.x - e.x) * vy - (hand.y - e.y) * vx) / 60;
                    e.swing.v = clamp(e.swing.v - twist * near * dt * 0.05, -5, 5);
                    e.roll.v = clamp(e.roll.v + twist * near * dt * 0.11 * light, -14, 14);
                }
            }
            from = hand.on ? { x: hand.x, y: hand.y } : null;
            let moving = false;
            for (const e of rolls)
                for (const s of [e.roll, e.tip, e.swing]) {
                    s.step(dt);
                    if (!s.still(0.005))
                        moving = true;
                }
            return moving;
        },
        draw({ unit }) {
            rolls.forEach((e, k) => {
                const lie = e.lie + e.swing.x, [s, c] = [Math.sin(lie), Math.cos(lie)], lift = e.lift + e.tip.x, [sl, cl] = [Math.sin(lift), Math.cos(lift)];
                const roll = e.turned + e.roll.x, [sr, cr] = [Math.sin(roll), Math.cos(roll)];
                // Its long axis, across it, and up from the page, then turned about the first.
                const axis = [s * cl, c * cl, -sl], side = [c, -s, 0], top = [s * sl, c * sl, cl];
                const x = side.map((v, i) => v * cr - top[i] * sr), z = side.map((v, i) => v * sr + top[i] * cr), go = Math.sin(e.roll.x) * 5;
                data.set([e.x + c * go, e.y - s * go, e.r, e.long, e.who, e.cut, e.k, e.pear, ...x, ...axis, ...z], k * each);
            });
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
            gl.disable(gl.BLEND);
            ground.use();
            bind(gl, 0, named, ground.at.uName);
            gl.uniform1f(ground.at.uUnit, unit);
            page(gl);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            egg.use();
            bind(gl, 0, words, egg.at.uStamps);
            gl.uniform1f(egg.at.uUnit, unit);
            gl.bindVertexArray(all);
            for (const shade of [1, 0]) {
                gl.uniform1f(egg.at.uShade, shade);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
            }
            gl.bindVertexArray(null);
            gl.disable(gl.BLEND);
        },
    };
};
export const notyetAct = { seconds: 1.5, hand: (t) => ({ x: 20 + 760 * t, y: 330 + 230 * Math.sin(t * 7) }) };
