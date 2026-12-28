// The one way this project drives a browser: the system Google Chrome, through the pinned
// playwright-core. Renders, screenshots, and performance traces all launch here.
import { writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright-core";

export function launch(): Promise<Browser> {
  return chromium.launch({ channel: "chrome" });
}

/** Saves what `page` shows as a WebP at quality 95, for looking at: a fraction of a PNG's size, and nothing the eye would
    miss. Where the pixels are measured, or must stay clear behind a drawing, take page.screenshot() instead. */
export async function photograph(page: Page, path: string): Promise<void> {
  const session = await page.context().newCDPSession(page);
  try {
    const { cssVisualViewport: view } = await session.send("Page.getLayoutMetrics");
    const { pageX: x, pageY: y, clientWidth: width, clientHeight: height } = view;
    // Left to itself, Chrome saves one pixel to a CSS px, half the detail of a screen that has two.
    const scale = await page.evaluate<number>("devicePixelRatio");
    const { data } = await session.send("Page.captureScreenshot", { format: "webp", quality: 95, clip: { x, y, width, height, scale } });
    writeFileSync(path, Buffer.from(data, "base64"));
  } finally {
    await session.detach();
  }
}
