// Frame 360: the glass lets go of what it held. For that one frame the bud is still there, white-hot, and from every flat
// of it, all the way up, light leaves in long thin shafts, each square to the flat it comes out of; so they stand round the
// body as its petals are wound round it, some toward us and some away. A shaft is white where it leaves and parts into its
// colours as it goes, and it is seen only by the air and the dust that it lights. In the next frames they have left the
// glass and are flying past us, and what they came from is the light in the sky.
import { HEAD, WHOLE, program } from "./stage.js?316b76f7";
import { NOISE, SPECTRUM } from "./light-room.js?316b76f7";
import { BUD, FLATS } from "./light-glass.js?316b76f7";
/** How many shafts there are, one above the other, on each of the glass's fifteen flats. */
const RISE = 15, SHAFTS = 15 * RISE;
/** The camera of the room, looking straight ahead: uLens is how wide it sees, across and up, and how far it is shifted. */
const EYE = `uniform vec3 uEye; uniform vec4 uLens;
vec4 seen(vec3 p) { vec3 d = p - uEye; return vec4(d.x / uLens.x + uLens.z * d.z, d.y / uLens.y + uLens.w * d.z, -d.z - .5, -d.z); }
`;
const VERTEX = `${HEAD}${NOISE}${BUD}${EYE}
uniform float uFar, uLeft, uSide; out vec3 vAt; out vec3 vWhere; flat out vec4 vOwn; flat out float vLight;
const vec3 FLAT[5] = vec3[5](${FLATS.map((f) => `vec3(${f.turn.toFixed(5)}, ${f.far.toFixed(5)}, ${f.mid.toFixed(5)})`).join(", ")});
void main() { int n = gl_InstanceID; vec2 a = rnd2(ivec2(n, 11)), b = rnd2(ivec2(n, 47)), c = rnd2(ivec2(n, 83)); vec3 f = FLAT[n % 5]; float h = (float(n / 15) + .15 + .7 * a.x) / ${RISE}. * .90 + .03, R = (1. - h) * (.15 + h * (1.9 - 1.15 * h));
  float to = uTurn + h * (2.3 + 1.7 * h) + THIRD * float((n / 5) % 3) + f.x; vec2 m = vec2(cos(to), sin(to)); vec3 from = vec3(STANDS + uLean * h * h + R * (m * f.y + vec2(-m.y, m.x) * f.z), h * HIGH).xzy;
  vec3 way = normalize(bud(from).xyz + .22 * (vec3(b, c.x) - .5)), view = normalize(from - uEye); vOwn = vec4(a.y, b.x, c.x, c.y); gl_Position = vec4(3., 3., 3., 1.);
  float toward = -dot(way, view); if ((toward > 0.) != (uSide > 0.)) return;
  float s = mix(uLeft, uFar * mix(.45, 1.5, c.y * c.y), float(gl_VertexID >> 1)), side = float(gl_VertexID & 1) * 2. - 1., broad = n % 11 == 3 ? 1. : 0., near_ = mix(.006, .026, a.y * a.y) + .03 * broad, wide = near_ + s * (mix(.010, .06, b.y * b.y) + .09 * broad);
  // What comes at us is lit far more than what goes away: dust throws light on, not back.
  vLight = mix(.35, 1.6, c.x) * (.5 + 2.4 * pow(max(toward, 0.), 3.)) * (1. - .45 * broad); vec3 p = from + way * s; vAt = vec3(s, side * wide, wide); vWhere = p; gl_Position = seen(p + normalize(cross(way, view)) * side * wide); vOwn.x = near_; vOwn.w = uFar * mix(.45, 1.5, c.y * c.y); }`;
const FRAGMENT = `${HEAD}${NOISE}${SPECTRUM}in vec3 vAt, vWhere; flat in vec4 vOwn; flat in float vLight; out vec4 o; uniform sampler2D uSoft; uniform float uGlow, uPhase, uLeft;
float puff(vec2 p) { return texture(uSoft, p / 32.).a; }
void main() { float s = vAt.x, x = .5 + .5 * vAt.y / vAt.z, own = clamp(vOwn.x / vAt.z, .24, 1.), px = fwidth(x) + .01; vec3 c = vec3(0); float shake = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uPhase); if (vOwn.y > .5) x = 1. - x;
  // Every wavelength has its own image of the slit it came through, and the further off the more they stand apart.
  for (int i = 0; i < 5; i++) { float w = (float(i) + shake) / 5., at = (x - bent(w) * (1. - own)) / own; c += spectrum(w) * smoothstep(-px / own, px / own, at) * smoothstep(1. + px / own, 1. - px / own, at); }
  float air = puff(vWhere.xy * 2.3 + vWhere.z * 1.7), fine = puff(vWhere.xy * 9. + vWhere.zy * 5.), line = puff(vec2(x * 5. + vOwn.z * 40., s * .35 + vOwn.y * 9.));
  // Dust: a grain here and there in the shaft, close to us large and soft, far off a point.
  vec2 g = vec2(s, vAt.y) * 26. + vOwn.zy * 90., cell = floor(g), r = rnd2(ivec2(cell)); float grain_ = rnd(ivec2(cell) + 71), dust = step(.86, grain_) * smoothstep(.16, .04, length(fract(g) - .2 - .6 * r)) * (2. + 7. * r.x);
  o = vec4(c / 5. / own * vLight * uGlow * (.25 + 1.3 * air * air + .9 * line * line + .35 * fine + dust) * smoothstep(vOwn.w, vOwn.w * .72, s) * smoothstep(uLeft, uLeft + .22, s) / (.30 + 1.2 * s + .2 * s * s) * .30, 0.); }`;
