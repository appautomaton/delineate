// Shows the film: 24 pictures a second and never one more, each drawn when its time has come. With the score on, time
// is what is heard; without it, the page's own clock. Paused, out of sight or in a hidden tab, nothing runs.
import { CUTS, Film, looks } from "./film.js?316b76f7";
import { FPS, FRAMES } from "./score.js?316b76f7";
import { Sound } from "./sound.js?316b76f7";
import { Stage } from "./stage.js?316b76f7";
/** How large the picture is drawn, as a share of the screen's own pixels, and how many of its moments are taken; for a
    slower machine, less and less. */
const LEVELS = [[1, 1], [0.84, 1], [0.75, 0.8], [0.62, 0.7], [0.5, 0.6], [0.4, 0.5], [0.3, 0.5]];
/** The most pixels it is drawn at, whatever the screen. */
const MOST = 2560 * 1440;
/** What is drawn now is seen at the screen's next refresh: so many milliseconds on. */
const AHEAD = 14;
/** What one picture may cost before the film begins, in milliseconds, of the 41.7 there are. */
const MAY = 27;
/** The frames that cost the most. */
const HARDEST = [85, 125, 350, 372];
/** Has the browser fetch every file of the film again, past what it keeps. */
export async function anew(root) {
    const files = new Set(performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.startsWith(root) && /\.(js|css)(\?|$)/.test(name)));
    await Promise.allSettled([...files].map((file) => fetch(file, { cache: "reload" })));
}
const wait = () => new Promise((r) => setTimeout(r));
export class Show {
    canvas;
    #tell;
    #scoreAt;
    #stage;
    #film;
    /** All of the film is made, and its size is chosen. */
    #made = null;
    #whole = false;
    #share = 0;
    #pointer = { x: 0, y: 0, near: 0 };
    #follows = 0;
    #sound = null;
    #wanted = false;
    #playing = false;
    #waiting = false;
    /** In the window; and the page is the one being looked at. */
    #near = true;
    #seen = true;
    /** The place in the film, in seconds, at a time of the page's clock. */
    #place = 0;
    #since = 0;
    #drawn = -1;
    #turn = 0;
    #level = 0;
    /** When pictures were missed, and until when none counts: after a start, a jump or a change of size. */
    #misses = [];
    #steady = 0;
    /** Nothing moves, so the picture that stands is drawn as well as it can be, whatever that costs. */
    #fine = false;
    #settle;
    /** When a larger picture may be tried again, and how long the next failure puts that off, in milliseconds. */
    #climbs = 0;
    #patience = 4000;
    #size;
    #sight;
    #css = [0, 0];
    #closed = false;
    /** `root` is the folder of the film's files; `tell` hears of every change. Throws where WebGL2 is not to be had. */
    constructor(canvas, { root, frame = 0, tell = () => { } }) {
        this.canvas = canvas;
        this.#tell = tell;
        this.#scoreAt = new URL("score/deep.m4a", root).href;
        this.#place = frame / FPS;
        this.#stage = new Stage(canvas);
        this.#film = new Film(this.#stage.gl);
        this.#measure();
        this.#fit();
        this.#film.fetch(frame).then(() => this.#draw(this.frame, true), console.warn);
        this.#size = new ResizeObserver(() => {
            const [w, h] = this.#css;
            this.#measure();
            if (w === this.#css[0] && h === this.#css[1])
                return;
            this.#fit();
            this.#draw(this.frame, true);
        });
        this.#size.observe(canvas);
        this.#sight = new IntersectionObserver(([{ isIntersecting }]) => this.#see(isIntersecting && !document.hidden, isIntersecting), { threshold: 0.1 });
        this.#sight.observe(canvas);
        document.addEventListener("visibilitychange", this.#hide);
        canvas.addEventListener("pointermove", this.#point);
        canvas.addEventListener("pointerdown", this.#point);
        canvas.addEventListener("pointerleave", this.#gone);
        canvas.addEventListener("webglcontextlost", this.#lost);
        canvas.addEventListener("webglcontextrestored", this.#found);
    }
    get frame() {
        return Math.floor((this.#place * FPS + 1e-4) % FRAMES);
    }
    get playing() {
        return this.#playing;
    }
    get sound() {
        return this.#wanted;
    }
    /** For checks: the frame that stands, the second of the score that is heard, and how large the film is drawn. */
    get state() {
        const heard = this.#sound?.playing ? this.#sound.place(performance.now()) : null;
        return { drawn: this.#drawn, heard, size: [this.canvas.width, this.canvas.height], level: this.#level };
    }
    /** The picture that stands, as a WebP. */
    still(quality) {
        this.#draw(this.frame, true);
        return this.canvas.toDataURL("image/webp", quality);
    }
    #say() {
        this.#tell({ frame: Math.max(0, this.#drawn), playing: this.#playing, sound: this.#wanted, waiting: this.#waiting, made: this.#share });
    }
    // ---- How large ----
    #measure() {
        const { width, height } = this.canvas.getBoundingClientRect();
        const by = devicePixelRatio || 1;
        this.#css = [Math.max(16, Math.round(width * by)), Math.max(9, Math.round(height * by))];
    }
    #fit() {
        const [w, h] = this.#css;
        const k = LEVELS[this.#fine ? 0 : this.#level][0] * Math.min(1, Math.sqrt(MOST / (w * h)));
        const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
        if (this.canvas.width !== cw)
            this.canvas.width = cw;
        if (this.canvas.height !== ch)
            this.canvas.height = ch;
    }
    /** Makes the whole film ready, unseen, and chooses its size by what its hardest pictures cost. `told` hears how far it
        has come, 0 to 1. Asking twice is asking once. */
    ready(told = () => { }) {
        return (this.#made ??= this.#make((share) => {
            this.#share = share;
            if (this.#waiting)
                this.#say();
            told(share);
        }));
    }
    async #make(told) {
        const { gl } = this.#stage;
        const one = new Uint8Array(4);
        const unseen = (frame, moments) => {
            const began = performance.now();
            this.#stage.draw(this.#film, frame, undefined, moments, true);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
            return performance.now() - began;
        };
        await this.#film.ready((frame) => !this.#closed && unseen(frame, 1), told);
        for (let tries = 0; tries < 3 && !this.#closed; tries++) {
            let cost = 0;
            for (const frame of HARDEST) {
                cost = Math.max(cost, Math.min(...[1, 2, 3].map(() => unseen(frame, this.#moments(frame)))));
                await wait();
            }
            if (cost <= MAY || this.#level === LEVELS.length - 1)
                break;
            this.#level = this.#lower(cost);
            this.#fit();
        }
        this.#whole = true;
        this.#draw(this.frame, true);
    }
    #moments(frame) {
        return Math.max(3, Math.round(this.#film.moments(frame) * LEVELS[this.#fine ? 0 : this.#level][1]));
    }
    /** The level that a cost asks for, at least one down: a picture costs mostly by the pixel. */
    #lower(cost) {
        const want = LEVELS[this.#level][0] * Math.sqrt(MAY / cost) * 1.04;
        const found = LEVELS.findIndex(([k], n) => n > this.#level && k <= want);
        return found < 0 ? LEVELS.length - 1 : found;
    }
    /** A picture was missed. Two in a second, and the film is drawn smaller at once. What the graphics card says a picture
        took is no guide: it counts what other programs did meanwhile. */
    #missed(count, now) {
        if (now < this.#steady)
            return;
        this.#misses = [...this.#misses.filter((t) => now - t < 1000), ...Array(count).fill(now)];
        if (this.#misses.length < 2 || this.#level === LEVELS.length - 1)
            return;
        this.#resize(this.#level + 1, now);
        this.#climbs = now + this.#patience;
        this.#patience = Math.min(80_000, this.#patience * 2);
    }
    /** At a cut: a size larger, if nothing has been late since the last change. */
    #climb(now) {
        if (this.#level && now > this.#climbs && now > this.#steady + 700 && !this.#misses.some((t) => now - t < 2000))
            this.#resize(this.#level - 1, now);
    }
    #resize(level, now) {
        this.#level = level;
        this.#misses.length = 0;
        this.#steady = now + 250;
        this.#fit();
    }
    /** Once the film stands, the picture is drawn again at its best. */
    #rest() {
        clearTimeout(this.#settle);
        this.#settle = setTimeout(() => {
            if (this.#playing || this.#closed || this.#follows > performance.now())
                return;
            this.#sharpen(true);
            this.#draw(this.frame, true);
        }, 140);
    }
    #sharpen(fine) {
        clearTimeout(this.#settle);
        if (fine === this.#fine)
            return;
        this.#fine = fine;
        this.#fit();
    }
    // ---- The picture ----
    #draw(frame, again = false) {
        if (this.#closed || (frame === this.#drawn && !again))
            return true;
        if (!this.#film.has(frame))
            return false;
        if (this.#turn && !again) {
            const now = performance.now(), by = (frame - this.#drawn + FRAMES) % FRAMES;
            if (by > 1)
                this.#missed(by - 1, now);
            else if (CUTS.has(frame))
                this.#climb(now);
        }
        this.#stage.draw(this.#film, frame, this.#pointer, this.#moments(frame));
        this.#drawn = frame;
        this.#say();
        return true;
    }
    // ---- The viewer's pointer ----
    #point = (e) => {
        const { left, top, width, height } = this.canvas.getBoundingClientRect();
        this.#pointer = { x: ((e.clientX - left) / width) * 2 - 1, y: 1 - ((e.clientY - top) / height) * 2, near: 1 };
        this.#follow();
    };
    #gone = () => {
        this.#pointer = { ...this.#pointer, near: 0 };
        this.#follow();
    };
    /** Paused on the eye, the eye still looks: it is drawn for as long as it takes to come to rest. */
    #follow() {
        if (this.#playing || !this.#whole || !looks(this.frame) || this.#closed)
            return;
        const until = performance.now() + 900;
        const running = this.#follows > performance.now();
        this.#follows = until;
        if (running)
            return;
        this.#sharpen(false);
        const look = (now) => {
            if (this.#playing || this.#closed || !this.#seen)
                return;
            if (now > this.#follows)
                return this.#rest();
            this.#draw(this.frame, true);
            requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
    }
    // ---- Time ----
    /** Brings the place in the film up to `now`. */
    #keep(now) {
        const at = this.#sound?.playing ? this.#sound.place(now) : (this.#place + Math.max(0, now - this.#since) / 1000) % (FRAMES / FPS);
        this.#since = now;
        // What is heard is told in steps, and may seem to go back by a hair. The film does not.
        const back = (this.#place - at) * FPS;
        if (back > 0 && back < 12)
            return;
        this.#place = at;
    }
    #tick = (now) => {
        this.#turn = requestAnimationFrame(this.#tick);
        this.#keep(now + AHEAD);
        if (this.#draw(this.frame))
            return;
        // The scene of this frame is not made yet. The film waits for it, and the music with it.
        this.#waiting = true;
        this.#halt();
        this.#say();
    };
    /** Starts the clock from where the film stands. */
    #go() {
        if (this.#turn || !this.#seen || !this.#whole || this.#closed)
            return;
        this.#since = performance.now();
        this.#steady = this.#since + 400;
        this.#turn = requestAnimationFrame(this.#tick);
        void this.#music(!this.#sound?.loaded);
    }
    #halt() {
        if (this.#turn)
            cancelAnimationFrame(this.#turn);
        this.#turn = 0;
        this.#sound?.rest();
    }
    async play() {
        if (this.#playing)
            return;
        this.#playing = true;
        // Nothing is made while the film runs, so it begins when all of it is there.
        if (!this.#whole) {
            this.#waiting = true;
            this.#say();
            try {
                await this.ready();
            }
            catch (e) {
                this.#playing = this.#waiting = false;
                this.#made = null;
                this.#say();
                throw e;
            }
            this.#waiting = false;
        }
        if (!this.#playing || this.#closed)
            return;
        this.#say();
        // The first kick should be heard, so the film waits for the music a moment; not longer.
        if (this.#wanted && this.#sound)
            await Promise.race([this.#sound.ready(), new Promise((r) => setTimeout(r, 1200))]);
        if (!this.#playing || this.#closed)
            return;
        this.#sharpen(false);
        this.#go();
    }
    pause() {
        if (!this.#playing)
            return;
        if (this.#turn)
            this.#keep(performance.now());
        this.#playing = false;
        this.#halt();
        this.#rest();
        this.#say();
    }
    /** Brings the music in, if it is wanted: with the film as it starts, or where the `running` film has got to by then. */
    async #music(running) {
        const sound = this.#sound;
        if (!sound || !this.#wanted || !(await sound.ready()) || !this.#wanted || !this.#turn)
            return;
        await sound.start(() => (running && this.#keep(performance.now()), this.#place), running);
    }
    /** Turns the score on or off. Call it from the reader's own click. */
    hear(on, context) {
        if (on === this.#wanted)
            return;
        if (!on && this.#turn)
            this.#keep(performance.now());
        this.#wanted = on;
        if (on) {
            this.#sound ??= new Sound(this.#scoreAt, context);
            void this.#sound.ready();
            if (this.#turn)
                void this.#music(true);
        }
        else {
            this.#since = performance.now();
            this.#sound?.rest();
        }
        this.#say();
    }
    /** Goes to a frame. While `held`, the film stands on it and nothing is heard. */
    seek(frame, held = false) {
        this.#halt();
        if (!this.#playing && this.#whole)
            (this.#sharpen(false), this.#rest());
        this.#place = (((frame % FRAMES) + FRAMES) % FRAMES) / FPS;
        if (!this.#draw(this.frame))
            void this.#film.fetch(this.frame).then(() => this.#draw(this.frame));
        if (!held && this.#playing)
            this.#go();
        this.#say();
    }
    // ---- Sight ----
    #see(seen, near = this.#near) {
        this.#near = near;
        if (seen === this.#seen)
            return;
        if (!seen && this.#turn)
            this.#keep(performance.now());
        this.#seen = seen;
        if (!seen)
            this.#halt();
        else if (this.#playing)
            this.#go();
    }
    #hide = () => this.#see(this.#near && !document.hidden);
    #lost = (e) => {
        e.preventDefault();
        this.#halt();
    };
    #found = () => {
        if (this.#closed)
            return;
        this.#stage = new Stage(this.canvas);
        this.#film = new Film(this.#stage.gl);
        this.#made = null;
        this.#whole = false;
        this.#fit();
        void this.ready().then(() => this.#playing && this.#go());
    };
    close() {
        this.#halt();
        clearTimeout(this.#settle);
        this.#closed = true;
        this.#size.disconnect();
        this.#sight.disconnect();
        document.removeEventListener("visibilitychange", this.#hide);
        this.canvas.removeEventListener("webglcontextlost", this.#lost);
        this.canvas.removeEventListener("webglcontextrestored", this.#found);
        for (const [name, hear] of [["pointermove", this.#point], ["pointerdown", this.#point], ["pointerleave", this.#gone]])
            this.canvas.removeEventListener(name, hear);
        this.#sound?.close();
        this.#stage.gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
}
