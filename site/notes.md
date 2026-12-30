# Site

delineate's own page: one sheet of paper, the work lying on it, each piece shown as itself, and each section
opening the work it shows. `npm run site` writes it to `site/dist/` (not tracked), ready to serve as it stands,
at a domain's root or under any path: `node tools/serve.ts site/dist`. It draws the garden first
(`npm run draw`), and reads Paprika Girl as `npm run paprika-girl` last wrote it; that build needs the piece's
region maps, which are media and stay local.

## How it is built

- **`page.html`**: the page, with `{{NAME}}` holes for what is drawn. In order: the opening, a headline beside a
  crayon bouquet that draws itself, comes off the paper under the pointer, and parts as the page scrolls; Cut, a film of twenty seconds, resting as a
  still of its street of windows until played; Moments and Mesh Gradient, side by side in a low row; Assembly and Cabinet, left and right across the
  sheet; the small works, Ductus, Patch and Zoom in a row of three and Characters, Collage, Portraits and Monoline in a row of four, or two to a row on a narrow screen; Garden, plants from six gardens round its
  words, growing as the bed crosses the screen directly above the horizon; and at the foot of the page, the real
  Footers component itself as `delineate`'s own footer — opening on
  the Crayon world as its first pill (on the page's own paper) and switching across all seven worlds. Both the
  floating corner sun/moon button and the footer's own switch share one `data-theme` state (`delineate-theme`),
  and the corner button docks away while the footer's own switch is in view.
- **`build.ts`**: fills the holes and writes `dist/`. From Footers it takes the crayon's grain and the component
  built with all seven worlds apart (`footers/sites/delineate.html`), writing `crayon.html` and the other six worlds
  into `assets/footers/` so the first screen carries none of the footer's SVG DOM until approached. From Garden, its
  tokens, paint and anchors, and the plants the page's `PLANTS` names (fetched together with offscreen cards,
  stylesheets, and fonts as each section approaches the viewport). From Portraits, Paprika Girl. Beside the page it
  writes the work each section opens, each as it stands on
  its own: Cut at `cut/`, the Garden at `garden/` (built by `garden/build.ts`, its paths relative to the page),
  the Footers demo at `footers/`, Patch at `patch/`, Zoom at `zoom/`, Characters at `characters/`, Collage at `collage/`, Paprika Girl's separation
  page at `portraits/paprika-girl/`, Assembly at `assembly/`, Moments at `moments/`, Mesh Gradient at `mesh/`, and
  the studies the footer lists under Studies: Rain at `rain/`, Glass at `glass/` and Sideshow at `sideshow/`. Ductus is at `ductus/`, its
  card's files beside its page's. Monoline opens no page: only its card is written, into `monoline/`. Each page wears the site's tab mark,
  since a page with no icon of its own has the browser ask for a `/favicon.ico` the site does not have.
- **`live/`**: what runs on the page itself, in WebGL2, compiled into `assets/live/`.
  - `live/bouquet/`: the opening's flowers. `flowers.ts` says how each kind is made and `grow.ts` where each stands;
    both run in a worker, since the drawing is half a million numbers. `crayon.ts` lays the Footers' crayon down as
    triangles, `plane.ts` draws one of the three planes, and `show.ts` times the drawing and answers the pointer.
  - `live/line/`: the one line that leaves the opening's call, passes every work in that work's own medium, and ends as
    the rule under Garden, unbroken at every width. `route.ts` says where it goes, measured from the works, and keeps to
    the margins where they are stacked; it reads the small works as a page is read, from left to right, and is brought back
    in one long stroke to begin the next row. `hands.ts` is its nine media in one shader; `show.ts` follows the scroll, and
    says when the line comes up to a work.
  - `live/works.ts`: who is awake (see below). A work is an element with `data-work` and an entry in the page's script.
  - `live/pace.ts`: how often anything may draw (see below).
- **`headline.ts`**: the headline, written in the Footers' crayon along the strokes of the page's own serif (`ductus/setting.ts`),
  letter by letter, stems first and serifs last. `.headline` sets the same words under it, unseen, at the same weight,
  tracking and leading; change one and change the other.
- **`type/`**: the two fonts and `type.css`, compiled from `ductus/`. Every page of the site takes its type from there. Beside them
  are Delineate and Renocrypt, each with a stylesheet of its own, for the type page and any other that asks. `appautomaton.css` names the
  pair and no more, for other sites.
- **`icons.ts`**: the icons, drawn with the Footers' crayon (`footers/crayon/`), and the tab's mark, flat, since at
  sixteen pixels the grain is only noise.
- **`portrait.ts`**, **`raster.ts`**: the first splits a layered portrait into one standalone SVG per plane, each keeping
  the frame and only the definitions it uses; the second paints them as WebP in Chrome, with a still of the bouquet for
  a browser that cannot draw it.

