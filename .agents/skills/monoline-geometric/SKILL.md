---
name: monoline-geometric
description: >
  Draw flowers in glass in the monoline geometric style on this project's Monoline card (monoline/): one
  pen on three angles, stems as bundles of parallel lines like a metro map, leaves and petals cut in two,
  glass drawn by formula. Use for a new plant, garden, bottle, paper or way of setting the vase, colours
  that look muddy or repeat, stems that cross or crowd, or a card that moves wrong, even if the user never
  says "skill".
---

# Monoline geometric

Ikebana drawn as a metro map. `monoline/notes.md` maps the modules and holds the rules a change must keep;
read it first.

## The bar

- **One pen, three angles.** Stems, branches and bottles run only at 0, 45 or 90 degrees and turn on arcs.
  Lines side by side keep one step (`PITCH`) round every corner. Inside a flower head lines may radiate.
- **Every flower has its own line**, from the water to its head. A branch is a bundle whose lines leave it one
  by one.
- **A head is many exact parts.** Fifty or more, in rows or rings, each cut along its spine into a light half
  and a dark one, lit from the upper left. It must be its species at 1200 pixels and still be it at 40.
- **What passes over is cased** in the paper's colour. No gradients, no shadows, no line drawn round a flower.
- **The card is composed.** A form is a lopsided triangle: one great gesture, one hero, one answer, and empty
  space left with a shape. A line may leave the card; a flower is cut by its edge by a fifth or more, or not at all.
- **True plants, true colours.** Each plant is from a Garden climate, drawn as its kind looks, in colours it is
  really grown in.

## The task

- **A plant**: draw it in its garden's file from a `Stem` (its way, its lines, its tones), with every mark's
  `at` set to when the line gets there, back to front; then give it parts, lines and at least two kinds in
  `plants.ts`. A kind is a ladder: `light`, `mid`, `deep`, about 0.12 apart in lightness.
- **A garden**: an entry in `GARDENS` with a hero, an accent, a line and something that can hang.
- **A bottle**: eight points a side in `BOTTLES`, lip to foot, x from the axis, on the three angles. It needs a neck
  wide enough for five lines.
- **A paper**: an entry in `PAPERS` with a table from across the wheel or far down the ladder, and a spot colour that
  is in neither. Keep the number of papers equal to the number of forms, so a round shows each once.
- **A form**: its places in `forms.ts`, listed left to right as their lines stand in the mouth. Of the places that go
  to one side, the inner one must part first.
- **A wrong palette or arrangement**: change the rule in `palette.ts`, `forms.ts` or `arrange.ts`, never one seed.

## Done means

`npm run check` passes, and on `npm run monoline` (http://localhost:5350/): `?plants` shows the new thing alone in
each of its colours; `?sheet` and `?sheet&seed=13` show two dozen cards, no two alike in colour or in how they are
set, no stems of two plants crossing, no flower lost in its paper; the card at `?seed=` grows, stands without asking
for a frame, and turns into the next; `?layers` shows each layer clean. Look at one at 1200 pixels, and at the size
of the page: 250 pixels wide on a desktop, 180 on a phone. Then tell the user what to look at.
