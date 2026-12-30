// The reel: which page is in view, what the reader's hand and keys do, and the reel turning by itself when asked to.
// Scrolling is the browser's own. The page in view is found by an observer and every wait is a single timer, so a page
// at rest costs nothing at all.
import { Stage } from "./stage.js?316b76f7";
import { ACTS } from "./works/index.js?316b76f7";
const ARRIVES = 340; // ms from a page crossing the middle of the window to its movement
const HOLDS = 2600; // ms the reel, playing, rests on a page once it has finished moving
export function reel(root) {
    const posters = Array.from(root.querySelectorAll(".poster")), names = posters.map((p) => p.id);
    const links = Array.from(document.querySelectorAll(".bill a"));
    const play = document.querySelector("[data-play]");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let stage = null;
    try {
        stage = new Stage(posters.map((p) => ({ name: p.id, canvas: p.querySelector("canvas") })));
    }
    catch {
        document.documentElement.dataset.still = ""; // the pages keep the stills they were built with
    }
    let current = -1, aim = 0, playing = false;
    let arriving, holding;
    // A page's movement, once; then, if the reel is playing, a wait and the next page.
    function perform() {
        const page = current, on = () => {
            if (!playing || current !== page)
                return;
            holding = setTimeout(() => (page + 1 < posters.length ? go(page + 1) : playOn(false)), HOLDS);
        };
        if (!stage || calm.matches)
            return on();
        void stage.ready(page).then(() => { if (current === page)
            stage.play(ACTS[names[page]], on); });
    }
    function arrive(page) {
        if (page === current)
            return;
        current = aim = page;
        document.body.dataset.room = names[page];
        links.forEach((a, k) => (k === page ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
        history.replaceState(null, "", page ? `#${names[page]}` : location.pathname + location.search);
        clearTimeout(arriving);
        clearTimeout(holding);
        stage?.show(page);
        void stage?.ready(page).then(prepare);
        arriving = setTimeout(perform, ARRIVES);
    }
    // The rest are made while the reader looks at this one: the nearest first, one at a time, each in an idle moment.
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60));
    let preparing = false;
    function prepare() {
        if (!stage || preparing)
            return;
        const next = posters.map((_, k) => k).filter((k) => !stage.sheets[k].making).sort((a, b) => Math.abs(a - current - 0.1) - Math.abs(b - current - 0.1))[0];
        if (next === undefined)
            return;
        preparing = true;
        idle(() => void stage.ready(next).finally(() => { preparing = false; prepare(); }));
    }
    function go(page) {
        aim = Math.max(0, Math.min(posters.length - 1, page));
        posters[aim].scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    }
    function playOn(on) {
        if (playing === on)
            return;
        playing = on;
        clearTimeout(holding);
        play.textContent = on ? "Pause" : "Play the reel";
        if (!on)
            return;
        if (current === posters.length - 1)
            go(0);
        else
            perform();
    }
    const middle = new IntersectionObserver((seen) => {
        for (const s of seen)
            if (s.isIntersecting)
                arrive(posters.indexOf(s.target));
    }, { rootMargin: "-50% 0px -49% 0px" });
    posters.forEach((p) => middle.observe(p));
    // The hand. A page that scrolls under a resting pointer has not been touched, so only a pointer that moves counts; and
    // a finger that means to scroll is left to the browser: it is a hand once it has gone further across than up or down.
    let sx = NaN, sy = NaN, touch = null;
    posters.forEach((poster, k) => {
        const hand = (e, down) => {
            if (k !== current || (calm.matches && !down))
                return;
            clearTimeout(arriving);
            const box = poster.getBoundingClientRect();
            stage?.hand({ on: true, down, calm: calm.matches, x: ((e.clientX - box.left) / box.width) * 800, y: ((e.clientY - box.top) / box.height) * 1000 });
        };
        const off = () => { touch = null; if (k === current)
            stage?.hand({ on: false, down: false }); };
        poster.addEventListener("pointermove", (e) => {
            if (e.pointerType === "touch") {
                if (!touch)
                    return;
                const [dx, dy] = [Math.abs(e.clientX - touch.x), Math.abs(e.clientY - touch.y)];
                touch.across ||= dx > 6 && dx > dy;
                if (touch.across)
                    hand(e, true);
                return;
            }
            const same = e.screenX === sx && e.screenY === sy, first = Number.isNaN(sx);
            [sx, sy] = [e.screenX, e.screenY];
            if (!same && !first)
                hand(e, e.buttons > 0);
        });
        poster.addEventListener("pointerdown", (e) => {
            playOn(false);
            if (e.pointerType === "touch")
                touch = { x: e.clientX, y: e.clientY, across: false };
            else
                hand(e, true);
        });
        poster.addEventListener("pointerup", (e) => {
            const tapped = touch && !touch.across;
            if (e.pointerType === "touch" || calm.matches)
                off();
            if (tapped && k === current)
                perform();
        });
        poster.addEventListener("pointercancel", off);
        poster.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch")
            off(); });
    });
    addEventListener("wheel", () => playOn(false), { passive: true });
    addEventListener("touchstart", (e) => { if (!e.target.closest("[data-play]"))
        playOn(false); }, { passive: true });
    addEventListener("keydown", (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey)
            return;
        const onControl = e.target.closest?.("a, button");
        if (onControl && (e.key === "Enter" || e.key === " "))
            return;
        const turn = {
            ArrowDown: () => go(aim + 1), PageDown: () => go(aim + 1), " ": () => go(aim + (e.shiftKey ? -1 : 1)),
            ArrowUp: () => go(aim - 1), PageUp: () => go(aim - 1), Home: () => go(0), End: () => go(posters.length - 1), Enter: perform,
        };
        if (!turn[e.key])
            return;
        e.preventDefault();
        playOn(false);
        turn[e.key]();
    });
    play.addEventListener("click", () => playOn(!playing));
    document.querySelectorAll("[data-turn]").forEach((b) => b.addEventListener("click", () => { playOn(false); go(aim + Number(b.dataset.turn)); }));
    links.forEach((a, k) => a.addEventListener("click", (e) => { e.preventDefault(); playOn(false); go(k); }));
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stage?.pause();
            clearTimeout(holding);
        }
        else {
            stage?.wake();
            if (playing)
                perform();
        }
    });
    let sizing;
    new ResizeObserver(() => { clearTimeout(sizing); sizing = setTimeout(() => stage?.resized(), 90); }).observe(root);
}
