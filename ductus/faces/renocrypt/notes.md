# Renocrypt: design brief

A sans, a slab and a serif on one skeleton, for people who read a lot and are read closely: reports, slides, figures, a name on a door.
It should sound educated without raising its voice. Plain at a glance, it is not generic on a second look: the capitals keep the old,
uneven widths of an inscription, the `R` bends at the knee, the `Q` has a tail like a signature, the arches leave their stems low and
climb, and the `l` and the `a` run off along the line. It runs from Thin to Black, with an italic for each of the three.

What it was before: a neo-grotesque after Helvetica and Geist. It was well made and stood too near AppAutomaton Sans to be
worth having. If a change makes the two alike again, it is the wrong change.

The place to look is `npm run ductus`, then `?face=renocrypt`. Numbers here are thousandths of an em at Regular unless a weight
is named. Where a number is not given, the code has it, with its reason.

## 1. One family, two fonts

| | varies | drawn in |
|---|---|---|
| Roman | weight 100–900, `SERF` 0–200, size, grade | `faces/renocrypt/` |
| Italic | the same | the same drawings with the measures of `ITALIC`, the letters in `italics.ts`, then leant 10°; `faces/renocrypt-italic/` keeps its widths, its sides and what is measured from it |

`SERF` is 0 for the sans, 100 for the slab and 200 for the serif, and anything between is on the way from one to the next. The three are drawn on
the same skeleton, each with a pen of its own (`style` in `space.ts`): even in the sans, a little lighter in the slab, and broad and held level in the
serif, where a thin is half a stem.

Size changes the serif alone: at display size its hairs are finer still. The sans and the slab are one drawing at every size, and storing
one for display too made each font a third heavier for nothing anyone could see. A page takes about 200 KB a font.

What can run from one shape into another is one font. Sans to slab to serif can: a serif is one more stroke, and at 0 it lies hidden
in the end it stands on. Roman to italic cannot: `a`, `e`, `v` and `z` are built from other strokes, and halfway between two
such letters is no letter.

The drawing also knows roundness, aperture and contrast. They are for whoever draws the letters, and every font holds them at their
defaults (`pin`). A font with all seven axes took hours to check and nobody used it.

## 2. The rules every glyph keeps

- **An even stroke in the sans.** Thins are nearly a stem at Regular, so a line of text has one colour, and nearly nothing is
  thick or thin for show. Joints are the exception: a curve thins where it leaves a stem, or the corner would clot. The slab's thins are finer,
  and the serif's are half a stem, finer still at display size.
- **A round is drawn thicker than a straight**, 5% in the sans and the slab and 12% in the serif, since it has its full thickness only for a
  moment. Drawn alike, `o` and `c` would look light beside `n`.
- **An arch leaves its stem low and climbs** (`parting`, `limb`): steeply, nearly straight, and it turns over only near its top. The `r` is
  the `n`'s own arch cut off past the crown, and a bowl leaves its stem as an arch does (`belled`). The stem narrows at that end, so that a deep notch parts the two.
- **How wide a letter stands is part of it** (`widths.ts`, `sides.ts`). Each letter's width and the white on both its sides were set one by one, at
  every weight, for the length of the line they make. Never widen a letter to mend its shape: move what is inside it.
- **A curve is solved, not filled in.** The eye reads a curve by how its bend changes: where the bend jumps it sees a dent,
  where it swells and sinks a box with its corners off. A round letter says where its curves pass, and `src/kit/flow.ts`
  finds the handles over which the bend changes least. Never set a handle by hand to mend a curve: move the points it passes
  through, or let them slide.
- **A stroke grows about its own line.** Its middle keeps its place at every weight, and the weight goes to both sides. What
  stands on a fixed line, a top or a foot, can grow only inward, so the letter answers by widening. Lay Thin inside Black to
  see it: a thin line that runs along the edge of the black one has been pushed, not thickened.
