import { paragraphs, repeat, sheet } from "../svg.ts";

export function orbital(id: string): string {
  return sheet(id, "SP-01 — orbital defence systems", "orbital-art", `
    <defs>
      <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="17"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="table" tableValues="0 .3"/></feComponentTransfer>
      </filter>
    </defs>
    <rect width="800" height="1000" fill="#151813"/><rect width="800" height="1000" filter="url(#${id}-grain)" opacity=".72"/>
    <path d="M615 0h185v1000H520c104-274 104-659 95-1000z" fill="#060806" opacity=".3"/>
    <g transform="translate(45 312)">
      <path d="M0 143H218" stroke="#a523a9" stroke-width="5"/><rect x="218" y="84" width="160" height="60" fill="#a523a9"/>
      <text x="298" y="122" fill="#4de7b0" font-size="19" font-weight="650" text-anchor="middle">SUPER PRO</text>
      <rect x="378" y="21" width="62" height="62" fill="#d6db19"/><circle cx="409" cy="52" r="17" fill="none" stroke="#303514" stroke-width="3"/><text x="409" y="61" fill="#303514" font-size="29" text-anchor="middle">R</text>
      ${repeat(5, (i) => `<rect x="${448 + i * 11}" y="21" width="6" height="62" fill="#d6db19"/>`)}
      <g transform="translate(0 166)" fill="#31db91">
        <path d="M0 0H80Q92 0 92 12V22H26V33H80Q92 33 92 45V78Q92 90 80 90H0V67H66V56H0Z"/>
        <path fill-rule="evenodd" d="M103 0H193Q205 0 205 12V54Q205 66 193 66H133V90H103ZM133 21V44H177V21Z"/>
        <rect x="0" y="127" width="42" height="17"/>
        <path fill-rule="evenodd" d="M55 116Q55 104 67 104H113Q125 104 125 116V196Q125 208 113 208H67Q55 208 55 196ZM79 128V184H101V128Z"/>
        <path d="M140 124L168 104H195V208H167V140H140Z"/>
      </g>
      <g fill="#41dda0" font-size="31" font-weight="450" letter-spacing="-1.5"><text x="240" y="198">Orbital Defense Systems (U.S.A)</text></g>
      <g class="orbital-bars" stroke="#d6db19" stroke-width="4"><path d="M240 240H710M240 252H710"/></g>
      <circle class="orbital-dot dot-a" cx="245" cy="303" r="10" fill="#a523a9"/><circle class="orbital-dot dot-b" cx="280" cy="303" r="10" fill="#31db91"/><circle class="orbital-dot dot-c" cx="315" cy="303" r="10" fill="#d6db19"/>
      ${paragraphs(375, 294, ["INTERCEPT", "SYS. 1 — >>"], 16, "mono phosphor")}
      <g font-size="35" letter-spacing="-1.8"><text x="493" y="321" fill="#41dda0">Space CMD — R1</text><text x="493" y="357" fill="#d6db19">Exoatmospheric</text></g>
      <g fill="#41dda0" font-size="13" font-weight="650"><text x="493" y="387">AUTONOMOUS</text><text x="635" y="387">/////</text><text x="755" y="387" text-anchor="end">KINETIC</text></g>
    </g>
    <g class="mono" font-size="9" fill="#7c8879"><text x="45" y="54">SP / ORBITAL SYSTEMS DIVISION</text><text x="755" y="54" text-anchor="end">ACTIVE ARRAY 01</text><text x="45" y="966">EXOATMOSPHERIC COMMAND / AUTONOMOUS RESPONSE</text></g>
  `);
}
