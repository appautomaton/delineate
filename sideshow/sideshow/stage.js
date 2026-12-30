// Draws every page from one WebGL2 context. Each page keeps a canvas of its own holding the last picture drawn of it,
// so scrolling only moves pictures and stays the browser's own; the page in view alone is drawn again, and only while
// something on it moves.
import { MAKING } from "./works/index.js?316b76f7";
import { beat } from "./pace.js?316b76f7";
const DENSEST = 2; // device pixels to a CSS pixel, at the most
const LONGEST = 1 / 20; // s; after a pause a page goes on from where it was rather than leaping
export class Stage {
    sheets;
    #surface = document.createElement("canvas");
    #gl;
    #worker = new Worker(new URL("./maker.js?316b76f7", import.meta.url), { type: "module" });
    #asked = new Map();
    #count = 0;
    #current = 0;
    #hand = { on: false, down: false, x: 400, y: 500 };
    #act = null;
    #frame = 0;
    #last = 0;
    #lag = 0;
    #busy = 0; // pages being made; what they cost says nothing of what this one does
    /** Throws where WebGL2 is missing; the pages then keep their stills. */
    constructor(canvases) {
        const gl = this.#surface.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
        if (!gl)
            throw new Error("no WebGL2");
        this.#gl = gl;
        this.sheets = canvases.map(({ name, canvas }) => ({ name, canvas, work: null, making: null, drawn: false, fine: 1 }));
        this.#worker.onmessage = ({ data }) => {
            const asked = this.#asked.get(data.id);
            this.#asked.delete(data.id);
            if (data.error)
                asked?.failed(new Error(data.error));
            else
                asked?.done(data.made);
        };
        // A lost context takes every texture with it. The pages keep their last pictures, and are made again when it returns.
        this.#surface.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.#sleep(); });
        this.#surface.addEventListener("webglcontextrestored", () => {
            for (const sheet of this.sheets)
                sheet.work = sheet.making = null;
            void this.ready(this.#current).then(() => this.wake());
        });
    }
    #kit = () => ({
        gl: this.#gl,
        make: (job, ...args) => new Promise((done, failed) => {
            const id = ++this.#count;
            this.#asked.set(id, { done: done, failed });
            this.#worker.postMessage({ id, job, args });
        }),
    });
    /** Makes a page, if it is not made, and draws it once. */
    ready(index) {
        const sheet = this.sheets[index];
        if (sheet.making)
            return sheet.making;
        this.#busy++;
        return (sheet.making = MAKING[sheet.name](this.#kit())
            .then((work) => {
            sheet.work = work;
            work.step(0, { on: false, down: false, x: 400, y: 500 });
            this.#picture(sheet);
        })
            .finally(() => this.#busy--));
    }
    /** The page in view. Another's movement stops where it stands. */
    show(index) {
        if (index === this.#current)
            return;
        this.#act = null;
        this.#hand = { ...this.#hand, on: false, down: false };
        this.#current = index;
        this.wake(); // it may have been left moving
    }
    /** The page's movement, by itself, and what to do when it has come to rest. */
    play(act, done) {
        this.#act = { act, at: 0, done };
        this.wake();
    }
    /** The reader's hand. It takes over from a page moving by itself. */
    hand(hand) {
        this.#act = null;
        Object.assign(this.#hand, hand);
        this.wake();
    }
    resized() {
        for (const sheet of this.sheets)
            sheet.drawn = false;
        if (this.sheets[this.#current].work)
            this.#picture(this.sheets[this.#current]);
        const rest = () => {
            const next = this.sheets.find((s) => s.work && !s.drawn);
            if (!next)
                return;
            this.#picture(next);
            requestAnimationFrame(rest);
        };
        requestAnimationFrame(rest);
    }
    wake() {
        if (this.#frame || document.hidden || !this.sheets[this.#current].work || this.#gl.isContextLost())
            return;
        const sheet = this.sheets[this.#current];
        sheet.fine = Math.min(1, sheet.fine / 0.8); // each time it stirs, it is given another chance
        this.#last = performance.now();
        this.#lag = 1 / 60;
        this.#frame = requestAnimationFrame(this.#tick);
    }
    #sleep() {
        cancelAnimationFrame(this.#frame);
        this.#frame = 0;
    }
    pause() {
        this.#sleep();
    }
    #tick = (now) => {
        this.#frame = 0;
        const sheet = this.sheets[this.#current];
        if (!sheet.work || document.hidden)
            return;
        if (!beat(now))
            return void (this.#frame = requestAnimationFrame(this.#tick));
        const gap = Math.max(0, now - this.#last) / 1000, dt = Math.min(LONGEST, gap);
        this.#last = now;
        this.#lag = this.#busy ? 1 / 60 : this.#lag + (gap - this.#lag) * 0.06;
        if (this.#lag > 0.024 && sheet.fine > 0.5 && !this.#busy) {
            sheet.fine = Math.max(0.5, sheet.fine * 0.8);
            this.#lag = 0.017;
        }
        let hand = this.#hand, done;
        if (this.#act) {
            this.#act.at += dt / this.#act.act.seconds;
            const by = this.#act.at < 1 ? this.#act.act.hand(this.#act.at) : null;
            hand = by ? { on: true, down: false, ...by } : { ...this.#hand, on: false, down: false };
        }
        const moving = sheet.work.step(dt, hand);
        if (this.#act && this.#act.at >= 1 && !moving) {
            done = this.#act.done;
            this.#act = null;
        }
        const on = moving || !!this.#act;
        this.#picture(sheet, on ? sheet.fine : 1);
        if (on)
            this.#frame = requestAnimationFrame(this.#tick);
        done?.();
    };
    #picture(sheet, fine = 1) {
        const { canvas } = sheet, gl = this.#gl;
        const dense = Math.min(DENSEST, devicePixelRatio || 1);
        const w = Math.round(canvas.clientWidth * dense), h = Math.round(canvas.clientHeight * dense);
        if (!w || !sheet.work || gl.isContextLost())
            return;
        const [sw, sh] = [Math.round(w * fine), Math.round(h * fine)];
        if (this.#surface.width !== sw || this.#surface.height !== sh) {
            this.#surface.width = sw;
            this.#surface.height = sh;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, sw, sh);
        sheet.work.draw({ w: sw, h: sh, unit: sw / 800 });
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        canvas.getContext("2d", { alpha: false }).drawImage(this.#surface, 0, 0, w, h);
        sheet.drawn = true;
    }
}
