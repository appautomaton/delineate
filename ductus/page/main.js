// The type page: the families' names, and then a plate for each thing their fonts can do.
import { cut, grade, hand, serif, size, weight } from "./axes.js?316b76f7";
import { figures } from "./figures.js?316b76f7";
import { kern } from "./kern.js?316b76f7";
import { opening } from "./opening.js?316b76f7";
import { calm, need } from "./plate.js?316b76f7";
import { sorts } from "./sorts.js?316b76f7";
import { space } from "./space.js?316b76f7";
import { strokes } from "./strokes.js?316b76f7";
const PLATES = { serif, space, written: strokes, hand, weight, slab: sorts, cut, figures, size, grade, kern };
opening(need(document, "[data-names]"));
for (const host of document.querySelectorAll("[data-plate]"))
    PLATES[host.dataset.plate](host);
const root = document.documentElement, light = need(document, "[data-light]");
const name = () => (light.textContent = root.dataset.theme === "night" ? "Day" : "Night");
const turn = () => {
    root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
    try {
        localStorage.setItem("delineate-theme", root.dataset.theme);
    }
    catch { }
    name();
};
light.addEventListener("click", () => {
    // A second click cuts the first one's fade short, which is no error.
    if (document.startViewTransition && !calm)
        document.startViewTransition(turn).ready.catch(() => { });
    else
        turn();
});
name();
root.classList.add("is-ready");