## Pace

What answers the reader is drawn at 60 frames a second, whatever the screen can do, and film cadences at 24 or 12. The
bolt in the bar is high performance: off by default and remembered, it sets `data-pace="full"` on the root, which every
loop on the page reads (the bouquet, the line, the tilt, and the cards of Moments, Mesh Gradient, Ductus, Patch and Zoom), and
each then draws on every refresh. A loop moves by elapsed time, never by frames, or it would run fast there. Scrolling
is the browser's own and is never held back.

## Who is awake

- **The line wakes the works.** Until it comes up to one, a work is a faint print on the paper (`.awaits`). There it soaks
  in from the place the line touched, and its card's `touch()` is called, where it has one: Patch is sewn from its drawing,
  the tiles of Moments swing on the thread, the things in the Cabinet notice in turn, the word on Ductus's card is written. What the reader has seen before the
  line sets out stays as it is, and a work kept waiting 1.5 s, or pointed at, wakes without it.
- **One work moves at a time.** It is the one nearest the middle of the window, or the one under the pointer; the others are
  told to `rest()`, and slow to a stop where they are. Those side by side in a row have the page in turn, six seconds each. Portraits moves only with the scroll and stands aside.
- **What holds the GPU is let go.** Mesh Gradient, Cabinet, Patch and Zoom are made within 0.9 of a window and let go past
  1.2, at most three at once; with the bouquet's three contexts and the line's one that is seven, under the eight that
  Chrome keeps on Android. A context is given back only by `WEBGL_lose_context`: a dropped canvas holds it for a long while.
  Patch keeps its badge and Zoom its place in the fall when they are made again.
- A card stands alone: it moves whenever it can be seen, and only this page tells it to rest.

## One measure

- **A large work is sixteen by nine beside its words; the small ones stand over theirs and share a row.** Two to a row on a
  narrow screen, three or four from 48rem on, every other a step lower, so the line has a way down between them. The row of four
  has the works that stand upright. There are seven, so on a phone one has a row to itself: Ductus, whose word needs the width.
- **All in a row are equally high (`--art`),** and between any two rows lies `--beat` of bare paper. Nothing else on the page
  sets a height of its own above the foot, except the Garden's bed.
- **A work is as large as what it shows.** Moments and Mesh Gradient show small things, and have a low row to themselves,
  about eleven rem high. They were once made as high as the film, and six controls and four tall windows stood in a great
  deal of nothing. Now a few are out at a time, dealt at random, with one place bare for the next.
- **The words go by the width of their column.** Under fifteen rem a small work says its first sentence only; the rest is in
  `.more`, there in the markup for search engines and AI, and shown where there is room. Write a first sentence that stands alone.
- On a phone the film keeps its shape, and Assembly and
  Cabinet are between four by three and a little taller than square.
- A card fills the height the page gives it: the rule is in its own stylesheet.

## For search engines and AI

Everything the page says is in its markup, and the canvases carry only pictures, so nothing is lost where no script runs.
`build.ts` adds what is told outright: the collection and its works as `application/ld+json`, read from the page's own
articles, `sitemap.xml` and `robots.txt`.

## What the work taught

- **One surface, two drawings.** A petal is one function, `at(u, w)`. The strokes follow it the way it grows and the
  solid is made from it, so when a flower stands up it is the flower that was drawn, in the same place.
- **A line has one medium at a time, and it comes from the work it passes.** The bouquet draws itself without a pen:
  the page has one pen, and it belongs to the line.
- **The page goes one way.** The small works once lay in a row that slid sideways while the page was pinned. By the end of
  2026 every reader had met that many times, and it held them for three screens. In rows of two or three the works need no
  trick, and the line, which had to be laid on three canvases, is one again.
- **A line that turns back needs room.** Brought back level, just over the next row, it read as a double line. It falls all
  the way across, and only comes near where it turns.
- **Colour along the form, letters too.** The headline was once outlined and hatched at one angle, like type with a texture
  laid on it, beside flowers whose crayon follows every petal. Written along its strokes it came from the same hand.
- **A narrow page gets the idea too.** The line was once left out below 64rem for want of a margin, and a reader with a
  small window met a page without it. Half of the narrowest margin is enough for a line.
- **Measure from the layout, not from what is seen.** A work is still scaled and shifted while it develops, so
  `getBoundingClientRect()` puts the line too low; `offsetTop` does not move.
- **Never wipe a small drawing to draw it again.** An icon redrawn each time it was pointed at read as a flicker. It keeps
  its drawing and moves as one layer; only what has changed, the bolt or the light, is drawn anew.
