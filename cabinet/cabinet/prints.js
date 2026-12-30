// Everything in the cabinet that was drawn flat first, by name: the linings, and what is printed on the things.
import { chart } from "./chart.js?316b76f7";
import { label } from "./label.js?316b76f7";
import { wing } from "./wing.js?316b76f7";
import { LININGS, lining } from "./linings.js?316b76f7";
export const PRINTS = {
    ...Object.fromEntries(Object.keys(LININGS).map((name) => [name, () => lining(name)])),
    chart,
    label,
    wing,
};
