// Every page is an 800 × 1000 SVG. The instance id keeps filters and masks distinct when the opening
// page is repeated at the end of the reel.

export const esc = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export function sheet(id: string, title: string, className: string, body: string): string {
  return `<svg id="${esc(id)}" class="art ${className}" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export function repeat(count: number, draw: (index: number) => string): string {
  return Array.from({ length: count }, (_, index) => draw(index)).join("");
}

export function paragraphs(x: number, y: number, lines: string[], step = 13, className = "micro"): string {
  return `<text class="${className}" x="${x}" y="${y}">${lines.map((line, index) => `<tspan x="${x}" dy="${index ? step : 0}">${esc(line)}</tspan>`).join("")}</text>`;
}

export function registration(id: string): string {
  return `<g id="${esc(id)}" class="registration" fill="none" stroke="currentColor" stroke-width="0.8"><circle cx="0" cy="0" r="7"/><circle cx="0" cy="0" r="2.5"/><path d="M-12 0H12M0-12V12"/><text x="10" y="-9" fill="currentColor" stroke="none" class="micro">®</text></g>`;
}
