import { paragraphs, sheet } from "../svg.ts";

export function interceptor(id: string): string {
  return sheet(id, "Rapid Deployable — interceptor systems", "interceptor-art", `
    <defs>
      <linearGradient id="${id}-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#252525"/><stop offset=".28" stop-color="#e5e5e1"/><stop offset=".52" stop-color="#fafaf6"/><stop offset=".75" stop-color="#8b8b88"/><stop offset="1" stop-color="#1c1c1b"/></linearGradient>
      <linearGradient id="${id}-trail"><stop stop-color="#d8d8d2" stop-opacity="0"/><stop offset="1" stop-color="#d8d8d2" stop-opacity=".7"/></linearGradient>
      <radialGradient id="${id}-mist"><stop stop-color="#c7c7c0" stop-opacity=".55"/><stop offset="1" stop-color="#111" stop-opacity="0"/></radialGradient>
      <filter id="${id}-blur"><feGaussianBlur stdDeviation="15"/></filter>
    </defs>
    <rect width="800" height="1000" fill="#f2f2ee"/>
    <g fill="#101010" font-size="48" font-weight="350" letter-spacing="-2.5"><text x="44" y="70">Rapid</text><text x="44" y="116">Deployable</text></g>
    <path d="M360 49H565M610 49H815" stroke="#111"/>
    ${paragraphs(360, 78, ["INT-01", "", "A next-generation interceptor engineered to", "detect, pursue, and defeat airborne threats", "with speed, precision and autonomy."], 13, "bodycopy")}
    ${paragraphs(610, 78, ["2030", "", "Building the defensive infrastructure required", "to protect airspace against the next generation", "of fast-moving airborne threats."], 13, "bodycopy")}
    <rect x="44" y="183" width="270" height="423" fill="#f32308"/>
    <g transform="translate(179 394)" fill="none" stroke="#f58c79" stroke-width=".8" opacity=".65">
      <path d="M0-177C-24-146-26-110-26-72V119l-18 53 18-11v34h52v-34l18 11-18-53V-72C26-110 24-146 0-177z"/>
      <path d="M0-177V195M-26-90H26M-26-38H26M-26 63H26M-26 119H26M-44 172H44M-12-130H12M-9-117H9"/>
      <path d="M-70-190H70M-70 190H70M-60-190V190M60-190V190" stroke-dasharray="2 5" opacity=".45"/>
      <ellipse cx="0" cy="0" rx="63" ry="190" stroke-dasharray="3 6"/>
    </g>
    <rect x="360" y="183" width="456" height="423" fill="#090909"/>
    <g class="interceptor-track" transform="translate(588 394) rotate(-13)">
      <ellipse cx="-35" cy="104" rx="265" ry="84" fill="url(#${id}-mist)" filter="url(#${id}-blur)"/>
      <path d="M-300 25L90-25 103 24-298 79z" fill="url(#${id}-trail)" filter="url(#${id}-blur)"/>
      <path d="M-118-37C-65-59 95-56 179-24L211 0l-32 24C84 56-65 59-118 37l-47-7v-60z" fill="url(#${id}-metal)"/>
      <path d="M-118-37v74M-90-44v88M125-34v68M144-30v60" stroke="#282828" stroke-width="3" opacity=".7"/>
      <path d="M-68 30l-45 54 102-43M-55-33l-36-46 91 38" fill="#747472" stroke="#b7b7b1" stroke-width=".6"/>
      <path d="M178-24l33 24-32 24" fill="#bababa"/><path d="M-75-15H130" stroke="#fff" stroke-opacity=".5"/>
      <path d="M-30-44l14-18 22 17M20 42l18 19 20-21" fill="#3c3c3a"/>
    </g>
    <g class="target-lock" fill="none" stroke="#efefe9" stroke-width="1"><path d="M486 352v-18h22M668 334h22v18M486 434v18h22M668 452h22v-18"/><circle cx="588" cy="393" r="105" stroke-dasharray="2 10" opacity=".45"/></g>
    <g class="mono" font-size="9" fill="#e8e8e2"><text x="379" y="211">OBJ-014</text><text x="379" y="225">SPD 5.18 KM/S</text><text x="752" y="211" text-anchor="end">VEC-07</text><text x="752" y="225" text-anchor="end">RNG 148.2 KM</text><text x="379" y="574">MODE</text><text x="379" y="588">AUTO SOLVED</text><text x="752" y="574" text-anchor="end">TRACKING</text><text x="752" y="588" text-anchor="end">LOCKED</text></g>
    <g font-weight="400" letter-spacing="-4"><text x="43" y="704" fill="#111" font-size="75">(U.S.A.)</text><text x="359" y="704" fill="#e92712" font-size="73">Missile —</text><text x="359" y="785" fill="#e92712" font-size="78">Interceptor</text></g>
    ${paragraphs(44, 778, ["INTERCEPT SYSTEMS GROUP                 NYC", "ADVANCED DEFENSIVE SYSTEMS — ACTIVE", "SYSTEMS LABORATORY                       FSL // 12"], 17, "micro")}
    <g fill="#111" font-size="42" font-weight="300"><text x="166" y="922">+</text><text x="274" y="922">+</text></g>
    <circle cx="73" cy="903" r="28" fill="none" stroke="#ccc" stroke-width="4"/><text x="73" y="918" fill="#ccc" font-size="44" text-anchor="middle">R</text>
    ${paragraphs(360, 879, ["We build advanced interceptor systems", "designed to detect, track, and defeat airborne", "threats before they reach their target. The", "threat environment is accelerating. Defense", "has to move faster."], 12, "bodycopy")}
    ${paragraphs(610, 879, ["Built for the next generation of air and missile", "defense, our systems combine autonomous", "sensing, precision guidance, high-speed flight,", "and real-time command infrastructure into a", "unified defensive layer."], 12, "bodycopy")}
    <path d="M44 974H816" stroke="#111"/><g fill="#111" font-size="15" font-weight="650"><text x="44" y="998">UNITED</text><text x="305" y="998">STATES</text><text x="554" y="998">OF</text><text x="744" y="998">AMERICA</text></g>
  `);
}
