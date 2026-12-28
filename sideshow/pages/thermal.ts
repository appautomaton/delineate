import { repeat, sheet } from "../svg.ts";

const COLOURS = ["#35e7b0", "#43ef76", "#72ff36", "#d6ef2b", "#ff791c"];

export function thermal(id: string): string {
  const dots: string[] = [];
  for (let row = 0; row < 100; row++) {
    for (let column = 0; column < 80; column++) {
      const x = column * 10 + 5, y = row * 10 + 5;
      const topEllipse = 1 - ((x - 725) / 260) ** 2 - ((y - 120) / 260) ** 2;
      const topShelf = y < 42 + 54 * Math.sin(x / 118) + 23 * Math.sin(x / 43);
      const lowerEdge = 873 + 63 * Math.sin(x / 104) + 24 * Math.sin(x / 39);
      const lowerEllipse = 1 - ((x - 90) / 290) ** 2 - ((y - 1015) / 205) ** 2;
      const top = topEllipse > 0.06 + 0.055 * Math.sin(x / 29 + y / 37) || topShelf;
      const bottom = y > lowerEdge || lowerEllipse > 0.16;
      if (!top && !bottom) continue;
      const hash = Math.abs(Math.sin(column * 91.17 + row * 173.31) * 43758.5453) % 1;
      if (hash < 0.055) continue;
      const hotA = Math.exp(-(((x - 785) / 100) ** 2 + ((y - 210) / 90) ** 2));
      const hotB = Math.exp(-(((x - 120) / 130) ** 2 + ((y - 955) / 90) ** 2));
      const heat = Math.max(0, Math.min(0.999, 0.22 + hotA * 0.75 + hotB * 0.65 + 0.17 * Math.sin(x / 38 + y / 61)));
      const colour = COLOURS[Math.floor(heat * COLOURS.length)];
      const radius = 2.05 + heat * 1.05;
      dots.push(`<circle cx="${x}" cy="${y}" r="${radius.toFixed(2)}" fill="${colour}"/>`);
    }
  }
  return sheet(id, "Advanced thermal detection", "thermal-art", `
    <defs><linearGradient id="${id}-scan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff1608" stop-opacity=".25"/><stop offset=".2" stop-color="#ff240b"/><stop offset=".8" stop-color="#ff2d0a"/><stop offset="1" stop-color="#ff1608" stop-opacity=".3"/></linearGradient></defs>
    <rect width="800" height="1000" fill="#050605"/>
    <g stroke="#242824" stroke-width="1">${repeat(13, (i) => `<path d="M${i * 66} 0V1000"/>`)}</g>
    <g fill="#171917" font-size="143" font-weight="400" letter-spacing="-7"><text x="-15" y="505">Advanced</text><text x="-15" y="655">Detection</text></g>
    <g class="thermal-field">${dots.join("")}</g>
    <g class="thermal-scan"><rect x="0" y="506" width="800" height="62" fill="url(#${id}-scan)"/><path d="M0 507H800" stroke="#ff5940" stroke-opacity=".5"/></g>
    <g fill="#8dff46" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="27" letter-spacing="1">
      <text x="112" y="530" textLength="656" lengthAdjust="spacing">THERE IS NO DARKNESS</text>
      <text x="112" y="582" textLength="656" lengthAdjust="spacing">IN THE THERMAL DOMAIN</text>
    </g>
    <g class="mono" font-size="9" fill="#767b71"><text x="24" y="28">ZR-00 / NIGHT SYSTEMS</text><text x="776" y="28" text-anchor="end">THERMAL ARRAY / LIVE</text><text x="24" y="978">ADVANCED DETECTION DIVISION</text><text x="776" y="978" text-anchor="end">λ 8—14 μm</text></g>
  `);
}
