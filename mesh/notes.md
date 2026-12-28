# Mesh Gradient

A pure 4-tile `8 + 4` responsive Bento Grid of physical optical mesh studies rendered in WebGL2 GLSL 300 es
with OKLab colour science, delineate's own sans throughout (`ductus/`),
autonomous vertical backlit-vessel scrolling, and nonlinear spring scroll & morph choreography — with **zero
banner, zero hero, and zero dedicated header**, fitting all four live optical media cleanly inside one
`1440 × 900` desktop viewport: **01 Frosted Halo** (a ring of frosted glass, sharp at one edge and
only colour in the air at the other), **02 Thin-Film Crystal** (one piece of real glass standing on the studio floor, with its shadow and
the light it throws, on ground that meets the tile's own colour without a seam), **03 Atmospheric Plumes**
(three Swiss posters across the wide 8-col tile, with colour rising through them like warm air through silk), and **04 Backlit Vessels**
(a full-height dark room, `#070A10`, with six glowing vessels of milky glass one above the other, each in a colour of its
own, gliding on by one when left alone), grounded by one frameless bare-ground colophon bar below.

- `types.ts`: shared geometry and frame contracts (`PLATES`, `VEIL_SHAPES`, `PLUME_SHEETS`, `PRISM_SHAPES` =
  `["spool", "dome", "diamond", "tetra"]`, `LANTERN_SPECS`, `RendererOptions`, `PlateFrame`,
  `Viewport`, `OpticalPalette`), `isVerticalLantern(w, h)` (`h > w * 1.05`), and the pure layout functions
  `getPlumeSheetRects(w, h)`, dual-axis `getLanternSlotRects(scroll, w, h)` and `getLanternCardRects(time, w, h)` shared identically by GLSL
  uniforms and HTML overlays.
- `palette.ts`: OKLab colour math (`lab`, `srgb`, `lerpOklab`, `lerpPalette`, `hexToSrgb`, `css`), `STAGE_TONES`
  (porcelain `#FCFCFB` Day / deep obsidian `#070913` Night), and three curated OKLab palettes per plate (`PALETTES`).
- `shaders/common.ts`: shared GLSL 300 es header with OKLab interpolation, C2 quintic simplex noise,
  rounded-box corner masking, cross-channel filmic emission, and triangular-PDF IGN anti-banding dither.
- `shaders/veil.ts`: the ring. Its outline is the smooth greatest of a few half planes (`form`), so it has no crease
  anywhere, and it is rounder the further it is out of focus. How much of a point lies behind it is the area under a
  bell curve as wide as the blur there (`within`), so nothing is sampled and nothing is grainy.
- `crystal.ts`: what stands in tile 02, as numbers: the four solids as cuts (flats, a ball for the dome, four hollow
  flutes for the spool), the three glasses, the lamp and the camera by Day and by Night, and `sceneOf(frame)`, which
  turns a `PlateFrame` into every uniform the shaders need. Start here to change a form or a glass.
- `shaders/prism.ts`: the glass, met in closed form, nothing marched. `PRISM_LIGHT` sends 112 × 112 rays from the
  lamp through the solid into a 192-point half-float map: each is taken from where it would have fallen (the shadow)
  and put down where the glass sends it (the caustic), as a spot as wide as the lamp makes it from there. `PRISM_NEAR`
  adds the shade at the foot, `PRISM_GROUND` lays the floor from the map, and `PRISM_GLASS` follows rays from wall to
  wall inside, letting some out at each to see the studio or the floor. The studio is a few large lamps written as a
  function of a ray's way and its width.
- `shaders/plume.ts`: the three posters (`washSheet`, `bloomSheet`, `lightSheet`), or one full-bleed sheet on the card.
  Every line in them is `fold(d, s, k)`: how much of a folded sheet of silk one looks through, a distance `d` past its
  fold and `s` out of focus. It is sharp on one side and dissolves on the other. `airAt` bends the sheets by five slow
  waves that rise; `focus` lets one edge come out of vapour, turn crisp and go back; `hueOf` mixes the dyes in OKLab and
  gives the mean its strength back.
- `shaders/lantern.ts`: made as a photograph is. `LANTERN_SCENE` draws the six vessels in the light they really give,
  brighter than a screen can show, each with its own colours and its own drawn thing (`tangent`, `aperture`, `cipher`,
  `foci`, `warp`, `reeded`). `LANTERN_SPREAD` lets that light run into the air, near and far. `LANTERN_LENS` takes the
  picture: a disc of blur away from the middle, an open shutter while they glide, and the spread light over it all as
  with a mist filter.
- `renderer.ts`: `MeshRenderer(canvas, options?)` (aliased as `LumenRenderer`) supporting selective per-plate
  program & FBO compilation (1 shader per bento tile on `mesh/`; all 4 plates in 1 context on `.mesh-host`),
  top-left CSS `Viewport` scissoring, rounded-corner masking, and clean disposal.
- `physics.ts`: closed-form analytical damped harmonic oscillator (`Spring`, clamped to `dt <= 50 ms`) and
  `VelocityTracker` driving nonlinear scroll-velocity surge (`ω = 14, ζ = 0.34`), shape morph overshoot,
  autonomous/interactive carousel fling inertia, pointer steering, and smooth palette/light easing.
- `show.ts` & `main.ts`: mounts the pure 4-tile `8 + 4` Bento Grid (Desktop `12-col`, Tablet `6-col`, Mobile
  `1-col`), 60 fps for as long as anything moves in view, per-tile DPR caps (`plume: 2`, `veil: 2`, `lantern: 1.65`,
  `prism: 1.65`), the posters drifting to the next palette every `10 s` with their label and the swatch, until the reader picks one, autonomous `2.6 s` vertical spring auto-scrolling on Lantern yielding instantly on
  hover/drag/click and resuming `3.8 s` after leave, passive nonlinear scroll surge routing, staggered
  out-of-phase morphs (`Veil ~4.2 s`, `Prism 8 s` offset `2.3 s`), a spring of its own for each of Prism's solids and glasses, strict per-tile
  `IntersectionObserver` GPU culling (`0%` off-screen draws), vessel names that thin out of focus,
  drawn `.plume-rule` rules, bare-ground colophon controls synced to `delineate-theme`, and deep-link query params (`?plate=`,
  `?light=`, `?palette=`, `?shape=`, `?still`).
- `card.ts` & `card.css`: the landing-page preview card (`.mesh-host`): one to three windows in a row, as many as there is
  room for, with one of the four plates in each but one, or in all where there are only one or two. Every few seconds one goes
  back into the paper and another comes out of it from the top, where the page's line runs, in the bare place. The first are
  as they stand on `mesh/`; after that each is dealt a palette and a shape of its own (another solid, another vessel in the
  middle), always one the page has. It fills the height the page gives it, slows to a stop while another work has the reader
  (`rest()`), gives its context back in `destroy()`, shares ONE WebGL2 canvas on delineate's `--paper` (`01`–`04` tabular
  numerals and names), syncs hovered windows to `mesh/?plate=<plate>`, caches rects strictly inside `ResizeObserver`, draws at
  60 fps (24 while the page scrolls), and sleeps completely off-screen. Lantern's room is dark there by day too. With `all` the
  four stand side by side and stay, for the picture a shared link shows (`site/card.ts`).
