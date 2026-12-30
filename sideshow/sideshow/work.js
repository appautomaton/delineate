// What a page's drawing is to the stage: a thing that moves by elapsed time and says when it is at rest.
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A value on a spring, stepped exactly, so that it moves alike at any rate. `hz` how quick, `zeta` how damped. */
export class Spring {
    x;
    v = 0;
    to;
    #w;
    #z;
    constructor(at, hz, zeta = 1) {
        this.x = this.to = at;
        this.#w = hz * Math.PI * 2;
        this.#z = Math.min(zeta, 0.9999);
    }
    step(dt) {
        const w = this.#w, z = this.#z, d = w * Math.sqrt(1 - z * z);
        const e = Math.exp(-z * w * dt), c = Math.cos(d * dt), s = Math.sin(d * dt);
        const x = this.x - this.to, b = (this.v + z * w * x) / d;
        this.x = this.to + e * (x * c + b * s);
        this.v = e * (this.v * c - ((this.v * z + w * x) * w * s) / d);
    }
    still(near) {
        if (Math.abs(this.x - this.to) > near || Math.abs(this.v) > near * 6)
            return false;
        this.x = this.to;
        this.v = 0;
        return true;
    }
}
