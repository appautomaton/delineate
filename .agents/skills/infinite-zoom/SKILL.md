---
name: infinite-zoom
description: >
  Make or change Zoom (zoom/): a picture book with no last page, six painted worlds each hidden in the one before (a
  lake at first light, the room behind its one lit window, a sea in the teacup, a snow wood in the whale's eye, summer
  in the lantern, an old maple in the seed, and the lake again in the last drop of rain), painted stroke by stroke in
  code and fallen through in WebGL2 with real depth and no seam. Use for changing or adding a world, its composition,
  palette or light by day and night, an opening from one world into the next, the brush, the fall, the line of rhyme,
  the page or the card on delineate's page, or for painting any illustrated scene in code that must hold up as a still,
  even if the user never says "skill".
---

# Infinite Zoom

Six paintings, each inside the last. Read `zoom/notes.md` first: it says where everything is and the rules a change must
keep.

## The bar

- **Every world is a picture you would hang.** Judge it still, with mist, glow and grain taken off (`stage.plain`). It
  must hold by drawing, composition, values and palette. If it does not, the drawing is at fault, and no effect mends it.
- **Its own light.** Decide the hour, the weather and where the light comes from before any object. No two worlds may be
  mistaken for each other as thumbnails, by day or by night. Night is painted again; it is not the day turned down.
- **One subject, and room round it.** Say where the eye lands first, what it finds next, and what it finds only the third
  time. Quiet parts are painted too: they are never blank, and never filled.
- **Few colours, many of each.** Three or four families to a world, each with a warm and a cool end. The accent belongs
  to the subject.
- **Form, then edge, then mark.** Exact ground first, broad strokes along the form, fine ones where the light turns.
  Strokes follow the surface and take its light. No outline round everything, no even texture over everything.
- **Drawn from the thing.** How a boat is planked, how a cow parsley branches, how snow lies on a slope and slides at the
  eave. A shape that says only "tree" is not finished.
- **Something shared.** A fox, a maple and a swing pass through the round, and each world gives a sign of the next (the
  whale on the weathervane, in the book, on the wall). Do not explain them.

## Changing or adding a world

1. **Say it in one line** of the rhyme, in the pattern of the others, and in one line for the light. Choose what in the
   world before holds it: a thing that could hold a light or a reflection.
2. **Write the `World`** in `zoom/worlds/<id>.ts`: `opening` (where, how large, what shape, how far nothing of this world
   covers it), `scale` (how many times larger the next world is), `heart` (what a narrow window looks at), `lights` where
   there is water. The opening sits off the middle; a scale of 30 to 65 gives half a minute to a world.
3. **Paint it** in a function that lays strokes back to front, in units of a picture 1600 by 1000, and well beyond its
   edges: tall windows see from -350 to 1350, wide ones from -350 to 1950. Every colour is a pair, day and night. Begin
   with `Painter`, `kit.ts` for land, trees and leaves, `solid.ts` for a room or anything turned in the round.
4. **Give each stroke its depth**: 1 beside the opening, above 1 beyond it, below 1 nearer. What stands on one wall or is
   one object keeps one depth, or its pieces part as the eye comes near (in a room, `Eye.upright` and `Eye.hold` see to it). Long things that go away from the eye are laid
   in `cell`s, which have a depth at each end.
5. **Call `opening()`** where the next world shows. What is laid after it covers the next world: keep it outside `clear`,
   or nearer than depth 0.978 so it has gone by, or mark it `skin` if it is a light on the surface itself.
6. **Add it** to `worlds/index.ts`, then to the still for browsers without WebGL2 if it comes first.

Look at it while it is grey. Then by day, by night, and on the way in at 0.3, 0.5, 0.7 and 0.9 (`?at=2.5&still`), where
most faults show: a line that comes off its form, a highlight that floats, a hard edge that was hidden when small.

## What goes wrong

- A row of things cut at the same height shows a level line across the picture. Vary the cut.
- Something painted from chance changes when anything before it changes. Place what matters by hand, and use chance for
  the marks on it.
- A colour mixed past its ends turns to lava. Clamp what is mixed.
- Large soft marks look like fog, and small even ones like fur. Mix three sizes, and let the smallest gather where the
  light turns.
- A thing under water, or seen in an eye or a drop, reads as a cut-out when it has its own edge and its own marks. Lay it
  in the strokes of what holds it, let those run over it, and let it be lost on one side.
- Two faces of one thing made each from its own corners leave a gap where they should meet. Make the edge once and give
  it to both, as the lantern's hip is, and lay the last strokes across it.
- Where pieces laid edge to edge may show what is behind them, lay their own colour behind them first.
- Glow used to make something feel lit. Paint the light on what it falls on, then add the least glow a lamp has.

## Done means

- `npm run check` passes, and so does `node zoom/look.ts`: seams, idle frames, frame times, a weak GPU, a lost context,
  less motion, no WebGL2, no errors.
- Every world looked at by day and by night, at rest and on the way, at `1440x900`, `390x844` and `2400x1000`
  (`node zoom/look.ts pictures <dir>`), and once with the effects off.
- The card seen in the row on delineate's page, in both lights.
- `zoom/notes.md` and this skill say what is now true.
