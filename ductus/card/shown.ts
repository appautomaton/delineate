// What the card shows, side after side: left alone it turns to the next, and from the last back to the first. A family is one
// more entry here, or two where it has an italic. bake.ts takes the letters it needs from the same list.

export type Side = {
  /** The face, by its key in ductus/faces/index.ts. */
  face: string;
  /** Its words, a line to a string, as large as the card takes them: the first line stands to the left, the last to the right. */
  lines: readonly string[];
  /** The ground and the ink, by day and by night. */
  day: readonly [ground: string, ink: string];
  night: readonly [ground: string, ink: string];
};

// Each family has one colour, exchanged with the paper from side to side. The paper is deeper than the page's, so that its side is
// a card too. By night no side is light: the paper goes darker than the page, and the colour is in the letters. The type page
// has the same colours (ductus/page/page.css), since the card grows into it.
const DAY = { green: "#14432c", blue: "#0c2c4d", paper: "#f1ecdd" };
const NIGHT = { green: "#0e3623", blue: "#0b2747", pale: "#dcd5c3" };

export const SHOWN: readonly Side[] = [
  { face: "delineate", lines: ["Delin", "eate"], day: [DAY.blue, DAY.paper], night: [NIGHT.blue, NIGHT.pale] },
  { face: "delineate-italic", lines: ["Delin", "eate"], day: [DAY.paper, DAY.blue], night: ["#0a121c", "#a2c1e3"] },
  { face: "renocrypt", lines: ["Reno", "crypt"], day: [DAY.green, DAY.paper], night: [NIGHT.green, NIGHT.pale] },
  { face: "renocrypt-italic", lines: ["Reno", "crypt"], day: [DAY.paper, DAY.green], night: ["#0a1410", "#a1ccb1"] },
];
