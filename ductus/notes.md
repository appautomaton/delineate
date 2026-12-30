# Ductus

delineate's own type, drawn in code as everything else on the site is: a serif and a sans made as one pair. *Ductus* is
the order and direction of the strokes a letter is written in. Every page is set in the two fonts this folder compiles,
and what draws by hand can write with the same strokes: the landing page's headline does (`site/headline.ts`).

## What a page takes

- **The fonts.** `<link rel="stylesheet" href="../type/type.css">` names `"AppAutomaton Serif"` and
  `"AppAutomaton Sans"`, each one file for every weight from 300 to 700 and for every size. The one copy lies at `type/` on
  the site; the path finds it from a work's folder there and from the root where a work is served alone. A build asks
  for it with `writeType(out)`, a dev server may serve `type()` under `/type` (`type.ts`).
- **Any other site** may take a family by its stylesheet: `type/appautomaton.css` for the pair, which unlike `type.css` sets no grade, and
  the two below. README says how. Those addresses, and the family names in them, are promises: never move or rename one.
- **Another family.** `type/delineate.css` and `type/renocrypt.css` each name a roman and an italic under one family name, for every
  weight they have. The serif is `font-variation-settings: "SERF" 100` in Delineate, or anything from 0. In Renocrypt 100 is the slab and 200 the serif. The site carries them
  (`writeFamilies(out)`), and a page that does not ask for one fetches nothing of it. The type page (below) is set in all of them.
- **The strokes.** `setLine(FACES.serif, "words", { size, at, tracking })` (`setting.ts`) sets a line as the browser does,
  kerned, and gives each letter's outline and its strokes in the order they are made, each as its two sides.

## Setting it

- Serif for names and headlines, 400; 460 where crayon writes it. Sans for reading, labels and controls. There is no
  third face: labels are sans capitals at 500, spaced `.1em`, and numbers that change ask for `tabular-nums`. Code is in the
  system's own monospace.
- The pair has no italic. Never ask for one: the browser would slant the upright.
- Use `font-weight` and let `font-optical-sizing` choose the size's drawing. `font-variation-settings` replaces the grade
  that `type.css` sets for the night.
- Pages whose letters are the picture keep their own: Sideshow's posters, Rain's characters, the field in Characters.

## How it is built

- **`src/glyph/`**: a stroke is a run of ribs, each a pair of outline points across it with their own directions and
  tensions. Each stroke says what it is (`stem`, `bowl`, `arch`…) and what each end meets.
- **`src/kit/`**: shapes and anatomy the faces share, spacing, kerning; and `flow.ts`, which solves a curve's handles so that its
  bend changes evenly. Renocrypt's rounds are drawn with it. **`src/face.ts`**: what a face has to provide.
- **`faces/`**: the drawings, a folder to a face: `serif`, `sans`, `renocrypt`, `delineate`, and the italics of the last two. `space.ts` has the axes and every measure a letter reads; `sides.ts`,
  `kerning.ts` and `braces.ts` are measured from the drawings and written by the checks, never by hand.
- **`src/compile/`, `src/sfnt/`, `src/variation/`, `src/outline/`**: the compiler, from strokes to a variable TrueType
  font with kerning and OpenType features. **`woff2.ts`** packs it for the web. No package is used.
- **`type.ts`**, **`type.css`**: the fonts as the site takes them, kept in `ductus/dist/type` and compiled again only when a
  drawing has changed (about a second).
- **`index.html`, `src/playground/`**: the bench, `npm run ductus`: every letter at every weight and size, its strokes
  with a grip on each part, the pair side by side, and the fonts to take away. For whoever draws the letters; the site
  does not publish it.

In the faces, `400T`, `600T` and `600H` are the three places a letter is fixed at: weight 400 and 600 at text size, and 600
at headline size. Everything else is drawn between them.

## Renocrypt

A sans, a slab and a serif on one skeleton, from Thin to Black, with an italic for each: one family in two fonts
(`faces/renocrypt/`, `faces/renocrypt-italic/`). `faces/renocrypt/notes.md` is its brief. A page takes it with `type/renocrypt.css`, and the bench shows it at `?face=renocrypt`.

