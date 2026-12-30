// Moments as a preview card for delineate's landing page: a few places in a row, and in them, now here and now there, one
// after another of the twenty nonlinear controls, dealt at random on the host page's own paper and ink. Where there is room
// one place is always bare, and the next control comes there. Clicking the card opens the full playable sheet.
import { TILES } from "./tiles/index.js?316b76f7";
// The most places there are, and how wide one is to its height.
const MOST = 4;
const SHAPE = 0.9;
// How long until the next one comes, in ms: never twice the same, and longer where one has to stand alone. The first after
// a rest comes sooner.
const pause = (places) => (1500 + Math.random() * 1700) * (places > 1 ? 1 : 1.8);
const SOON = 700;
// How long one takes to go, and how long its place is bare where there is no other.
const EXIT_MS = 420;
const BARE_MS = 260;
// What answers the reader is drawn at 60 a second, or on every refresh where the page asks for it (site/live/pace.ts).
const interactiveMs = () => (document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60);
const STEP_24_MS = 1000 / 24;
const VSYNC_SLACK_MS = 3.5;
const isHostScrolling = (now) => ((window.__delineateScrollUntil ?? 0) > now);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
export function mountCard(host) {
    const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const readTheme = () => (document.documentElement.dataset.theme === "night" ? "night" : "day");
    const row = document.createElement("div");
    row.className = "moments mc-row";
    row.dataset.light = readTheme();
    host.replaceChildren(row);
    let rafId = 0;
    let lastNow = 0;
    let nextDue = 0;
    let anyAwake = true;
    let elapsed = 0;
    let visible = false;
    let swapTimer = 0;
    // How fast the showing runs: down to nothing while the page has it rest, and up again after.
    let resting = false;
    let run = 1;
    let places = 0;
    let last = null; // the one that came last: it is not the next to go
    const isRunning = () => visible && !document.hidden;
    // All twenty are dealt before any comes a second time.
    let deck = [];
    const deal = () => {
        const hanging = new Set(slots.map((s) => s.shown));
        for (;;) {
            if (!deck.length)
                deck = TILES.map((_, i) => i).sort(() => Math.random() - 0.5);
            const next = deck.pop();
            if (!hanging.has(next))
                return next;
        }
    };
    const slots = Array.from({ length: MOST }, () => {
        const el = document.createElement("div");
        el.className = "mc-slot";
        el.hidden = true;
        el.innerHTML =
            `<div class="moment-card mc-tile"><div class="moment-head"><span class="moment-idx"></span></div>` +
                `<div class="moment-stage mc-stage"></div><p class="moment-title"></p></div>`;
        row.append(el);
        const find = (name) => el.querySelector(`.${name}`);
        return { el, inner: find("mc-tile"), numEl: find("moment-idx"), stageEl: find("mc-stage"), titleEl: find("moment-title"), shown: null, instance: null, demoTime: 0, awake: false };
    });
    const clear = (slot) => {
        slot.instance?.destroy?.();
        slot.instance = null;
        slot.shown = null;
        slot.awake = false;
        slot.stageEl.replaceChildren();
        slot.el.className = "mc-slot is-bare";
    };
    const hang = (slot, index) => {
        clear(slot);
        const spec = TILES[index];
        slot.shown = index;
        slot.demoTime = 0.25 + (index % 3) * 0.2;
        slot.numEl.textContent = String(index + 1).padStart(2, "0");
        slot.titleEl.textContent = spec.name;
        const instance = spec.mount({
            wake() {
                slot.awake = true;
                anyAwake = true;
            },
            sound() { },
            interact() { },
        });
        slot.instance = instance;
        slot.stageEl.replaceChildren(instance.el);
        // Render one poised frame immediately so reduced-motion or first paint is crisp.
        slot.awake = instance.step(0.016, elapsed);
        if (slot.awake)
            anyAwake = true;
        slot.el.className = "mc-slot";
    };
    const pendingTimeouts = new Set();
    const after = (ms, what) => {
        const id = window.setTimeout(() => {
            pendingTimeouts.delete(id);
            what();
        }, ms);
        pendingTimeouts.add(id);
    };
    // As many places as there is room for, each about as wide as it is high; from three on, one of them stays bare. The
    // front page's line sags once over each (site/live/line/route.ts), so it counts them the same way.
    const lay = () => {
        const { clientWidth: w, clientHeight: h } = row;
        const n = Math.max(1, Math.min(MOST, Math.round(w / (h * SHAPE)) || 1));
        if (!w || n === places)
            return;
        places = n;
        for (const id of pendingTimeouts)
            clearTimeout(id);
        pendingTimeouts.clear();
        row.style.setProperty("--places", String(n));
        const bare = n > 2 && !calm ? 1 + Math.floor(Math.random() * (n - 1)) : -1;
        slots.forEach((slot, i) => {
            slot.el.hidden = i >= n;
            if (i >= n || i === bare)
                clear(slot);
            else if (slot.shown === null || slot.el.classList.contains("is-leaving"))
                hang(slot, deal());
        });
    };
    // One comes off the line, and another is hung: in the bare place, or in its own where there is no other.
    const change = () => {
        swapTimer = 0;
        if (!isRunning() || resting || calm)
            return;
        const here = slots.slice(0, places);
        const hung = here.filter((s) => s.shown !== null);
        const free = here.find((s) => s.shown === null);
        const going = pick(hung.filter((s) => !s.el.matches(":hover") && (s !== last || hung.length < 2)));
        if (going) {
            going.el.className = "mc-slot is-leaving";
            after(EXIT_MS, () => clear(going));
            const to = free ?? going;
            after(free ? EXIT_MS * 0.6 : EXIT_MS + BARE_MS, () => {
                hang((last = to), deal());
                void to.el.offsetWidth;
                to.el.classList.add("is-hung");
                startLoop();
            });
        }
        swapTimer = window.setTimeout(change, pause(places));
    };
    const frame = (now) => {
        rafId = 0;
        if (!isRunning())
            return;
        const stepMs = anyAwake && !isHostScrolling(now) ? interactiveMs() : STEP_24_MS;
        if (nextDue > 0 && now + VSYNC_SLACK_MS < nextDue) {
            rafId = requestAnimationFrame(frame);
            return;
        }
        nextDue = nextDue > now - stepMs ? nextDue + stepMs : now + stepMs;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        elapsed += dt;
        run += ((resting ? 0 : 1) - run) * (1 - Math.exp(-dt * 2.6));
        const shown = dt * run;
        let stillAwake = false;
        for (const s of slots) {
            if (!s.instance)
                continue;
            if (!resting || run > 0.01) {
                s.demoTime += shown;
                s.instance.demo(s.demoTime, shown);
            }
            if (s.awake) {
                s.awake = false;
                if (s.instance.step(dt, elapsed))
                    s.awake = true;
                if (s.awake)
                    stillAwake = true;
            }
        }
        anyAwake = stillAwake;
        if (!resting || run > 0.01 || anyAwake)
            rafId = requestAnimationFrame(frame);
    };
    const startLoop = () => {
        if (calm)
            return;
        if (!rafId && isRunning()) {
            lastNow = performance.now();
            nextDue = 0;
            rafId = requestAnimationFrame(frame);
        }
        if (!swapTimer && !resting && isRunning())
            swapTimer = window.setTimeout(change, SOON);
    };
    const stopLoop = () => {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        if (swapTimer) {
            clearTimeout(swapTimer);
            swapTimer = 0;
        }
    };
    const syncRun = () => {
        if (isRunning())
            startLoop();
        else
            stopLoop();
    };
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncRun();
    }, { threshold: 0.05 });
    observer.observe(row);
    const size = new ResizeObserver(lay);
    size.observe(row);
    lay();
    document.addEventListener("visibilitychange", syncRun);
    const themeObserver = new MutationObserver(() => {
        row.dataset.light = readTheme();
    });
    themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
    });
    return {
        // They hang from the line, and swing a little as that is let down on them.
        touch() {
            if (!calm)
                for (const s of slots)
                    if (s.shown !== null)
                        s.el.classList.add("is-touched");
        },
        rest(on) {
            resting = on;
            if (on && swapTimer) {
                clearTimeout(swapTimer);
                swapTimer = 0;
            }
            startLoop();
        },
        destroy() {
            stopLoop();
            for (const id of pendingTimeouts)
                clearTimeout(id);
            pendingTimeouts.clear();
            observer.disconnect();
            size.disconnect();
            themeObserver.disconnect();
            document.removeEventListener("visibilitychange", syncRun);
            for (const s of slots)
                s.instance?.destroy?.();
            host.replaceChildren();
        },
    };
}
