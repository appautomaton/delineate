# Mesh Gradient

A pure 4-tile `8 + 4` responsive Bento Grid of physical optical mesh studies rendered in WebGL2 GLSL 300 es
with OKLab colour science, delineate's own sans throughout (`ductus/`),
autonomous vertical backlit-vessel scrolling, and nonlinear spring scroll & morph choreography — with **zero
banner, zero hero, and zero dedicated header**, fitting all four live optical media cleanly inside one
`1440 × 900` desktop viewport: **01 Frosted Halo** (anisotropic frosted morphing halo on pure porcelain /
obsidian), **02 Thin-Film Crystal** (one piece of real glass standing on the studio floor, with its shadow and
the light it throws, on ground that meets the tile's own colour without a seam), **03 Atmospheric Plumes**
(one uncut stream of coloured smoke across the wide 8-col tile, three sheets as thin as silk carried by air that is
really moving), and **04 Backlit Vessels**
(full-height right-hand `#070A10` Turrell obsidian vertical totem of six autonomous auto-scrolling backlit superellipse vessels with
17-tap vertical anamorphic blur), grounded by one frameless bare-ground colophon bar below.

- `types.ts`: shared geometry and frame contracts (`PLATES`, `VEIL_SHAPES`, `PRISM_SHAPES` =
  `["spool", "dome", "diamond", "tetra"]`, `LANTERN_SPECS`, `RendererOptions`, `PlateFrame`,
  `Viewport`, `OpticalPalette`), `isVerticalLantern(w, h)` (`h > w * 1.05`), and the pure layout function,
  dual-axis `getLanternSlotRects(scroll, w, h)`, shared identically by GLSL uniforms and HTML overlays.
- `palette.ts`: OKLab colour math (`lab`, `srgb`, `lerpOklab`, `lerpPalette`, `hexToSrgb`), `STAGE_TONES`
  (porcelain `#FCFCFB` Day / deep obsidian `#070913` Night), and three curated OKLab palettes per plate (`PALETTES`).
- `shaders/common.ts`: shared GLSL 300 es header with OKLab interpolation, C2 quintic simplex noise,
  rounded-box corner masking, cross-channel filmic emission, and triangular-PDF IGN anti-banding dither.
- `shaders/veil.ts`: creaseless decoupled `sigmaOuter`/`sigmaInner` analytical `erf` convolution across four
  rounded 2D SDFs (`squircle`, `circle`, `reuleaux`, `pentagon`), lower-right inner contrast pool behind the
  1.2 px specular crescent, sandblasted acrylic frost tooth in the crisp penumbra, and decoupled radial
  zero-cutoff fade into the tile ground.
- `crystal.ts`: what stands in tile 02, as numbers: the four solids as cuts (flats, a ball for the dome, four hollow
  flutes for the spool), the three glasses, the lamp and the camera by Day and by Night, and `sceneOf(frame)`, which
  turns a `PlateFrame` into every uniform the shaders need. Start here to change a form or a glass.
- `shaders/prism.ts`: the glass, met in closed form, nothing marched. `PRISM_LIGHT` sends 112 × 112 rays from the
  lamp through the solid into a 192-point half-float map: each is taken from where it would have fallen (the shadow)
  and put down where the glass sends it (the caustic), as a spot as wide as the lamp makes it from there. `PRISM_NEAR`
  adds the shade at the foot, `PRISM_GROUND` lays the floor from the map, and `PRISM_GLASS` follows rays from wall to
  wall inside, letting some out at each to see the studio or the floor. The studio is a few large lamps written as a
  function of a ray's way and its width.
- `plume.ts`: what moves in tile 03, as numbers: the box of air, the slits that let the smoke go, the waves that stir it
  and how rough it is at each moment, the hand, the dyes, and the camera for each shape of tile. Start here to change the
  plume or its colours.
- `air.ts`: moves the air and the smoke and draws them (`Air`, held by the renderer). The air is solved at 30 steps a
  second in a box of 104 × 48 × 24 cells; the smoke, three nets of 224 × 600 points, moves with every picture. The first
  picture is of a stream that has already run for twenty seconds. Without float render targets it draws a still-handsome
  written stream instead and says so in the console.
- `shaders/plume.ts`: the programs, in the order a picture is made: the air (`AIR_BRING` to `AIR_EASE`), the net
  (`PLUME_CARRY`), its sheets drawn into a map of how much of each dye lies before a point (`PLUME_SHEET`), and the
  light that comes through or out of them (`PLUME_LOOK`).
- `shaders/lantern.ts`: six superellipses (`n = 4.6`) with thick corner Fresnel rims, velvet cavities, six
  jeweler-fine procedural motifs (`Tangent`, `Aperture`, `Cipher`, `Foci`, `Warp`, `Reeded`), and a two-pass
  `RGBA8` FBO + 17-tap hash-jittered dual-axis (Y-axis vertical / X-axis horizontal) anamorphic motion blur pass.
- `renderer.ts`: `MeshRenderer(canvas, options?)` (aliased as `LumenRenderer`) supporting selective per-plate
  program & FBO compilation (1 shader per bento tile on `mesh/`; all 4 plates in 1 context on `.mesh-show`),
  top-left CSS `Viewport` scissoring, rounded-corner masking, and clean disposal.
- `physics.ts`: closed-form analytical damped harmonic oscillator (`Spring`, clamped to `dt <= 50 ms`) and
  `VelocityTracker` driving nonlinear scroll-velocity surge (`ω = 14, ζ = 0.34`), shape morph overshoot,
  autonomous/interactive carousel fling inertia, pointer steering, and smooth palette/light easing.
- `show.ts` & `main.ts`: mounts the pure 4-tile `8 + 4` Bento Grid (Desktop `12-col`, Tablet `6-col`, Mobile
  `1-col`), adaptive `24 / 60 fps` frame pacing (24 fps calm ambient film cadence ramping to 60 fps during
  interaction, morphs, or glides), per-tile optimal DPR caps (`plume: 1.65`, `lantern: 1.35`, `veil: 1.5`,
  `prism: 1.65`), autonomous `2.6 s` vertical spring auto-scrolling on Lantern yielding instantly on
  hover/drag/click and resuming `3.8 s` after leave, passive nonlinear scroll surge routing, staggered
  out-of-phase morphs (`Veil ~4.2 s`, `Prism 8 s` offset `2.3 s`), Prism and Plume at 60 fps for as long as Drift moves
  them in view (the others keep their 24), a spring of its own for each of Prism's solids and glasses, strict per-tile
  `IntersectionObserver` GPU culling (`0%` off-screen draws), vessel names that thin out of focus,
  a click or a scroll as a breath through the plume, bare-ground colophon controls synced to `delineate-theme`, and deep-link query params (`?plate=`,
  `?light=`, `?palette=`, `?shape=`, `?still`).
- `card.ts` & `card.css`: the four-window landing-page preview card (`.mesh-show`), sharing ONE WebGL2 canvas
  across a `4 × 1` desktop (`2 × 2` narrow) grid on delineate's `--paper`/`--ink` tokens (`01`–`04` tabular
  numerals and names), syncing hovered slots to `mesh/?plate=<plate>`, caching
  rects strictly inside `ResizeObserver`, pacing ambient drift at `24 fps` (including during host-page scroll)
  and ramping to `60 fps` on hover or spring motion, and sleeping completely off-screen.
