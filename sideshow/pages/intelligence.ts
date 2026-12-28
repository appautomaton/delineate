import { repeat, sheet } from "../svg.ts";

export function intelligence(id: string): string {
  function monogram(x: number, y: number): string {
    return `<g class="si-monogram" transform="translate(${x} ${y})" fill="#ff2b0a">
      ${repeat(10, (i) => {
        const widths = [300, 300, 300, 180, 180, 300, 300, 300, 120, 120];
        return `<rect x="0" y="${i * 15}" width="${widths[i]}" height="9"/>`;
      })}
      ${repeat(10, (i) => {
        const widths = [180, 180, 95, 95, 180, 180, 180, 95, 95, 180];
        return `<rect x="325" y="${i * 15}" width="${widths[i]}" height="9"/>`;
      })}
      <rect x="325" y="0" width="75" height="54"/>
    </g>`;
  }
  function lockup(y: number, mirror: boolean): string {
    return `<g transform="translate(0 ${y})">
      ${monogram(mirror ? 355 : -5, 0)}
      <g fill="#f2f2ed" font-size="72" font-weight="350" letter-spacing="-4.5"><text x="320" y="93">Super</text><text x="320" y="157">Intelligence</text></g>
      <circle cx="750" cy="68" r="20" fill="none" stroke="#f2f2ed" stroke-width="2"/><text x="750" y="81" fill="#f2f2ed" font-size="36" text-anchor="middle">R</text>
      <text x="40" y="218" fill="#484844" font-size="21" font-weight="600" letter-spacing=".2">HUMAN CAPABILITY / AMPLIFIED</text>
    </g>`;
  }
  return sheet(id, "Super Intelligence — human capability amplified", "intelligence-art", `
    <rect width="800" height="1000" fill="#0d0d0c"/>
    ${lockup(-42, false)}${lockup(324, true)}${lockup(690, false)}
  `);
}
