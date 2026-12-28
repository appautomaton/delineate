import { show } from "./show.ts";

const root = document.querySelector<HTMLElement>("[data-sideshow]");
if (!root) throw new Error("Sideshow needs its reel");
show(root);
