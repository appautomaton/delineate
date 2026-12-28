// The bouquet's crayons, by name, and what each name is by day, by night, and in the round.

export const INKS = [
  "paper", "red", "maroon", "pink", "ochre", "blue", "deep", "violet", "green", "olive",
  "pine", "graphite", "rust", "sage", "wheat", "lilac", "pale", "anther", "glow", "veil",
] as const;
export type Ink = (typeof INKS)[number];
type Palette = Record<Ink, string>;

const DAY: Palette = {
  paper: "#F8F7F2", red: "#D5402A", maroon: "#7F1D24", pink: "#E794A2", ochre: "#E2A52F", blue: "#2C54BE", deep: "#17286B",
  violet: "#7B5DBB", green: "#4D8042", olive: "#9AA84C", pine: "#26503B", graphite: "#2B2930", rust: "#C25C28", sage: "#9DB68B",
  wheat: "#EFD08A", lilac: "#A995D6", pale: "#EFE6EE", anther: "#2B2930", glow: "#E9A83A", veil: "#F0D596",
};
// On dark paper crayon reads as pastel. A stamen turns light, and what lies under a petal turns dark, or it would glare.
const NIGHT: Palette = {
  paper: "#111A24", red: "#F0583C", maroon: "#A3303C", pink: "#F0A3AB", ochre: "#F4B948", blue: "#4C8CEB", deep: "#24469C",
  violet: "#A586E8", green: "#69A868", olive: "#B4BB62", pine: "#3A7258", graphite: "#1B161F", rust: "#DC7437", sage: "#A6C49A",
  wheat: "#F6E0A4", lilac: "#B9A6EA", pale: "#F4EEF3", anther: "#F3DDAA", glow: "#B23A2C", veil: "#A07C8C",
};
// In the round a thing keeps its own colour by day and by night; it is the light that changes.
const SOLID: Palette = { ...DAY, pale: "#D8CDDD", glow: "#E0752E", veil: "#EBC58A", graphite: "#231C26", anther: "#1E1A22" };
const SOLID_NIGHT: Palette = {
  ...SOLID, red: "#DB4A31", blue: "#3A74D6", deep: "#1D3A86", violet: "#8E6CD2", green: "#4F8E52", pine: "#26543F", pink: "#E799A2", pale: "#CFC6D8",
};

const channels = (p: Palette) => new Float32Array(INKS.flatMap((k) => [1, 3, 5].map((i) => parseInt(p[k].slice(i, i + 2), 16) / 255)));

/** The colours of both sides of the drawing, wax and solid, as the shaders take them. */
export const colours = (night: boolean) => ({ wax: channels(night ? NIGHT : DAY), solid: channels(night ? SOLID_NIGHT : SOLID) });
