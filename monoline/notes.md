# Monoline

Flowers from the Garden's climates put in glass, drawn with one pen on three angles: ikebana drawn as a metro
map. A card on delineate's page that grows an arrangement, takes it back into its bottle, turns the bottle into
the next, and grows the next.

The map is meant literally. Every flower has a line of its own, from the water to its head. The lines stand in the
bottle as one trunk, evenly apart, and leave it to left and right on concentric corners; a flower is where a line
ends, a bud or a leaf stands on a line, and what passes over is cased, cutting an even gap out of what lies behind.

- `pen.ts`: routes (headings and lengths, any number of lines side by side) and the marks: run, dot, shape, leaf,
  ribbon. `press.ts` puts marks on a canvas at a given moment of their growing.
- `vessel.ts`: the bottles, and glass drawn layer by layer as light passes. `ground.ts`: the light on the table.
- `plants.ts`: the plants by garden, each with the parts it can play and the true colours it is grown in.
  `fynbos.ts`, `eastasia.ts`: how each is drawn.
- `forms.ts`: the dozen ways to set the vase. `arrange.ts`: a card from one seed.
- `palette.ts`: the dozen papers, what glass and water make of them, and the decks.
- `grow.ts`, `show.ts`: the motion, and the card that keeps itself.
- `npm run monoline`: the card at http://localhost:5350/, with `?seed=`, `?sheet`, `?plants` and `?layers`.

## Rules

1. **Dealt, not rolled.** Papers, forms and bottles come from shuffled decks, so a dozen seeds in a row (1 to 12, 13
   to 24) show each paper and each form once. The card on the page goes from seed to seed, and the gardens take turns.
2. **Colour by structure.** Two flat fields, paper and table. A plant takes any of its true colours that stands clear
   of the paper and of the flowers already there; on a dark paper it must also be a good step lighter. What is seen
   through glass or water is a colour worked out in OKLCH and painted flat, never one laid thinly over another.
3. **Stems never cross.** They leave the mouth in the order their places go off. Lines turning to one side turn on one
   centre. A branch or a station leaves a line on a straight, never in a corner.
4. **The bottle is on the three angles too**, eight points a side, so any one becomes any other. Behind it everything
   moves by exactly one step: the stems aside, the table's edge up.
5. **One number moves a card.** `front` is how far the lines have come, at one speed on every card. The hero opens last
   and lets one petal fall. Taking back is the same journey the other way. Between two cards the next one's colours
   come in behind an edge at 45 degrees, and the bottle stands for a moment in both.
6. **Out of view, or standing, nothing runs.** While it grows, only what is growing is drawn afresh: about 0.5 ms of
   main thread a frame, and under 2 ms with the processor slowed four times.