const BODY = `${HEAD}${SPECTRUM}${BUD}in vec2 vUv; out vec4 o; uniform vec3 uEye; uniform vec4 uLens;
/** How near a place on the glass is to an edge between two flats, in metres. */
float edge(vec3 p) { float h = clamp(p.y / HIGH, 0., 1.); vec2 v = p.xz - STANDS - uLean * h * h; float f = mod(atan(v.y, v.x) - uTurn - h * (2.3 + 1.7 * h) - LIP, THIRD) + LIP, least = f - LIP; ${FLATS.map((f) => `least = min(least, abs(f - ${f.to.toFixed(5)}));`).join(" ")} return least * length(v); }
void main() { vec2 c = vUv * 2. - 1.; vec3 d = normalize(vec3((c + uLens.zw) * uLens.xy, -1.)), n = -d; float t, end; bool in_ = false; vec2 q = uEye.xz - STANDS; float tc = dot(-q, d.xz) / dot(d.xz, d.xz); t = tc - 1.; end = tc + 1.;
  for (int i = 0; i < 44; i++) { vec4 b = bud(uEye + d * t); if (b.w < .0012) { n = b.xyz; in_ = true; break; } t += max(b.w * .8, .003); if (t > end) break; }
  // How far the ray goes by the body: by the round it is cut from, which has no edges.
  vec3 by = uEye + d * tc; float h = clamp(by.y / HIGH, 0., .97), round_ = (1. - h) * (.15 + h * (1.9 - 1.15 * h)), least = length(vec2(max(length(by.xz - STANDS - uLean * h * h) - round_ * .9, 0.), by.y - h * HIGH));
  // Outside it, the glare, which keeps the body's own shape.
  vec3 s = vec3(1., .92, .78) * (1.6 * exp(-least * 16.) + .34 * exp(-least * 5.)) + vec3(.05, .10, .30) * .7 * exp(-least * 1.8);
  // Each flat gives what leaves it our way: white where it faces us, a colour where it turns aside, going through all of them
  // round the body and up it; and the edges between them are what is left of the glass.
  if (in_) { float face = max(dot(n, -d), 0.), w = .5 + .5 * sin(atan(n.z, n.x) + (uEye.y + d.y * t) * 2.6); vec3 own = spectrum(w); own /= max(own.r, max(own.g, own.b)); s = mix(mix(own, vec3(1), .22) * .95, vec3(1., .97, .92) * 2.6, smoothstep(.35, .95, face)); s = mix(s, own * own * .55, .85 * smoothstep(.013, .001, edge(uEye + d * t))); }
  o = vec4(s, in_ ? 1. : 0.); }`;
export function burst(gl, soft) {
    const shaft = program(gl, VERTEX, FRAGMENT), body = program(gl, WHOLE, BODY);
    return {
        look({ f, size, shift }, eye, turn, lean) {
            const tall = (eye.wide * size[1]) / size[0], lens = [eye.wide, tall, eye.shift[0] + (2 * shift[0]) / size[0], eye.shift[1] + (2 * shift[1]) / size[1]], out = Math.max(0, f - 0.5);
            gl.enable(gl.BLEND);
            const shafts = (side) => {
                shaft.use();
                gl.uniform3f(shaft.at("uEye"), ...eye.at);
                gl.uniform4f(shaft.at("uLens"), ...lens);
                gl.uniform1f(shaft.at("uTurn"), turn);
                gl.uniform2f(shaft.at("uLean"), ...lean);
                gl.uniform1f(shaft.at("uFar"), 3.4 + 5 * out);
                gl.uniform1f(shaft.at("uLeft"), 1.1 * out);
                gl.uniform1f(shaft.at("uSide"), side);
                gl.uniform1f(shaft.at("uPhase"), shift[1] + 0.5);
                gl.uniform1f(shaft.at("uGlow"), Math.max(0, 1 - f / 4) ** 1.5);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, soft);
                gl.uniform1i(shaft.at("uSoft"), 0);
                gl.blendFunc(gl.ONE, gl.ONE);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SHAFTS);
            };
            shafts(-1);
            if (f < 1) {
                body.use();
                gl.uniform3f(body.at("uEye"), ...eye.at);
                gl.uniform4f(body.at("uLens"), ...lens);
                gl.uniform1f(body.at("uTurn"), turn);
                gl.uniform2f(body.at("uLean"), ...lean);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            shafts(1);
            gl.disable(gl.BLEND);
        },
    };
}
