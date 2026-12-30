// Zoom's card: the fall itself, small, painted on the page it is laid on. It moves only while it can be seen, holds
// still while the page is being scrolled, and lets the GPU have the rest of the time.
import { Fall } from "./fall.js?316b76f7";
import { paintStill } from "./still.js?316b76f7";
import { WORLDS } from "./worlds/index.js?316b76f7";
// The page says until when it is busy scrolling (site/page.html).
const scrolling = () => (window.__delineateScrollUntil ?? 0) > performance.now();
const isNight = () => document.documentElement.dataset.theme === "night";
/** Mounts the card in `host`, once it can be seen painted, `at` some way into the fall. */
export async function mountCard(host, at = 0.12) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = document.createElement("canvas");
    canvas.className = "zoom-card-picture";
    host.replaceChildren(canvas);
    const theme = (turn) => {
        const watch = new MutationObserver(turn);
        watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        return watch;
    };
    let fall;
    try {
        fall = new Fall({ canvas, worlds: WORLDS, night: isNight(), still: true, calm, at, pace: 0.3, rate: 30, most: 420_000, ragged: 5, busy: scrolling });
    }
    catch {
        // No WebGL2: the first picture, painted once in each light.
        const still = canvas.cloneNode();
        canvas.replaceWith(still);
        await paintStill(still, isNight());
        host.dataset.ready = "";
        const watch = theme(() => void paintStill(still, isNight()));
        return {
            rest() { },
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
    const lean = (e) => {
        const { left, top, width, height } = host.getBoundingClientRect();
        if (e.pointerType === "mouse")
            fall.lean(((e.clientX - left) / width) * 2 - 1, ((e.clientY - top) / height) * 2 - 1);
    };
    const leave = () => fall.lean(0, 0);
    host.addEventListener("pointermove", lean, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    size.observe(canvas);
    await fall.ready(true);
    fall.draw();
    host.dataset.ready = "";
    sight.observe(host);
    if (!calm)
        fall.play(true);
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
