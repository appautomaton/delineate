// Where the openings are painted. There is one WebGL context for all of them: an opening is drawn there, light by light
// and then as the reader sees it, and the picture is copied onto the opening's own canvas, which keeps it until
// something in it moves. Nothing here runs by itself.

import { begin, finish, load, type Mesh, type Program } from "./gl.ts";
import { BROAD, FLAMES, FRAGMENT, FRAGMENT_MAIN, KEYS, LIGHTS, SHARP, SKIES, VERTEX, VERTEX_MAIN, lights, type Eye, type Lamp, type Room } from "./light.ts";
import { Solid } from "./shape.ts";

/** What a material is: `place` for its points, `skin` for its surface, in GLSL. */
export type Matter = { place: string; skin: string };
/** A material ready to draw with: once for the lights, once for the reader. */
export type Kit = { shadow: Program; body: Program };

/** One look at a room, from a light or from the reader. */
export type Pass = {
  readonly gl: WebGL2RenderingContext;
  /** Whether this is a light looking, which sees only shapes. */
  readonly dark: boolean;
  /** Takes up a material and gives back where its own uniforms are. */
  use(kit: Kit): Program["at"];
  draw(mesh: Mesh, instances?: number): void;
};

export type Lining = {
  /** The paper's colour and the colour printed on it, as #RRGGBB. */
  paper: string;
  ink: string;
  /** The printed motif, a tile, and how many units across it is. */
  print: WebGLTexture | null;
  across: number;
};

export type View = {
  room: Room;
  eye: Eye;
  lining: Lining;
  night: boolean;
  /** The lamp, by night. */
  lamp: Lamp;
  /** A flame in the room: where, and how bright from 0 to 1. */
  flame: [number, number, number, number] | null;
  draw(pass: Pass): void;
};

const WALLS: Matter = {
  place: `void place(out vec3 p, out vec3 n) { p = vec3(aAt.x * uRoom.x, aAt.y * uRoom.y, aAt.z * uRoom.z); n = aNormal; }`,
  skin: `
uniform sampler2D uPrint; uniform vec2 uAcross;
Skin skin() {
  vec3 n = normalize(vN);
  vec2 at = abs(n.z) > .5 ? vP.xy : abs(n.x) > .5 ? vec2(vP.z * -sign(vP.x) + uRoom.x * .5 * sign(vP.x), vP.y) : vec2(vP.x, vP.y > .5 ? uRoom.y + vP.z : -vP.z);
  float print = uAcross.x > 0. ? texture(uPrint, at / uAcross.x).r : 0.;
  // A block print never lies quite flat: the ink thins here and there.
  print *= mix(.62, 1., smoothstep(.2, .75, noise(at * 3.1) * .6 + noise(at * 17.) * .4));
  Skin s = plain(mix(uLining, uSecond, print));
  float fibre = noise(at * vec2(46., 90.)) * .5 + noise(at * vec2(210., 130.)) * .5;
  s.body *= .93 + .14 * fibre;
  s.n = n; s.rough = .92; s.sheen = .04;
  // The board the opening is cut from shows at its edge.
  float board = smoothstep(uRoom.z - .052, uRoom.z - .046, vP.z);
  vec3 edge = mix(vec3(.90, .88, .83), vec3(.16, .20, .25), uNight); s.body = mix(s.body, edge, board); s.glow = edge * board * .34;
  return s;
}`,
};

const rgb = (hex: string): [number, number, number] =>
  [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2) as [number, number, number];

function walls(): Solid {
  const s = new Solid();
  const plane = (o: [number, number, number], a: [number, number, number], b: [number, number, number]) =>
    s.sheet(1, 1, (u, v) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v]);
  plane([-0.5, 0, 0], [1, 0, 0], [0, 1, 0]);
  plane([-0.5, 0, 1], [0, 0, -1], [0, 1, 0]);
  plane([0.5, 0, 0], [0, 0, 1], [0, 1, 0]);
  plane([-0.5, 0, 1], [1, 0, 0], [0, 0, -1]);
  plane([-0.5, 1, 0], [1, 0, 0], [0, 0, 1]);
  return s;
}

export class Studio {
  readonly gl: WebGL2RenderingContext;
  readonly canvas: HTMLCanvasElement;
  readonly #sharp: WebGLTexture;
  readonly #broad: WebGLTexture;
  readonly #frame: WebGLFramebuffer;
  readonly #walls: Mesh;
  readonly #none: WebGLTexture;
  readonly #plain: WebGLSampler;
  #wallKit: Kit | null = null;
  // Counts looks, so a program is told about each only once.
  #look = 0;
  readonly #told = new WeakMap<Program, number>();
  lost = false;

