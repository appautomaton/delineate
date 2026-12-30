# delineate

**d3lin3at3** · Drawings that move when you do.

[![Node.js 24+](https://img.shields.io/badge/node-24%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Runtime dependencies: none](https://img.shields.io/badge/runtime%20dependencies-none-2ea44f)](package.json)
[![Agent skills: 13](https://img.shields.io/badge/agent%20skills-13-8957e5)](.agents/skills)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/appautomaton/delineate)](https://github.com/appautomaton/delineate/commits/main)

Portraits that come apart, gardens that grow as you scroll, small worlds at the foot of a web page,
a page made in front of you by a crew of hands, a vase that keeps changing its flowers, and a page
not found that has sunk. Everything is drawn in code, down to the letters it is set in, and each
piece comes with its source, and most with a skill your AI agent can follow to make one like it.

The name is *delineate*: to draw the outline of something. Its handle, d3lin3at3, writes each e as
a 3. On the project's page the 3s turn over as you scroll and show the e on their backs.

## The work

| | What it is | Code | Skill |
|---|---|---|---|
| **Cut** | A film of twenty seconds that is drawn while it plays, in WebGL2, and cut to its own techno. Everyone can build a SaaS: one shining window becomes a street, a city, a galaxy of them, and all of it blurs into noise. One light is left. It opens a flower, goes through glass, fills the sky, and turns out to be an eye that follows you. | [`cut/`](cut) | [kinetic-cut](.agents/skills/kinetic-cut) |
| **Garden** | Twelve gardens from around the world, drawn plant by plant in watercolour and ink. They grow in as you scroll, and four of them run through a whole year. | [`garden/`](garden) | [climate-garden](.agents/skills/climate-garden) |
| **Footers** | The bottom of a web page drawn as a small world that rises as you arrive — worn directly as delineate's own footer across seven mediums, from crayon to gouache, silk, papercut, engraving, and cyanotype, by day and by night. | [`footers/`](footers) | |
| **Portraits** | Illustrated portraits redrawn in vector as planes, each at its own depth. Pull them apart and they keep moving. | [`portraits/`](portraits) | [layered-svg](.agents/skills/layered-svg) |
| **Characters** | A picture made of letters. Ring by ring from each shape's edge inward they spell the name, and at the heart leaves and flowers grow, or moons, or stars. | [`characters/`](characters) | |
| **Collage** | Five sculptures from their museums' scans, each drawn as an engraving, a line screen, flat marble and a single line, and laid among scraps of paper on a card that cuts from hand to hand. | [`collage/`](collage) | |
| **Assembly** | A page made in front of you by a crew of hands that move the way people do: guides pulled down, frames dragged out, words typed key by key, and a still life drawn in crayon, stroke by stroke, by twenty pens at once. | [`assembly/`](assembly) | [assembly](.agents/skills/assembly) |
| **Monoline** | Flowers from the Garden's climates put in glass, drawn with one pen on three angles. An arrangement grows, is taken back into its bottle, and the bottle becomes the next, on another paper, in another form. | [`monoline/`](monoline) | [monoline-geometric](.agents/skills/monoline-geometric) |
| **Flotsam** | The page for an address that leads nowhere. It has sunk: the window is a tank of water and the 404 floats in it, cut from plywood. Shake the window, or tip your phone, and the water slops; fish a numeral out and throw it back. | [`flotsam/`](flotsam) | |
| **Moments** | Twenty monochrome UI micro-interactions driven by nonlinear spring, viscous, mechanical, taut, and fluid physics. Touch, drag, pluck, or spin any tile directly, watch them come and go a few at a time on the landing page, or open the full specimen sheet by night or by day. | [`moments/`](moments) | [ui-moments](.agents/skills/ui-moments) |
| **Mesh Gradient** | Four optical mesh-gradient studies rendered in WebGL2 with OKLab colour science: a frosted halo that is sharp at one edge and dissolves at the other, a Swiss triptych of rising plumes, a piece of real glass that stands in its own shadow and the light it throws, and six glowing glass vessels gliding through a dark room. | [`mesh/`](mesh) | [optical-mesh](.agents/skills/optical-mesh) |
| **Patch** | Six annual embroidered patches (`2026`–`2031`) stitched in WebGL2 directly from homologous standalone `<svg>` blueprints across six Merrow silhouettes and four woven textiles (twill, wool felt, cotton duck, and ripstop). Sweep across any badge to peel the stitches back to the vector drawing, or click to inspect and export `.svg`. | [`patch/`](patch) | [embroidered-micrographic](.agents/skills/embroidered-micrographic) |
| **Zoom** | A picture book with no last page. Across a lake one window is lit; in the room a cup of tea is still warm; in the cup there is a sea. Six worlds, painted stroke by stroke in code, each inside the one before, and the lake again in the last drop of rain. | [`zoom/`](zoom) | [infinite-zoom](.agents/skills/infinite-zoom) |
| **Cabinet** | Six openings cut into one sheet of paper, each with something to take hold of: a jewel beetle that lets out its wings, beads that fall and knock, a map that opens in one pull, a match to strike, a screen of brass pins that keeps the shape of a hand, and a painted top whose colours mix as it spins. One sun lights them all, and nothing runs until it is touched. | [`cabinet/`](cabinet) | [living-cabinet](.agents/skills/living-cabinet) |
| **Ductus** | The letters everything here is set in, drawn in code stroke by stroke and compiled into fonts of its own. Three families, Delineate, Renocrypt and AppAutomaton, each a variable font. Their page shows what each can do, moving by itself until you take hold of it: a sans that grows into a serif, a letter written stroke by stroke, a roman cut into its italic, a page that gets darker and never moves a line. | [`ductus/`](ductus) | |

And the studies, smaller pieces that delineate's page lists in its footer rather than shows:

| | What it is | Code | Skill |
|---|---|---|---|
| **Rain** | A figure seen from behind under an umbrella, in a rain of written characters that trail rings, break on the canopy and lie down where they land. She becomes him and he becomes her, and the colours turn, by day or by night. | [`rain/`](rain) | [glyph-rain](.agents/skills/glyph-rain) |
| **Glass** | A solid of clear glass that follows your pointer over lines of words and drawings from the Garden, bending them and turning them over. The glass melts from a ring into a tetrahedron, a sphere, a cube and on, and the page beneath melts from words into a plant and back. | [`glass/`](glass) | [sdf-glass](.agents/skills/sdf-glass) |
| **Sideshow** | A reel of seven posters for companies that look after what nobody owns, each name made of the thing itself: heaped in sand, printed on silk, ringed in agate, left bare by iron filings. Pass a hand over one and it does its job, and beside the reel a bill sets every company in its own face. | [`sideshow/`](sideshow) | [sideshow](.agents/skills/sideshow) |

[`site/`](site) builds delineate's own page, which shows all of it on one long sheet.

## Agent skills

A skill is a folder of instructions that an AI coding agent loads when a task calls for it. The twelve
here live in [`.agents/skills/`](.agents/skills), and `.claude/skills/` links to them for Claude Code.

- **climate-garden** researches how a set of real plants looks, draws each one, colours the garden
  for day and night, lays it out for every screen, and checks the result.
- **layered-svg** turns a picture into a layered, animated SVG in a style you choose, working from
  coarse to fine the way a painter does.
- **assembly** makes a page that a crew of hands builds in front of its reader, from the first
  guide to the last crayon stroke, moving the way people move and working the way a design team
  works.
- **monoline-geometric** puts flowers in glass on the Monoline card: a plant, a garden or a bottle
  drawn with one pen on three angles, each on a paper and in a form dealt from a deck.
- **glyph-rain** makes Rain: a person built bone by bone, with no line drawn, under a rain of
  characters, in quiet palettes for dark and light.
- **sdf-glass** makes Glass: a solid raymarched in one shader, refracting the page beneath it and
  melting from shape to shape while the page melts from words to drawings, at the screen's own rate.
- **ui-moments** makes Moments: monochrome micro-interactions across five physical materials
  (mechanical, rubber, taut, viscous, fluid), driven by analytical springs, isolated metaballs, and
  clip-masked polarity inversion.
- **kinetic-cut** makes Cut: a short film drawn live in WebGL2 and cut to its own score, where light tells the story:
  real glass, water, sand and an eye, lit in linear light and filmed with an open shutter, with no effects laid on top.
- **optical-mesh** makes Mesh Gradient: four WebGL2 optical mesh studies in OKLab colour space —
  a frosted halo out of focus, colour rising through folded silk, glass met ray by ray, with its shadow and its caustic,
  and backlit vessels whose light runs out into the room.
- **embroidered-micrographic** makes Patch: six homologous `<svg>` ↔ WebGL2 embroidered patches across
  closed-form Merrow silhouettes, four physical weaves, and rayon, matte cotton, and metallic bullion
  threads inside a single compact atlas.
- **infinite-zoom** makes Zoom: worlds painted stroke by stroke in code, each with its own light by day and by night,
  and a fall from one into the next with real depth and no seam.
- **living-cabinet** makes Cabinet: small things of unlike materials in openings cut into a sheet of paper, lit by
  one area light with a depth map for each of its parts, simulated or exactly folded in the hand, and painted
  only while something moves.
- **sideshow** makes Sideshow: a poster for an invented company, from its one line of business to a picture worked out
  in its own material, with its name made of that material and one movement under the reader's hand.

Open the repository in your agent and ask for what you want, such as "a garden for the Patagonian
steppe" or "this portrait as a line engraving". The matching skill takes it from there.

## The fonts, on a page of yours

Each of Ductus's three families has a stylesheet that names its fonts and does nothing else, and any site may load it. Take only the
families you use, at the top of a stylesheet:

```css
@import url("https://delineate.appautomaton.com/type/delineate.css");
@import url("https://delineate.appautomaton.com/type/renocrypt.css");
@import url("https://delineate.appautomaton.com/type/appautomaton.css");

h1 { font-family: "Delineate"; font-weight: 700; font-variation-settings: "SERF" 100; } /* the serif; 0 is the sans */
p  { font-family: "AppAutomaton Sans"; }
```

| | `font-family` | `font-weight` | Besides |
|---|---|---|---|
| **Delineate** | `"Delineate"`, with an italic | 100 to 700 | `"SERF"` 0 to 100, `"GRAD"` −100 to 100 |
| **Renocrypt** | `"Renocrypt"`, with an italic | 100 to 900 | `"SERF"` 0 for the sans, 100 for the slab, 200 for the serif, which has a finer drawing for large sizes, and `"GRAD"` −100 to 100 |
| **AppAutomaton** | `"AppAutomaton Serif"` and `"AppAutomaton Sans"` | 300 to 700 | `"GRAD"` −100 to 100, and a drawing for each size |

The address always gives the newest drawings. A page that must never change should keep a copy of the `.woff2` files beside their stylesheet.
[The type page](https://delineate.appautomaton.com/ductus/) shows what each axis does.

## Getting started

You need Node.js 24 or later. Node runs the TypeScript as it stands, so the tools need no build
step. The screenshot and benchmark tools also drive your installed Google Chrome.

```sh
npm install
npm run dev    # the Garden at http://localhost:5173, rebuilt whenever you save
```

| Command | What it does |
|---|---|
| `npm run dev` | Draws the plants, builds the Garden, serves it, and rebuilds when a source changes. |
| `npm run build` | Type-checks everything and builds the Garden into `garden/dist/`. |
| `npm run look` | Takes screenshots of every garden layout, by day and by night. |
| `npm run footers` | Writes the Footers demo to `footers/automaton.html`. Add `?world=crayon`, or another world, to choose one. |
| `npm run bench` | Serves the portrait bench at http://localhost:5288. |
| `npm run collage:render -- <motif>` | Renders a Collage motif's sculpture scan in Blender into the passes its drawings are made from. |
| `npm run collage:draw` | Draws every Collage motif in each of its hands into `collage/art/`. |
| `npm run assembly` | Serves Assembly at http://localhost:5310/, with the pointers' specimen sheet at `studies/pointers/`, and rebuilds when a source changes. |
| `npm run flotsam` | Serves Flotsam at http://localhost:5340/, at every address, and rebuilds when a source changes. |
| `npm run monoline` | Serves Monoline's card at http://localhost:5350/, with `?sheet` for a dozen arrangements at once and `?layers` for one layer alone, and rebuilds when a source changes. |
| `npm run rain` | Serves Rain at http://localhost:5360/, with `?rate=0` for the figure alone and `?mode=` for dark or light, and rebuilds when a source changes. |
| `npm run glass` | Serves Glass at http://localhost:5370/, with `?shape=` to start as one shape, `?still` to hold it in the middle and `?picture` to open on a drawing, and rebuilds when a source changes. |
| `npm run moments` | Serves Moments at http://localhost:5380/, with `?light=`, `?mode=play`, `?tile=<slug>` to inspect one control enlarged, and `?sound=on` for procedural tactile audio, rebuilding on save. |
| `npm run cut` | Serves Cut at http://localhost:5390/, rebuilding on save. `?frame=141` stands on a frame; `?bare` leaves out the controls. `node cut/look.ts whole out.webp 0-479/12` lays frames side by side. |
| `npm run mesh` | Serves Mesh Gradient at http://localhost:5400/, with `?plate=veil\|plume\|prism\|lantern`, `?light=day\|night`, `?palette=0\|1\|2`, `?shape=0..5`, and `?still`, rebuilding on save. |
| `npm run patch` | Serves Patch at http://localhost:5411/, with `?light=day\|night`, `?view=stitch\|split\|svg`, `?badge=2026..2031`, `?seed=`, and `?still=1`, rebuilding on save. |
| `npm run zoom` | Serves Zoom at http://localhost:5420/, with `?at=0..6` for where to begin, in worlds, `?theme=day\|night`, and `?still` to begin at rest, rebuilding on save. |
| `npm run cabinet` | Serves Cabinet at http://localhost:5430/, with `?light=day\|night` and `?look=<slug>` to come close to one opening, rebuilding on save. |
| `npm run sideshow` | Serves Sideshow at http://localhost:5440/, with `#north`, or another poster's name, to open on it, rebuilding on save. |
| `npm run ductus` | Serves the type bench at http://localhost:5450/: the serif and the sans every page is set in, at every weight and size, their strokes with a grip on each part, and the fonts to take away. `?face=renocrypt` shows Renocrypt, a grotesque that grows from sans to slab, and `?face=delineate` shows Delineate, a sans and a serif cut by one chisel, each with its italic. `npm run ductus:check` holds the compiled fonts to their drawings. |
| `npm run flotsam:measure` | Measures Flotsam in a Chrome of its own: the page's frames, the water's thread, and whether the water sleeps when still. |
| `npm run site` | Builds delineate's site into `site/dist/`: its page (ending in the seven-world Footers component), and Cut, the Garden, the Footers demo, Patch, Zoom, Characters, Collage, Paprika Girl's separation page, Assembly, Moments and Mesh Gradient that its sections open, Rain, Glass and Sideshow which its footer lists, and Flotsam as its `404.html`. Collage needs `npm run collage:draw` first. It also renders, in Chrome, the card a shared link shows. |
| `npm run deploy` | Builds the site and publishes it to GitHub Pages, at https://delineate.appautomaton.com/. Pushing `main` runs it first, and holds the push back if the site fails to build; `git push --no-verify` skips it. |
| `npm run check` | Type-checks every part of the repository. |

## What is not in the repository

Images and video stay out of git, but for the twelve windows Cut's film is made of, which `cut/film/windows/bake.ts`
bakes from their own HTML. The pictures the portraits are drawn from, and the region maps cut
from them, are kept locally. A fresh clone can read every line of the portraits' code but cannot
rebuild them, and `npm run site` needs a built portrait. Collage's sculpture scans and their renders
are kept locally too; each motif in `collage/motifs.js` names where its scan is published, and
rendering one needs Blender. The Garden and the Footers build from the repository alone.

## Layout

```
garden/      the Garden: plants drawn in code, and the site that grows them
footers/     the Footers component and its seven worlds
characters/  the field of letters and its page
collage/     the collage cards, their page, and the scripts that render and draw them
portraits/   the portrait pieces and the harness that builds them
assembly/    the crew of hands, its engine, and the page they build
flotsam/     the page not found: its water, its numerals and its sea floor
monoline/    the vase that keeps changing its flowers: pen, bottles, plants and palette
rain/        the figure in a rain of characters: bodies, umbrella, rain and palettes
glass/       the solid of glass over the page: its shader, its stage and what lies under it
moments/     twenty monochrome UI micro-interactions: physics kernel, five materials, sound, and stage
cut/         the film: its scenes, the stage that films them, the player, twelve product windows, and the score with its source
mesh/        Mesh Gradient: four WebGL2 optical mesh studies, OKLab palettes, bento grid, and landing card
patch/       Patch: six homologous SVG-to-WebGL2 embroidered patches, specimen sheet, modal, and landing card
zoom/        Zoom: six painted worlds, each inside the last, the brush they are painted with, the fall, and landing card
cabinet/     Cabinet: six openings and the things in them, the light, the flat prints, and landing card
ductus/      delineate's type: the serif and the sans every page is set in, Renocrypt and Delineate, drawn stroke by stroke, their compiler, the bench, the card on the page, and the type page it opens
sideshow/    Sideshow: seven posters drawn from one WebGL2 context, their reel, and the bill beside it
site/        delineate's own page
tools/       the small static server the dev tools share
.agents/     the agent skills
.githooks/   the hook that publishes the site when main is pushed
AGENTS.md    how to work here: a worktree per piece of work, and what a push to main does
```

Assembly, Cabinet, Characters, Cut, Ductus, Flotsam, Footers, Glass, Mesh Gradient, Moments, Monoline, Patch, Rain, Zoom and the site keep a `notes.md` beside their code with
the rules a change must keep; [`garden/climates.md`](garden/climates.md) holds the gardens' botany.

## License

[MIT](LICENSE). Take what you like; keep the notice.