## Delineate

A sans and a serif cut by one chisel, from Thin to Bold, with an italic that is calm on the sans and written on the serif: one family in two
fonts (`faces/delineate/`, `faces/delineate-italic/`), and `faces/delineate/notes.md` is its brief. A page takes
it with `type/delineate.css`. Its `g`, and the italic's `a`, `æ` and `f`, go over to another drawing at `SERF` 30. Both drawings are in the
one glyph (`changes` in `src/face.ts`), so the letter is right in any program that follows the axis, and a page has nothing to switch on.

## The card

`card/` is Ductus on delineate's page: one word, set as large as a card takes it, whose letters swell under a hand and grow
their serifs a little after; left alone it turns to its italic, and on to the next family. It is a poster and not a specimen: no captions, no controls, no
other letters. A click opens the type page. `node ductus/card/build.ts` builds it alone into `ductus/dist/card/`, and
`node tools/serve.ts ductus/dist/card` serves it there, with `?night` for the night's colours.

- **`shown.ts`** is all that is said about what it shows: a list of sides, each with its face, its lines and two colours by
  day and by night. **To add a family, add a side**, or two where it has an italic, and the card turns through them in order, the newest first.
  Its face must be in `faces/index.ts`, have a `wght` axis, and be drawn alike at every weight; where it has `SERF`, that
  answers the hand as well. Choose lines of about the same length, five letters or so: the longest, pressed, sets the size.
  Then say in `site/page.html` what is now on the card.
- **`bake.ts`** takes only the letters those lines need, from the drawings, when the site is built, so the card is never behind
  them. It adds a weight between two others wherever a letter would stray by more than 2.4 thousandths of an em, and a stop of the serif
  wherever one would stray by more than 6 on its way. Renocrypt's letters go from the sans over the slab to the serif. Delineate's italic is taken at
  five stops of the serif, because its last strokes don't grow in a straight line. A letter that changes its form as the serif grows is shown
  from the start in the form it comes to. `pack.ts` makes text of the numbers, 14 KB packed for all four sides.
- **`word.ts`** runs a word between those places, letter by letter, sets it with its own advances and kerning, and traces it,
  whole or as far as a hand has written it. **`press.ts`** is how letters answer, and **`card.ts`** the turn, what the card
  does when left alone, and when it draws.

What holds for it:

- **It is a canvas in 2D.** The page already has as many WebGL contexts as a phone keeps, and a word is one path to fill.
- **One side is cut by the other, never faded or bent into it.** A roman `n` and an italic one are different drawings, and
  halfway between them is no letter. The edge leans as the italic does.
- **The lines step from corner to corner.** The first stands to the left and the last to the right (`Word.across`). Both to the left,
  they left a third of a wide card empty and all its weight on one side.
- **The lines are as near as their letters let them be**, 0.7 of an em or more: the highest letter of the second line keeps the same distance
  from the first line's feet on every side.
- **Letters are whole.** Cut by the foot of the card the word could be an eighth larger, but the italic `y` loses the tail it is
  worth showing for.
- **The paper side is deeper than the page's paper.** At nearly the same colour it looked like a stain on the page.
- **Asked for less motion, it stands still** as one picture of the family, from thin to black and from sans to serif.

## The type page

`page/` is Ductus at `ductus/` on the site: the families' names, each set in itself, and then a plate of colour for each thing
their fonts can do. The letters are the picture, and they are the web fonts themselves, moved along their own axes.
`node ductus/page/build.ts` builds it alone into `ductus/dist/page/`, and `node tools/serve.ts ductus/dist/page` serves it at
`/ductus/`.

- **One plate shows one thing, and one thing is shown once**, in the family that shows it best: the way from sans to serif, the
  field of weight and serif, a letter written stroke by stroke, the italic and a report in Delineate; weight, the way from sans over slab to serif, the cut from roman to
  italic and the features in Renocrypt; size, grade and kerning in AppAutomaton. A new family brings the plates it has a reason for,
  not a set of all of them.
- **The words are the demonstration.** "Quiet figures, large claims" goes from the light sans to the bold serif, and "Thin ice, black
  coffee" trades one weight for the other. Choose words that mean what the axis does, and have the letters that change most in them.
