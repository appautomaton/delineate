// Mesh Gradient's card on the landing page: a few windows in a row, and in them, now here and now there, one of the four
// live optical plates, dealt at random, each time of another glass or in another shape, inside ONE shared WebGL2 canvas on
// delineate's own --paper and --ink. Where there is room one place is always bare, and the next plate comes there.
// Hovering a window steers light smoothly across its plate and updates the parent link to open directly into it; sleeps
// completely off-screen via IntersectionObserver + document.hidden.
import { PALETTES, hexToSrgb, lerpOklab, lerpPalette } from "./palette.js?316b76f7";
import { SPRINGS, Spring, clamp, smoothstep } from "./physics.js?316b76f7";
import { MeshRenderer } from "./renderer.js?316b76f7";
import { LANTERN_SPECS, PRISM_SHAPES, VEIL_SHAPES } from "./types.js?316b76f7";
const SLOT_META = [
    { plate: "veil", num: "01", name: "Veil", phase: 1.8 },
    { plate: "prism", num: "02", name: "Prism", phase: 1.35 },
    { plate: "plume", num: "03", name: "Plume", phase: 3.1 },
    { plate: "lantern", num: "04", name: "Lantern", phase: 1.6 },
];
// The most places there are, how wide one is to its height, and how high the label under its window is, with the gap.
const MOST = 3;
const SHAPE = 1.15;
const LABEL = 19;
// How long until the next one comes, in ms: never twice the same. The first after a rest comes sooner.
const pause = () => 2800 + Math.random() * 2200;
const SOON = 1100;
// How long one takes to go, and how long its place is bare where there is no other.
const EXIT_MS = 520;
const BARE_MS = 160;
// Drawn at 60 a second, or on every refresh where the page asks for it (site/live/pace.ts); fewer while the page scrolls.
const paceMs = () => (document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60);
const STEP_24_MS = 1000 / 24;
const VSYNC_SLACK_MS = 3.5;
const isHostScrolling = (now) => ((window.__delineateScrollUntil ?? 0) > now);
const PAPER = { day: hexToSrgb("#f8f7f2"), night: hexToSrgb("#111a24") };
const any = (n) => Math.floor(Math.random() * n);
/** Parses CSS hex, rgb()/rgba(), or color(srgb ...) into normalized sRGB [0..1]. */
function parseCssColor(raw, fallback) {
    const trimmed = raw.trim();
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) {
        return hexToSrgb(trimmed);
    }
    const srgbMatch = trimmed.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
    if (srgbMatch) {
        return [clamp(Number(srgbMatch[1]), 0, 1), clamp(Number(srgbMatch[2]), 0, 1), clamp(Number(srgbMatch[3]), 0, 1)];
    }
    const rgbMatch = trimmed.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (rgbMatch) {
        return [
            clamp(Number(rgbMatch[1]) / 255, 0, 1),
            clamp(Number(rgbMatch[2]) / 255, 0, 1),
            clamp(Number(rgbMatch[3]) / 255, 0, 1),
        ];
    }
    return fallback;
}
// How many shapes each has to be dealt. Plume has none; its smoke is dealt by the palette it begins with.
const SHAPES = { veil: VEIL_SHAPES.length, prism: PRISM_SHAPES.length, plume: 1, lantern: LANTERN_SPECS.length };
/** `all` shows the four side by side, and none comes or goes, as on the picture a shared link shows (site/card.ts). */
export function mountCard(host, { all = false } = {}) {
    const reducedMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const readTheme = () => (document.documentElement.dataset.theme === "night" ? "night" : "day");
    const stageEl = document.createElement("div");
    stageEl.className = "mg-stage";
    stageEl.dataset.light = readTheme();
    const canvas = document.createElement("canvas");
    canvas.className = "mg-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const grid = document.createElement("div");
    grid.className = "mg-grid";
    const slots = Array.from({ length: all ? SLOT_META.length : MOST }, () => {
        const el = document.createElement("div");
        el.className = "mg-slot is-bare";
        el.hidden = true;
        const windowEl = document.createElement("div");
        windowEl.className = "mg-window";
        const labelEl = document.createElement("div");
        labelEl.className = "mg-label";
        el.append(windowEl, labelEl);
        grid.append(el);
        return {
            scene: null,
            el,
            windowEl,
            labelEl,
            viewport: { x: 0, y: 0, w: 0, h: 0 },
            px: new Spring(0.5, SPRINGS.pointer),
            py: new Spring(0.5, SPRINGS.pointer),
            hover: new Spring(0, SPRINGS.ease),
        };
    });
    stageEl.append(canvas, grid);
    host.replaceChildren(stageEl);
    const linkEl = host.closest("a.mesh-host");
    const baseHref = linkEl?.getAttribute("href") ?? "mesh/";
    // Single shared WebGL2 renderer with graceful fallback.
    let renderer = null;
    try {
        renderer = new MeshRenderer(canvas);
    }
    catch {
        renderer = null;
        canvas.hidden = true;
        stageEl.classList.add("is-fallback");
    }
    let light = readTheme();
    const nightSpring = new Spring(light === "night" ? 1 : 0, SPRINGS.ease);
    const ground = { ...PAPER };
    let stageW = 0;
    let stageH = 0;
    let visible = false;
    let rafId = 0;
    let lastNow = 0;
    let nextDue = 0;
    let elapsed = 0;
    // How fast its own time runs: down to nothing while the page has it rest, and up again after.
    let resting = false;
    let run = 1;
    let hoveredIndex = -1;
    let destroyed = false;
    let places = 0;
    let changing = 0; // the timer of the next change
    let last = null; // the one that came last: it is not the next to go
    let gone = null; // the plate that went last
    let first = true; // the first time round each plate is as it stands on its own page
    const clear = (s) => {
        s.scene = null;
        s.el.className = "mg-slot is-bare";
    };
    // One of the plates that are not to be seen now, nor was the last to go. All four are dealt before one comes again, as
    // far as that allows.
    let deck = [...SLOT_META].reverse();
    const deal = () => {
        for (;;) {
            if (!deck.length)
                deck = [...SLOT_META].sort(() => Math.random() - 0.5);
            const next = deck.pop();
            if (next.plate !== gone && !slots.some((o) => o.scene?.plate === next.plate))
                return next;
        }
    };
    const show = (s) => {
        const { plate, num, name, phase } = deal();
        s.scene = { plate, phase, palette: first ? 0 : any(PALETTES[plate].length), shape: first ? 0 : any(SHAPES[plate]) };
        s.el.className = "mg-slot";
        s.windowEl.dataset.plate = plate;
        s.labelEl.innerHTML = `<span class="mg-num">${num}</span><span class="mg-name">${name}</span>`;
        s.hover.snap(0);
    };
    const pending = new Set();
    const after = (ms, what) => {
        const id = window.setTimeout(() => {
            pending.delete(id);
            what();
        }, ms);
        pending.add(id);
    };
    // As many places as there is room for; from three on, one of them stays bare.
    const lay = () => {
        const n = all ? slots.length : Math.max(1, Math.min(MOST, Math.round(stageW / ((stageH - LABEL) * SHAPE)) || 1));
        if (n === places)
            return;
        places = n;
        for (const id of pending)
            clearTimeout(id);
        pending.clear();
        grid.style.setProperty("--places", String(n));
        const bare = n > 2 && !all && !reducedMotion ? n - 1 : -1;
        slots.forEach((s, i) => {
            s.el.hidden = i >= n;
            if (i >= n || i === bare)
                clear(s);
        });
        slots.forEach((s, i) => {
            if (i < n && i !== bare && (!s.scene || s.el.classList.contains("is-leaving")))
                show(s);
        });
        first = false;
    };
    // One goes back into the paper, and another comes out of it: in the bare place, or in its own where there is no other.
    const change = () => {
        changing = 0;
        if (!isRunning() || resting || all || reducedMotion)
            return;
        const here = slots.slice(0, places);
        const full = here.filter((s) => s.scene);
        const free = here.find((s) => !s.scene);
        const may = full.filter((s) => slots.indexOf(s) !== hoveredIndex && (s !== last || full.length < 2));
        const going = may[any(may.length)];
        if (going) {
            gone = going.scene.plate;
            going.el.className = "mg-slot is-leaving";
            after(EXIT_MS, () => clear(going));
            const to = free ?? going;
            after(free ? EXIT_MS * 0.5 : EXIT_MS + BARE_MS, () => {
                show((last = to));
                to.el.classList.add("is-coming");
                startLoop();
            });
        }
        changing = window.setTimeout(change, pause());
    };
    /** The page's paper from :root's --paper, which does not wait for the page's own slow change of background. */
    const samplePaper = (mode) => {
        ground[mode] = parseCssColor(getComputedStyle(document.documentElement).getPropertyValue("--paper"), PAPER[mode]);
    };
    /** Cached strictly inside ResizeObserver — zero getBoundingClientRect() calls inside RAF! */
    const measure = () => {
        const sr = stageEl.getBoundingClientRect();
        if (!sr.width || !sr.height)
            return;
        stageW = sr.width;
        stageH = sr.height;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        renderer?.resize(stageW, stageH, dpr);
        lay();
        for (const s of slots) {
            const r = s.windowEl.getBoundingClientRect();
            s.viewport = {
                x: r.left - sr.left,
                y: r.top - sr.top,
                w: r.width,
                h: r.height,
            };
        }
        samplePaper(light);
        render();
    };
    const render = () => {
        if (!renderer || stageW <= 0 || stageH <= 0)
            return;
        const night = clamp(nightSpring.x, 0, 1);
        const paper = lerpOklab(ground.day, ground.night, night);
        // Between the windows is the page, which has changed its paper at once.
        renderer.clear(ground[light]);
        for (const s of slots) {
            if (!s.scene || s.viewport.w <= 0 || s.viewport.h <= 0)
                continue;
            const { plate, phase, palette, shape } = s.scene;
            const list = PALETTES[plate];
            let colors = lerpPalette(list[palette].day, list[palette].night, night);
            if (plate === "plume" && !reducedMotion) {
                // The smoke goes from palette to palette, a while on each.
                const turn = (elapsed / 13 + palette) % list.length, at = Math.floor(turn), next = list[(at + 1) % list.length];
                colors = lerpPalette(lerpPalette(list[at].day, list[at].night, night), lerpPalette(next.day, next.night, night), smoothstep(0.62, 1, turn - at));
            }
            // The ring goes slowly from outline to outline.
            const round = plate === "veil" && !reducedMotion ? elapsed * 0.14 : 0;
            const from = (Math.floor(round) + shape) % SHAPES[plate];
            const frame = {
                time: phase + (reducedMotion ? 0 : elapsed),
                night,
                colors,
                ground: paper,
                pointer: [clamp(s.px.x, 0, 1), clamp(s.py.x, 0, 1)],
                hover: clamp(s.hover.x, 0, 1),
                fromIndex: from,
                toIndex: plate === "veil" ? (from + 1) % SHAPES.veil : from,
                morph: plate === "veil" ? Math.max(0, (round % 1) - 0.72) / 0.28 : 1,
                scroll: plate === "lantern" ? shape : 0,
                motion: [0, 0],
                compact: 1,
                cornerRadius: 13,
                paletteIndex: palette,
            };
            renderer.drawPlate(plate, frame, s.viewport);
        }
    };
    const isRunning = () => visible && !document.hidden && !destroyed;
    const stopLoop = () => {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        clearTimeout(changing);
        changing = 0;
    };
    const tick = (now) => {
        rafId = 0;
        if (!isRunning())
            return;
        const stepMs = hoveredIndex < 0 && isHostScrolling(now) ? STEP_24_MS : paceMs();
        if (nextDue > 0 && now + VSYNC_SLACK_MS < nextDue) {
            rafId = requestAnimationFrame(tick);
            return;
        }
        nextDue = nextDue > now - stepMs ? nextDue + stepMs : now + stepMs;
        const dt = clamp((now - lastNow) / 1000, 0.001, 0.05);
        lastNow = now;
        run += ((resting ? 0 : 1) - run) * (1 - Math.exp(-dt * 2.6));
        if (!reducedMotion)
            elapsed += dt * run;
        let moving = false;
        if (nightSpring.step(dt))
            moving = true;
        for (const s of slots) {
            if (s.px.step(dt))
                moving = true;
            if (s.py.step(dt))
                moving = true;
            if (s.hover.step(dt))
                moving = true;
        }
        render();
        if ((!reducedMotion && (!resting || run > 0.01)) || moving) {
            rafId = requestAnimationFrame(tick);
        }
    };
    const startLoop = () => {
        if (!isRunning())
            return;
        if (!changing && !resting && !reducedMotion)
            changing = window.setTimeout(change, SOON);
        if (rafId)
            return;
        lastNow = performance.now();
        nextDue = 0;
        rafId = requestAnimationFrame(tick);
    };
    const syncRun = () => {
        if (isRunning()) {
            render();
            if (!reducedMotion)
                startLoop();
        }
        else {
            stopLoop();
        }
    };
    const setHovered = (idx) => {
        if (idx === hoveredIndex)
            return;
        hoveredIndex = idx;
        for (let i = 0; i < slots.length; i++) {
            slots[i].el.classList.toggle("is-hot", i === idx);
            slots[i].hover.target = i === idx ? 1 : 0;
            if (i !== idx) {
                slots[i].px.target = 0.5;
                slots[i].py.target = 0.5;
            }
        }
        if (linkEl) {
            const plate = slots[idx]?.scene?.plate;
            linkEl.setAttribute("href", plate ? `${baseHref}?plate=${plate}` : baseHref);
        }
        if (isRunning())
            startLoop();
    };
    const onPointerMove = (e) => {
        const sr = stageEl.getBoundingClientRect();
        const x = e.clientX - sr.left;
        const y = e.clientY - sr.top;
        let hit = -1;
        for (let i = 0; i < places; i++) {
            if (!slots[i].scene)
                continue;
            const vp = slots[i].viewport;
            if (x >= vp.x && x <= vp.x + vp.w && y >= vp.y && y <= vp.y + vp.h) {
                hit = i;
                slots[i].px.target = clamp((x - vp.x) / Math.max(1, vp.w), 0, 1);
                slots[i].py.target = clamp((y - vp.y) / Math.max(1, vp.h), 0, 1);
                break;
            }
        }
        setHovered(hit);
        if (hit >= 0 && isRunning())
            startLoop();
    };
    const onPointerLeave = () => {
        setHovered(-1);
    };
    stageEl.addEventListener("pointermove", onPointerMove);
    stageEl.addEventListener("pointerleave", onPointerLeave);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(stageEl);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncRun();
    }, { threshold: 0.05 });
    intersectionObserver.observe(stageEl);
    document.addEventListener("visibilitychange", syncRun);
    const themeObserver = new MutationObserver(() => {
        const next = readTheme();
        if (next === light)
            return;
        light = next;
        stageEl.dataset.light = light;
        samplePaper(light);
        nightSpring.target = light === "night" ? 1 : 0;
        if (reducedMotion) {
            nightSpring.snap(nightSpring.target);
            render();
        }
        else if (isRunning()) {
            startLoop();
        }
    });
    themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
    });
    // Measure and render one poised initial frame right away.
    measure();
    return {
        rest(on) {
            resting = on;
            clearTimeout(changing);
            changing = 0;
            startLoop();
        },
        destroy() {
            destroyed = true;
            stopLoop();
            for (const id of pending)
                clearTimeout(id);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            themeObserver.disconnect();
            document.removeEventListener("visibilitychange", syncRun);
            stageEl.removeEventListener("pointermove", onPointerMove);
            stageEl.removeEventListener("pointerleave", onPointerLeave);
            renderer?.destroy();
            host.replaceChildren();
        },
    };
}
