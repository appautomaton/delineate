// The flood as another scene sees it: from far off, a whirl of windows round one bright point, and all of it coming this
// way. It is drawn into a small texture of its own, to be laid on something: a wet eye, a drop, a pane of glass.
//
//   import { stream } from "./flood.ts";
//   const flood = await stream(gl);            // once; `stream(gl, 768)` for a larger one (512 is enough for an eye)
//   const light = flood.draw(t);               // in draw(), with the moment's own t: a TEXTURE_2D, linear light, mipmaps
//
// - Everything comes out of the middle of the texture, (.5, .5), and runs outward, faster and faster, until it is past
//   the edge. The middle itself is a round black hole, a sixteenth of the texture wide: lay it on the pupil. Played
//   backward, draw(-t), the flood streams into it.
// - `t` is in frames and may be any number. Something passes the viewer all the time, so there is no start and no end.
//   `draw(t, 2)` runs at twice the speed: for the last frames, let the speed's own sum be what you pass as t.
// - The light goes from 0 to about 2. The dark between is black, so add it to what is there; where the surface is rough
//   take it with textureLod or a bias, the mipmaps are true averages.
// - It leaves the framebuffer, the viewport, the blending and the vertex array the way a scene may expect them: the
//   framebuffer and viewport as they were, blending and depth test off, an empty array bound. It binds TEXTURE_2D and
//   TEXTURE_2D_ARRAY on unit 0, so bind your own after it.
// - Costs about 0.2 ms a call at 512 on this machine. Call it once per moment, not once per picture, so it blurs with you.
import { chance } from "./flood-space.js?316b76f7";
import { HEAD, program, WHOLE } from "./stage.js?316b76f7";
import { COUNT, windows } from "./windows/windows.js?316b76f7";
const MANY = 22000;
/** How far off the flood begins, in window widths, and how fast it comes, in the same a frame. */
const DEEP = 120;
const RUN = `${HEAD}
layout(location = 0) in vec4 aPlace; // where round the middle, how far from the axis, where along it, which window
uniform float uT, uLens; out vec2 vUv; flat out float vWhich, vLight;
void main() {
  // A river as deep as it is long, wound round the line we look along; the near ones fly past only because they are near.
  float way = fract(aPlace.z + uT / 64.), off = ${DEEP.toFixed(1)} * (1. - way) + .3;
  float turn = aPlace.x + off * .034 + uT * .006, wide = aPlace.y * (1. + off * .03);
  vec2 at = vec2(cos(turn), sin(turn) * .9) * wide;
  float big = .2 + .5 * pow(fract(aPlace.w * 7.31), 8.), px = big * uLens / off;
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float least = max(px, .0032), thin = (px * px) / (least * least);
  // Each lies a little across its own way, as leaves do in a river.
  float lean = fract(aPlace.w * 31.7) * .9 - .45; mat2 tip = mat2(cos(lean), sin(lean), -sin(lean), cos(lean));
  vUv = k; vWhich = floor(aPlace.w); 
  vLight = thin * smoothstep(0., .06, way) * 1.9;
  gl_Position = vec4(at * uLens / off + tip * ((k - .5) * vec2(1.6, .9)) * least, off / ${(DEEP + 1).toFixed(1)} * 2. - 1., 1.);
}`;
const SHINE = `${HEAD}precision highp sampler2DArray;
in vec2 vUv; flat in float vWhich, vLight; uniform sampler2DArray uPanes; out vec4 c;
void main() { c = vec4(texture(uPanes, vec3(vUv, vWhich)).rgb * vLight, 1.); }`;
export async function stream(gl, size = 512) {
    const panes = await windows(gl), rnd = chance(2027), run = program(gl, RUN, SHINE);
    const place = new Float32Array(MANY * 4);
    for (let i = 0; i < MANY; i++) {
        const arm = Math.floor(rnd() * 2) * Math.PI, spread = (rnd() + rnd() + rnd() - 1.5) * 1.7;
        place.set([arm + spread, 1.1 + 5.5 * rnd() ** 1.3, rnd(), Math.floor(rnd() * COUNT) + rnd() * 0.98], i * 4);
    }
    const lay = gl.createVertexArray(), bare = gl.createVertexArray();
    gl.bindVertexArray(lay);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, place, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(bare);
    const texture = gl.createTexture(), to = gl.createFramebuffer();
    const was = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(size)) + 1, gl.RGBA16F, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const store = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, store);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, store);
    gl.bindFramebuffer(gl.FRAMEBUFFER, was);
    return {
        draw(t, speed = 1) {
            const back = gl.getParameter(gl.FRAMEBUFFER_BINDING), port = gl.getParameter(gl.VIEWPORT);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to);
            gl.viewport(0, 0, size, size);
            gl.clearColor(0, 0, 0, 1);
            gl.disable(gl.BLEND);
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.depthFunc(gl.LEQUAL);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.bindVertexArray(lay);
            run.use();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, panes.small);
            gl.uniform1i(run.at("uPanes"), 0);
            gl.uniform1f(run.at("uT"), t * speed);
            gl.uniform1f(run.at("uLens"), 0.9);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, MANY);
            gl.disable(gl.DEPTH_TEST);
            gl.bindVertexArray(bare);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.bindFramebuffer(gl.FRAMEBUFFER, back);
            gl.viewport(port[0], port[1], port[2], port[3]);
            return texture;
        },
    };
}
/** The stream on the whole picture, to look at it: node cut/look.ts flood-stream out.webp 180-209/4 */
export default async function (gl) {
    const flood = await stream(gl), show = program(gl, WHOLE, `${HEAD}in vec2 vUv; uniform sampler2D uFlood; out vec4 c; void main() { c = vec4(texture(uFlood, (vUv - .5) * vec2(1., .5625) + .5).rgb, 1.); }`);
    return {
        moments: () => 8,
        draw({ t }) {
            const light = flood.draw(t);
            show.use();
            gl.bindTexture(gl.TEXTURE_2D, light);
            gl.uniform1i(show.at("uFlood"), 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}
