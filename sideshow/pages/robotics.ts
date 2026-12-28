import { paragraphs, sheet } from "../svg.ts";

export function robotics(id: string): string {
  const bolts = [[-118, 0], [118, 0], [-86, 98], [86, 98]].map(([x, y]) =>
    `<circle cx="${620 + x}" cy="${800 + y}" r="7"/><path d="M${613 + x} ${800 + y}h14M${620 + x} ${793 + y}v14"/>`,
  ).join("");
  const dimensions = `
    <g class="dimension" stroke="#e8e8e2" fill="none" stroke-width="0.8">
      <path d="M575 55H665M575 48v14M665 48v14M567 55l12-4v8zM673 55l-12-4v8z" fill="#e8e8e2"/>
      <path d="M754 122V313M747 122h14M747 313h14M754 114l-4 12h8zM754 321l-4-12h8z" fill="#e8e8e2"/>
      <path d="M448 694V799M441 694h14M441 799h14M448 686l-4 12h8zM448 807l-4-12h8z" fill="#e8e8e2"/>
      <path d="M480 965H760M480 958v14M760 958v14M472 965l12-4v8zM768 965l-12-4v8z" fill="#e8e8e2"/>
      <path d="M824 672V925M817 672h14M817 925h14M824 664l-4 12h8zM824 933l-4-12h8z" fill="#e8e8e2"/>
    </g>
    <g fill="#ff4b25" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" text-anchor="middle">
      <rect x="603" y="44" width="34" height="21"/><rect x="737" y="200" width="34" height="34"/>
      <rect x="431" y="730" width="34" height="32"/><rect x="603" y="954" width="34" height="21"/>
      <rect x="807" y="790" width="34" height="34"/>
    </g>
    <g fill="#111" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" text-anchor="middle">
      <text x="620" y="59">300</text><text x="754" y="222" transform="rotate(-90 754 222)">0150</text>
      <text x="448" y="751" transform="rotate(-90 448 751)">0110</text><text x="620" y="969">600</text>
      <text x="824" y="812" transform="rotate(-90 824 812)">0200</text>
    </g>`;
  const arm = `
    <g stroke="#ededE7" stroke-width="1.05" fill="none" stroke-linejoin="round">
      <path d="M585 0V120M655 0V120M590 0v120M650 0v120" stroke-dasharray="2 4" opacity=".45"/>
      <path class="robot-gripper" d="M590 122l-13 63 16 29h54l16-29-13-63M590 122l16 11-9 42 16 22M650 122l-16 11 9 42-16 22"/>
      <path d="M596 196l10 8h28l10-8M601 214v12h38v-12M610 226v25h20v-25M603 251h34v8h-34zM599 259h42v10h-42zM605 269h30v17h-30z"/>
      <circle cx="593" cy="184" r="3"/><circle cx="647" cy="184" r="3"/>
      <circle cx="610" cy="207" r="2.5"/><circle cx="620" cy="207" r="2.5"/><circle cx="630" cy="207" r="2.5"/>
      <path d="M589 286h62v143h-62zM596 278h48v166h-48zM604 286v56l8 13v58l-8 16M636 286v56l-8 13v58l8 16M620 278v166"/>
      <circle cx="620" cy="394" r="28"/><path d="M592 394h56M620 366v56" opacity=".5"/>
      <path d="M596 444v113h48V444M589 557h62v12h-62zM589 569h62v12h-62zM596 581h48v28h-48z"/>
      <path d="M604 609v63h32v-63M589 609h12M639 609h12M589 672h62v25h-62z"/>
      <path d="M545 665h44v58h-44zM532 676h13v36h-13zM519 688h13v13h-13zM651 665h44v58h-44zM695 676h28v36h-28zM723 686h19v16h-19z"/>
      <path d="M540 724h160l32 43v96l-42 64H550l-42-64v-96z"/>
      <circle cx="620" cy="800" r="151"/><circle cx="620" cy="800" r="133"/><circle cx="620" cy="800" r="119" class="robot-ring" stroke-dasharray="4 5"/>
      <circle cx="620" cy="800" r="102"/><circle cx="620" cy="800" r="47"/><circle cx="620" cy="800" r="39"/>
      <path d="M469 800h302M620 649v302M540 724v203M700 724v203M469 800h38M733 800h38"/>
      <path d="M540 724l20 22v108l-20 20M700 724l-20 22v108l20 20M560 746h120M560 854h120"/>
      ${bolts}
    </g>`;
  return sheet(id, "Robotics — autonomous precision systems", "robotics-art", `
    <rect width="800" height="1000" fill="#0b0b0a"/>
    <g stroke="#777772" stroke-width="1" stroke-dasharray="5 5"><path d="M0 120H800M0 313H800M0 695H800M0 960H800"/></g>
    <g fill="#efefe9"><circle cx="58" cy="60" r="10"/><circle cx="58" cy="540" r="10"/><circle cx="58" cy="960" r="10"/></g>
    <g fill="#393937" font-weight="550" font-size="27" letter-spacing="-1.2">
      <text x="45" y="188">Engineering the autonomous age</text><text x="45" y="217">through advanced robotics, machine</text><text x="45" y="246">intelligence and precision systems.</text>
    </g>
    <text x="40" y="467" fill="#f3f3ed" font-size="112" font-weight="650" letter-spacing="-6">Robotics</text>
    <text x="45" y="625" fill="#4b4b47" font-size="29" font-weight="550" letter-spacing="-1.5">New York, New York</text>
    ${paragraphs(45, 770, ["They will move through physical environments, interpret complex", "conditions and execute with precision. Built to explore the intersection", "of machine perception, mechanical engineering and autonomous", "decision-making in spaces beyond conventional automation."], 15, "micro dim")}
    ${paragraphs(45, 855, ["A new generation of robotic systems through integrated design,", "autonomous control, and the intersection of hardware, software", "and spatial intelligence. Systems capable of perceiving, adapting", "and operating in changing environments."], 15, "micro dim")}
    ${arm}${dimensions}
    <g fill="#f0f0ea" font-size="24" font-weight="500"><text x="785" y="140" transform="rotate(90 785 140)">[ Active 24/7 ]</text></g>
    <text x="775" y="385" transform="rotate(90 775 385)" fill="#b8b8b0" font-size="9">The next generation of intelligent systems, always on.</text>
    <circle cx="810" cy="617" r="11" fill="none" stroke="#eee"/><text x="810" y="622" fill="#eee" font-size="16" text-anchor="middle">®</text>
    <text x="585" y="996" fill="#ff4b25" font-size="10" class="mono">BASE DIA 800</text>
  `);
}
