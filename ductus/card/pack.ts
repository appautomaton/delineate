// Letters as text. A letter is taken at several places, a row of whole numbers for each: every weight without serifs, then
// every weight at each next stop of the serif, the last with them out. Points move nearly in straight lines, so a number is told by how far it is from where the rows
// before it lead: mostly nothing, or one or two.

/** Where the number at `i` of row `k` is to be expected, from what stands before it. */
function guess(rows: readonly ArrayLike<number>[], k: number, i: number, weights: readonly number[]): number {
  const [row, w] = [rows[k], weights.length];
  const back = (r: ArrayLike<number>) => (i > 1 ? r[i - 2] : 0); // the point before it
  if (!k) return back(row);
  if (k === 1) return rows[0][i] + back(row) - back(rows[0]);
  if (k % w === 0) return rows[k - w][i] + back(row) - back(rows[k - w]);
  if (k > w) return rows[k - w][i] + rows[k - 1][i] - rows[k - w - 1][i];
  const [a, b] = [rows[k - 1][i], rows[k - 2][i]];
  return Math.round(a + ((a - b) * (weights[k] - weights[k - 1])) / (weights[k - 1] - weights[k - 2]));
}

// A small number is one character round P; a larger one is a tilde and three digits, 64 to each.
const ZERO = 80;
const MOST = 44;
const HALF = 32 * 64 * 64;

export function pack(rows: readonly number[][], weights: readonly number[]): string {
  return rows.map((row, k) => row.map((v, i) => {
    const d = v - guess(rows, k, i, weights);
    return Math.abs(d) <= MOST ? String.fromCharCode(ZERO + d) : `~${[4096, 64, 1].map((unit) => String.fromCharCode(48 + (Math.floor((d + HALF) / unit) % 64))).join("")}`;
  }).join("")).join("");
}

/** `serifs` is how many stops of the serif there are. */
export function unpack(text: string, weights: readonly number[], serifs: number): Float32Array[] {
  const said: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "~") said.push(text.charCodeAt(i) - ZERO);
    else said.push([1, 2, 3].reduce((v, k) => v * 64 + text.charCodeAt(i + k) - 48, 0) - HALF), (i += 3);
  }
  const places = weights.length * serifs, length = said.length / places;
  const rows = Array.from({ length: places }, () => new Float32Array(length));
  rows.forEach((row, k) => row.forEach((_, i) => (row[i] = said[k * length + i] + guess(rows, k, i, weights))));
  return rows;
}
