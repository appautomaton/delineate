// The fall itself: where the eye is, how fast it goes, when a frame is drawn, and which worlds are kept painted.
//
// Nothing is drawn that would look the same as what is there: a paused fall whose pointer has come to rest asks for no
// frame, and neither does one that is off the screen, covered, or in a hidden tab. Worlds are painted before the eye
// comes to them, whichever way it goes, and given back when it is well past.
import { Camera } from "./camera.js?316b76f7";
import { clamp } from "./paint/colour.js?316b76f7";
import { Governor } from "./pace.js?316b76f7";
import { Stage } from "./stage.js?316b76f7";
/** Octaves a second, left to itself. */
export const PACE = 0.2;
const SLACK = 3.5;
// The day turns to night in this many seconds.
const DUSK = 1.6;
const LEAN = 16;
export class Fall {
    camera;
    stage;
    #o;
    #worker;
    #asked = new Map();
    /** Octaves along the round, counted on for ever. */
    at;
    time = 0;
    frames = 0;
    playing;
    /** Set from outside: whether anyone can see it. */
    #seen = true;
    #night;
    #toNight;
    #push = 0;
    #held = 0;
    #lean = [0, 0];
    #toLean = [0, 0];
    #frame = 0;
    #then = 0;
    #due = 0;
    #way = 1;
    #to = null;
    #glide = 0;
    #stale = true;
    #governor = new Governor();
    constructor(o) {
        this.#o = o;
        this.camera = new Camera(o.worlds);
        this.stage = new Stage(o.canvas, { ragged: o.ragged });
        this.at = o.at ?? 0;
        this.playing = !o.still;
        this.#night = this.#toNight = o.night ? 1 : 0;
        this.#worker = new Worker(new URL("./worlds/worker.js?316b76f7", import.meta.url), { type: "module" });
        this.#worker.onmessage = ({ data: { id, painting } }) => {
            this.stage.lay(id, painting);
            for (const done of this.#asked.get(id) ?? [])
                done();
            this.#asked.delete(id);
            // One made ahead of need changes nothing yet.
            if (this.#near().includes(id))
                this.#stale = true;
            this.wake();
        };
        this.fit();
        document.addEventListener("visibilitychange", this.#look);
        o.canvas.addEventListener("webglcontextlost", this.#lost);
        o.canvas.addEventListener("webglcontextrestored", this.#found);
    }
    // The browser may take the GPU away, and give it back.
    #lost = (e) => {
        e.preventDefault();
        this.#rest();
    };
    #found = () => {
        this.stage.remake();
        this.#asked.clear();
        this.#stale = true;
        this.wake();
    };
    /** Takes the canvas's size from the page. */
    fit() {
        const { clientWidth: w, clientHeight: h } = this.#o.canvas;
        if (!w || !h)
            return;
        const most = this.#o.most ?? 3_400_000;
        const fine = Math.min(devicePixelRatio, 2, Math.sqrt(most / (w * h)));
        this.stage.size(w * fine, h * fine);
        this.camera.fit(w / h);
        this.#stale = true;
        this.wake();
    }
    /** The worlds in sight from here, the one the eye is in first. */
    #near() {
        const root = this.camera.root(this.at, [0, 0]);
        return [0, 1, 2].map((i) => this.camera.world(root + i).id);
    }
    /** Has what will be wanted painted, and gives back what will not. */
    #tend() {
        const root = this.camera.root(this.at, [0, 0]);
        const { t } = this.camera.shot(root, this.at, [0, 0]);
        // The one behind is kept, for one may turn round; the one after the next two is begun halfway.
        const want = [0, 1, 2, -1];
        if (this.#way > 0 && t > 0.4)
            want.push(3);
        if (this.#way < 0 && t < 0.6)
            want.push(-2);
        const ids = new Set(want.map((i) => this.camera.world(root + i).id));
        for (const id of ids)
            void this.#paint(id);
        for (const id of this.stage.laid)
            if (!ids.has(id))
                this.stage.drop(id);
    }
    /** Resolves once every world in sight is painted; or, for the first look, once the one the eye is in is. */
    async ready(first = false) {
        await Promise.all(this.#near().slice(0, first ? 1 : 3).map((id) => this.#paint(id)));
    }
    #paint(id) {
        if (this.stage.has(id))
            return Promise.resolve();
        return new Promise((done) => {
            const waiting = this.#asked.get(id);
            if (waiting)
                return void waiting.push(done);
            this.#asked.set(id, [done]);
            this.#worker.postMessage(id);
        });
    }
    #look = () => {
        if (document.hidden)
            this.#rest();
        else
            this.wake();
    };
    set seen(seen) {
        this.#seen = seen;
        if (seen)
            this.wake();
        else
            this.#rest();
    }
    #rest() {
        cancelAnimationFrame(this.#frame);
        this.#frame = 0;
        this.#then = 0;
    }
    /** How many times its own pace it falls at, left to itself. It comes to a new speed gently; what moves in the worlds
        keeps its own time. */
    quick = 1;
    #quick = 1;
    // How much of its own time runs: all of it, or, at rest, none. It comes to a stop, and sets off again, gently.
    #run = 1;
    #resting = false;
    /** Has it come to rest where it is, still playing, or go on from there. */
    set resting(on) {
        this.#resting = on;
        this.wake();
    }
    play(on = !this.playing) {
        this.playing = on;
        this.#push = 0;
        this.#to = null;
        this.wake();
    }
    /** A push forward or back, in octaves a second, that dies away. */
    push(by) {
        this.#to = null;
        if (this.#o.calm)
            return this.move(by / 3.2);
        this.#push = clamp(this.#push + by, -5, 5);
        this.wake();
    }
    /** Goes to the opening of the next world, or of the one before. */
    step(by) {
        const { camera } = this;
        const lap = Math.floor((this.#to ?? this.at) / camera.round);
        const into = (this.#to ?? this.at) - lap * camera.round;
        const next = by > 0 ? camera.starts.find((s) => s > into + 0.05) : camera.starts.filter((s) => s < into - 0.05).at(-1) ?? camera.starts.at(-2) - camera.round;
        this.#push = 0;
        if (this.#o.calm) {
            this.at = lap * camera.round + next;
            this.#stale = true;
        }
        else {
            if (this.#to === null)
                this.#glide = 0;
            this.#to = lap * camera.round + next;
        }
        this.wake();
    }
    /** Moves with the hand. */
    move(by) {
        this.#to = null;
        this.#way = Math.sign(by) || this.#way;
        this.at += by;
        this.#stale = true;
        this.wake();
    }
    hold(speed) {
        this.#to = null;
        this.#held = speed;
        this.wake();
    }
    lean(x, y) {
        if (this.#o.calm)
            return;
        this.#toLean = [clamp(x, -1, 1) * LEAN, clamp(y, -1, 1) * LEAN * 0.6];
        this.wake();
    }
    night(on, now = false) {
        this.#toNight = on ? 1 : 0;
        if (now || this.#o.calm)
            this.#night = this.#toNight;
        this.#stale = true;
        this.wake();
    }
    get moving() {
        return (this.playing && (!this.#resting || this.#run > 0)) || this.#push !== 0 || this.#held !== 0 || this.#to !== null || this.#night !== this.#toNight || this.#lean[0] !== this.#toLean[0] || this.#lean[1] !== this.#toLean[1];
    }
    wake = () => {
        if (this.#frame || !this.#seen || document.hidden || (!this.moving && !this.#stale))
            return;
        this.#frame = requestAnimationFrame(this.#tick);
    };
    #tick = (now) => {
        this.#frame = 0;
        const { rate, busy } = this.#o;
        const step = rate ? 1000 / rate : document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60;
        if (step && now + SLACK < this.#due)
            return this.wake();
        if (busy?.() && !this.#stale) {
            this.#then = 0;
            return this.wake();
        }
        this.#due = this.#due > now - step ? this.#due + step : now + step;
        const gone = this.#then ? (now - this.#then) / 1000 : 0;
        this.#then = now;
        this.#step(gone ? Math.min(0.05, gone) : 1 / 60);
        if (gone && this.#governor.frame(Math.min(0.25, gone), this.#every(gone), this.stage.cost))
            this.stage.fine = this.#governor.fine;
        this.draw();
        if (this.moving)
            this.wake();
        else
            this.#then = 0;
    };
    // How long a frame may take: a sixtieth, or, at every refresh, what a refresh has lately been.
    #refresh = 1 / 60;
    #every(gone) {
        if (this.#o.rate)
            return 1 / this.#o.rate;
        if (document.documentElement.dataset.pace !== "full")
            return 1 / 60;
        this.#refresh = Math.max(1 / 240, Math.min(1 / 60, gone < this.#refresh ? gone : this.#refresh * 1.002));
        return this.#refresh;
    }
    #step(dt) {
        // The eye waits at the edge of a world that is not painted yet.
        const from = this.at;
        if (this.playing) {
            const run = this.#run + ((this.#resting ? 0 : 1) - this.#run) * (1 - Math.exp(-2.6 * dt));
            this.#run = this.#resting && run < 0.01 ? 0 : run;
            this.time += dt * this.#run;
            this.#quick += (this.quick - this.#quick) * (1 - Math.exp(-3 * dt));
            this.at += (this.#o.pace ?? PACE) * this.#quick * this.#run * this.#breath() * dt;
        }
        this.at += (this.#push + this.#held) * dt;
        if (this.#to !== null) {
            const left = this.#to - this.at;
            // It sets off gently, and arrives gently.
            this.#glide = Math.min(this.#glide + 2.6 * dt, Math.max(0.12, Math.min(2.6, Math.abs(left) * 1.7)));
            const by = Math.sign(left) * Math.min(Math.abs(left), this.#glide * dt);
            this.at += by;
            if (Math.abs(this.#to - this.at) < 1e-4) {
                this.at = this.#to;
                this.#to = null;
            }
        }
        const by = this.at - from;
        if (by)
            this.#way = Math.sign(by);
        if (Math.abs(by) > 1.2 * dt && !this.#near().every((id) => this.stage.has(id))) {
            this.at = from;
            this.#push *= 0.9;
        }
        this.#push *= Math.exp(-3.2 * dt);
        if (Math.abs(this.#push) < 0.004)
            this.#push = 0;
        const toward = 1 - Math.exp(-5 * dt);
        for (const i of [0, 1]) {
            this.#lean[i] += (this.#toLean[i] - this.#lean[i]) * toward;
            if (Math.abs(this.#lean[i] - this.#toLean[i]) < 0.02)
                this.#lean[i] = this.#toLean[i];
        }
        const dusk = dt / DUSK;
        this.#night = this.#night < this.#toNight ? Math.min(this.#toNight, this.#night + dusk) : Math.max(this.#toNight, this.#night - dusk);
    }
    /** Left to itself the fall slows as a world opens round it, and gathers again on the way to the next. */
    #breath() {
        const { camera } = this;
        const into = this.at - Math.floor(this.at / camera.round) * camera.round;
        let near = Infinity;
        for (const start of camera.starts)
            near = Math.min(near, Math.abs(into - start - 0.35));
        return 1.12 - 0.66 * Math.exp(-((near / 0.75) ** 2));
    }
    /** Draws what there is to see now. */
    draw() {
        this.#stale = false;
        const n = this.#night;
        this.stage.draw(this.camera, this.at, n * n * (3 - 2 * n), this.time, this.#lean);
        this.frames++;
        this.#tend();
        this.#o.onFrame?.(this);
    }
    destroy() {
        this.#rest();
        this.#worker.terminate();
        document.removeEventListener("visibilitychange", this.#look);
        this.#o.canvas.removeEventListener("webglcontextlost", this.#lost);
        this.#o.canvas.removeEventListener("webglcontextrestored", this.#found);
        this.stage.destroy();
    }
}
