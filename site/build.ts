// Builds delineate's own page into site/dist, ready to serve as it stands.
//
//   node site/build.ts        (npm run site, which draws the garden first)
//
// page.html is the page, with {{NAME}} holes for what is drawn: the icons and the tab's mark
// (icons.ts), the headline, written in crayon with the strokes of the page's own serif (headline.ts), and the page's own footer — the real Footers component built for delineate, opening on the
// Crayon world as its first pill and carrying the other six worlds in assets/footers/. Beside it go what it borrows:
// Garden's stylesheets and the plants its bed grows, and Paprika Girl split into planes (portrait.ts) and painted as images
// (raster.ts). What runs on it, the opening's bouquet and the line that joins the works, is site/live/, compiled into
// assets/live/; a still of the bouquet goes in assets/bouquet/ for where it cannot be drawn. Beside that
// goes the work each section opens: Cut at cut/ (its still, drawn at four widths, holds its place on this page), the Garden at garden/, the Footers' demo at footers/, Characters at
// characters/, Collage at collage/ (its card, which this page also shows, and the drawings npm run collage:draw makes),
// Paprika Girl's separation page at portraits/paprika-girl/, Assembly at assembly/ (its sheet, show.js, is what this
// page shows of it), Moments at moments/ (its card, moments/card.js, deals all twenty controls on this page,
// a few at a time), Mesh Gradient at mesh/, Cabinet at cabinet/ (its card, cabinet/card.js, is four of its openings,
// and a still of each is kept in cabinet/still/), Patch at patch/, and Zoom at zoom/ (their cards, patch/card.js and
// zoom/card.js, are among the small works), and Ductus at ductus/, with the fonts it shows in type/ (its card, ductus/card.js
// and the letters it takes from their drawings, is the first of the small works). Monoline has no page of its own here: its
// card (monoline/show.js and card.css) is the last of them. The studies, small pieces the page does not show and the
// footer lists, each go at their own path with their own page: Rain at rain/, Glass at glass/ and Sideshow at sideshow/. Flotsam is the page for every address that leads nowhere:
// 404.html, which GitHub Pages serves for those, with its scripts under flotsam/.

import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build as buildAssembly } from "../assembly/build.ts";
import { build as buildCabinet } from "../cabinet/build.ts";
import { build as buildCut } from "../cut/build.ts";
import { build as buildFlotsam } from "../flotsam/build.ts";
import { build as buildGlass } from "../glass/build.ts";
import { build as buildMesh } from "../mesh/build.ts";
import { build as buildMoments } from "../moments/build.ts";
import { build as buildMonoline } from "../monoline/build.ts";
import { build as buildPatch } from "../patch/build.ts";
import { build as buildSideshow } from "../sideshow/build.ts";
import { paintStills } from "../sideshow/stills.ts";
import { build as buildRain } from "../rain/build.ts";
import { build as buildZoom } from "../zoom/build.ts";
import { DIST as GARDEN, build as buildGarden } from "../garden/build.ts";
import { build as buildTypeCard } from "../ductus/card/build.ts";
import { build as buildDuctus } from "../ductus/page/build.ts";
import { writeType } from "../ductus/type.ts";
import { stamp } from "../tools/stamp.ts";
import { componentApart } from "../footers/component.ts";
import { TOOTH } from "../footers/crayon/hand.ts";
import { fill } from "../footers/lib/template.ts";
import { CARDS, SIZE, cardFile, renderCards, type Card } from "./card.ts";
import { headline } from "./headline.ts";
import { favicon, icons, marks } from "./icons.ts";
import { planes } from "./portrait.ts";
import { paintBouquet, paintCabinet, paintCut, paintPlanes } from "./raster.ts";

const ROOT = new URL("../", import.meta.url);
// Where the site is served: links shared elsewhere, and the card they show, name it in full.
const SITE = "https://delineate.appautomaton.com/";
const DIST = new URL("site/dist/", ROOT);

const read = (path: string) => readFileSync(new URL(path, ROOT), "utf8");

// A file another build writes; if it has not been written, say which command writes it.
function made(path: string, by: string): URL {
  const url = new URL(path, ROOT);
  if (!existsSync(url)) {
    console.error(`${path} is missing: run ${by} first`);
    process.exit(1);
  }
  return url;
}

function write(path: string, text: string): void {
  const url = new URL(path, DIST);
  mkdirSync(new URL("./", url), { recursive: true });
  writeFileSync(url, text);
}

