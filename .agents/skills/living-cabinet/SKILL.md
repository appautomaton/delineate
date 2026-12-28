---
name: living-cabinet
description: >
  Make or change Cabinet (cabinet/): openings cut into one sheet of paper, each lined with block-printed paper and
  holding one small thing to take hold of (a jewel beetle, a strand of beads, a folded map, a match, a screen of pins,
  a painted top), lit by one sun or one lamp in WebGL2 and painted only while something moves. Use for adding or
  replacing a thing, a lining or a material, changing the light, the shadows, the layout of the openings, the close
  view or the card on delineate's page, or for giving any small object real light, thickness and weight in the hand,
  even if the user never says "skill".
---

# Living Cabinet

Six things in six openings, each made of something different, each wanting a different hand. Read `cabinet/notes.md`
first: it says where everything is and the rules a change must keep.

## The bar

- **The thing outweighs everything round it.** The page is the sheet the openings are cut from. No cards, frames, pills,
  counters or badges; under each opening its name, which is the link to come closer, and two or three words for the hand.
- **A material, not a picture of one.** It has thickness, an edge, a side in shade, a shadow that is sharp where it
  touches, and something to find close up: pits in the shell, cracks in the ink along a fold, a worn corner on the box.
- **The hand comes first.** Decide what the hand does before what it looks like, and let the thing answer as the real one
  would. Simulate what has weight (beads, a top); work out exactly what is built (a fold); animate only what is alive.
- **One light.** All of it stands in the same sun by day and under the same lamp by night. Make the thing look right in
  that light. Do not give it a light of its own unless it is on fire.
- **It comes to rest.** Whatever it does ends, and at rest it costs nothing.
- **Unlike its neighbours.** A new thing brings a new material, a new motion and a lining no other opening has, and the
  wall still reads as one palette.

## Adding a thing

1. **Say it in one line**: what it is, what it is made of, what the hand does, how it comes to rest. If a neighbour
   already does one of these, choose again.
2. **Make the solid** in `cabinet/things/<slug>.ts` from sheets (`Solid.sheet`, `lathe`, `tube`, `box`), in units where
   the thing is about two high, standing on y 0 with the back wall at z 0. Give each part a number in `part`.
3. **Write the `Matter`.** `place` puts a point and its normal in the room; it runs for the lights too, so whatever
   moves there casts its true shadow. `skin` fills a `Skin`: colour, normal, metal, roughness, lacquer (`coat`), light
   coming through (`thin`), creases the maps cannot see (`deep`).
   - Metals and lacquers live on what they mirror. If one looks like plastic, give it more contrast (`deep` at its
     edges, less roughness), not more brightness.
   - Fade fine detail out with `fwidth` before it is finer than a pixel, or it glitters as the thing turns.
   - Anything see-through or burning is drawn last and only for the reader (`GAUZE`, `RAW`).
4. **Draw what is printed on it** flat, as a function in `prints.ts`; it runs in a worker. Its first row is at v 0.
5. **Write the `Thing`**: `step(dt)` moves by time and says whether anything moved; `press`, `drag`, `release` and `act`
   are the hand and the keys; `greet` is what it does for a pointer on delineate's page. Take small steps inside `step`
   so a slow frame throws nothing. For `calm` readers go straight to the end of a motion, or let only the hand move it.
6. **Choose the lining**: a colour that sets the thing off, with a small print one step from it. Look at the whole wall,
   not the one opening.
7. **Add it** to `things/index.ts` and give it an area in `style.css`, at every width.

## Done means

- `npm run check` passes and `npm run cabinet:build` builds.
- Seen by day and by night, on the wall and close up (`?look=<slug>`), at `1440x900`, `390x844` and one wide size, and
  photographed half way through what the hand does.
- Worked by mouse, by finger and by keys, and with less motion asked for.
- `__cabinet.keeper.frames` holds still once the thing has come to rest, and while it is off the screen.
- `cabinet/notes.md` and this skill say what is now true.
