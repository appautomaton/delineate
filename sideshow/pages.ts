import { continuous } from "./pages/continuous.ts";
import { intelligence } from "./pages/intelligence.ts";
import { interceptor } from "./pages/interceptor.ts";
import { night } from "./pages/night.ts";
import { observation } from "./pages/observation.ts";
import { orbital } from "./pages/orbital.ts";
import { patches } from "./pages/patches.ts";
import { robotics } from "./pages/robotics.ts";
import { thermal } from "./pages/thermal.ts";
import { esc } from "./svg.ts";

export type Page = { slug: string; title: string; draw: (id: string) => string };

export const PAGES: Page[] = [
  { slug: "patches", title: "Operational patches", draw: patches },
  { slug: "robotics", title: "Robotics", draw: robotics },
  { slug: "observation", title: "Observation Corp", draw: observation },
  { slug: "night", title: "Night Systems", draw: night },
  { slug: "thermal", title: "Advanced Detection", draw: thermal },
  { slug: "orbital", title: "Orbital Defense", draw: orbital },
  { slug: "intelligence", title: "Super Intelligence", draw: intelligence },
  { slug: "interceptor", title: "Rapid Deployable", draw: interceptor },
  { slug: "continuous", title: "Star-1 Continuous", draw: continuous },
];

/** The opening page returns after the last page so the reel can loop without a reverse scroll. */
export function renderPages(): string {
  return [...PAGES, PAGES[0]].map((page, index) => {
    const closing = index === PAGES.length;
    return `<section class="page page-${page.slug}" data-index="${index}" aria-label="${index % PAGES.length + 1} of ${PAGES.length}: ${esc(page.title)}"${closing ? ' aria-hidden="true"' : ""}>${page.draw(`page-${index}`)}</section>`;
  }).join("");
}
