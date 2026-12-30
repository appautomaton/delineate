// Monoline's own page, where cards are made. The card keeps itself, as it does wherever it is shown.
//
//   ?seed=<n>   start on a given arrangement; the ones after it follow in order
//   ?layers     list the card's layers, each shown or hidden by a click or its number key, so any layer
//               can be judged alone: 0 shows them all, shift and a number that one by itself
//   ?sheet      a dozen arrangements standing side by side, from the seed on: one round of the deck
//   ?plants     every plant alone, in each of its colours, on a paper it stands clear of
import { mount } from "./show.js?316b76f7";
import { arrange, describe, H, W } from "./arrange.js?316b76f7";
import { draw, scene } from "./grow.js?316b76f7";
import { apart, ink, PAPERS, random, setting } from "./palette.js?316b76f7";
import { PITCH, route } from "./pen.js?316b76f7";
import { GARDENS } from "./plants.js?316b76f7";
import { press } from "./press.js?316b76f7";
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || undefined;
const LAYERS = ["table", "light", "glass back", "stems", "water", "glass front", "plants"];
if (params.has("sheet"))
    sheet(seed ?? 1);
else if (params.has("plants"))
    plants();
else
    card();
function card() {
    const host = document.querySelector("[data-monoline]");
    const [name, region] = document.querySelectorAll(".frame figcaption > *");
    const hidden = new Set();
    const shown = mount(host, {
        seed,
        shown: (n) => !hidden.has(n),
        caption: (a, words) => {
            name.textContent = a.garden.name;
            region.textContent = a.garden.region;
            host.title = words;
        },
    });
    if (params.has("layers"))
        layers(hidden, shown.redraw);
}
/** A page of figures, each a canvas of `width` by `height` card units with words under it. */
function page() {
    const page = document.querySelector(".sheet");
    page.classList.add("is-sheet");
    page.replaceChildren();
    return (width, height, words) => {
        const figure = document.createElement("figure"), canvas = document.createElement("canvas"), caption = document.createElement("figcaption");
        caption.textContent = words;
        figure.append(canvas, caption);
        page.append(figure);
        canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
        canvas.height = Math.round((canvas.width * height) / width);
        const c = canvas.getContext("2d");
        c.scale(canvas.width / width, canvas.width / width);
        return c;
    };
}
function sheet(from) {
    const add = page();
    for (let s = from; s < from + 12; s++) {
        const a = arrange(s);
        draw(add(W, H, `${s} · ${describe(a)}`), scene(a), Infinity);
    }
}
function plants() {
    const add = page();
    for (const plant of GARDENS.flatMap((g) => g.plants))
        for (const kind of plant.kinds) {
            const far = PAPERS.reduce((a, b) => (apart(b.paper, kind.mid) > apart(a.paper, kind.mid) ? b : a)), set = setting(far);
            const c = add(640, 900, plant.name), lines = Math.min(4, plant.lines[0]);
            c.fillStyle = ink(set.paper);
            c.fillRect(0, 0, 640, 900);
            const hangs = plant.hangs, way = route([hangs ? 90 : 320, 920], hangs ? [["n", 700], ["e", 430]] : [["n", plant.parts.includes("hero") || plant.parts.includes("accent") ? 420 : 760]]);
            const inks = Object.fromEntries(Object.entries({ ...set, ...kind }).map(([k, v]) => [k, ink(v)]));
            const offs = Array.from({ length: lines }, (_, i) => (i - (lines - 1) / 2) * PITCH);
            press(c, plant.draw({ way, offs, tones: offs.map((_, i) => inks[plant.wood[i % plant.wood.length]]), mouth: 0, clear: 200, last: 0, free: 1 }, inks, way.length, random(4)));
        }
}
function layers(hidden, redraw) {
    const panel = document.createElement("nav");
    panel.className = "layers";
    const buttons = LAYERS.map((n, i) => {
        const b = document.createElement("button");
        b.textContent = `${i + 1} ${n}`;
        b.addEventListener("click", () => show(n, hidden.has(n)));
        panel.append(b);
        return b;
    });
    document.body.append(panel);
    const set = (n, on) => (on ? hidden.delete(n) : hidden.add(n));
    const paint = () => {
        LAYERS.forEach((n, i) => buttons[i].setAttribute("aria-pressed", String(!hidden.has(n))));
        redraw();
    };
    const show = (n, on) => {
        set(n, on);
        paint();
    };
    paint();
    addEventListener("keydown", (e) => {
        const digit = e.code.startsWith("Digit") ? Number(e.code.slice(5)) : NaN;
        if (Number.isNaN(digit))
            return;
        const n = LAYERS[digit - 1];
        if (digit === 0)
            LAYERS.forEach((m) => set(m, true));
        else if (n && e.shiftKey)
            LAYERS.forEach((m) => set(m, m === n));
        else if (n)
            set(n, hidden.has(n));
        paint();
    });
}
