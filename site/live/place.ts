// Where things lie in the page, in its own px.

export type Box = { x: number; y: number; r: number; b: number; w: number; h: number };

/** Where an element is laid out in the page. Not where it is seen: a work may be shifted or scaled. */
export function box(el: HTMLElement): Box {
  let [x, y] = [0, 0];
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  const { offsetWidth: w, offsetHeight: h } = el;
  return { x, y, r: x + w, b: y + h, w, h };
}