const template = read("site/page.html");
rmSync(DIST, { recursive: true, force: true });

// All seven footer worlds wait in assets/footers/ until the reader approaches the foot of the page, keeping the
// first-screen HTML and DOM light while Crayon still opens first on arrival.
const footer = componentApart("delineate", "assets/footers/", { all: true });
const page = fill(
  template,
  {
    FOOTER_EARLY: footer.parts.EARLY,
    FOOTER_CSS: footer.parts.FOOTER_CSS,
    WORLD_CSS: footer.parts.WORLD_CSS,
    FOOTER_BODY: `${footer.parts.FOOTER}\n${footer.parts.WORLD_TEMPLATES}\n<script>\n${footer.parts.FOOTER_JS}</script>`,
    TOOTH,
    ...Object.fromEntries(Object.entries(icons()).map(([k, v]) => [`ICON_${k.toUpperCase()}`, v])),
    ...marks(),
    ...Object.fromEntries(headline().map((svg, k) => [`HEADLINE_${k}`, svg])),
  },
  "site/page.html",
);
write("index.html", page);
for (const [name, html] of Object.entries(footer.files)) write(`assets/footers/${name}`, html);
write("favicon.svg", favicon());

// The type every page is set in, compiled from its drawings in ductus/.
writeType(fileURLToPath(DIST));

