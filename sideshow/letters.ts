// Words as masks, for the pages whose name is made of the thing itself: 255 inside a letter, 0 outside.

export type Line = { text: string; font: string; x: number; y: number; width?: number; stretch?: number; align?: CanvasTextAlign; weight?: number };
export type Mask = { w: number; h: number; cover: Uint8Array };
/** The part of a page a mask covers, from `top` down, when it is not all of it. */
export type Part = { top: number; tall: number };

/** Sets lines on a sheet of 800 by 1000 at `scale` pixels to a unit. A line with a `width` is sized to fill it, and
    `weight` thickens it by so many units. */
export async function mask(lines: Line[], scale: number, extra?: (c: CanvasRenderingContext2D) => void, { top, tall }: Part = { top: 0, tall: 1000 }): Promise<Mask> {
  await Promise.all(lines.map((l) => document.fonts.load(l.font, l.text)));
  const w = Math.round(800 * scale), h = Math.round(tall * scale);
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = "#fff";
  for (const { text, font, x, y, width, stretch = 1, align = "left", weight = 0 } of lines) {
    c.font = font;
    c.textAlign = align;
    const m = c.measureText(text);
    // Measured from the ink itself, so that a line touches both edges of its measure.
    const k = width ? width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) : 1;
    c.setTransform(scale * k, 0, 0, scale * k * stretch, scale * (x + (width && align === "left" ? m.actualBoundingBoxLeft * k : 0)), scale * (y - top));
    c.fillText(text, 0, 0);
    if (weight) { c.strokeStyle = "#fff"; c.lineWidth = weight / k; c.strokeText(text, 0, 0); }
  }
  c.setTransform(scale, 0, 0, scale, 0, -top * scale);
  extra?.(c);
  const { data } = c.getImageData(0, 0, w, h);
  const cover = new Uint8Array(w * h);
  for (let i = 0; i < cover.length; i++) cover[i] = data[i * 4 + 3];
  return { w, h, cover };
}
