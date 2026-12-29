# Renocrypt: design brief

A grotesque with an even stroke, for people who read a lot and are read closely: reports, slides, figures, a name on a door.
It should sound educated without raising its voice. Plain as Arial or Calibri at a glance, it is not generic on a second
look: the capitals keep the old, uneven widths of an inscription, the `g` has two storeys and an ear, the `R` kicks, the `a`
runs out on the line. It is one family, from Thin to Black and from sans to slab, with an italic that is written rather than
slanted.

What it was before: a neo-grotesque after Helvetica and Geist. It was well made and stood too near AppAutomaton Sans to be
worth having. If a change makes the two alike again, it is the wrong change.

The place to look is `npm run ductus`, then `?face=renocrypt`. Numbers here are thousandths of an em at Regular unless a weight
is named. Where a number is not given, the code has it, with its reason.

## 1. One family, two fonts

| | varies | drawn in |
|---|---|---|
| Roman | weight 100–900, `SERF` 0–100, size, grade | `faces/renocrypt/` |
| Italic | the same | the same drawings with the measures of `ITALIC`, the letters in `italics.ts`, then leant 10°; `faces/renocrypt-italic/` keeps only what is measured from it |

What can run from one shape into another is one font. Sans to slab can: a serif is one more stroke, and at 0 it lies hidden
in the end it stands on. Roman to italic cannot: `a`, `f`, `g` and `&` are built from other strokes, and halfway between two
such letters is no letter.

`Renocrypt Flex` also has roundness, aperture and contrast. A page takes `web`, about 100 KB a font.

## 2. The rules every glyph keeps

- **An even stroke.** Thins are `contrast` 0.87 of a stem at Regular, so a line of text has one colour, and nearly nothing is
  thick or thin for show. Joints are the exception: a curve thins where it leaves a stem (`neck`), or the corner would clot.
- **The shoulder is a quarter of the `o`.** An arch turns as the `o` does: it leaves its leg at half the x-height (`LEG`), as
  high as the `o`'s side turns, and is as full on its way to the corner (0.710 of it, inside and out). The `r` is the `n`'s
  own arch cut off past the crown. The top of the `a` is judged by the same eye: the white under it must be as round as the
  belly, though the bar hides its foot, so it turns higher and further right than the outside does.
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
- **An end is cut nearly square to its stroke** (`terminal` 0.8 of the way from level). It is what makes the voice humanist:
  c, a, s and r end as a pen would, not on a ruled line.
- **Capitals have uneven widths**, as shares of the H: O 1.25, G 1.19, C 1.17, D 1.12 are wide; B 0.90, S 0.88, P 0.86, E 0.77,
  F and L 0.73 are narrow. They are shorter than the ascenders (692 against 748), so a capital does not shout in a sentence.
- **Two dots.** The i's is as wide as a stem and gets flatter with weight, to keep its room. The point of `. , : ; ! ?` is
  square and heavier, or it would be a dash at Black.
- **Strokes overlap, and never fold.** Where a stroke would come back on itself, it is two: the `g` is a bowl, a loop and the
  link between them, both storeys whole rounds.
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
- **Every rule holds on every axis.** Each point moves nearly linearly between masters (`npm run ductus:check`). A letter of
  many joints (`ß æ œ`, the written `k x y`) is solved at Thin, Regular and Black alone and run straight between (`settled` in
  `parts.ts`): solved at every weight, it would find a slightly different answer each time, and no font could follow it. A
  width that grows with weight is written `heavier(m, f, a, b)`, never `f(m) * (a + b * m.heavy)`.

## 3. The serifs

`serifs.ts` grows them. It reads the tags every stroke carries, what it is (`role`) and what each end meets (`joint`,
`terminal`), and no drawing knows of it.

- A serif is flat, unbracketed, cut square at its tips whatever the roundness, and nearly as thick as a thin (0.8, less at
  Black). It comes out and thickens at once: at full
  thickness from the start, it would begin as a wart. It is drawn hidden and out, at Thin, Regular and Black, and runs straight
  between, so a font interpolates it exactly and no letter needs a drawing of its own for it.
- Lowercase stems take theirs as a pen would enter and leave: on the left of a head, on both sides of a foot. `a`, `d` and `u`
  take a foot on the right alone. Heads of `a q g` and the foot of `b` stay bare, for the bowl beside them needs its notch.
- Two that face each other keep white between them, half as wide as a serif is thick, and share the rest (`space`). It is why a
  bold `x` does not close.
- Arms take one across their ends (E F L T Z z), and the middle arm a small one that is gone by Black.
- Rounds take none. The 1 takes a foot, or it would stand bare among slabs; the other figures stay as they are.
- A letter whose ends lose their tags throws an error when it is drawn. Tag every end truly.

## 4. The italic

The writing makes it an italic, and the slant only follows. Arches leave the stem low and the letters are 7.5% narrower; `a`
and `g` have one storey; the `f` hangs below the line; stems that would end on the line run on toward the next letter; the `&`
is the written `Et`. It is drawn upright, spaced upright and leant last (`src/kit/slant.ts`), all letters about one height, so
the white between them is what was measured. A lean swells a round at one shoulder, so rounds are faired again after it.

A letter begins plainly and runs out: heads are cut level, and what ends on the line goes on toward the next letter (`k`'s and
`x`'s legs, `z`'s foot). `v` and `w` go down straight and come up in one even curve that ends beside the stems. `y` is the `u`
on the `g`'s tail. `k` closes a small bowl against its stem and leaves by a leg. `ß` hangs below the line as the `f` does.
`b c e j o p q r s t` and the capitals are the roman's, leant: the `j` keeps its flat turn because it is the `f`'s, upside down.

## 5. Spacing and kerning

- The white between two stems is a share of the white inside `n` and `H`: 0.66 and 0.60 at text size, less at display size. It
  is a sixth more for the slab, for the serifs that stand in it. `check/space.ts` measures every letter at both ends of `SERF`
  (`SIDES` and `SLAB` in `sides.ts`), and the font runs between them. Punctuation, brackets and math are set by hand in
  `spacing.ts`.
- Kerning is measured from the outlines (`check/kern.ts`) and never typed. It varies with weight, serif and size. `SERF` is a
  `morph` axis: each end is kerned as a face of its own, and halfway a pair need only not touch. A slab `T` hangs over a `y`,
  and `Ty` in the sans must not pay for it.
- No axis but weight, serif and size moves an advance, so animating grade or contrast never reflows a line.

## 6. Features

Alternates are glyphs of their own, compiled like any other: `tnum` (figures in one cell, linear in weight), `zero` (dotted),
`ss01` (the `Et`), `ss02` (one-storey `a`), `case` (dashes, brackets and guillemets for capitals).

There are no ligatures. The `f`'s hook is short and clears the dot of an `i` at every weight, so there is nothing to mend; and
in an even stroke a join is a bar as heavy as a stem, which puts a lid on `fi` and makes a fence of `ffl`. Set apart, the
letters keep the line's own spacing.

## 7. Not yet done

- A ball or a beak on `a c f r` in the slab, and heads cut at a slant, if it is to be more of a book face.
- Safari and Firefox.
