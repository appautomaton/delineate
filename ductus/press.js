// How the letters of a word answer a hand. The nearer one is to it, the heavier: it swells at once, and lets go more slowly.
// Its serifs come out a little after, and stand a good while once the hand has gone, so that a pass leaves a trail of letters
// thin again on their slabs. Lengths are in thousandths of an em, and times in seconds.
// How far a hand is felt past the body of a letter, along the line and across it.
const ALONG = 330;
const ACROSS = 300;
/** The middle of the lower case over its baseline, and how far from it a hand is still full on the line. */
const MIDDLE = 250;
const BODY = 230;
/** How far the letters beside it feel a press that goes along by itself, in letters. */
const BESIDE = 0.95;
// How quickly things come and go: each on a spring that never swings, nine tenths of the way there in about 3.9 over this.
const SWELL = 26;
const THIN = 7.5;
const GROW = 10;
const SHRINK = 4.6;
/** How hard a letter is pressed before its serifs come, and how long they then stay. Once out they are held by less, for they
    move the letter a little from under the hand, and would else come and go for ever at the edge of it. */
const HARD = 0.42;
const HELD = 0.25;
const STAY = 1.9;
/** Going in, they make for a place a little inside the letter, so as to be gone and not to linger as a knob on its foot. */
const INSIDE = -0.1;
const bell = (d) => Math.exp(-d * d);
/** Moves `at[i]`, going at `speed[i]`, on towards `to`; says whether it is still under way. */
function spring(at, speed, i, to, rate, dt) {
    const off = at[i] - to, push = (speed[i] + rate * off) * dt, left = Math.exp(-rate * dt);
    at[i] = to + (off + push) * left;
    speed[i] = (speed[i] - rate * push) * left;
    if (Math.abs(at[i] - to) > 1.5e-3 || Math.abs(speed[i]) > 0.01)
        return true;
    at[i] = to;
    speed[i] = 0;
    return false;
}
export class Press {
    word;
    /** How hard each letter is pressed, to be told anew before each move. */
    #near;
    #swelling;
    #growing;
    #stay;
    constructor(word) {
        this.word = word;
        this.#near = new Float32Array(word.length);
        this.#swelling = new Float32Array(word.length);
        this.#growing = new Float32Array(word.length);
        this.#stay = new Float32Array(word.length);
    }
    /** A hand has gone from one place to another: x from where the lines begin, y down from the first baseline, with `leading`
        from one to the next. Each letter feels it where it came nearest, so none is passed over by a quick one. */
    hand(x0, y0, x1, y1, leading) {
        const { x, width, line, length } = this.word;
        const dx = x1 - x0, dy = y1 - y0, way = dx * dx + dy * dy;
        for (let i = 0; i < length; i++) {
            const mx = x[i] + width[i] / 2, my = line[i] * leading - MIDDLE;
            const t = way ? Math.max(0, Math.min(1, ((mx - x0) * dx + (my - y0) * dy) / way)) : 1;
            const along = Math.max(0, Math.abs(x0 + dx * t - mx) - width[i] * 0.3), across = Math.max(0, Math.abs(y0 + dy * t - my) - BODY);
            this.#feel(i, bell(along / ALONG) * bell(across / ACROSS));
        }
    }
    /** A press goes along the word by itself, `at` so many letters from the first. */
    stroll(at, strength) {
        for (let i = 0; i < this.word.length; i++)
            this.#feel(i, strength * bell((i - at) / BESIDE));
    }
    #feel(i, near) {
        this.#near[i] = Math.max(this.#near[i], near);
    }
    /** Moves every letter on by `dt`, and says whether any is still under way. */
    move(dt) {
        const { weight, serif, length } = this.word;
        let moving = false;
        for (let i = 0; i < length; i++) {
            const near = this.#near[i];
            this.#near[i] = 0;
            if (near > (this.#stay[i] > 0 ? HELD : HARD))
                this.#stay[i] = STAY;
            else if (this.#stay[i] > 0) {
                this.#stay[i] -= dt;
                moving = true;
            }
            const out = this.#stay[i] > 0;
            if (spring(weight, this.#swelling, i, near, near > weight[i] ? SWELL : THIN, dt))
                moving = true;
            if (!out && !serif[i])
                continue;
            if (spring(serif, this.#growing, i, out ? 1 : INSIDE, out ? GROW : SHRINK, dt))
                moving = true;
            if (serif[i] <= 0)
                serif[i] = this.#growing[i] = 0;
        }
        this.word.set();
        return moving;
    }
    /** Takes over from another side's letters where they are, each from the one that stands at its place in the word. */
    take(from) {
        const { length } = this.word, last = from.word.length - 1;
        for (let i = 0; i < length; i++) {
            const k = length > 1 ? Math.round((i * last) / (length - 1)) : 0;
            this.word.weight[i] = from.word.weight[k];
            this.word.serif[i] = from.word.serif[k];
            this.#swelling[i] = from.#swelling[k];
            this.#growing[i] = from.#growing[k];
            this.#stay[i] = from.#stay[k];
        }
        this.word.set();
    }
    /** The widest a line of the word gets under a hand, with every serif out. */
    widest() {
        const { word } = this, { weight, serif, x, width, line, length } = word;
        let widest = 0;
        for (let i = 0; i < length; i++) {
            weight.fill(0);
            serif.fill(1);
            word.set();
            // The letters move as they swell, and are pressed again where they come to.
            for (let again = 0; again < 3; again++) {
                const at = x[i] + width[i] / 2, y = line[i] * 1000 - MIDDLE;
                this.hand(at, y, at, y, 1000);
                weight.set(this.#near);
                this.#near.fill(0);
                widest = Math.max(widest, word.set());
            }
        }
        weight.fill(0);
        serif.fill(0);
        word.set();
        return widest;
    }
}
