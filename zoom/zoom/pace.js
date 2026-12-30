// Keeps the fall smooth on whatever it runs on: when a frame costs the GPU too much, the painting is drawn a little
// less finely, before any frame is late; when there is room again, it is drawn finely again.
/** The least of its full size a side is drawn at. */
const LEAST = 0.45;
export class Governor {
    /** How finely to draw, from LEAST to 1. */
    fine = 1;
    #cost = null;
    #still = 0;
    #good = 0;
    #late = 0;
    #patience = 3;
    #raised = Infinity;
    /** Told of each frame: seconds since the one before, seconds one may take, and the GPU's milliseconds, if known.
        Returns true when `fine` has changed. */
    frame(dt, may, cost) {
        this.#still += dt;
        this.#raised += dt;
        this.#late = this.#late * 0.86 + (dt > may * 1.5 ? 1 : 0);
        const budget = may * 1000;
        // One dear frame is no matter; a run of them is.
        this.#cost = cost === null ? null : this.#cost === null ? cost : this.#cost * 0.92 + cost * 0.08;
        const heavy = this.#cost !== null && this.#cost > budget * 0.8;
        // Without a clock on the GPU, only lateness tells.
        const slow = this.#late > 2.4;
        if ((heavy || slow) && this.#still > 0.6 && this.fine > LEAST) {
            // One that was raised and at once was too much is not tried again so soon.
            if (this.#raised < 2.5)
                this.#patience = Math.min(60, this.#patience * 2);
            const by = heavy ? Math.sqrt((budget * 0.6) / this.#cost) : 0.82;
            return this.#to(this.fine * Math.min(0.92, Math.max(0.7, by)));
        }
        this.#good = this.#late < 0.6 && (this.#cost === null || this.#cost < budget * 0.52) ? this.#good + dt : 0;
        if (this.fine < 1 && this.#good > this.#patience) {
            this.#raised = 0;
            return this.#to(this.fine * 1.15);
        }
        return false;
    }
    #to(fine) {
        const next = Math.min(1, Math.max(LEAST, fine));
        this.#still = this.#good = this.#late = 0;
        this.#cost = null;
        if (Math.abs(next - this.fine) < 0.01)
            return false;
        this.fine = next > 0.97 ? 1 : next;
        return true;
    }
}
