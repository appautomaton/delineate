// Where things lie in the page, in its own px.
/** Where an element is laid out in the page. Not where it is seen: a work may be shifted or scaled. */
export function box(el) {
    let [x, y] = [0, 0];
    for (let e = el; e instanceof HTMLElement; e = e.offsetParent) {
        x += e.offsetLeft;
        y += e.offsetTop;
    }
    const { offsetWidth: w, offsetHeight: h } = el;
    return { x, y, r: x + w, b: y + h, w, h };
}
