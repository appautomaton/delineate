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
// a card too; by night the colours come up out of the dark page and the paper is not lit so brightly.
const DAY = { green: "#14432c", blue: "#0c2c4d", paper: "#f1ecdd" };
const NIGHT = { green: "#174b31", blue: "#1c4a78", paper: "#e6dfcb" };

export const SHOWN: readonly Side[] = [
  { face: "delineate", lines: ["Delin", "eate"], day: [DAY.blue, DAY.paper], night: [NIGHT.blue, NIGHT.paper] },
  { face: "delineate-italic", lines: ["Delin", "eate"], day: [DAY.paper, DAY.blue], night: [NIGHT.paper, NIGHT.blue] },
  { face: "renocrypt", lines: ["Reno", "crypt"], day: [DAY.green, DAY.paper], night: [NIGHT.green, NIGHT.paper] },
  { face: "renocrypt-italic", lines: ["Reno", "crypt"], day: [DAY.paper, DAY.green], night: [NIGHT.paper, NIGHT.green] },
];
