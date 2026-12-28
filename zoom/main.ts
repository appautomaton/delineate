// Zoom's page.

import { Fall } from "./fall.ts";
import { WORLDS } from "./worlds/index.ts";

const params = new URLSearchParams(location.search);
const night = (params.get("theme") ?? localStorage.getItem("delineate-theme")) === "night";
document.documentElement.dataset.theme = night ? "night" : "day";
const canvas = document.querySelector("canvas")!;
const still = params.has("still");
const fall = new Fall({ canvas, worlds: WORLDS, night, still });
// ?at= is in worlds: 1.5 is halfway through the second.
const place = (t: number): number => {
  const k = Math.floor(t);
  return fall.camera.starts[k] + (t - k) * (fall.camera.starts[k + 1] - fall.camera.starts[k]);
};
fall.at = place(Number(params.get("at") ?? 0));
new ResizeObserver(() => fall.fit()).observe(canvas);

// By wheel, by hand, by key: a page's height of travel is about one world.
const octaves = (px: number) => (px / Math.max(480, innerHeight)) * 4.4;
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  fall.push(octaves(e.deltaY * [1, 28, innerHeight][e.deltaMode]) * 1.1);
}, { passive: false });
let from: { y: number; t: number; speed: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  from = { y: e.clientY, t: e.timeStamp, speed: 0 };
});
canvas.addEventListener("pointermove", (e) => {
  if (from) {
    const by = octaves(from.y - e.clientY);
    const dt = Math.max(1, e.timeStamp - from.t) / 1000;
    from = { y: e.clientY, t: e.timeStamp, speed: from.speed * 0.6 + (by / dt) * 0.4 };
    fall.move(by);
  } else if (e.pointerType !== "touch") {
    fall.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }
});
const let_go = (): void => {
  if (from) fall.push(from.speed);
  from = null;
};
canvas.addEventListener("pointerup", let_go);
canvas.addEventListener("pointercancel", let_go);
addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    fall.play();
  } else if (e.code === "ArrowUp" || e.code === "ArrowDown") {
    e.preventDefault();
    fall.hold(e.code === "ArrowUp" ? 1.1 : -1.1);
  } else if (e.key === "d") {
    const night = document.documentElement.dataset.theme !== "night";
    document.documentElement.dataset.theme = night ? "night" : "day";
    localStorage.setItem("delineate-theme", night ? "night" : "day");
    fall.night(night);
  }
});
addEventListener("keyup", (e) => {
  if (e.code === "ArrowUp" || e.code === "ArrowDown") fall.hold(0);
});
await fall.ready();
fall.draw();
Object.assign(window, { zoom: { fall, place } });
