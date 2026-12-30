// How the eye moves. A real eye does not glide: it jumps, in a twentieth of a second, goes a hair too far, comes back,
// and then holds still, with only a slow drift and now and then a jump too small to notice. The pupil is slower than
// that: it closes in a fifth of a second and takes more than half of one to open.
import { FPS } from "./score.js?316b76f7";
/** How far through a jump of so many degrees the eye is, so many seconds after it began. */
function jump(after, degrees) {
    const takes = 0.024 + 0.0024 * degrees, over = 0.045;
    if (after <= 0)
        return 0;
    if (after >= takes)
        return 1 + over * Math.exp(-(after - takes) / 0.032);
    const s = after / takes;
    return s * s * s * (10 - 15 * s + 6 * s * s) * (1 + over);
}
/** The eye is never quite still. */
const drift = (s, k) => 0.16 * Math.sin(s * 2.1 + k * 4) + 0.1 * Math.sin(s * 3.7 + k * 9 + 1);
/** Where a written run of glances has it at this frame. */
export function glances(list, frame) {
    let [, x, y] = list[0];
    for (const [at, tx, ty] of list.slice(1)) {
        const by = jump((frame - at) / FPS, Math.hypot(tx - x, ty - y));
        if (by <= 0)
            break;
        x += (tx - x) * by;
        y += (ty - y) * by;
    }
    return { x: x + drift(frame / FPS, 0), y: y + drift(frame / FPS, 1) };
}
/** As far as it turns to a pointer at the edge of the picture. */
const FAR = [24, 11];
// The one thing in the film that lives in real time. What the eye does is a list of jumps with the moment each began, so
// it is the same at thirty pictures a second or a hundred and twenty. There is one viewer, so there is one of these: the
// scene that follows goes on from it.
class Living {
    #from = { x: 0, y: 0 };
    #to = { x: 0, y: 0 };
    #began = -1;
    #now = -1;
    #frame = -1;
    #asked = -1;
    #pupil = 2.4;
    #last = null;
    #here = { x: 0, y: 0, pupil: 2.4 };
    #held = 0;
    #at(now) {
        const by = jump(now - this.#began, Math.hypot(this.#to.x - this.#from.x, this.#to.y - this.#from.y));
        return { x: this.#from.x + (this.#to.x - this.#from.x) * by, y: this.#from.y + (this.#to.y - this.#from.y) * by };
    }
    /** Whether it is in the middle of a jump: then a picture needs more moments. */
    get quick() { return this.#held > 0 && performance.now() / 1000 - this.#began < 0.1; }
    /** `film` is what it would do alone at this moment. */
    look({ t, pointer }, film) {
        const fresh = t <= this.#asked || Math.floor(t) !== Math.floor(this.#asked);
        this.#asked = t;
        if (fresh)
            this.#step(t, pointer, film);
        if (this.#held <= 0)
            return film;
        // Within one picture the shutter is open for half of the way it has come since the last.
        const seen = (t - Math.floor(t)) / 0.5, a = this.#last ?? this.#here, b = this.#here, s = 0.5 + 0.5 * Math.min(1, seen), w = this.#held;
        const mix = (from, to) => from + (to - from) * s;
        return { x: film.x + (mix(a.x, b.x) - film.x) * w, y: film.y + (mix(a.y, b.y) - film.y) * w, pupil: film.pupil + (mix(a.pupil, b.pupil) - film.pupil) * w };
    }
    #step(t, { x, y, near }, film) {
        const now = performance.now() / 1000, since = now - this.#now, moved = (Math.floor(t) - this.#frame) / FPS;
        // Shown a frame out of its turn, or after a rest: be where it would have come to.
        const still = this.#now < 0 || since > 0.25 || moved < 0 || moved > since + 0.09;
        this.#now = now;
        this.#frame = Math.floor(t);
        const there = { x: x * FAR[0], y: y * FAR[1] }, seen = near > 0 ? 1 : 0;
        // The nearer to the eye itself, the wider it opens: it is looking at someone.
        const close = near * (1 - 0.45 * Math.min(1, Math.hypot(x, y))), wide = 2.5 + 0.55 * close;
        if (still) {
            this.#held = seen;
            this.#from = this.#to = there;
            this.#began = now - 1;
            this.#pupil = wide;
            this.#last = null;
            this.#here = { ...there, pupil: wide };
            return;
        }
        if (seen && this.#held <= 0) {
            this.#from = this.#to = { x: film.x, y: film.y };
            this.#began = now - 1;
            this.#pupil = film.pupil;
            this.#here = { ...film };
        }
        this.#held = seen ? 1 : Math.max(0, this.#held - since / 0.35);
        const at = this.#at(now), off = Math.hypot(there.x - at.x, there.y - at.y);
        if (seen) {
            // Far off: jump, but not before the last jump is over. Near: follow, as one follows a slow thing.
            if (off > 2.2 && now - this.#began > 0.11) {
                this.#from = at;
                this.#to = there;
                this.#began = now;
            }
            else if (now - this.#began > 0.09) {
                const by = 1 - Math.exp(-since / 0.07);
                const dx = (there.x - this.#to.x) * by, dy = (there.y - this.#to.y) * by;
                this.#from = { x: this.#from.x + dx, y: this.#from.y + dy };
                this.#to = { x: this.#to.x + dx, y: this.#to.y + dy };
            }
            this.#pupil += (wide - this.#pupil) * (1 - Math.exp(-since / (wide > this.#pupil ? 0.28 : 0.11)));
        }
        this.#last = this.#here;
        const p = this.#at(now);
        this.#here = { x: p.x + drift(now, 0), y: p.y + drift(now, 1), pupil: this.#pupil + 0.05 * Math.sin(now * 5.1) + 0.03 * Math.sin(now * 8.3) };
    }
}
export const living = new Living();
