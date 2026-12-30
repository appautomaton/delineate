// One plane of the bouquet, on a canvas of its own. It keeps the plane's strokes and solids on the GPU and draws them
// when told to: plants part drawn, leaning, or standing off the paper. Nothing runs here by itself.
import { link } from "../gl.js?316b76f7";
import { LIGHT, SOLID_FLOATS, STROKE_FLOATS, clamp, unit } from "./crayon.js?316b76f7";
import { colours } from "./palette.js?316b76f7";
import { SHADOW_FRAGMENT, SOLID_FRAGMENT, WAX_FRAGMENT, WAX_VERTEX, solidVertex } from "./shaders.js?316b76f7";
/** What of the drawing a canvas shows, in drawing units: x, y, width, height. */
export const FRAME = [800, 90, 820, 900];
const SHADOW = 2048;
const WAX = ["uSize", "uOrigin", "uScale", "uLean", "uClock", "uInk", "uWipe", "uTooth", "uDpr"];
const SOLID = ["uSize", "uOrigin", "uHead", "uLean", "uLight", "uInk", "uWipe", "uNight", "uShadow"];
const light = unit(LIGHT);
// How far a plant's change of state has spread. It starts slowly, under the pointer, and is over the whole plant by 1.
const spread = (t) => t * t * (1.6 - 0.6 * t) * 1050;
export class Plane {
    canvas;
    plants;
    #gl;
    #wax;
    #strokes;
    #solids;
    #tooth;
    #solid = null;
    #inks = colours(false);
    #night = false;
    #scale = 0; // canvas pixels to a drawing unit
    constructor(canvas, drawing, tooth) {
        const gl = canvas.getContext("webgl2", { antialias: true });
        if (!gl)
            throw new Error("no WebGL2");
        this.canvas = canvas;
        this.plants = drawing.plants;
        this.#gl = gl;
        this.#wax = link(gl, WAX_VERTEX, WAX_FRAGMENT, WAX);
        this.#strokes = this.#load(drawing.strokes, [4, 4, 4], STROKE_FLOATS);
        this.#solids = this.#load(drawing.solids, [3, 3, 2, 4, 4], SOLID_FLOATS);
        this.#tooth = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.#tooth);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tooth);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    #load({ vertices, indices }, sizes, floats) {
        const gl = this.#gl;
        const array = gl.createVertexArray();
        gl.bindVertexArray(array);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        let offset = 0;
        sizes.forEach((size, at) => {
            gl.enableVertexAttribArray(at);
            gl.vertexAttribPointer(at, size, gl.FLOAT, false, floats * 4, offset);
            offset += size * 4;
        });
        gl.bindVertexArray(null);
        return array;
    }
    /** Makes ready what a plant needs to stand up: its shaders and its shadow. It is done ahead, when the page is quiet,
        or at the first touch if that comes sooner. */
    prepare() {
        if (this.#solid)
            return this.#solid;
        const gl = this.#gl;
        const map = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, map);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
        for (const [name, value] of [
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
        ])
            gl.texParameteri(gl.TEXTURE_2D, name, value);
        const target = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
        gl.drawBuffers([gl.NONE]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this.#solid = {
            body: link(gl, solidVertex("reader"), SOLID_FRAGMENT, SOLID),
            shadow: link(gl, solidVertex("light"), SHADOW_FRAGMENT, SOLID),
            map,
            target,
        };
        return this.#solid;
    }
    light(night) {
        this.#night = night;
        this.#inks = colours(night);
    }
    /** Fits the canvas's pixels to the size the page gives it. */
    fit() {
        const { clientWidth, clientHeight } = this.canvas;
        const dpr = Math.min(2, devicePixelRatio || 1);
        this.canvas.width = Math.round(clientWidth * dpr);
        this.canvas.height = Math.round(clientHeight * dpr);
        this.#scale = (clientWidth * dpr) / FRAME[2];
    }
    draw() {
        if (!this.#scale)
            return;
        const gl = this.#gl;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.#takeCrayon();
        const { at } = this.#wax;
        for (const p of this.plants) {
            if (p.real < 1) {
                gl.uniform1f(at.uLean, p.lean);
                gl.uniform1f(at.uClock, p.t);
                gl.uniform3f(at.uWipe, ...p.wipe, p.real > 0 ? spread(p.real) : -99);
                gl.drawElements(gl.TRIANGLES, p.strokes[1] - p.strokes[0], gl.UNSIGNED_INT, p.strokes[0] * 4);
            }
            if (p.real > 0) {
                this.#stand(p);
                this.#takeCrayon();
            }
        }
        gl.bindVertexArray(null);
    }
    #takeCrayon() {
        const gl = this.#gl;
        const { program, at } = this.#wax;
        const [x, y, w, h] = FRAME;
        gl.useProgram(program);
        gl.bindVertexArray(this.#strokes);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.#tooth);
        gl.uniform1i(at.uTooth, 0);
        gl.uniform2f(at.uSize, w, h);
        gl.uniform2f(at.uOrigin, x, y);
        gl.uniform1f(at.uScale, this.#scale);
        gl.uniform1f(at.uDpr, this.canvas.width / this.canvas.clientWidth);
        gl.uniform3fv(at.uInk, this.#inks.wax);
    }
    // One plant in the round: first its shadow on itself, then the thing.
    #stand(p) {
        const gl = this.#gl;
        const { body, shadow, map, target } = this.prepare();
        const [x, y, w, h] = FRAME;
        const pass = ({ program, at }, more) => {
            gl.useProgram(program);
            gl.uniform2f(at.uSize, w, h);
            gl.uniform2f(at.uOrigin, x, y);
            const [hx, hy, pitch, yaw] = p.head ?? [0, 0, 0, 0];
            gl.uniform4f(at.uHead, hx, hy, pitch + p.look[1], yaw + p.look[0]);
            gl.uniform1f(at.uLean, p.lean);
            gl.uniform3f(at.uLight, ...light);
            more?.();
            gl.drawElements(gl.TRIANGLES, p.solids[1] - p.solids[0], gl.UNSIGNED_INT, p.solids[0] * 4);
        };
        gl.bindVertexArray(this.#solids);
        gl.enable(gl.DEPTH_TEST);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, null); // the map cannot be read while it is written
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.viewport(0, 0, SHADOW, SHADOW);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        pass(shadow);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.bindTexture(gl.TEXTURE_2D, map);
        pass(body, () => {
            gl.uniform1i(body.at.uShadow, 1);
            gl.uniform3fv(body.at.uInk, this.#inks.solid);
            gl.uniform1f(body.at.uNight, this.#night ? 1 : 0);
            gl.uniform3f(body.at.uWipe, ...p.wipe, spread(p.real));
        });
        gl.disable(gl.DEPTH_TEST);
    }
    /** The plant whose flower lies under (x, y), once it is drawn. */
    under(x, y) {
        return this.plants.findLast(({ zone, t, lasts }) => {
            if (!zone || t < lasts)
                return false;
            if ("round" in zone)
                return Math.hypot(x - zone.round[0], y - zone.round[1]) < zone.round[2];
            const [x0, y0, x1, y1] = zone.box;
            return x > x0 && x < x1 && y > y0 && y < y1;
        });
    }
    /** A pointer passing at (x, y), `by` drawing units since it was last seen, pushes what it brushes. */
    brush(x, y, by) {
        for (const p of this.plants) {
            if (p.t < p.lasts)
                continue;
            const d = Math.abs(p.x - x) / 130;
            p.speed += by * Math.exp(-d * d) * clamp((p.y - y) / p.high) * 1.2;
        }
    }
    /** Moves every plant on by `dt` seconds, and says whether any of them moved. */
    step(dt) {
        let moved = false;
        for (const p of this.plants) {
            const was = p.real;
            p.real = clamp(p.real + (p.want ? dt / 0.42 : -dt / 0.55));
            if (p.real !== was)
                moved = true;
            if (!p.real)
                p.look = [0, 0];
            else
                for (const k of [0, 1]) {
                    const gap = (p.want ? p.aim[k] : 0) - p.look[k];
                    if (Math.abs(gap) < 6e-4)
                        continue;
                    p.look[k] += gap * (1 - Math.exp(-dt * 7));
                    moved = true;
                }
            p.speed = clamp(p.speed + (-p.lean * p.stiff - p.speed * 3.1) * dt, -220, 220);
            p.lean += p.speed * dt;
            if (Math.abs(p.lean) > 0.04 || Math.abs(p.speed) > 0.4)
                moved = true;
            else
                p.lean = p.speed = 0;
        }
        return moved;
    }
}
