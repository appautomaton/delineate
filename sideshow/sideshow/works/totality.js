// The Totality Line: the night train that keeps to the moon's shadow, met head on, with the sun exactly behind it. The
// hand draws the sun out from behind the engine, and day breaks on that side; let go, it goes back.
import { LIGHT, PAGE_VERTEX, PLACE, bind, link, page, rgb } from "../gl.js?316b76f7";
import { Spring, clamp } from "../work.js?316b76f7";
import { DOOR, engine } from "./engine.js?316b76f7";
import { DISC, POINT } from "./totality.make.js?316b76f7";
const FAR = 52; // how far the sun comes out, in units
const INKS = `
vec3 corona(int k) { return k == 0 ? ${rgb("#4a3a86")} : k == 1 ? ${rgb("#a3568c")} : k == 2 ? ${rgb("#f2b45e")} : ${rgb("#fff3dc")}; }`;
// The sky is printed in bands, and it sets on every side at once.
const SKY = `#version 300 es
precision highp float;
in vec2 p; out vec4 colour; uniform vec2 uSun; uniform float uDay, uUnit;
${LIGHT}
void main() {
  float px = .6 / uUnit, y = p.y;
  vec3 night = ${rgb("#100d26")}, day = ${rgb("#5aa3cf")};
  #define BAND(at, a, b) { float e = smoothstep(-px, px, y - (at)); night = mix(night, a, e); day = mix(day, b, e); }
  BAND(226., ${rgb("#17132f")}, ${rgb("#6cb0d6")}) BAND(396., ${rgb("#221b42")}, ${rgb("#82bedc")}) BAND(520., ${rgb("#3a2355")}, ${rgb("#9ccce0")}) BAND(604., ${rgb("#642b5d")}, ${rgb("#bcdcdf")})
  BAND(662., ${rgb("#a03a55")}, ${rgb("#dde6d3")}) BAND(706., ${rgb("#d95b43")}, ${rgb("#f4e6bd")}) BAND(740., ${rgb("#f3a04c")}, ${rgb("#fbdc9a")}) BAND(764., ${rgb("#fbd48a")}, ${rgb("#fdf0cd")})
  vec3 c = mix(night, day, uDay);
  // Stars where the sky is dark enough for them: each one placed, and cut to four points.
  if (y < 600.) {
    vec2 g = p / 58., k = floor(g); vec3 h = fract(sin(vec3(dot(k, vec2(127.1, 311.7)), dot(k, vec2(269.5, 183.3)), dot(k, vec2(419.2, 371.9)))) * 43758.5453);
    vec2 q = abs((fract(g) - .2 - .6 * h.xy) * 58.); float r = mix(1.6, 5.6, pow(h.z, 3.)), s = pow(q.x, .55) + pow(q.y, .55) - pow(r, .55);
    c = mix(c, ${rgb("#fff0d6")}, (1. - uDay) * step(.42, h.x) * smoothstep(px * .5, -px * .5, s));
  }
  float d = length(p - uSun) - ${DISC}.; c = mix(c, ${rgb("#fff8e8")}, smoothstep(px, -px, d));
  colour = vec4(gam(c), 1.);
}`;
const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aAt; layout(location=1) in vec2 aInk; uniform vec2 uSun; uniform float uDay; flat out vec3 vInk;
${PLACE}${INKS}
void main() {
  float out_ = 1. - uDay;                              // by day they draw back into the sun
  vec2 at = mix(normalize(aAt.xy) * ${DISC}., aAt.xy, mix(.30, 1., out_)) + aAt.zw * out_;
  vInk = mix(corona(int(aInk.x)), ${rgb("#fff8e8")}, uDay); gl_Position = place(uSun + at);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
flat in vec3 vInk; out vec4 colour;
${LIGHT}
void main() { colour = vec4(gam(vInk), 1.); }`;
const ENGINE = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour; uniform sampler2D uEngine; uniform float uDay;
void main() { vec4 c = texture(uEngine, p / vec2(800., 1000.)); colour = c; }`;
export const totality = async ({ gl, make }) => {
    const [{ points, order }, drawn] = await Promise.all([make("corona"), engine(2)]);
    const [sky, strokes, print] = await Promise.all([link(gl, PAGE_VERTEX, SKY), link(gl, VERTEX, FRAGMENT), link(gl, PAGE_VERTEX, ENGINE)]);
    const train = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, train);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, drawn);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const all = gl.createVertexArray();
    gl.bindVertexArray(all);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, POINT * 4, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, POINT * 4, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const x = new Spring(0, 0.75, 0.86), y = new Spring(0, 0.75, 0.86);
    return {
        step(dt, hand) {
            if (hand.on) {
                const [dx, dy] = [(hand.x - DOOR.x) / 5, (hand.y - DOOR.y) / 5], l = Math.hypot(dx, dy) || 1, far = Math.min(l, FAR);
                x.to = (dx / l) * far;
                y.to = (dy / l) * far;
            }
            else
                x.to = y.to = 0;
            x.step(dt);
            y.step(dt);
            const a = x.still(0.02), b = y.still(0.02);
            return !(a && b);
        },
        draw({ unit }) {
            // Not until the sun's edge has passed the engine's does the light change.
            const day = clamp((Math.hypot(x.x, y.x) - (DOOR.r - DISC)) / 34), dawn = day * day * (3 - 2 * day);
            const sun = (at) => { gl.uniform2f(at.uSun, DOOR.x + x.x, DOOR.y + y.x); gl.uniform1f(at.uDay, dawn); gl.uniform1f(at.uUnit, unit); };
            gl.disable(gl.BLEND);
            sky.use();
            sun(sky.at);
            page(gl);
            strokes.use();
            sun(strokes.at);
            gl.bindVertexArray(all);
            gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_INT, 0);
            gl.bindVertexArray(null);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            print.use();
            bind(gl, 0, train, print.at.uEngine);
            sun(print.at);
            page(gl);
            gl.disable(gl.BLEND);
        },
    };
};
// The sun slips out past the engine's shoulder, and is caught up with.
export const totalityAct = { seconds: 2.6, hand: (t) => { const a = Math.sin(Math.PI * t) ** 1.5; return { x: DOOR.x + 260 * a, y: DOOR.y - 190 * a }; } };
