// Cabinet on delineate's own page: four of the openings, cut into that page's own paper. The card is a link, so its
// things are not for taking hold of; they answer a pointer that passes over them, and are otherwise still.

import { Cabinet, type Place } from "./cabinet.ts";
import { beetle } from "./things/beetle.ts";
import { map } from "./things/map.ts";
import { match } from "./things/match.ts";
import { strand } from "./things/strand.ts";

export function mountCard(host: HTMLElement): { destroy(): void } {
  const wall = document.createElement("div");
  wall.className = "cabinet-wall";
  const places = [beetle, strand, map, match].map((spec): Place => {
    const el = document.createElement("div"), canvas = document.createElement("canvas");
    el.className = "cabinet-opening";
    el.style.setProperty("--at", spec.slug);
    el.style.setProperty("--lining", spec.lining.paper);
    el.append(canvas);
    wall.append(el);
    return { spec, el, canvas };
  });
  host.replaceChildren(wall);
  const cabinet = new Cabinet(places, (el) => {
    const { offsetWidth: w, offsetHeight: h } = wall;
    return { x: w / 2 - el.offsetLeft, y: el.offsetTop + el.offsetHeight - h * 0.42, far: Math.max(700, w * 1.35) };
  }, { hands: false });
  cabinet.open().catch((error: unknown) => {
    console.warn(error);
    for (const { spec, el } of places) {
      const image = new Image();
      image.alt = "";
      image.onload = () => el.replaceChildren(image);
      image.src = new URL(`./still/${spec.slug}-${document.documentElement.dataset.theme === "night" ? "night" : "day"}.webp`, import.meta.url).href;
    }
  });
  return {
    destroy() {
      cabinet.close();
      host.replaceChildren();
    },
  };
}
