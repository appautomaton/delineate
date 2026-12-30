// Assembly as another page shows it: a small sheet on which a few hands build a miniature of Assembly's first
// screen, rest, clear it, and build it again, for as long as the sheet is in view. delineate's page mounts it:
//
//   import("./assembly/show.js?316b76f7").then(({ mount }) => mount(document.querySelector("[data-assembly]")));
//
// The sheet brings its own stylesheets and markup, from beside this module; it takes its paper, ink and crayons
// from the page around it, so it keeps that page's light.
import { Clock } from "./hand/clock.js?316b76f7";
import { Crew } from "./hand/crew.js?316b76f7";
import { Hand } from "./hand/hand.js?316b76f7";
import { Marks } from "./hand/marks.js?316b76f7";
import { stage as stageSpace } from "./hand/space.js?316b76f7";
const COLOURS = ["blue", "red", "ochre", "green", "violet", "rust"].map((c) => `var(--c-${c})`);
const NAMES = ["grid-01", "type-02", "wax-03", "ink-04", "copy-05", "draw-06"];
// A small sheet's hands keep to its scale: a little quicker over shorter distances.
const STYLE = { tempo: 0.55, curl: 0.05, scatter: 1 };
// Stylesheets from beside this module, and the sheet's markup.
function styles(...hrefs) {
    for (const href of hrefs) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = new URL(href, import.meta.url).href;
        document.head.append(link);
    }
}
const sheetMarkup = async () => (await fetch(new URL("./show.html?316b76f7", import.meta.url))).text();
/** Lays the sheet in `stage`, and sets the hands to work. `rest` has them stop where they are, mid-stroke, and go on from there. */
export async function mount(stage) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        await still(stage);
        return { rest() { } };
    }
    styles("./hand/hand.css?316b76f7", "./show.css?316b76f7");
    const markup = await sheetMarkup();
    await document.fonts.ready;
    stage.classList.add("assembly-stage");
    stage.innerHTML = '<div class="show-sheet"></div><div class="marks"></div><div class="hands"></div>';
    const sheet = stage.querySelector(".show-sheet");
    const space = stageSpace(stage);
    const clock = new Clock();
    const marks = new Marks(stage.querySelector(".marks"), { rulers: false });
    const middle = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
    const hands = NAMES.map((name, i) => new Hand(clock, stage.querySelector(".hands"), { name, colour: COLOURS[i], seed: 4001 + i * 17, start: middle(), style: STYLE }));
    // Work only while the sheet can be seen: a new build waits for it, and off screen, or in a tab put aside, the
    // clock sleeps, so the hands stop where they are, mid-stroke, and pick up there.
    let seen = () => { };
    let visible = false, near = false, holding = false, resting = false;
    const rest = () => (near && !document.hidden && !holding && !(resting && clock.rate < 0.02) ? clock.wake() : clock.sleep());
    clock.each(() => {
        // Told to rest they slow down first, and they get up to speed again as gently.
        clock.rate += ((resting ? 0 : 1) - clock.rate) * 0.07;
        if (resting && clock.rate < 0.02)
            rest();
        const scrolling = ((window.__delineateScrollUntil ?? 0) > performance.now());
        clock.fps = scrolling ? 24 : 60;
    });
    new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible)
            seen();
    }, { threshold: 0.4 }).observe(stage);
    new IntersectionObserver(([e]) => {
        near = e.isIntersecting;
        rest();
    }).observe(stage);
    document.addEventListener("visibilitychange", rest);
    const inView = () => (visible ? Promise.resolve() : new Promise((done) => (seen = done)));
    const holdStill = (ms) => new Promise((done) => {
        holding = true;
        rest();
        window.setTimeout(() => {
            holding = false;
            rest();
            done();
        }, ms);
    });
    const work = async () => {
        for (;;) {
            await inView();
            sheet.classList.remove("is-clearing");
            sheet.innerHTML = markup;
            const crew = new Crew(sheet, hands, marks, clock, space);
            crew.start();
            await crew.finished;
            // The finished sheet holds a while at 0 fps, then clears for the next.
            await holdStill(4500);
            await inView();
            sheet.classList.add("is-clearing");
            await holdStill(700);
        }
    };
    void work();
    return {
        rest(on) {
            resting = on;
            rest();
        },
    };
}
// Without motion, the finished sheet, drawn.
async function still(stage) {
    styles("./show.css?316b76f7");
    stage.classList.add("assembly-stage");
    stage.innerHTML = `<div class="show-sheet">${await sheetMarkup()}</div>`;
    for (const p of stage.querySelectorAll(".wax path"))
        p.style.strokeDashoffset = "0";
}
