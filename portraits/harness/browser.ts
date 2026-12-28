// The one way this project drives a browser: the system Google Chrome, through the pinned
// playwright-core. Renders, screenshots, and performance traces all launch here.
import { writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright-core";

export function launch(): Promise<Browser> {
  return chromium.launch({ channel: "chrome" });
}

/** Saves what `page` shows as a WebP at quality 95, for looking at: a quarter of a PNG's size or less, and nothing the
    eye would miss. Where the pixels are measured, take a PNG with page.screenshot() instead. */
export async function photograph(page: Page, path: string, options: { fullPage?: boolean } = {}): Promise<void> {
  writeFileSync(path, await page.screenshot({ ...options, type: "webp", quality: 95 }));
}