  constructor() {
    this.canvas = document.createElement("canvas");
    const gl = this.canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    const maps = (size: number, layers: number) => {
      const made = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, made);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, size, size, layers);
      for (const [name, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      ]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, value);
      return made;
    };
    this.#sharp = maps(SHARP, KEYS + FLAMES);
    this.#broad = maps(BROAD, SKIES);
    this.#frame = gl.createFramebuffer();
    // The same maps read as plain depth, to ask how far off a shadow comes from.
    this.#plain = gl.createSampler();
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(this.#plain, name, gl.NEAREST);
    const { vertices, indices } = walls().mesh();
    this.#walls = load(gl, vertices, indices);
    this.#none = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.#none);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  /** Makes the canvas large enough for a picture. Growing it waits for all the GPU has been asked to do, and on a first
      visit that is a fifth of a second of building programs: so it is given its size before there is any. */
  hold(width: number, height: number): void {
    const { canvas } = this;
    if (canvas.width >= width && canvas.height >= height) return;
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  }

  /** Makes the lining's material and any others, compiling them side by side and off this thread where it can be done. */
  async kits(matters: Matter[]): Promise<Kit[]> {
    const { gl } = this;
    const all = this.#wallKit ? matters : [WALLS, ...matters];
    const begun = all.map(({ place, skin }) => ({
      shadow: begin(gl, VERTEX.replace("precision", "#define SHADOW\nprecision") + place + VERTEX_MAIN, "#version 300 es\nprecision highp float; void main() {}"),
      body: begin(gl, VERTEX + place + VERTEX_MAIN, FRAGMENT + skin + FRAGMENT_MAIN),
    }));
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const made: Kit[] = [];
    // The first question waits until every program has been read in, so it is not asked at once.
    gl.flush();
    await new Promise((done) => setTimeout(done, 50));
    for (const { shadow, body } of begun) {
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(body, parallel.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 12));
      made.push({ shadow: finish(gl, shadow), body: finish(gl, body) });
      await new Promise((done) => setTimeout(done));
    }
    this.#wallKit ??= made.shift()!;
    return made;
  }

  /** Paints a view and copies it onto a canvas, at the canvas's size or, for less work, at a share of it. */
  paint(view: View, to: CanvasRenderingContext2D, fine: number): void {
    const { gl, canvas } = this, width = Math.round(to.canvas.width * fine), height = Math.round(to.canvas.height * fine);
    if (this.lost || gl.isContextLost() || !this.#wallKit || width < 2 || height < 2) return;
    this.hold(width, height);
    const { room, eye, night, lamp, lining, flame } = view;
    const { light, map } = lights(room, night ? lamp : null, flame && [flame[0], flame[1], flame[2]]);
    let layer = 0;
    const tell = (made: Program) => {
      gl.useProgram(made.program);
      if (this.#told.get(made) === this.#look) return made.at;
      this.#told.set(made, this.#look);
      const { at } = made;
      gl.uniform4f(at.uRoom, room.w, room.h, room.d, width / room.w);
      if (layer >= 0) {
        gl.uniform4fv(at.uFrom, light.subarray(layer * 4, layer * 4 + 4));
        gl.uniform4fv(at.uTo, map.subarray(layer * 4, layer * 4 + 4));
        return at;
      }
      gl.uniform4f(at.uEye, eye.x, eye.y, eye.far, 0);
      gl.uniform4fv(at.uLight, light);
      gl.uniform4fv(at.uMap, map);
      gl.uniform3f(at.uLining, ...rgb(lining.paper));
      gl.uniform3f(at.uSecond, ...rgb(lining.ink));
      gl.uniform4f(at.uFlame, ...(flame ?? [0, 0, 0, 0]));
      gl.uniform1f(at.uNight, night ? 1 : 0);
      gl.uniform1f(at.uLamp, lamp[3]);
      gl.uniform1i(at.uSharp, 0);
      gl.uniform1i(at.uBroad, 1);
      gl.uniform1i(at.uDepth, 2);
      return at;
    };
    const look = (dark: boolean): Pass => ({
      gl,
      dark,
      use: (kit) => tell(dark ? kit.shadow : kit.body),
      draw: (mesh, instances) => {
        gl.bindVertexArray(mesh.array);
        if (instances === undefined) gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
        else gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, instances);
      },
    });

    // Each light looks at the room in turn.
    for (const unit of [0, 1, 2]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frame);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    const dark = look(true);
    for (layer = 0; layer < LIGHTS; layer++) {
      if (!flame && layer >= KEYS && layer < KEYS + FLAMES) continue;
      const broad = layer - KEYS - FLAMES;
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, broad < 0 ? this.#sharp : this.#broad, 0, broad < 0 ? layer : broad);
      const size = broad < 0 ? SHARP : BROAD;
      gl.viewport(0, 0, size, size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.#look++;
      view.draw(dark);
    }
    layer = -1;
    this.#look++;

    // Then the reader.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#sharp);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#broad);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#sharp);
    gl.bindSampler(2, this.#plain);
    const seen = look(false);
    const at = seen.use(this.#wallKit);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, lining.print ?? this.#none);
    gl.uniform1i(at.uPrint, 3);
    gl.uniform2f(at.uAcross, lining.print ? lining.across : 0, 0);
    seen.draw(this.#walls);
    view.draw(seen);
    gl.bindVertexArray(null);

    to.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, to.canvas.width, to.canvas.height);
  }
}