- **It stands to the eye, not to the ruler.** An S leans left of itself, so its upper bowl stands to the right of the middle,
  and its ends come round to within about 3° of plumb before they are cut. What stands on top is smaller: the upper bowls of 3
  and 8, the 9's against the 6's. Small bowls are rounder than the 0, since a short curve at the same tension reads as a box.
- **An end is cut square to its stroke** (`terminal` 0.95 of the way from level), where the curve runs about 40° off plumb. It is what
  makes the voice humanist: `c`, `e`, `s`, `C`, `G` and `S` stand open, as a pen would leave them. The heads of `a` and `2` hang lower.
- **What comes down and leaves, leaves one way** (`runOff`): it turns under, runs right and lifts a little. The `l`, the `a` and the legs
  of `k`, `K` and `R` share it. The leg itself (`kick`) starts level, turns at once into a straight and never bows.
- **What hooks, hooks round** (`hookLeft`, `hookOver`): `j` and `J` below the line, `f` over its top. The `J` goes down as far as the `j`.
- **No letter passes for another.** The `i` has a flag, the `l` a tail, the `1` a foot, and the `I` is bare.
- **The `g` stays open.** Its lower storey is one line from the bowl round to a free end on the left, never a second ring.
- **The `a`'s belly comes off its stem downhill** and nearly straight, and turns only at its far side. Its foot climbs back at 45°, so a
  deep notch parts it from the stem.
- **`8` is one line that crosses itself,** on a slant. Two rings, one set on the other, look like two circles that touch.
- **`2` comes down in one bend** that opens as it falls. A straight diagonal under a round shoulder looks like two parts put together.
- **Capitals have uneven widths**: O, C, D and G are wide, and B, S, P, E, F and L narrow. They are shorter than the ascenders (692 against 748), so a
  capital does not shout in a sentence.
- **Figures share one width,** 529, in every style, so a column of them lines up without being asked to.
- **Dots are round,** and square in the slab. The i's is a third wider than a stem at Regular and gets flatter with weight, to keep its room. The point of
  `. , : ; ! ?` is a little larger, or it would be lost beside a dash.
- **Strokes overlap, and never fold.** Where a stroke would come back on itself, it is two: the `g` is a
  bowl, the line under it and an ear.
- **An accent is one even stroke**, lighter than a stem and lighter still with weight. The dieresis is two of the i's dots on
  the i's own line, so `ï` beside `i` is one more dot and not another height. Over a capital a mark is flatter and nearer. An
  accented letter keeps its letter's advance and sides, so an accent never moves a line; the `ď` alone is wider, for its caron
  is a tick outside the stem (`marks.ts`). They set western Latin, the Nordic languages and Czech.
- **Two letters that become one share a stroke.** The stem of the `a` in `æ` is the side of its `e`; the `o` and the `e` of `œ`
  have one side between them; the round of `Œ` comes home into the stem of its `E`. `ß` is a long s that turns over into the
  3's two bowls (`joined.ts`).
- **A symbol borrows its gesture** from a letter or a figure it stands beside: `¢ €` are the c's round, `£` lands on a foot as
  the 2 does, `§` is an S said twice round an eye. Money is as wide as the figures. The letters in `© ®` are drawn small with
  a pen of their own, not shrunk (`symbols.ts`).
- **Every rule holds on every axis.** Each point moves nearly linearly between masters (`npm run ductus:check`). A width that grows with
  weight is written `heavier(m, f, a, b)`, never `f(m) * (a + b * m.heavy)`.
- **A glyph is solved where the masters are, and runs straight between them** (`settled` in `parts.ts`, on every glyph). Solved at every
  weight, size, aperture and contrast, its curves would find a slightly different answer each time, and no font could follow them. So the
  code goes straight too, and few glyphs need masters of their own (`braces.ts`).

## 3. The serifs

`serifs.ts` grows them. It reads the tags every stroke carries, what it is (`role`) and what each end meets (`joint`,
`terminal`), and no drawing knows of it. Each letter is drawn three times, as the sans, the slab and the serif, and runs straight between them.

As the slab:

- A serif is flat, unbracketed, cut square at its tips whatever the roundness, and nearly as thick as a thin. It comes out and thickens at once: at
  full thickness from the start, it would begin as a wart.
- Lowercase stems take theirs as a pen would enter and leave: on the left of a head, on both sides of a foot. `a`, `d` and `u`
  take a foot on the right alone. Heads of `a q g` stay bare, for the bowl beside them needs its notch.
- Two that face each other keep white between them, half as wide as a serif is thick, and share the rest (`space`). It is why a
  bold `x` does not close.
- Arms take one across their ends (E F L T Z z).
- **Curves end in a beak** (`BEAKS`): a slab that stands plumb across the end. An end that carries a beak stops sooner on its curve (`slab` in
  `OPENS`), or the beak would hang into the letter.
- `O`, `Q`, `e`, `g` and `o` take none, and neither do ends that run off along the line. The figures stay as they are.

As the serif:

- Every serif is bracketed and thinner: from its tip it runs in nearly level and turns up the stem in one bend. Lowercase heads are cut on a slant.
- Arms end in wedges, and the middle arm has one both ways. In `Æ` and `Œ` they are shorter, for the `E` is narrow.
- `C`, `G` and `S` end in blades, and `a c f g j r y` in balls. What goes on up from a foot ends in a hair (`hairEnd`).
- `v w A V W M` are thick and thin by the way they lean, as a level pen leaves them (`zigzag`).

A letter whose ends lose their tags throws an error when it is drawn. Tag every end truly.

## 4. The italic

It is the roman leant 10° and drawn in, about an eighth narrower, with a slightly finer pen, and most letters are the roman's own drawings. It is drawn
upright, spaced upright and leant last (`src/kit/slant.ts`), all letters about one height, so the white between them is what was set.
A lean swells a round at one shoulder, so rounds are faired again after it.

What a pen makes otherwise is in `italics.ts`. The `a` has one storey. `e` is one line that sets out from its own left side and climbs. `v`, `w` and `y`
turn round at the foot. The `z`'s foot curls up. The `k`'s arm comes down in a bend, and the `i` has no flag. The `g` keeps both its storeys.

As the serif it is a written hand. A hook leads into a stem from the left and another leads out of it to the right (`entry`, `outlet`), the `p` goes on up
past its hook, the `f` hangs below the line, and `z` is one swing of the pen. A hook is as long whatever the letter's width (`stands` on a rib). Between the
slab and the serif, near `SERF` 150, a foot that is turning into a hook shows a burr. Set text at 0, 100 or 200.

## 5. Spacing and kerning

- `sides.ts` holds the white on both sides of each letter as the sans, the slab and the serif. It was set letter by letter with `widths.ts`, and no check
  writes either. `ø`, `æ`, `œ`, `ß` and `ı` stand as the letters they are made of. Punctuation, brackets and math are set in `spacing.ts`.
- Kerning is measured from the outlines (`check/kern.ts`) and never typed. It varies with weight, serif and size. `SERF` is a
  `morph` axis: each of the three is kerned as a face of its own, and halfway a pair need only not touch. The spacing is trusted: kerning tightens a
  pair, and opens one only where two letters run into each other. Left to open every pair whose serifs come near, it made a line of the serif up to 5% longer.
- No axis but weight, serif and size moves an advance, so animating grade or contrast never reflows a line.

## 6. Features

Alternates are glyphs of their own, compiled like any other: `tnum` (figures in one cell, linear in weight), `zero` (dotted),
`ss01` (the `Et`), `ss02` (one-storey `a`), `case` (dashes, brackets and guillemets for capitals).

There are no ligatures. The `f`'s hook is short and clears the dot of an `i` at every weight, so there is nothing to mend; and
in an even stroke a join is a bar as heavy as a stem, which puts a lid on `fi` and makes a fence of `ffl`. Set apart, the
letters keep the line's own spacing.

## 7. Not yet done

- The italic of the slab has the sans's `f` and `v`, without a beak or a ball.
- The burrs of the italic between the slab and the serif (section 4).
- Safari and Firefox.
