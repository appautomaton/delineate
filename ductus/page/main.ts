// The type page: the families' names, and then a plate for each thing their fonts can do.

import { cut, grade, hand, serif, size, weight } from "./axes.ts";
import { figures } from "./figures.ts";
import { kern } from "./kern.ts";
import { opening } from "./opening.ts";
import { calm, need } from "./plate.ts";
import { sorts } from "./sorts.ts";
import { space } from "./space.ts";
import { strokes } from "./strokes.ts";

const PLATES: Record<string, (host: HTMLElement) => void> = { serif, space, written: strokes, hand, weight, slab: sorts, cut, figures, size, grade, kern };

opening(need(document, "[data-names]"));
for (const host of document.querySelectorAll<HTMLElement>("[data-plate]")) PLATES[host.dataset.plate!](host);

const root = document.documentElement, light = need(document, "[data-light]");
const name = () => (light.textContent = root.dataset.theme === "night" ? "Day" : "Night");
const turn = () => {
  root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
  try {
    localStorage.setItem("delineate-theme", root.dataset.theme);
  } catch {}
  name();
};
light.addEventListener("click", () => {
  // A second click cuts the first one's fade short, which is no error.
  if (document.startViewTransition && !calm) document.startViewTransition(turn).ready.catch(() => {});
  else turn();
});
name();
root.classList.add("is-ready");