- **A plate moves by itself, and a hand takes over.** The rail is as wide as the letters, so a mouse anywhere over a plate points along
  it, and it is a slider for a finger or a keyboard (`plate.ts`). One plate moves at a time, the one nearest the middle of the window.
  Asked for less motion, none moves until a hand does it.
- **What is written small at the right is the setting itself**, as a style sheet would give it.
- **What it says of the letters is read from the drawings** when the page is built (`bake.ts`): the strokes, the places where a letter
  has a drawing of its own, the whites in the report, the counts and the sizes of the files. Type none of them in.
- **Ochre is the white between two letters**, in the report and in the kerning, and in the field and the strokes it is what the
  drawing was made on. It has no other use.
- **By night no ground is light.** By day a plate is the family's colour with pale letters on it, or paper with letters in that colour.
  By night the colour goes deeper, and the paper goes darkest of all, so that the letters carry the colour, pale enough to read at
  over nine to one. A plate that stayed paper by night would be a lamp the size of the window. The card's sides turn the same way,
  with the same colours (`card/shown.ts`), because the card grows into the page. Change one and change the other.
- **Kerning is lost between letters that are set apart**, each with its own axes, as in the names. The kerning plate measures where the
  browser puts each letter with it and without, and moves them between.
- A letter written is shown at weight 620 on the serif, where the notches are largest, and the pane beside it is the same drawing five times as near.

## Rules

1. **Point for point, whatever the weight.** A glyph never changes its number of ribs or strokes with an axis.
2. **One blade.** Strokes swell toward their ends and are cut level or plumb; legs run straight and land flat.
3. **One rhythm.** The white between stems is a share of the white inside `n` and `H`, the same way in both faces
   (`check/space.ts`).
4. **Strokes overlap, and never fold.** Each is a whole stroke, so a hand can write it.
5. **`src/` never imports a face.**
6. **Level and centred to the eye, not to the ruler.** Rounds pass the lines that flat letters stand on. The sans's x-height is
   522 to the serif's 530, because a flat top looks taller than a serifed one. The bar of `H` sits above the middle, and
   `x` crosses above it and is narrower at the top, or both would look as if they were sinking. The upper bowl of an S
   stands to the right of the middle and its ends come round to plumb before they are cut, or the letter would lean left.
7. **A stroke grows about its own line.** Its middle keeps its place as the weight rises and both edges move away from it. Lay
   Thin inside Black to see it.

## After a change to a drawing

In this order, with `<face>` as `serif`, `sans`, `renocrypt`, `renocrypt-italic`, `delineate` or `delineate-italic` (a family and
its italic share their drawings, so do both):

    node ductus/check/space.ts <face>        measures the sides of the letters (not Renocrypt's, which were set one by one)
    node ductus/check/kern.ts <face>         measures the kerning on top of them
    node ductus/check/braces.ts <face>       chooses where single letters need a drawing of their own
    npm run ductus:check                     the font against the drawings, at every probe; must find no fault
    node ductus/check/typography.ts <face>   spacing, heights and weights a reader would trip on

Kerning takes a minute for a Renocrypt font and seconds for a Delineate one, and the rest take seconds. They look only along the axes that some font of the face has, so
every axis a font gains multiplies all of it. Look at a letter on the bench at every weight until it is right, and run them when the drawing is final.

`node ductus/check/build.ts <out.ttf> <face> web` writes a TrueType file and the sidecar that `check/validate.py` reads, which
puts it through fontTools, the OpenType Sanitizer and HarfBuzz (`uv`).

## Where it comes from

The first drawings were fitted point by point to two existing typefaces, the serif to Klim's Tiempos and the sans to
Commercial Type's Styrene B. The ends, legs, joints, spacing and kerning have been drawn or measured anew since; proportions,
and in places coordinates, still go back to them.

## Not yet done

- The two faces are two fonts. All 230 glyphs match by name, and most letters stroke for stroke, so that one font with an
  axis from sans to serif is the next thing to make.
- The serif's `b` reaches 5 units past its left side at weight 700 and 96 px.
- An italic of the pair. Safari and Firefox have not been looked at.