- `npm run mesh`: serves Mesh Gradient at http://localhost:5400/, rebuilding on save.

## Rules

1. **Zero banner, zero hero, zero header — pure 4-tile `8 + 4` gallery fitting one screen.** Every optical
   medium speaks directly without coloured navbar banners or developer jargon; global controls live on a bare
   neutral colophon line beneath the grid. Each tile compiles only its own shader via
   `new MeshRenderer(canvas, { plates })` and sleeps off-screen (`0%` GPU/CPU). The landing card shares one
   4-plate WebGL2 context using `gl.viewport` and `gl.scissor`.
2. **One sans, delineate's own (`ductus/`).** Set tile titles (`540`) and Lantern vessel labels (`560 → 300` optical DOF on `contain: layout style` spans) by `font-weight`, and indices `01`–`04` in
   tabular figures. The plume carries no words but its title and its palettes, in the two corners the stream leaves empty.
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
   at razor center lock, launches an elastic `Spring` step vertically with anamorphic light trails, pauses
   immediately on pointer hover/drag/click, and resumes `3.8 s` after leave — keeping `touch-action: pan-y`
   unblocked on touch screens.
8. **Shader and overlay geometry share one source of truth.** `isVerticalLantern` and `getLanternSlotRects` in
   `types.ts` govern both shader uniforms and DOM placement so editorial typography locks to 0.0 px in both vertical and horizontal orientations.
9. **The smoke is a thing, not a tint in the air.** Dye kept in the cells of a solver is flat and shows the cells. The
   plume is three sheets, each point of which the air carries. A sheet keeps its smoke, so where it is pulled wide it
   thins, and where it is seen along its face it is dense: the veils, the folds and the threads all come from that, and no
   cell can show. Long folds are the picture. `roughAt` lets the stream break into curls now and then, and smoke that is
   torn is gone at once.
10. **Every dye of a palette lets the same primary through.** Then sheets lying over one another only deepen it: red for
   Thermal, sea green for Mineral, blue for Orchid. A dye that takes that primary turns the overlaps grey or khaki. By Day
   the dyes stand before white paper; by Night they give light. A new palette runs down the stream only after the last
   one has thinned to bare ground, so two families never mix.
11. **The plume costs about a millisecond.** On an M5 Max a picture of the tile at 1.65 × takes 1.0 to 1.2 ms, as the
   lowest of several runs and with its share of the solver. Nothing is drawn when it is still or out of view. The map holds
   six samples a point, two across and three up (nine in a small picture), and the colour is worked out for each before
   they are averaged, or bright edges show steps. A piece of net that is torn goes behind the camera: left in, a few huge
   thin triangles cost forty times as much as all the rest.
