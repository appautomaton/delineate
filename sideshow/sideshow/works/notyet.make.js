// Not Yet's eggs: where each sits, how it is turned, whose egg it is, and the moulded tray.
import { chance } from "./kit.make.js?316b76f7";
export const ACROSS = 5, DOWN = 5, WIDE = 156, HIGH = 139, LEFT = 88, TOP = 78;
export const TRAY = 712; // where its near edge is
export const EACH = 8; // numbers to an egg: x, y, half its width, length to width, how sharp one end, whose, how it lies, chance
// Whose eggs they are: half width, length to its width, how pear-shaped, and the ground of the shell. The shader marks
// them in this order.
export const LAID = [
    [50, 1.34, 0.20, "#69c3cb"], // 0 thrush: sky blue, a few black spots
    [54, 1.52, 0.52, "#74bfae"], // 1 guillemot: blue-green, scrawled round and round
    [55, 1.36, 0.36, "#d8c594"], // 2 plover: stone, blotched near black
    [52, 1.22, 0.14, "#f3d5b4"], // 3 kestrel: brick red marbled on cream
    [48, 1.32, 0.22, "#f2e4dd"], // 4 bunting: pale, written on in a fine hand
    [58, 1.28, 0.22, "#12423f"], // 5 emu: dark green, grained like leather
    [50, 1.30, 0.24, "#fbf3e6"], // 6 wren: white, a wreath of red about the blunt end
    [56, 1.30, 0.26, "#cf8052"], // 7 hen: brown, and brown
    [52, 1.40, 0.30, "#e6d6ad"], // 8 oystercatcher: buff, streaked and ringed
    [53, 1.26, 0.10, "#7a2440"], // 9 tinamou: plain wine, and shining
];
const ORDER = [6, 0, 2, 5, 4, 9, 8, 1, 7, 3, 2, 3, 6, 0, 5, 7, 5, 4, 9, 8, 1, 6, 0, 3, 7]; // no two alike side by side
/** The one that has happened: its cup holds only the shell. */
export const HATCHED = 18;
export function clutch() {
    const { between, random } = chance(12), out = [];
    ORDER.forEach((who, k) => {
        const [r, long, pear] = LAID[who];
        out.push(LEFT + (k % ACROSS) * WIDE, TOP + Math.floor(k / ACROSS) * HIGH, r * between(0.97, 1.03), long, pear, who, Math.PI / 2 + between(-0.34, 0.34), random() * 100);
    });
    return new Float32Array(out);
}
