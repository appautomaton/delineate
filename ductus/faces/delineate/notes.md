# Delineate: design brief

A sans and a serif cut by the same chisel, for reports, slides and anything a company signs. The sans is light, tall in the shoulder and
quiet in a paragraph. The serif is bold and sharp, and stands on flat slabs. A reader who knows the type large consultancies publish in should
feel at home at the first glance, and at the second should notice that these letters are cut more boldly: the `Q`'s tail is one stroke at 38°,
the `R` strides out from the foot of its bowl, and the `e` tilts its bar.

The common letters stay calm and the rare ones speak. If a change makes `n` or `o` interesting, or `Q` and `&` ordinary, it's the wrong
change.

To look at it, run `npm run ductus` and open `?face=delineate`. Numbers here are thousandths of an em, at Regular unless a weight is named.
Where a number isn't given, the code has it with its reason.

## 1. One family, two fonts

| | varies | drawn in |
|---|---|---|
| Roman | weight 100–700, `SERF` 0–100, grade | `faces/delineate/` |
| Italic | the same | the same drawings with the measures of `ITALIC`, its small letters in `italics.ts`, then leant 12°. `faces/delineate-italic/` keeps only what is measured from it |

A letter is drawn once and runs from sans to serif. Every measure is four numbers, for the sans at Thin and Bold and the serif at Thin and
Bold, and `q` in `space.ts` reads them at any place between. A measure that only one end has is written `z`. Never put a `q` inside a `mix`
over the serif: the serif would then be counted twice, and the letter breaks halfway.

A few letters can't run from one form to the other because they are built from different strokes: the roman `g`, and the italic `a`, `æ` and
`f`. Each glyph carries both forms, and near `SERF` 30, where the other letters begin to show their serifs, it goes over from one to the other
(`change.ts`). The strokes it isn't using shrink to a small bar inside the ink of the others. Don't do this with a substitution (`rvrn`): a
program that skips it leaves a sans `g` standing in a serif line.

A page takes the `web` target. As WOFF2 the roman is 121 KB and the italic 143.

## 2. The rules every glyph keeps

- **Straight strokes and square cuts.** A stem has plumb edges, an arm is level, and a leg is one straight stroke. There are no balls
  and no drops.
- **The chisel cuts at one slant.** On the serif, every point where two strokes meet is cut so that it rises to the right (`CUT`, 0.4 in 1):
  the feet of `v w V W M N`, the middle of `w` and `W`, the head of `A`. The heads of `b d h k l` are cut the same way on both, and the
  serif's flag grows out of that cut. On the sans the points are flat.
- **A stroke that leaves a round is bitten free of it.** The top edge of the `Q`'s tail and of the `R`'s leg falls away from the bowl, which
  leaves a small notch. It keeps bold sizes open, and it is the detail people remember. The waist of the `B` is drawn in for the same reason.
- **A hook comes back.** `f` goes over the top, turns down and is cut on the slant. On the serif it turns right round, widening as it goes. `j`
  is the same hook turned half round, and the arm of `r` falls to a like cut on the sans. All three take it from `tip`, `under` and `armEnd`.
- **A round is a tenth thicker than a stem on the serif.** A bowl is at its full thickness for a moment and a stem all the way down, so when
  both measure the same the eye sees a dark `n` beside a pale `o`. `arc` is the side of `o c e` and the spine of `s`, `side` a bowl's against
  its stem, a little less, and `Side` a capital's. `0`, `6` and `9` measure the same as each other. Georgia and Times hold to between a tenth
  and a fifth. The sans needs none of it, for its thins are nearly as thick as its stems.
- **A counter needs room to turn.** Inside `S` and `s` the curve leaves the side for the spine well before the outside does. When both turn at one
  height the inside is a corner, and the letter looks black however thin it is. In `6` and `9` the bowl falls away from the back at once, or
  the fork between them fills.
- **Shoulders are square.** An arch leaves the side of its stem and turns late, and the rounds are drawn to match.
- **Capitals keep uneven widths.** `E F L P S` are narrow, `C D G O Q` are wide and round.
- **The serif is a break, a cut and a slab.** The stem steps out, a facet leaves it, and a flat slab with plumb ends lies on the line (`crown`,
  `foot`, `flag` and `slab` in `parts.ts`). It isn't bracketed. Beside a slanted leg a slab reaches less on the side the leg leans to.
