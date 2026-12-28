// Cabinet on delineate's own page: four of the openings, cut into that page's own paper. The card is a link, so its
// things are not for taking hold of; they answer a pointer that passes over them, and are otherwise still.

import { Cabinet, type Place } from "./cabinet.ts";
import { beetle } from "./things/beetle.ts";
import { map } from "./things/map.ts";
import { match } from "./things/match.ts";
import { strand } from "./things/strand.ts";

// How long each thing answers the line, and how long after the one before it, in ms.
const GREETING = 1500;
const APART = 420;

export function mountCard(host: HTMLElement): { touch(): void; destroy(): void } {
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
  const opened = cabinet.open();
  const greetings = new Set<number>();
  opened.catch((error: unknown) => {
    console.warn(error);
    for (const { spec, el } of places) {
      const image = new Image();
      image.alt = "";
      image.onload = () => el.replaceChildren(image);
      image.src = new URL(`./still/${spec.slug}-${document.documentElement.dataset.theme === "night" ? "night" : "day"}.webp`, import.meta.url).href;
    }
  });
  return {
    // Each notices, one after another, as if a hand had passed over it.
    touch() {
      void opened.then(() => places.forEach(({ el }, i) => {
        const opening = cabinet.openings.get(el);
        const greet = (here: boolean, after: number) => greetings.add(window.setTimeout(() => {
          if (!opening) return;
          const { thing } = opening;
          if (thing.greet) thing.greet(here);
          else if (here) thing.nudge?.(1, 0);
          cabinet.keeper.wake(opening);
        }, after));
        greet(true, 500 + i * APART);
        greet(false, 500 + i * APART + GREETING);
      }), () => {});
    },
    destroy() {
      for (const id of greetings) clearTimeout(id);
      cabinet.close();
      host.replaceChildren();
    },
  };
}
