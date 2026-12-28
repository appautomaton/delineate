// The twelve windows the film is made of: twelve products, each drawn as a real interface in src/ and baked by bake.ts.
//
//   const w = await windows(gl);        // the small ones, all twelve: comes first, enough for anything up to a hand wide
//   w.small                             // TEXTURE_2D_ARRAY, one layer each, 512 x 288, mipmaps and anisotropy
//   w.large(3)                          // TEXTURE_2D, 2560 x 1440: sharp when it fills the screen. Null until it is there,
//                                     // and asking fetches it
//   await w.ready([0, 3, 7])            // waits for these large ones (all twelve if none are named)
//
// Asking twice costs nothing: all scenes of one gl share the same textures, so do not delete them. A large one takes
// 20 MB on the card, so ask only for those that are seen wider than about 600 pixels. They are AVIF. Where a browser
// cannot read one, or it does not come, ready() resolves all the same and large(k) stays null: draw small's layer k.
//
// Both kinds are sRGB textures, so a sample is linear light, 0 to 1; a window that shines is its sample times 1.2 to 3.
// v runs up: (0, 0) is the bottom left corner. Every window is 16 by 9 (ASPECT) and drawn to its edges, with nothing in
// the last CORNER of the width at each corner, so round it as you like: `cornered(uv)` in WINDOW is how much of a window
// is there, 0 to 1, its edge one pixel soft. LIGHT[k] is window k's whole light as one linear colour: what it throws on
// a wall, or what it is when it is too small to be a picture. KEY[k] is the one colour you would name it by.
// NAMES[k] is what it is called. The order is mixed on purpose: neighbours never share a colour, also when it is
// repeated in rows of 4, 5, 7 or 16.

import { KEY, LIGHT, NAMES } from "./made.ts";

export { KEY, LIGHT, NAMES };
export const COUNT = NAMES.length;
export const ASPECT = 16 / 9;
/** The radius of a window's corner, as a part of its width. */
export const CORNER = 0.0125;

/** GLSL: needs derivatives, so call it in a fragment shader and outside any branch. */
export const WINDOW = `
float cornered(vec2 uv) {
  vec2 p = abs(uv - .5) * vec2(1., ${(1 / ASPECT).toFixed(6)}) - vec2(.5, ${(0.5 / ASPECT).toFixed(6)}) + ${CORNER};
  float d = length(max(p, 0.)) + min(max(p.x, p.y), 0.) - ${CORNER};
  return clamp(.5 - d / max(fwidth(d), 1e-6), 0., 1.);
}`;

export interface Windows {
  readonly small: WebGLTexture;
  large(k: number): WebGLTexture | null;
  ready(which?: number[]): Promise<void>;
}

const HERE = new URL("./", import.meta.url);
const kept = new WeakMap<WebGL2RenderingContext, Promise<Windows>>();
/** The small windows; resolves when they can be drawn. */
export function windows(gl: WebGL2RenderingContext): Promise<Windows> {
  if (!kept.has(gl)) kept.set(gl, open(gl));
  return kept.get(gl)!;
}

async function picture(name: string): Promise<ImageBitmap> {
  const answer = await fetch(new URL(name, HERE));
  if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
  return createImageBitmap(await answer.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

function smooth(gl: WebGL2RenderingContext, kind: number): void {
  gl.generateMipmap(kind);
  gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const more = gl.getExtension("EXT_texture_filter_anisotropic");
  if (more) gl.texParameterf(kind, more.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(more.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}
const levels = (w: number, h: number) => Math.floor(Math.log2(Math.max(w, h))) + 1;

async function open(gl: WebGL2RenderingContext): Promise<Windows> {
  const sheet = await picture("small.webp"), w = sheet.width, h = sheet.height / COUNT;
  // The sheet is read upside down, so the last window comes first in it.
  const panes = await Promise.all(NAMES.map((_, k) => createImageBitmap(sheet, 0, (COUNT - 1 - k) * h, w, h)));
  const small = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, small);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels(w, h), gl.SRGB8_ALPHA8, w, h, COUNT);
  panes.forEach((pane, k) => (gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, pane), pane.close()));
  sheet.close();
  smooth(gl, gl.TEXTURE_2D_ARRAY);

  const large: (WebGLTexture | null)[] = NAMES.map(() => null);
  const coming: (Promise<void> | undefined)[] = [];
  const ask = (k: number) => coming[k] ??= picture(`large/${NAMES[k].toLowerCase()}.avif`).then((pane) => {
    const texture = gl.createTexture()!, unit = gl.getParameter(gl.ACTIVE_TEXTURE), bound = gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, levels(pane.width, pane.height), gl.SRGB8_ALPHA8, pane.width, pane.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, pane);
    pane.close();
    smooth(gl, gl.TEXTURE_2D);
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, bound);
    large[k] = texture;
  }).catch((why) => console.warn(`${NAMES[k]} stays small: ${why}`));
  return {
    small,
    large: (k) => (large[k] || void ask(k), large[k]),
    ready: async (which = NAMES.map((_, k) => k)) => void (await Promise.all(which.map(ask))),
  };
}
