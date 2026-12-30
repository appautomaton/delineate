// The reader's hands: a pointer, a finger or the keys, reaching into an opening.
// How far a pointer may slip, in CSS px, and still have only tapped.
const SLIP = 5;
/** Lets what is in an opening answer a pointer that only passes over it: for a card, which is itself a link. */
export function notice(el, opening, keeper) {
    const off = new AbortController(), on = { signal: off.signal };
    const { thing } = opening;
    el.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch")
            return;
        const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        opening.look(x, y);
        thing.pass?.(opening.aim(x, y));
        keeper.wake(opening);
    }, on);
    for (const type of ["pointerenter", "pointerleave"])
        el.addEventListener(type, (e) => {
            if (e.pointerType === "touch")
                return;
            if (type === "pointerleave")
                opening.leave();
            thing.greet?.(type === "pointerenter");
            keeper.wake(opening);
        }, on);
    return () => off.abort();
}
/** Lets the reader take hold of what is in an opening. Returns a way to let go of it all. */
export function reach(el, opening, keeper) {
    const off = new AbortController(), on = { signal: off.signal };
    const { thing } = opening;
    let down = null;
    // Where in the opening, in its own px: the page may be showing it larger than it is.
    const at = (e) => {
        const r = el.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * el.offsetWidth, ((e.clientY - r.top) / r.height) * el.offsetHeight];
    };
    const wake = () => {
        opening.spoil();
        keeper.wake(opening);
    };
    el.addEventListener("pointermove", (e) => {
        const [x, y] = at(e);
        if (down) {
            if (e.pointerId !== down.id)
                return;
            if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLIP)
                down.tapped = false;
            if (!down.tapped)
                thing.drag(opening.aim(x, y), Math.max(1, e.timeStamp - down.then) / 1000);
            down.then = e.timeStamp;
        }
        else if (e.pointerType !== "touch") {
            opening.look(x, y);
            thing.pass?.(opening.aim(x, y));
        }
        else
            return;
        wake();
    }, on);
    el.addEventListener("pointerdown", (e) => {
        if (e.button || down)
            return;
        down = { id: e.pointerId, x: e.clientX, y: e.clientY, tapped: true, then: e.timeStamp };
        el.setPointerCapture(e.pointerId);
        el.classList.add("is-held");
        thing.press(opening.aim(...at(e)));
        wake();
    }, on);
    const let_ = (e) => {
        if (!down || e.pointerId !== down.id)
            return;
        const tapped = down.tapped && e.type === "pointerup";
        down = null;
        el.classList.remove("is-held");
        thing.release(tapped, opening.aim(...at(e)));
        wake();
    };
    el.addEventListener("pointerup", let_, on);
    el.addEventListener("pointercancel", let_, on);
    el.addEventListener("pointerleave", () => {
        if (down)
            return;
        opening.leave();
        wake();
    }, on);
    el.addEventListener("keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey)
            return;
        const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [0, 0];
        if (e.key === "Enter" || e.key === " ") {
            if (!e.repeat)
                thing.act();
        }
        else if ((x || y) && thing.nudge)
            thing.nudge(x, y);
        else
            return;
        e.preventDefault();
        wake();
    }, on);
    return () => off.abort();
}
