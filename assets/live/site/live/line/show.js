// One pen draws one line down the whole page, a little ahead of the reader, changing its medium at every work, and says
// when it comes up to one (site/live/works.ts wakes it). The scroll says how far it may go; the hand keeps its own speed on
// the way there, and never takes back what it drew.
//
// The line lies on one canvas, a little taller than the window, which lies in the page and moves on when the window nears
// its edge. Nothing runs while nothing moves.
import { beat } from "../pace.js?316b76f7";
import { box } from "../place.js?316b76f7";
import { STEP } from "./path.js?316b76f7";
import { Ribbon } from "./ribbon.js?316b76f7";
import { route } from "./route.js?316b76f7";
import { toolbox } from "./tools.js?316b76f7";
// The hand's speed, px a second: at least the first, at most the last, and between them so many times the way to go.
const SPEED = { least: 90, most: 5200, eager: 4.2 };
// How far down the window the line is drawn to, as a share of its height.
const DOWN = 0.66;
// How many windows behind the reader the hand may fall before it leaves out what nobody is there to see drawn.
const BEHIND = 2.5;
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Where the works are stacked under their words.
const beside = matchMedia("(min-width: 64rem)");
const find = (selector) => document.querySelector(selector);
// The line and how far the hand has come along it. `reach` is the furthest down it has been by each step, so a scroll
// position finds its place on it even where the line turns back.
class Run {
    walk;
    stretches;
    touches;
    #reach;
    head;
    constructor({ walk, stretches, touches }, head) {
        [this.walk, this.stretches, this.touches] = [walk, stretches, touches];
        let far = -Infinity;
        this.#reach = walk.steps.map((p) => (far = Math.max(far, p.y)));
        this.head = Math.min(head, walk.length);
    }
    get done() {
        return this.head >= this.walk.length;
    }
    /** How far to draw it. The line thins towards the hand, and once the hand has gone it no longer does. */
    get shown() {
        return this.done ? this.head + 100 : this.head;
    }
    /** Takes the head on for `dt` seconds towards where the line reaches down to `place`, and says whether it moved. It is
        never left further behind than `most`. */
    follow(place, dt, most) {
        let [lo, hi] = [0, this.#reach.length - 1];
        while (lo < hi) {
            const m = (lo + hi + 1) >> 1;
            if (this.#reach[m] <= place)
                lo = m;
            else
                hi = m - 1;
        }
        const aim = lo === this.#reach.length - 1 ? this.walk.length : lo * STEP;
        const gap = aim - this.head;
        if (gap <= 0)
            return false;
        if (calm || gap < 0.5)
            this.head = aim;
        else if (gap > most)
            this.head = aim - most;
        else
            this.head += Math.min(gap, Math.max(SPEED.least, Math.min(gap * SPEED.eager, SPEED.most)) * dt);
        return true;
    }
    tip() {
        const step = this.walk.steps[Math.min(this.walk.steps.length - 1, Math.round(this.head / STEP))];
        return { ...step, hand: this.stretches.findLast((s) => s.from <= this.head)?.hand ?? this.stretches[0].hand };
    }
}
/** Lays the line over the page. `font` resolves to the family its letters are set in, once that has loaded; `met` is told
    of each work the line has come up to, by its name in `data-work`, and where. */
export function mountLine(font, met) {
    const work = find("#work");
    const sheet = Object.assign(document.createElement("div"), { id: "line-sheet" });
    const canvas = Object.assign(document.createElement("canvas"), { id: "line" });
    canvas.setAttribute("aria-hidden", "true");
    sheet.append(canvas);
    const page = new Ribbon(canvas);
    const { element: pen, take } = toolbox();
    document.body.append(sheet, pen);
    let run = null;
    let told = 0; // how many of the works it has come to have been told of
    let [width, screen] = [0, 0];
    let top = -Infinity; // where the canvas starts
    let drawn = -1; // how far along it was last drawn, or -1 where that is out of date
    const measure = () => {
        [width, screen] = [root.clientWidth, innerHeight];
        const art = (name) => box(find(`[data-work="${name}"]`));
        const [low, ...others] = rows([...work.querySelectorAll(".small > .work")]);
        const places = {
            width, margin: parseFloat(getComputedStyle(work).getPropertyValue("padding-left")), stacked: !beside.matches,
            call: box(find(".call")), cut: art("cut"), low, assembly: art("assembly"), cabinet: art("cabinet"),
            rows: others, garden: box(find("#garden > span")),
        };
        run = new Run(route(places), run?.head ?? 0);
        page.resize(width, Math.round(screen * 1.7));
        page.lay(run.walk.ribs, run.stretches);
        top = -Infinity;
        told = 0;
    };
    const due = beat();
    let asked = 0;
    let then = 0;
    let moving = false;
    let tilt = 0;
    const wake = () => {
        asked ||= requestAnimationFrame(frame);
    };
    // The line is drawn on the beat. The pen is only moved, so it is moved on every frame and keeps to the line as the
    // page scrolls under it.
    const frame = (now) => {
        asked = 0;
        if (!run)
            return;
        const y = scrollY;
        const onBeat = due(now);
        const dt = Math.min(0.05, then ? (now - then) / 1000 : 1 / 60);
        if (onBeat) {
            then = now;
            moving = y > 24 && run.follow(y + screen * DOWN, dt, screen * BEHIND);
            for (; told < run.touches.length && run.touches[told].s <= run.head; told++) {
                const { name, x, y } = run.touches[told];
                met(name, x, y);
            }
            if (y < top + screen * 0.1 || y > top + screen * 0.6) {
                top = Math.max(0, Math.round(y - screen * 0.35));
                page.move(top);
                drawn = -1;
            }
            if (run.shown !== drawn)
                page.draw((drawn = run.shown));
        }
        if (run.head) {
            const at = run.tip();
            // It is put down once it has drawn the rule under the last title.
            pen.classList.toggle("on", !run.done);
            take(at.hand);
            if (onBeat)
                tilt += (at.tx * 7 - tilt) * (1 - Math.exp(-dt * 9));
            pen.style.transform = `translate(${at.x}px, ${at.y - y}px) rotate(${tilt.toFixed(2)}deg)`;
        }
        if (moving || !onBeat)
            wake();
        else
            then = 0;
    };
    const again = () => {
        measure();
        wake();
    };
    const redraw = () => {
        drawn = -1;
        wake();
    };
    const relight = () => {
        page.light(root.dataset.theme === "night");
        redraw();
    };
    page.found = redraw;
    relight();
    again();
    // The works make room for themselves as they load, a few at a time; the line is laid again once they are still.
    let wait = 0;
    let laid = "";
    const settle = () => {
        const now = `${innerWidth} ${innerHeight} ${work.offsetHeight}`;
        if (now === laid)
            return;
        laid = now;
        clearTimeout(wait);
        wait = setTimeout(again, 160);
    };
    new ResizeObserver(settle).observe(work);
    addEventListener("resize", settle);
    addEventListener("scroll", wake, { passive: true });
    new MutationObserver(relight).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    font.then((family) => {
        page.letters(family);
        redraw();
    }, () => { }); // without the font that stretch is left blank
}
// The small works as they fell into rows: those of one pair are side by side where there is room, and one under the other
// where there is not.
function rows(works) {
    const found = [];
    for (const el of works) {
        const all = box(el);
        const art = el.querySelector("[data-work]");
        const row = found.at(-1);
        const mine = { name: art.dataset.work, box: box(art) };
        if (row && all.y < row.bottom && mine.box.x > row.works.at(-1).box.r) {
            row.works.push(mine);
            row.bottom = Math.max(row.bottom, all.b);
        }
        else
            found.push({ top: all.y, bottom: all.b, works: [mine] });
    }
    return found;
}