// From Garden: its tokens, their dark light keyed to this page's night so the plants change with the page; its
// paint and anchors; and the plants the bed grows, as the page's PLANTS names them.
write("assets/garden/tokens.css", read("garden/src/tokens.css").replaceAll(':root[data-theme="dark"]', ':root[data-theme="night"]'));
write("assets/garden/paint.css", read("garden/src/garden/paint.css"));
write("assets/garden/anchors.css", readFileSync(made("garden/src/garden/anchors.css", "npm run draw"), "utf8"));
for (const [, name] of template.matchAll(/\{ name: "([\w-]+)"/g)) {
  copyFileSync(made(`garden/public/garden/${name}.svg`, "npm run draw"), new URL(`assets/garden/${name}.svg`, DIST));
}

// What runs on the page itself, compiled from TypeScript with what it takes from Footers.
execFileSync(process.execPath, [fileURLToPath(new URL("bin/tsc", import.meta.resolve("typescript/package.json"))), "-p", fileURLToPath(new URL("site/live", ROOT)), "--noEmit", "false", "--outDir", fileURLToPath(new URL("assets/live/", DIST))], { stdio: "inherit" });

// From Portraits: Paprika Girl, one plane per layer, for the page to stack and part.
const layers = planes(readFileSync(made("portraits/pieces/paprika-girl/paprika-girl.svg", "npm run paprika-girl"), "utf8"));
mkdirSync(new URL("assets/portrait/", DIST), { recursive: true });
await paintPlanes(layers, DIST);
write("assets/portrait/layers.json", JSON.stringify(layers.map(({ name, title }) => ({ name, title })), null, 1));

// The work each section opens, each as it stands on its own, but wearing this site's tab mark: a page with no
// icon of its own has the browser ask for /favicon.ico, which is not here.
buildGarden();
cpSync(GARDEN, new URL("garden/", DIST), { recursive: true });
mkdirSync(new URL("footers/", DIST), { recursive: true });
execFileSync(process.execPath, [fileURLToPath(new URL("footers/build.ts", ROOT)), fileURLToPath(new URL("footers/index.html", DIST))]);
for (const file of ["index.html", "field.js", "foot.js", "scenes.js"]) write(`characters/${file}`, read(`characters/${file}`));
for (const file of ["index.html", "page.js", "card.js", "card.css", "motifs.js"]) write(`collage/${file}`, read(`collage/${file}`));
cpSync(made("collage/art/", "npm run collage:draw"), new URL("collage/art/", DIST), { recursive: true });
write("portraits/paprika-girl/index.html", readFileSync(made("portraits/pieces/paprika-girl/index.html", "npm run paprika-girl"), "utf8"));
buildAssembly(fileURLToPath(new URL("assembly/", DIST)));
buildFlotsam(fileURLToPath(DIST));
buildMonoline(fileURLToPath(DIST), { page: false });
buildRain(fileURLToPath(new URL("rain/", DIST)));
buildGlass(fileURLToPath(new URL("glass/", DIST)));
buildSideshow(fileURLToPath(new URL("sideshow/", DIST)));
buildMoments(fileURLToPath(new URL("moments/", DIST)));
buildCut(fileURLToPath(new URL("cut/", DIST)));
buildMesh(fileURLToPath(new URL("mesh/", DIST)));
buildPatch(fileURLToPath(new URL("patch/", DIST)));
buildZoom(fileURLToPath(new URL("zoom/", DIST)));
buildCabinet(fileURLToPath(new URL("cabinet/", DIST)));
buildTypeCard(fileURLToPath(DIST), { page: false });
buildDuctus(fileURLToPath(DIST));
for (const path of ["garden/index.html", "garden/gallery/index.html", "footers/index.html", "portraits/paprika-girl/index.html", "rain/index.html", "glass/index.html", "sideshow/index.html", "moments/index.html", "mesh/index.html"]) {
  const html = readFileSync(new URL(path, DIST), "utf8"), up = "../".repeat(path.split("/").length - 1);
  write(path, html.replace("</head>", `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">\n</head>`));
}
for (const path of ["patch/index.html", "zoom/index.html", "cabinet/index.html"]) {
  write(
    path,
    readFileSync(new URL(path, DIST), "utf8").replace(
      /<link\s+rel="icon"[\s\S]*?\/>/,
      '<link rel="icon" href="../favicon.svg" type="image/svg+xml">',
    ),
  );
}

// Each page names the card a shared link to it shows, with its title, description and address in full; the
// cards are drawn from the pages as built.
const attr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function share(card: Card): void {
  const path = `${card.page}index.html`, html = readFileSync(new URL(path, DIST), "utf8");
  // A page's own title and description are written as markup already; a card's own are plain text.
  const title = card.title ? attr(card.title) : (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "delineate");
  const description = card.description ? attr(card.description) : (html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
  const tags = [
    `<link rel="canonical" href="${SITE}${card.page}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="delineate">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${SITE}${card.page}">`,
    `<meta property="og:image" content="${SITE}${cardFile(card)}">`,
    `<meta property="og:image:width" content="${SIZE.width * SIZE.scale}">`,
    `<meta property="og:image:height" content="${SIZE.height * SIZE.scale}">`,
    `<meta property="og:image:alt" content="${attr(card.alt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
  write(path, html.replace("</head>", `${tags.join("\n")}\n</head>`));
}
CARDS.forEach(share);

// What a search engine or an AI is told outright, beyond the words of the page: that this is a collection, and what is in
// it, each work with its name, its description and where it opens, all read from the page itself; and the list of pages.
const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const works = [...template.matchAll(/<article class="[^"]*\b(?:work|garden)\b[^"]*"[\s\S]*?<\/article>/g)].map(([article]) => {
  const [name, description] = [article.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1], article.match(/<p>([\s\S]*?)<\/p>/)?.[1]];
  const url = article.match(/<a class="link" href="([^"]+)">(?:Open|Source)</)?.[1];
  if (!name || !description || !url) throw new Error(`site/page.html: a work without a name, a description or a link:\n${article.slice(0, 200)}`);
  return { "@type": "CreativeWork", name: plain(name), description: plain(description), url: new URL(url, SITE).href };
});
const about = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "delineate",
  url: SITE,
  description: readFileSync(new URL("index.html", DIST), "utf8").match(/<meta name="description" content="([^"]*)"/)?.[1],
  image: `${SITE}card.jpg`,
  inLanguage: "en",
  mainEntity: { "@type": "ItemList", itemListElement: works.map((item, i) => ({ "@type": "ListItem", position: i + 1, item })) },
};
write("index.html", readFileSync(new URL("index.html", DIST), "utf8").replace("</head>", `<script type="application/ld+json">${JSON.stringify(about).replace(/</g, "\\u003c")}</script>\n</head>`));
const pages = [...new Set([...CARDS.map((card) => card.page), "garden/gallery/", "rain/", "glass/"])];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((page) => `<url><loc>${SITE}${page}</loc></url>`).join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
await paintBouquet(DIST);
await paintCabinet(DIST);
await paintCut(DIST);
await paintStills(fileURLToPath(new URL("sideshow/", DIST)));
await renderCards(DIST);

// Last, when nothing more is written: every script and stylesheet by this build's version.
stamp(fileURLToPath(DIST));

console.log(`wrote site/dist: index.html ${Math.floor(Buffer.byteLength(page) / 1024)} KB, ${layers.length} portrait planes, and ${CARDS.length} cards`);
