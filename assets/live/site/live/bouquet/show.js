// The opening's bouquet: it draws itself on arrival, each plant in its own time, leans when a pointer brushes it, and
// where the pointer rests on a flower that flower comes off the paper into the round and turns to face it.
import { TOOTH } from "../../../footers/crayon/hand.js?316b76f7";
import { beat } from "../pace.js?316b76f7";
import { clamp } from "./crayon.js?316b76f7";
import { FRAME, Plane } from "./plane.js?316b76f7";
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = () => new Promise((resolve) => setTimeout(resolve));
// Works the drawing out on a thread of its own: half a million numbers, which would hold the page for a third of a second.
function grow() {
    const worker = new Worker(new URL("./grow.js?316b76f7", import.meta.url), { type: "module" });
    return new Promise((resolve, reject) => {
        worker.onmessage = (e) => resolve(e.data);
        worker.onerror = (e) => reject(new Error(e.message || "the bouquet's worker did not start"));
    }).finally(() => worker.terminate());
}
// The paper's tooth as pixels: the tile the page masks its other crayon with.
async function tooth() {
    const image = new Image();
    image.src = TOOTH.slice(5, -2); // out of its url("…")
    await image.decode();
    const tile = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
    tile.getContext("2d").drawImage(image, 0, 0, 256, 256);
    return tile;
}
/** Draws the bouquet in `box`, one canvas to each of its planes, back to front. Resolves once it is drawn; rejects
    where it cannot be, and calls `lost` if the GPU later drops it, for the page to show a still in its place. */
export async function mountBouquet(box, lost) {
    const canvases = [...box.querySelectorAll("canvas")];
    const [grown, tile] = await Promise.all([grow(), tooth()]);
    const planes = [];
    for (const [k, drawing] of grown.entries()) {
        planes.push(new Plane(canvases[k], drawing, tile));
        await pause();
    }
    const plants = planes.flatMap((p) => p.plants);
    const show = () => planes.forEach((p) => p.draw());
    const relight = () => {
        for (const p of planes)
            p.light(root.dataset.theme === "night");
        show();
    };
    for (const p of planes) {
        p.fit();
        new ResizeObserver(() => {
            p.fit();
            p.draw();
        }).observe(p.canvas);
        p.canvas.addEventListener("webglcontextlost", lost, { once: true });
    }
    relight();
    new MutationObserver(relight).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    // The poppy that carries the picture starts first, and the rest follow a beat apart.
    const [lead] = planes[2].plants;
    const others = plants.filter((p) => p !== lead);
    const starts = new Map([[lead, 0.1], ...others.map((p, k) => [p, 0.3 + 0.12 * k])]);
    let drawing = !calm;
    let clock = 0;
    let finish = () => { };
    const finished = new Promise((resolve) => (finish = resolve));
    const drawn = () => {
        drawing = false;
        for (const p of plants)
            p.t = p.lasts + 1;
        show();
        box.classList.add("is-drawn");
        finish();
    };
    const drawOn = (dt) => {
        clock += dt;
        for (const plane of planes) {
            let grew = false;
            for (const p of plane.plants) {
                const since = clock - starts.get(p);
                if (since <= 0 || p.t >= p.lasts)
                    continue;
                p.t = since * p.pace * 1.2;
                grew = true;
            }
            if (grew)
                plane.draw();
        }
        if (plants.every((p) => p.t >= p.lasts))
            drawn();
    };
    const due = beat();
    let asked = 0;
    let then = 0;
    const frame = (now) => {
        asked = 0;
        if (!due(now))
            return wake();
        const dt = Math.min(0.04, then ? (now - then) / 1000 : 1 / 60);
        then = now;
        if (drawing)
            drawOn(dt);
        let moving = drawing;
        for (const p of planes) {
            if (!p.step(dt))
                continue;
            p.draw();
            moving = true;
        }
        if (moving)
            wake();
        else
            then = 0;
    };
    const wake = () => {
        asked ||= requestAnimationFrame(frame);
    };
    // The flower under the pointer, which stays up a moment after the pointer leaves it.
    let held = null;
    let letting = 0;
    const lay = () => {
        if (held)
            held.want = false;
        held = null;
        letting = 0;
        wake();
    };
    const touch = (clientX, clientY, by) => {
        if (drawing || scrollY > innerHeight)
            return;
        let found = null;
        for (const plane of planes.toReversed()) {
            const r = plane.canvas.getBoundingClientRect();
            const k = FRAME[2] / r.width;
            const [x, y] = [(clientX - r.left) * k + FRAME[0], (clientY - r.top) * k + FRAME[1]];
            if (by && !calm)
                plane.brush(x, y, by * k);
            const p = found ? undefined : plane.under(x, y);
            if (p)
                found = { p, x, y };
        }
        if (found) {
            const { p, x, y } = found;
            clearTimeout(letting);
            letting = 0;
            if (held && held !== p)
                held.want = false;
            if (!p.real)
                p.wipe = [x, y];
            p.want = true;
            held = p;
            if (p.head && p.zone && "round" in p.zone) {
                const r = p.zone.round[2];
                p.aim = [clamp(((x - p.head[0]) / r) * 0.42, -0.42, 0.42), clamp(((p.head[1] - y) / r) * 0.34, -0.34, 0.34)];
            }
        }
        else if (held && !letting)
            letting = setTimeout(lay, 260);
        wake();
    };
    let lastX = 0;
    addEventListener("pointermove", (e) => {
        if (e.pointerType !== "touch")
            touch(e.clientX, e.clientY, clamp(e.clientX - lastX, -40, 40));
        lastX = e.clientX;
    }, { passive: true });
    // A finger has no hover: a tap takes a flower up, and a tap elsewhere lays it down.
    addEventListener("click", (e) => {
        if (e instanceof PointerEvent && e.pointerType === "touch")
            touch(e.clientX, e.clientY, 0);
    });
    if (drawing)
        wake();
    else
        drawn();
    await finished;
    return { prepare: () => planes.forEach((p) => p.prepare()) };
}
