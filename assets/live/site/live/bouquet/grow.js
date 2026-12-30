// What stands in the opening, worked out off the page's thread and handed over whole. Few kinds, one of them large: the
// red poppy that is the site's own mark carries the picture, and the rest keep their distance from it. Three planes,
// as the page parts them when it scrolls. The frame shows the drawing down to y = 820; every stem runs on to y = 990,
// so when the planes part none of them shows a cut end.
import { Sheet } from "./crayon.js?316b76f7";
import { bud, cosmos, foxglove, grass, iris, leaf, poppy, protea, stem, tulip } from "./flowers.js?316b76f7";
const FOOT = 990;
function grow() {
    const [back, mid, front] = [new Sheet(), new Sheet(), new Sheet()];
    // Front: the poppy that carries the picture, and the iris cut by the page's edge.
    front.plant(1300, FOOT, 640, 31, (h) => {
        stem(h, [[1322, FOOT], [1338, 780], [1304, 600], [1266, 410]], 9.5, { hairs: 54 });
        leaf(h, [1334, 800], [1420, 790], [1432, 664], 34);
        poppy(h, 1254, 336, 162, { pitch: 0.5, yaw: -0.1, turn: 0.42 });
    }, { takes: 3.6, zone: { round: [1254, 336, 160] } });
    front.plant(1520, FOOT, 380, 32, (h) => {
        const blade = { light: "sage", gap: 9 };
        leaf(h, [1470, FOOT], [1440, 800], [1414, 640], 13, blade);
        leaf(h, [1560, FOOT], [1590, 800], [1612, 500], 14, blade);
        stem(h, [[1520, FOOT], [1526, 860], [1514, 740], [1512, 690]], 8.5);
        iris(h, 1510, 640, 118, { pitch: 1.02, yaw: 0.1 });
        leaf(h, [1536, FOOT + 10], [1540, 860], [1580, 720], 13, blade);
    }, { takes: 3.2, zone: { round: [1510, 640, 122] } });
    front.plant(960, FOOT, 320, 33, (h) => {
        leaf(h, [986, FOOT], [900, 830], [962, 690], 42, { main: "olive", second: "green", light: "sage" });
    }, { takes: 1.6 });
    // Mid: the protea low down among its leaves, a tulip and a cosmos.
    mid.plant(1100, FOOT, 400, 21, (h) => {
        stem(h, [[1112, FOOT], [1116, 860], [1098, 760], [1092, 690]], 10, { light: "pink", dark: "maroon" });
        for (const [y, side, long, up] of [[910, 1, 118, 50], [872, -1, 122, 60], [822, 1, 112, 66], [786, -1, 100, 62], [742, 1, 82, 52]]) {
            leaf(h, [1108, y], [1108 + side * long * 0.55, y - up * 0.2 - 14], [1108 + side * long, y - up], long * 0.2, { gap: 7.5 });
        }
        protea(h, 1090, 646, 112, { pitch: 0.74, yaw: 0.16 });
    }, { takes: 3, zone: { round: [1090, 646, 100] } });
    mid.plant(1340, FOOT, 300, 22, (h) => {
        for (const [x, up, bend] of [[1212, 250, -22], [1356, 300, 34], [1374, 390, 18]])
            grass(h, x, FOOT, up, bend);
    }, { takes: 1.2 });
    mid.plant(1012, FOOT, 440, 23, (h) => {
        stem(h, [[1000, FOOT], [1008, 800], [1000, 640], [1006, 545]], 7);
        leaf(h, [1000, 900], [1032, 740], [1052, 640], 15, { light: "sage", gap: 9 });
        tulip(h, 1006, 548, 46, { pitch: 1.3, yaw: 0.2 });
    }, { takes: 2.4, zone: { round: [1006, 548, 62] } });
    mid.plant(1412, FOOT, 460, 24, (h) => {
        stem(h, [[1420, FOOT], [1416, 780], [1398, 640], [1404, 556]], 4.4);
        cosmos(h, 1406, 540, 66, { pitch: 0.62, yaw: -0.3 });
    }, { takes: 2.2, zone: { round: [1406, 540, 66] } });
    // Back: the foxglove far off at the right, a young poppy and a bud leaning out to the left, and grass.
    back.plant(900, FOOT, 520, 5, (h) => {
        for (const [x, up, bend] of [[862, 400, -40], [884, 520, -22], [905, 450, 26], [1018, 430, 30], [1036, 330, 58]])
            grass(h, x, FOOT, up, bend);
    }, { takes: 1.4 });
    back.plant(960, FOOT, 700, 11, (h) => {
        stem(h, [[985, FOOT], [992, 760], [948, 540], [930, 352]], 5.5, { hairs: 26 });
        poppy(h, 928, 330, 70, { pitch: 0.95, yaw: -0.35, turn: 0.9, n: 4, fine: 1.1 });
    }, { takes: 2.2, zone: { round: [928, 330, 74] } });
    back.plant(1075, FOOT, 840, 12, (h) => {
        stem(h, [[1090, FOOT], [1100, 640], [1064, 330], [1040, 168], [1008, 134], [985, 180]], 4.6, { hairs: 30 });
        bud(h, 984, 200, 27, Math.PI / 2 + 0.12);
    }, { takes: 1.8, zone: { round: [984, 200, 40] } });
    back.plant(1480, FOOT, 880, 14, (h) => {
        stem(h, [[1478, FOOT], [1486, 640], [1474, 330], [1459, 120]], 7, { taper: 0.46 });
        foxglove(h, 1474, 122, 470, 66, -14);
    }, { takes: 2.8, zone: { box: [1416, 112, 1532, 540] } });
    return [back, mid, front].map((sheet) => sheet.drawing());
}
const grown = grow();
postMessage(grown, { transfer: grown.flatMap(({ strokes, solids }) => [strokes.vertices.buffer, strokes.indices.buffer, solids.vertices.buffer, solids.indices.buffer]) });