- **The bar of `e` tilts 7° on the serif** and is level on the sans. There's an `e` in every line, so the whole page leans up a little.
- **`C G S s` on the serif end in an upright beak,** a step above the curve. The `g` has two storeys and an ear shaped like a sail.
- **`6` and `9` are one line.** The end, the back and the bowl are solved together as a spiral, then cut in two near the foot where nobody sees
  it. A bowl with a tail joined to it shows the joint: a flat on the back and a pinched crown. The `9` is the `6` turned half round, with its
  bowl a little smaller.
- **`8` is one line that crosses itself.** Two rings, one set on the other, put two strokes at the waist, and in a light weight the eye sees
  two circles that touch. Now both bowls share one stroke there. The sans runs level through it, for a cross leaves a point in each
  counter, and those of the `6` and the `9` are round. On the serif the lines do cross: the one from the upper left is thick, the other thin.
- **`2` comes down in one bend.** It opens as it falls and meets the base at about 37°. A straight diagonal under a round shoulder looks like
  two parts put together.
- **Figures end two ways.** On the sans every open end is cut at 38°. On the serif `2` and `3` begin in a wedge, as `a` and `c` do, and `3`, `5`
  and `9` run out level on the line. `6` does the same at the top.
- **Every long bend is solved.** The figures, `g`, `?`, `£`, brackets and the tilde give `flow` their points and let it find the handles. Typed
  handles left dents that showed at headline size.
- **A dot on the serif is a true circle.** A square with its corners rounded never becomes one, so a circle lies inside it (`dot`).
- **Strokes overlap and never fold.** Each is a whole stroke. One that would cross itself is drawn as two that lap: the `&`, the loop of the
  `g`. Serifs that have shrunk to nothing on the sans keep a little room along the stem (`depths`), because points on one spot cross as soon as
  grade moves them.
- **Every rule holds at every place.** Look at a letter at `SERF` 50 before calling it finished. If it tangles there, the two ends differ too
  much, and the sans end should move toward the serif's gesture before anything is patched.

## 3. The ampersand

There are two. The first is written in one line from its arm, round the lower bowl and over the loop, and then straight down a long leg. The
loop sets the lean of that leg, so that the leg leaves it without a bend. The second is the word it comes from, `et`: an open E whose foot
runs up into our `t` (`ss02`). The first is the default because it is what people look for in a company's name.

## 4. The italic

The sans italic is the roman leant 12°, with its rounds faired again after the lean. The serif's is written. Stems are entered on a slanted edge
and have no slab under them, arches spring low out of the stem, `a` has one storey, and `f` goes below the line into the `j`'s hook. The
last stroke of `a d h i l m n u` turns up out of the line, tapers and is cut across. Between the sans and the serif that turn is a foot that
runs along the line first and rises later, which is why it dips halfway (`exit`).

It is drawn and spaced upright and leant last. `c e o s t z`, the capitals and the figures are the roman's.

## 5. Spacing and kerning

- The white between two stems is a share of the white inside `n` and `H`: 0.58 and 0.45 for the sans, 0.73 and 0.50 for the serif, whose slabs
  stand in it, and 0.80 for the serif italic's small letters, which are narrower inside. `check/space.ts` measures every letter at both ends
  of `SERF`, and the font runs between them. Points, brackets and arithmetic are set by hand in `spacing.ts`.
- Kerning is measured from the outlines (`check/kern.ts`), never typed. A figure is never drawn towards the point, comma or colon beside it: 5.4 set
  tight reads as 54. `SERF` is a `morph` axis, so each end is kerned as a face of its own.
- Grade never moves an advance.

## 6. Features

`tnum` (figures in one cell), `zero` (slashed), `ss01` (the `a` of one storey), `ss02` (the `et`), `case` (dashes, brackets and
guillemets for capitals). There are no ligatures: the hook of the `f` clears the dot of an
`i`.

## 7. Where it comes from

The widths and weights were set by measuring two published typefaces of this kind, a light sans and a bold serif, and most letters are within a
hundredth or two of theirs. That is what makes it feel familiar. The serif's rounds are heavier than its model's: the model is only ever set
bold, and a regular taken from its proportions came out spotted. The strokes, the ends, the joints, the spacing, the kerning, the middle of the
serif's axis and the italic's written letters were drawn here.

## 8. Not yet done

- Polish and the other languages that need `ł ą ę ś ź ż`. The set is Renocrypt's: western Latin, the Nordic languages and Czech.
- One size for text and headlines. At 13 px the serif's thins are fine, and a size axis would let them thicken.
- Safari and Firefox.
