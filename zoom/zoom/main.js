// Zoom's page: the fall, the line under it, and the hands on it.
//
//   ?at=1.5   where to begin, in worlds: halfway through the second
//   ?still    begin at rest
//   ?theme=   day or night
import { Fall } from "./fall.js?316b76f7";
import { paintStill } from "./still.js?316b76f7";
import { WORLDS } from "./worlds/index.js?316b76f7";
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const canvas = document.querySelector(".picture");
const line = document.querySelector(".line");
const button = (name) => document.querySelector(`[data-do="${name}"]`);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const isNight = () => root.dataset.theme === "night";
// ---- The line. It is laid down word by word as its world opens, and taken up before the next.
let said = -1;
function say(k) {
    if (k === said)
        return;
    const before = said;
    said = k;
    line.classList.remove("is-said");
    if (k < 0)
        return;
    const set = () => {
        if (said !== k)
            return;
        const words = WORLDS[k].line.split(" ");
        const text = document.createElement("b");
        text.style.fontWeight = "inherit";
        words.forEach((word, i) => {
            const span = document.createElement("span");
            span.style.setProperty("--i", String(i));
            span.textContent = i < words.length - 1 ? `${word} ` : word;
            text.append(span);
        });
        line.replaceChildren(text);
        // Laid out once unsaid, so that it is seen to be said.
        void line.offsetWidth;
        line.classList.add("is-said");
    };
    if (before >= 0 && !calm.matches)
        setTimeout(set, 720);
    else
        set();
}
function light(night) {
    root.dataset.theme = night ? "night" : "day";
    document.querySelector('meta[name="theme-color"]').content = night ? "#111A24" : "#F6F1E6";
    button("light").setAttribute("aria-label", night ? "By day" : "By night");
    button("light").title = `${night ? "By day" : "By night"} (D)`;
}
const keep = (night) => {
    try {
        localStorage.setItem("delineate-theme", night ? "night" : "day");
    }
    catch {
        // Kept for this visit only.
    }
};
light(isNight());
function falls() {
    const fall = new Fall({
        canvas,
        worlds: WORLDS,
        night: isNight(),
        calm: calm.matches,
        still: calm.matches || params.has("still"),
        ragged: 8,
        onFrame: ({ camera, at }) => {
            // Said a little before a world has opened, and unsaid by the time its own opening has the eye.
            const into = at - Math.floor(at / camera.round) * camera.round;
            const k = camera.starts.findIndex((start) => into >= start - 0.3 && into < start + 1.9);
            const next = k === WORLDS.length || into > camera.round - 0.3 ? 0 : k;
            say(next >= 0 && (next || into < 1.9 || into > camera.round - 0.3) ? next : -1);
        },
    });
    const { camera } = fall;
    // Worlds are not all as deep: a place is given in worlds and kept in octaves.
    const place = (t) => {
        const k = Math.floor(t);
        const n = WORLDS.length;
        const lap = Math.floor(k / n);
        const j = k - lap * n;
        return lap * camera.round + camera.starts[j] + (t - k) * (camera.starts[j + 1] - camera.starts[j]);
    };
    fall.at = place(Number(params.get("at")) || 0);
    new ResizeObserver(() => fall.fit()).observe(canvas);
    const show = () => {
        document.body.dataset.playing = String(fall.playing);
        const name = fall.playing ? "Pause" : "Play";
        button("play").setAttribute("aria-label", name);
        button("play").title = `${name} (space)`;
    };
    const play = () => {
        fall.play();
        show();
    };
    const turn = () => {
        light(!isNight());
        keep(isNight());
        fall.night(isNight());
    };
    show();
    button("play").addEventListener("click", play);
    // How fast it falls by itself, kept for the next visit. The slider runs in doublings: half its own pace, once, twice, four times.
    const slider = document.querySelector("[data-speed]");
    const quicken = () => {
        fall.quick = 2 ** slider.valueAsNumber;
        slider.setAttribute("aria-valuetext", `${Number(fall.quick.toFixed(1))} times`);
    };
    try {
        slider.value = localStorage.getItem("delineate-zoom-speed") ?? "0";
    }
    catch {
        // It begins at its own pace.
    }
    quicken();
    slider.addEventListener("input", () => {
        quicken();
        try {
            localStorage.setItem("delineate-zoom-speed", slider.value);
        }
        catch {
            // Kept for this visit only.
        }
    });
    button("light").addEventListener("click", turn);
    // Another of the site's pages, in another tab, may turn the light.
    addEventListener("storage", (e) => {
        if (e.key !== "delineate-theme" || !e.newValue)
            return;
        light(e.newValue === "night");
        fall.night(isNight());
    });
    calm.addEventListener("change", () => location.reload());
    // By wheel, by hand, by two fingers, by key. A page's height of travel is about one world.
    const octaves = (px) => (px / Math.max(480, innerHeight)) * 5;
    canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const px = e.deltaY * [1, 28, innerHeight][e.deltaMode];
        // A pinch on a trackpad comes as a wheel with the control key, and is a scale.
        if (e.ctrlKey)
            fall.move(-px / 70);
        else
            fall.push(octaves(px) * 1.1);
    }, { passive: false });
    const hands = new Map();
    const apart = () => {
        const [a, b] = [...hands.values()];
        return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    let speed = 0;
    let then = 0;
    canvas.addEventListener("pointerdown", (e) => {
        canvas.setPointerCapture(e.pointerId);
        hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
        speed = 0;
        then = e.timeStamp;
    });
    canvas.addEventListener("pointermove", (e) => {
        const hand = hands.get(e.pointerId);
        if (!hand) {
            if (e.pointerType === "mouse")
                fall.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
            return;
        }
        const was = apart();
        const by = octaves(hand.y - e.clientY);
        hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
        // Two fingers that part bring the picture nearer by as much as they part.
        const move = hands.size > 1 ? Math.log2(Math.max(1, apart()) / Math.max(1, was)) : by;
        const dt = Math.max(1, e.timeStamp - then) / 1000;
        then = e.timeStamp;
        speed = speed * 0.7 + (move / dt) * 0.3;
        fall.move(move);
    });
    const release = (e) => {
        if (!hands.delete(e.pointerId))
            return;
        // A hand that had come to rest lets go of nothing.
        if (!hands.size && e.timeStamp - then < 90)
            fall.push(Math.max(-4, Math.min(4, speed)));
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", () => fall.lean(0, 0));
    addEventListener("keydown", (e) => {
        // On the slider the arrows are the slider's.
        if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLInputElement && e.key.startsWith("Arrow")))
            return;
        const own = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
        const at = {
            ArrowUp: () => fall.hold(1.1),
            ArrowDown: () => fall.hold(-1.1),
            ArrowRight: () => fall.step(1),
            ArrowLeft: () => fall.step(-1),
            PageDown: () => fall.step(1),
            PageUp: () => fall.step(-1),
            d: turn,
            D: turn,
        };
        if (e.key === " " && !own)
            at[" "] = play;
        if (calm.matches) {
            at.ArrowUp = () => fall.move(0.12);
            at.ArrowDown = () => fall.move(-0.12);
        }
        if (!at[e.key])
            return;
        e.preventDefault();
        if (!e.repeat || calm.matches)
            at[e.key]();
    });
    addEventListener("keyup", (e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowDown")
            fall.hold(0);
    });
    addEventListener("blur", () => fall.hold(0));
    Object.assign(window, { zoom: { fall, place } });
    return fall;
}
let fall = null;
try {
    fall = falls();
}
catch (e) {
    // No WebGL2: the lake, painted once.
    console.info("Zoom: a still, for", e.message);
}
if (fall) {
    await fall.ready();
    fall.draw();
}
else {
    document.body.dataset.still = "";
    // A canvas that has refused one kind of drawing may refuse another.
    const picture = canvas.cloneNode();
    canvas.replaceWith(picture);
    const paint = () => paintStill(picture, isNight());
    say(0);
    button("light").addEventListener("click", () => {
        light(!isNight());
        keep(isNight());
        void paint();
    });
    new ResizeObserver(() => void paint()).observe(picture);
}
root.dataset.ready = "";
