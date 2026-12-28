// The six grains that did not go out: where each hangs in the dark, and the one pure colour it has. noise.ts leaves them
// hanging at 239; from 240 noise-marks.ts lets one grow on each kick, in this order.

import { HEAD, program } from "./stage.ts";

/** x and y in halves of the picture's height from its middle; the colour in linear light. */
export type One = { x: number; y: number; colour: [number, number, number] };
export const SIX: One[] = [
  { x: -1.52, y: 0.58, colour: [1, 0.5, 0.0] }, // the knot: yellow
  { x: -1.2, y: -0.5, colour: [0.02, 0.06, 1] }, // the corner: ultramarine
  { x: -1.05, y: 0.8, colour: [1, 0.05, 0.28] }, // the curl: rose
  { x: 1.33, y: 0.7, colour: [0, 0.8, 0.2] }, // the waist: green
  { x: 1.56, y: -0.1, colour: [0.32, 0.03, 1] }, // the crown: violet
  { x: 1.12, y: -0.62, colour: [1, 0.05, 0.0] }, // the slip: red
];

/** The six that stay: points of light. */
const STAY = `${HEAD}uniform vec3 uAt; uniform vec2 uSize; uniform float uWide; out vec2 vP;
void main() { vP = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = vec4((uAt.xy + vP * uWide) * vec2(uSize.y / uSize.x, 1.) + 2. * uAt.z / uSize, 0., 1.); }`;
const STAYED = `${HEAD}in vec2 vP; uniform vec3 uColour; out vec4 c; void main() { c = vec4(uColour * smoothstep(1., .55, length(vP)), 0.); }`;

/** The six as they hang there, or `where` they are by now, each as bright as `lit` says, 0 to 1. */
export function six(gl: WebGL2RenderingContext, p: ReturnType<typeof program>, size: [number, number], shift: [number, number], lit: (k: number) => number, where: (k: number) => [number, number] = (k) => [SIX[k].x, SIX[k].y]): void {
  p.use();
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.uniform2f(p.at("uSize"), ...size);
  SIX.forEach(({ colour }, k) => {
    const on = lit(k), [x, y] = where(k);
    if (on <= 0) return;
    gl.uniform3f(p.at("uAt"), x + (2 * shift[0]) / size[1], y + (2 * shift[1]) / size[1], 0);
    gl.uniform1f(p.at("uWide"), 0.0062);
    gl.uniform3f(p.at("uColour"), colour[0] * 9 * on, colour[1] * 9 * on, colour[2] * 9 * on);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  });
  gl.disable(gl.BLEND);
}
export const stayed = (gl: WebGL2RenderingContext) => program(gl, STAY, STAYED);