- `npm run mesh`: serves Mesh Gradient at http://localhost:5400/, rebuilding on save.

## Rules

0. **The pictures are given; only the way they are made may get better.** Each tile has its composition, its colours, its
   drawn things and its air: a halo that dissolves, three posters with rising colour, six lamps in six colours. They were
   once replaced by a glass ring, a stream of smoke and blocks of cast glass, better made and beside the point, and had to
   be brought back. To raise a tile, put the last version beside the new one: whoever knew the old one must know it again
   at once, and find it finer.
1. **Zero banner, zero hero, zero header — pure 4-tile `8 + 4` gallery fitting one screen.** Every optical
   medium speaks directly without coloured navbar banners or developer jargon; global controls live on a bare
   neutral colophon line beneath the grid. Each tile compiles only its own shader via
   `new MeshRenderer(canvas, { plates })` and sleeps off-screen (`0%` GPU/CPU). The landing card shares one
   4-plate WebGL2 context using `gl.viewport` and `gl.scissor`.
2. **One sans, delineate's own (`ductus/`).** Set tile titles (`540`), Plume poster headlines (`560` paper / `450` obsidian),
   and Lantern vessel labels (`560 → 300` optical DOF on `contain: layout style` spans) by `font-weight`, and indices `01`–`04` in
   tabular figures. The posters are held up by their type: a headline is a tenth of its sheet's width high, the two small
   texts are never under `8` and `9.5 px`, and a sheet narrower than `170 px` carries its headline alone. Dashes are drawn
   (`.plume-rule`), as thick as the letters' thin strokes.
3. **The crystal stands on the ground.** Without floor, shadow and caustic there is no glass. The shadow is tight at
   the foot and wide far off, and the light the glass throws lies in it. The floor is `uGround` wherever the glass does
   nothing to it (`#FCFCFB` Day / `#070913` Night), and falls off to exactly that before the tile's edge; never paint a
   backdrop. Veil has no floor and lies directly on `uGround`.
4. **Each palette is a glass of its own kind, and colour comes from inside.** Dichroic is clear crystal, each facet
   under a wedge of film that passes one colour and runs on into the next; Opal is sandblasted sea glass with a drop of
   coral in it; Helios is deep cast glass, gold above and rose at the foot. A new palette needs a new kind in
   `GLASSES`, not a new tint. Night is lit from behind and below, and is judged as a picture of its own.
5. **One solid is cut out of the last.** The next one's cuts close in through the solid that stands there, whose own
   then draw back. `clear` in `SOLIDS` says how far they must draw back to let every other solid through whole: work it
   out again when a form changes, or a corner pops.
6. **The crystal costs under a millisecond.** On an M5 Max a picture of the tile at 1.65 × takes 0.4 to 0.75 ms with the
   light map, and nothing is drawn when it is still or out of view. Antialiasing is four turns of one loop: written out
   as separate calls the same work cost ten times as much. Wide soft spots in the map are drawn by one ray in four or
   sixteen. The map is redrawn on every other picture while the glass only drifts.
7. **Autonomous vertical Lantern motion with instant human priority.** In `Drift` mode, Lantern pauses `2.6 s`
   at razor center lock, launches an elastic `Spring` step vertically with an open shutter, pauses
   immediately on pointer hover/drag/click, and resumes `3.8 s` after leave — keeping `touch-action: pan-y`
   unblocked on touch screens.
8. **Shader and overlay geometry share one source of truth.** `getPlumeSheetRects`, `isVerticalLantern`, and
   `getLanternSlotRects` in `types.ts` govern both shader uniforms and DOM placement so editorial typography
   locks to 0.0 px in both vertical and horizontal orientations.
9. **Haze belongs to the light, never to the drawing.** In the vessels the lines are drawn as fine as the screen allows and
   the softness is added after, by spreading light and by focus. In the posters and the ring the blur is part of the
   formula of an edge. Never blur a picture to make it soft, and never draw it small and let the browser enlarge it.
10. **What the label says is what one sees.** When the posters drift to another palette, the label, the swatch and the
   state go with it.
