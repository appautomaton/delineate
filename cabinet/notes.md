# Cabinet

One sheet of delineate's paper with six openings cut through it, and in each a thing to take hold of: a jewel beetle,
a strand of beads, a folded map, a match to strike, a screen of brass pins and a painted top. The page is the sheet, so
an opening has no card and no frame; its name is printed under it, and pressing the name brings the sheet closer
(`?look=<slug>`). `npm run cabinet` serves it at http://localhost:5430/.

## How it is built

- **`light.ts`**: the light, and the GLSL every material shares. The sun (by night a lamp inside the opening) is 16
  small lights and the room outside is 40, each with a depth map of its own, so shadows are sharp where a thing touches
  and soft where it stands off, and corners and undersides darken as they should. A match adds 8 more. What shines
  mirrors the lining, the window and the lamp, found by following the ray through the opening.
- **`studio.ts`**: the one WebGL2 context. It paints an opening light by light and then as the reader sees it, and
  copies the picture onto that opening's own 2D canvas, which keeps it until something moves.
- **`opening.ts`**: one opening: its room, the reader's eye before it, its canvas and its thing.
- **`keeper.ts`**: time. A frame is asked for only while something on the screen moves.
- **`hands.ts`**: the pointer, a finger and the keys. `reach` takes hold; `notice` is for a card that is itself a link.
- **`cabinet.ts`**: fills openings on any page, without holding it up. `main.ts` (the page) and `card.ts` (delineate's
  own page) both use it.
- **`things/`**: one file for each thing: its solid, its material, how it moves and what the hand does. `thing.ts` is
  what they have in common, `index.ts` the order they come in.
- **`prints.ts`**: what is drawn flat first, in a worker (`make.ts`): the linings (`linings.ts`), the map (`chart.ts`),
  the match label (`label.ts`) and the beetle's wing (`wing.ts`).
- **`shape.ts`**, **`gl.ts`**: solids from surfaces, and the little of WebGL2 this needs.

## The things

- **Beetle.** Its colour is worked out from the slant it is seen at, as thin layers do it: green slides to blue, copper
  to green. The form is a real family's: ribbed cases, a shield with a double-curved hind edge, feelers like a saw, five
  joints to a foot. Tapped, it opens its cases and then its wings; dragged, it turns in the hand.
- **Strand.** Beads on two cords, each a weight; they fall, knock and come to rest. Each cord has its own two pegs, the
  pearls inside the stones, so that neither hides the other. Every stone is solid, its bands and
  flecks taken from noise at the point the light meets it.
- **Map.** Miura's fold, exact: panels never stretch, and height and width open together. The island is made from noise,
  and its contours, rivers, coast lines and soundings are read off that.
- **Match.** Rub the head on the side of the box and it lights. The flame is a light like the others. It burns down in
  under ten seconds, so the opening always comes to rest; the box refills when it is empty.
- **Pins.** 3,103 brass pins. Dragging pushes them in, a tap brings a hand through from behind. They stay as they are
  left. The hand is modelled as one is: pads that press, joints that fold, a hollow palm. The brass is worn dull, because
  bright metal shows the room and hides the shape.
- **Top.** A rigid body on a point. Spin holds it up; it precesses, slows, falls on its rim and rolls round by the
  front until its petals are to the reader. It must never lodge against a wall or tip over onto its knob: after a
  change, simulate many spins, of every strength, both ways and in rooms of several widths. Its petals blur by as much
  as they pass in a frame, so its colours mix as light does.

## What is laid over the drawing

Very little, and nothing to cover for a weak form. There is no bloom, blur, vignette, colour fringe or film grain.

- Each pixel shakes its look at the shadow maps a little, so that 16 lights read as one soft edge.
- A lit match has a small glow in the air round it.
- The eye leans a little toward the pointer, which is what shows that the openings are hollow.
- The film of the beetle's wing has the colours of its own thickness.

## Rules

1. **Nothing runs when nothing changes.** `step` says whether anything moved; when it says no, the opening is left
   alone. No idle motion, no polling. Off the screen a moving thing stops where it is and goes on when seen again.
2. **Everything rests.** A thing that can move for ever may not be in the cabinet.
3. **One sun.** Every opening shares the light and the eye. By night each has a lamp of its own under its top; a thing
   that needs it elsewhere says so (`lamp`), as the pins do, whose hand is lost in light from straight above. A thing
   that is lit by its own rules looks pasted in.
4. **A canvas is given its size as it is painted.** Giving it a size wipes it, and an opening off the screen would
   show black.
5. **The studio's canvas is given its size before anything compiles** (`hold`). Growing it later waits for the GPU, which
   on a first visit is busy building programs, and the page stands still for a fifth of a second. The driver keeps
   programs between runs, so a second look at the same build hides this: measure with a constant in the shaders changed.
6. **Shaken shadows follow the surface.** The lights' shadows are blended by a small shake of each look at the map;
   on a leaning panel the depth looked for must lean with it (`along`), or the panel shades itself with grain.
7. **Close up, detail comes from the surface.** Grooves are tipped by a slope worked out (`tipped`), not by comparing
   pixels (`bump`), which breaks a thin line into dashes at small sizes.
8. **The sizes are the page's.** An opening measures itself in units of the thing in it, so any proportion works; the
   thing's `room` is the least it needs.

## Checking

- `node site/build.ts` keeps a still of every opening for a browser without WebGL2 (`site/raster.ts`).
- `window.__cabinet` gives the openings and `keeper.frames`, for measuring. At rest, frames must not rise at all.
- Look at `1440x900`, `390x844` and `2400x1300`, by day and by night, each opening close up, and each thing half way
  through what it does. A still of a thing at rest hides most of what can be wrong with it.
- Look at each thing once in clay as well: after `skin()` in `FRAGMENT_MAIN`, make `body` one grey and `metal`, `coat`,
  `thin` and `sheen` nothing. If the form is not worth looking at like that, redraw it before touching the material.
- Measured on an M5 Max at `1440x900x2`: 2 to 5 ms to paint an opening, up to 10 ms close up, and a first visit ready in
  about a second with no task over 50 ms. On a slower GPU `keeper.ts` draws a moving thing coarser and sharpens it when
  it stops; that has not been seen on such a machine.
