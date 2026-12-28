// Zoom's card: the fall itself, small, painted on the page it is laid on. It moves only while it can be seen, holds
// still while the page is being scrolled, and lets the GPU have the rest of the time.

import { Fall } from "./fall.ts";
import { paintStill } from "./still.ts";
import { WORLDS } from "./worlds/index.ts";

// The page says until when it is busy scrolling (site/page.html).
const scrolling = (): boolean => ((window as { __delineateScrollUntil?: number }).__delineateScrollUntil ?? 0) > performance.now();
const isNight = (): boolean => document.documentElement.dataset.theme === "night";

export type ZoomCard = {
  /** Brings the fall gently to a stop, or lets it go on. */
  rest(on: boolean): void;
  /** Takes it down, and says how far it had fallen, to be mounted there again. */
  destroy(): number;
};

/** Mounts the card in `host`, once it can be seen painted, `at` some way into the fall. */
export async function mountCard(host: HTMLElement, at = 0.12): Promise<ZoomCard> {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.className = "zoom-card-picture";
  host.replaceChildren(canvas);
  const theme = (turn: () => void): MutationObserver => {
    const watch = new MutationObserver(turn);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return watch;
  };

  let fall: Fall;
  try {
    fall = new Fall({ canvas, worlds: WORLDS, night: isNight(), still: true, calm, at, pace: 0.3, rate: 30, most: 420_000, ragged: 5, busy: scrolling });
  } catch {
    // No WebGL2: the first picture, painted once in each light.
    const still = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(still);
    await paintStill(still, isNight());
    host.dataset.ready = "";
    const watch = theme(() => void paintStill(still, isNight()));
    return {
      rest() {},
      destroy() {
        watch.disconnect();
        host.replaceChildren();
        return at;
      },
    };
  }

  fall.seen = false;
  const sight = new IntersectionObserver(([entry]) => {
    fall.seen = entry.isIntersecting;
  });
  const size = new ResizeObserver(() => fall.fit());
  const watch = theme(() => fall.night(isNight()));
  const lean = (e: PointerEvent): void => {
    const { left, top, width, height } = host.getBoundingClientRect();
    if (e.pointerType === "mouse") fall.lean(((e.clientX - left) / width) * 2 - 1, ((e.clientY - top) / height) * 2 - 1);
  };
  const leave = (): void => fall.lean(0, 0);
  host.addEventListener("pointermove", lean, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  size.observe(canvas);
  await fall.ready(true);
  fall.draw();
  host.dataset.ready = "";
  sight.observe(host);
  if (!calm) fall.play(true);
  return {
    rest(on) {
      fall.resting = on;
    },
    destroy() {
      sight.disconnect();
      size.disconnect();
      watch.disconnect();
      host.removeEventListener("pointermove", lean);
      host.removeEventListener("pointerleave", leave);
      fall.destroy();
      host.replaceChildren();
      delete host.dataset.ready;
      return fall.at;
    },
  };
}
