// Time in the cabinet. An opening is drawn only while something in it moves; when all of them are still, or none is on
// the screen, no frame is asked for at all. Things that answer the reader are drawn 60 times a second, or on every
// refresh where the reader has asked for it (data-pace="full" on the root), and move by the time that has passed.
// What a refresh may come early by, in ms, without its frame being skipped.
const SLACK = 3.5;
const root = document.documentElement;
export class Keeper {
    #awake = new Set();
    #asked = 0;
    #then = 0;
    #due = 0;
    // On a slow machine a moving thing is drawn a little coarser, and sharp again once it is still.
    #fine = 1;
    #late = 0;
    /** Frames drawn since the page opened, for measuring. */
    frames = 0;
    wake(opening) {
        this.#awake.add(opening);
        this.#ask();
    }
    /** An opening has come onto the screen or left it. */
    seen(opening, onscreen) {
        opening.onscreen = onscreen;
        if (onscreen && (opening.stale || this.#awake.has(opening)))
            this.wake(opening);
    }
    forget(opening) {
        this.#awake.delete(opening);
    }
    #ask() {
        if (this.#asked)
            return;
        for (const o of this.#awake)
            if (o.onscreen) {
                this.#asked = requestAnimationFrame(this.#frame);
                return;
            }
        this.#then = 0;
        // It kept up all the while, so next time it may try a little finer.
        if (this.#late < 0.02)
            this.#fine = Math.min(1, this.#fine * 1.12);
    }
    #frame = (now) => {
        this.#asked = 0;
        const ms = root.dataset.pace === "full" ? 0 : 1000 / 60;
        if (ms && now + SLACK < this.#due)
            return this.#ask();
        this.#due = this.#due > now - ms ? this.#due + ms : now + ms;
        const gone = this.#then ? now - this.#then : 1000 / 60;
        this.#then = now;
        this.frames++;
        this.#pace(gone);
        const dt = Math.min(0.05, gone / 1000);
        for (const o of this.#awake) {
            if (!o.onscreen)
                continue;
            const moved = o.step(dt);
            if (moved)
                o.paint(this.#fine);
            else {
                if (o.stale || o.coarse)
                    o.paint(1);
                this.#awake.delete(o);
            }
        }
        this.#ask();
    };
    #pace(gone) {
        if (gone > 200)
            return;
        this.#late = this.#late * 0.92 + (gone > 24 ? 0.08 : 0);
        if (this.#late > 0.55 && this.#fine > 0.5) {
            this.#fine *= 0.8;
            this.#late = 0;
        }
    }
}