- **A drawing is done when its last strand is down.** Timed by hand, the flower in the bar was cut off at 60% and jumped
  to the end; `film` now says when it is finished.
- **A canvas that follows the reader can lengthen the page.** The line's is taller than the window; left free, it pushed
  the foot of the page away for as long as the reader scrolled. It lies in a sheet the size of the page, and clipped.
- **Make the sections below while the reader looks at the opening.** Each is made in an idle moment, or on approach if
  that comes first, one heavy thing to a frame. Six made at once on approach held the page for 0.8 s.
- **Another work's stylesheet is on this page too.** Assembly's `.frame` drew a blue selection round Collage's card. A
  stylesheet that is laid on other pages names what it styles within its own root.
- **What never moves should not be paths.** The portrait's planes, still as they are here, cost up to 0.7 s to paint as
  SVG; as images they cost nothing.
- **Grain is a mask on the drawing itself.** A crayon drawing draws on when it comes into view; then its grain,
  `TOOTH`, comes up as a CSS mask. Never clone a drawing for its grain: the clones duplicate clip ids, and
  Chrome then drops whatever those clips hold, whole petals and centres.
- **Motion on the wrapper, drawing on the `<svg>`.** Each plane is a `<div>` that moves, parts and places, around
  an `<svg class="wax">` that draws and grains. On one element, the two animations overwrite each other.
- **A frame keeps its drawing's proportions.** Set the bouquet's width and let its height follow, so only the
  page's edges cut it. A frame sized on both axes turns narrower than the drawing where a cap bites, and
  `slice` cuts the drawing down a line inside the page.
- **Words over a drawing clear the paper.** Where the lede lies over the bouquet, a radial of the page's own
  colour fades the crayon out beneath it, so it holds by day and by night with nothing to tune. A blur would
  read as glass, not paper, and repaint with every frame the drawing moves. The headline, large and dark, needs
  no clearing.
- **The foot moves on its own timeline.** Its planes rise from the moment the landscape shows until the page
  ends, and the sun or moon sinks to rest over the hamlet as they do. On the whole foot's timeline, words
  included, the motion would be spent before the landscape shows.
- **Place things in the sheet's units.** The orb and the narrow-screen slide are worked out from the slice's
  own scale (`--s`, from container units), so the sun stays over the hamlet and the hamlet stays in view at any
  shape of screen.
- **Fade into the paper.** No piece sits in a box: every edge that meets the page is masked to transparent,
  and stems and planes run on past the frame, so parting them never shows a cut end.
- **Each plant reads by its own silhouette.** Massed and overlapping, plants pile into one another and none can
  be told apart. Each stands clear of the others, overlapping only at the feet, back to front, never core over
  core; heights and depths vary, the corners are held by the tallest, and the roots sink into a foot that fades
  into the paper, so they read as a garden and not a specimen sheet. Work the row out from each plant's width
  (its height times its aspect ratio, in `anchors.css`) at the narrowest bed it must fit, and measure it there.
  The row along the foot needs a bed 1.4 times as wide as it is high; a narrower one keeps the plants to the
  bands above and below the words.
- **Grow a plant as the Garden does.** Scaling a plant up whole from its base makes every plant grow alike and
  none as it does. The bed runs the Garden's own growth, limbs extending and parts unfolding, pared down to
  one moment of the year; a plant from a garden that shows a year stops at late spring, its fullest.
- **Name what a rule styles; never reach it through `:has()`.** The page holds fourteen thousand elements, nearly
  all of them inside drawings. A selector of the form `:has(> .show-title) > :not(h2)` made every change to the
  layout anywhere restyle all of them, about 150 ms a time; nothing showed it until Assembly's sheet, which
  changes the layout every frame, stuttered. To find such a cost, change a word in a paragraph and time the next
  `getBoundingClientRect()`: on this page it should take well under a millisecond.

## Checking the work

- Chrome at `1440x900x2` and `390x844x3`, by day and by night, scrolling the whole page; the corner button
  switches the light.
- The Footers section is the real component: its own checks are in `footers/notes.md`.

## Not yet done

- **Checks.** The opening is checked from `375x667` to `1920x1080`, the Garden bed at `390x844`, `768x1024`,
  `1024x768`, `1440x900` and `1920x1080`, and the foot at `390x844` and `1440x900`, by day and by night; the
  works and the line at `390x844`, `820x1180`, `1280x720`, `1440x900` and `1920x1080`. Safari and Firefox have not been looked at. When the
  planes part mid-scroll, the festival plane's left edge and the sky's top still show.
- **Growth.** `page.html` carries a pared-down copy of the growth in `garden/src/main.ts`; a change to how the
  Garden grows must be made in both until they share a module.
- **Weight.** `index.html` is 0.7 MB, most of it the crayon headline and icons.
