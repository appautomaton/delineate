# Renocrypt: design brief

A neo-grotesque for screens and motion, in the line of Helvetica and Geist: rational, even in
colour, calm in text. It has no signature glyph. Its one identity is tension: outer curves a
notch tauter than Helvetica's and Geist's, and counters that grow squarer with weight, felt as
firmness at text size and read as Renocrypt at display size. Everything else is the class's
discipline, measured against Helvetica Neue and Geist; Inter is what to avoid. This brief covers
Basic Latin, essential editorial punctuation (`–`, `—`, `‘`, `’`, `“`, `”`, `…`, `·`, `×`, `−`,
`←`, `→`), and OpenType `GSUB` alternates (`pnum`, `zero`, `ss01`, `ss02`, `liga`, `case`) — 134
glyphs total.

Numbers are thousandths of an em at Regular unless a weight is named; "n" and "H" in widths mean
the ink width of n and H. The measured references are in the review of November 2026.

## 1. The rules every glyph keeps

- **Corrections are invisible.** Modulation exists only to make the eye see an even stroke and
  an even colour. A correction that can be noticed in a paragraph at reading size is too much,
  and none is ever a feature. Judge every rule in running text, beside Helvetica Neue and
  Geist, before judging it in a single glyph.
- **One neck.** Where a curve meets a stem (arches, bowls, a's foot, R's leg, the figures), the narrowest ink between counter and outside follows one function of weight, never
  below 0.40 of the stem: arches 0.52, 0.45 and 0.42 of the stem at 400, 700 and 900; bowls
  0.70, 0.48 and 0.42. a's foot takes 0.92 of the bowl's, as its bowl is drawn 0.92 as heavy. A
  straight leg leaving another stroke (k's, and R's from its bowl) holds about 0.80 at every
  weight, as Helvetica's, Geist's and SF's do; thinned to an arch's neck it would read as a
  break. Q's tail crosses its bowl and meets no counter at a joint, so it keeps no neck. Bowls
  on a stem (B D P R) meet it with their bars whole, square, as every reference's do. Every joint is drawn
  to its neck by fitting what it can move, never by a rib width. The crotch reaches 0.64, 0.61
  and 0.59 of the x-height, and the notch below the stem's top falls with weight (about 77, 67
  and 58), as Geist's does. Across optical size the neck holds within a tenth: display size
  never thins it.
- **No seams.** A straight never ends where a curve begins. The curve leaves it so slowly that the
  eye cannot find the place, then gathers its turn in the shoulder, as the corner of a phone's
  screen does and a quarter circle set on a line does not. It is what tension means here. In an
  arch the leg runs straight to 0.57 of the x-height and the crown's handles run 0.76 of the way to
  the corner, inside and out alike, so the stroke keeps its width round the shoulder; the counter
  leaves the stem plumb. Through the middle of an S, a 2 and a ? the handles are long (0.62 to 0.78),
  so the bowls run into the spine and no plank shows between them.
- **Terminals.** Bowl ends (c e s a g, C G S J, 2 3 5 6 9 ?) are cut level at every aperture.
  The 2's, 3's and ?'s upper hooks end, as the 6's rise does, on their figure's full oval, at
  0.71, 0.73 and 0.70 of the cap height: on a bowl only as tall as the hook, θ leaves the end
  high however low the bowl reaches. Stubs
  (t f j y r) are cut plumb, and only after the stroke has turned level, so every end lands
  square to its stroke. No end is cut mid-turn, tapered, flared, or turned toward the stroke's
  normal (the humanist move).
- **Hooks are bent pipes.** In t, f, j and y the stem runs straight, turns (outer
  radius about 1.6 stems, inner about 0.7) into a short level stub, and is cut plumb. t's stub
  ends under its bar's right end; f's hook reaches about 130 past its stem; r's arm runs level
  where it is cut. Bars have arms fixed in units, the right arm the longer at every weight.
- **One aperture.** Each bowl's end sits where its outer contour runs θ off vertical, cut
  level, so equal θ shows equal openness on bowls of any proportion. The mouths are the
  measure and θ the driver: c's mouth is 0.30 of the x-height at `ap` 0 (Helvetica Neue's),
  0.33 at the default 0.25 (Geist's) and 0.41 at `ap` 1 (SF Pro Text's), closing to 0.29 (152
  units) at `opsz` 120 as SF Pro Display does, and 0.18 to 0.26 at Black. On Renocrypt's ovals
  that takes θ = 9.5° + 5.3°·ap − (3.65° + 1.4°·ap)·heavy, a few
  degrees more than the references' own tangents, whose curves straighten into their ends.
  e's lower end opens 3.5° further (6.6° at Black), s's and S's 0.35° + 1.3°·ap further (2.95°
  more at Black), so e opens half as much as c and s two thirds, at every aperture and weight;
  s's ends run on from their crowns as c's do, down curves centred on the waist. a's shoulder,
  g's tail and J end as c's do, turned to face left; J's curl is U's left half. A cut is as
  long as the bowl's side: where opening would lengthen it, the stroke tapers into the end
  instead. Its corners round 0.85 of what `ROND` asks, so a round end keeps room for grade.
- **Counters and outer contours drawn apart.** Outer contours at superness 0.645 (0.742 square
  at 45°); counters squarer still, and squarer with weight (about 0.745 at Regular to 0.750 at
  Black), in arches as well as bowls, never rounder than the outline around them.
- **Contrast low.** Thin strokes 0.92, 0.88 and 0.71 of the stem at 100, 400 and 900; bars in
  step; capital bars 0.90, 0.84 and 0.80 of the capital stem. e's bar, closed in by its bowl, is
  lighter: 0.94 of the bar at Regular, 0.77 at Black (about 104, as Geist's and SF's), centred
  at 0.525 of the x-height, falling to 0.51 at Black, so its eye stays open.
- **Stress.** Upright (`stress` 0). The parameter exists for a later serif or humanist
  sibling; Renocrypt does not lean.
- **Generous rounds, compact narrows.** o about 1.165 n, c 1.11, e 1.10, a 1.07 (calibrated to
  Helvetica Neue, its bowl leaving the stem slightly upward at 176° for a crisp S-hood), s 1.04,
  b d p q g 1.11 (g's bowl lifted slightly above the baseline so its descender breathes); f and t
  0.69, j 0.42, y 1.14. Arches (`n`, `h`, `m`, `u`) shift their outer crown right with weight for a proud superelliptical shoulder.
  Serpentine spines (`s`, `S`, `$`) run poised (`15.5°`, `16°`, `15°` at Regular, flattening
  `3°` at Black) with bowl-centred terminal ovals so `HSH` and `nsn` stand dead plumb `90°` at
  both text and display optical sizes. Capitals in neo-grotesque proportion, each a share of
  H's body: O and Q 1.22 H, G 1.16, C 1.167, D 1.06; R 1.055, S 1.04, B 1.00, P 0.96; E 0.87,
  F 0.84, L 0.835; A and V 1.18, W 1.62, M 1.29, N 1.04, K 1.00. Ratios hold across weights, but
  for m, M and J. M widens to 1.33 H at Black, as Geist's and Helvetica's do. m's counters are
  n's at 0.92, so it narrows against n as weight grows (1.70, 1.61 and 1.56 at 400, 700 and 900),
  as every reference's does; J's curl keeps a counter beside a stem's weight, so it widens (0.73
  H at 400, 0.86 at 900), as Helvetica's and SF's do.
- **Two dots and editorial marks.** The i and j keep a dot as wide as a stem (1.03), taller than
  wide at Regular (1.12 stems) and flatter with weight (0.74 stems at Black), its top at the
  ascender, so it keeps its room above the x-height. The marks take a point of their own, square at
  every weight and heavier than the i's: 60, 108 and 190 at 100, 400 and 900, against Geist's
  59 × 65, 113 and 196 × 180. The i's dot would make a dash of a full stop at Black. The period,
  colon, semicolon, middle dot (`·`), ellipsis (`…`), ! and ? are built from the point. The comma
  is the point with a tail leaving its right edge, reaching 0.6 of the descender and a quarter of
  the point further, so it deepens far less than the point grows, as every reference's does; the
  right curly quotes (`’`, `”`) raise the comma to the ascender and the opening quotes (`‘`, `“`)
  turn them half round about their own vertical midpoint. En-dash (`–`, 460u) and em-dash (`—`,
  880u) share the hyphen's vertical axis (`0.47` x-height); minus (`−`) and multiplication (`×`,
  crossing-thinned at Black) share the math axis (`0.47` cap) and tabular advance with `+` and `=`;
  arrows (`←`, `→`) mitre on a level tip cut. The straight quotes are one tapered mark, and the two
  of " stand a sidebearing and a tenth of a stem apart at their middle (90, 83 and 69), so they
  read as one sign. The % keeps compact oval rings separated from its slash.
- **Proportions.** x-height 530, cap height 700, ascender 726, descender 200, lowercase
  overshoot 12, capital and figure overshoot 16. Caps sit slightly below ascenders, so
  lowercase stays prominent in mixed text.
- **Spacing.** Tracy's method: straight sides take the full sidebearing, round sides less,
  arches between, diagonals least. Round sides are judged by the white beside a straight, as a
  reader sees it, not by the sidebearing: Renocrypt's tauter rounds hold more ink near their
  extremes than Helvetica's and Geist's, so their 0.58 measures tight here. Lowercase rounds
  take 0.67 of the straight sidebearing, capital rounds 0.63; every side lands within 8% of both
  references' white at Regular. The word space falls with weight (262, 252, 212 at 100,
  400, 900). Each glyph declares its sides in `spacing.ts`; no drawing places itself or sets
  its own advance. Advances linear in weight, and set by a glyph's box, never by its
  terminals, so no axis but weight and size changes an advance: animating aperture never
  reflows a line.
- **Joints are not terminals.** An end buried in another stroke is sharp (`round: 0`) and
  flush with that stroke's edge; so are spring and mitre ends; only free ends round with
  `ROND`. Tagging an end joined makes it sharp unless the glyph says how it rounds (W's
  middle apex rounds its outer corner), and the build fails a joined end left to the finish.
- **Points mitre by cuts.** Where two strokes meet in a point (1, 4, < > ^, the brace's tip),
  each ends in a cut through the point: level, or plumb, or as wide as the stem it shares a
  top with. No corner geometry is invented.
- **Diagonals lighten with weight.** A diagonal is a little lighter than a stem at Thin, nearly
  a stem at Regular, and lighter again heavy: v's is 0.93 of the stem at Black. Where two
  diagonals meet in a point (v w y, A V W Y M), each thins toward it on its inner side, its
  outer edge held: not at Regular, 0.18 of its width at Black, between Geist's and SF's, so the
  white runs on into the point instead of clotting there. Where two cross (x X), each thins as
  much at the crossing, on both sides alike.
- **Every rule holds across all six axes.** Each glyph is drawn so its points move nearly
  linearly between masters (`npm run ductus:check`).

## 2. Structural families

Each glyph is derived from a skeleton it shares with others. Draw the skeleton once, in
the kit's anatomy (`src/kit/anatomy.ts`), with Renocrypt's proportions in `parts.ts`; then the
family follows.

| Skeleton | Lowercase & ligatures | Capitals | Figures, signs & alternates |
|---|---|---|---|
| Stem | i j l | I | 1 ! \| |
| Stem + bars | f t f_i f_l | E F H L T | + − # = - – — _ |
| Arch from a stem | n h m u r | | |
| Closed bowl | o | O Q | 0 `zero.zero` |
| Bowl into a stem | b d p q g `a.ss02` | D | |
| Bowl on a stem (stacked) | | B P R | |
| Open bowl, terminals | c e s a | C G S | 2 3 5 6 9 ? $ `ampersand.ss01` |
| Diagonals | v w x y z k | A V W X Y K M N Z | 7 × / \\ < > ^ ← → |
| Hook | t f j | J U | |
| Stacked bowls | | | 8 & |
| Brackets | | | ( ) [ ] { } (`*.case`) |
| Marks | ' ‘ ’ “ ” , . · … : ; | | " ` * ~ % @ |

Capitals follow lowercase: the cap stem is about 1.06× the lowercase stem, and cap bowls open
by the same aperture rule.

## 3. No signature glyphs

A neo-grotesque has none, so & @ R Q G ? follow from the rules. R's leg is an even straight
diagonal at 60° from inside the bowl's lower bar to a foot at 1.055 H, tapering by a tenth, so at
Black it rises into the bowl and stem's junction; Q's tail is an even stroke as heavy as the
capital thin (0.86 of the stem at Regular), at 52° from `0.30` cap inside the counter, crossing the contour near five o'clock and cut level at both ends; G's bar takes no
notch, its top at 0.505 of the capital (0.48 at Black), and its counter meets it square without
flattening the outer lower wall. The 1 keeps a curved bracketed nose without a foot: both top and
bottom edges sweep upward into the stem at Thin so the flag never fills into a wedge, while the
underside lands flat Regular through Black. The 0 is plain by default, dotted under `zero`.

Heavy, counters stay open where strokes thicken into them. P's and R's lower bars are placed by
their centre, at 0.445 and 0.465 of the capital, falling 0.03 to Black, as every reference's do;
B's waist falls from 0.525 to 0.51, so its upper counter keeps 0.83 of the lower's height. The 2's
spine lands tautly on its foot bar with its inner ankle carved open at Black; the 3's two bowls
approach their middle bar smoothly on cubics for a crisp right waist indent; the 5's bowl crowns
at 0.605 (0.585 at Black) with its left stem sealed cleanly into the waist; the 6's loop stands at
0.60 of the capital (0.58 at Black), and its end opens 3° further at Black, where the loop fills
the bowl beneath it; the 9 is the 6 turned; the 8 weaves two bowls across one shared thinned waist
at 0.535 (0.52 at Black). The `$` bar slims to `0.42` cap stem at Black; `&` runs as a continuous
figure-8 whose steep right tail aligns inside its foot; `?` flows through a 42° S-inflection into
a plumb stem over the point; `@` slims ring and inner `a` while widening so its right channel stays
open at Black; `~` cuts plumb at both ends; `*` tapers its five arms toward the hub so sharp
V-notches survive at Black; `{ }` balances generous horizontal arms against a sleek central beak.

## 4. Defaults and features

- **Figures.** Tabular by default, so figures align in tables, timecode and UI and don't
  reflow while a weight animates. Proportional figures under `pnum` (`zero.pnum`–`nine.pnum`,
  reusing the figure bodies with tighter `one.pnum` and capital-policy sidebearings, plus
  `zero.pnum.zero` chained with `zero`).
- **OpenType `GSUB` features.** Every alternate is an unencoded glyph compiled through the exact
  same master, brace, `gvar`, `HVAR`, and `COLR` pipeline — never a topology branch inside `gvar`:
  - `pnum`: proportional lining figures;
  - `zero`: dotted zero (chains with `pnum` in either order via `zero.pnum.zero`);
  - `ss01`: the "Et" ampersand (`ampersand.ss01`);
  - `ss02`: single-storey a (`a.ss02`, calibrated against Geist);
  - `liga`: `fi` (`f_i`) and `fl` (`f_l`) ligatures;
  - `case`: all-caps vertical alignment for `- – — · ( ) [ ] { }` centred on `0.50` cap height.
- **Kerning** by class, measured from the outlines (`node ductus/check/kern.ts renocrypt`), never typed: a pair is
  kerned by what its white falls short of its two sides' white beside a straight stem, so
  Tracy's spacing stands. It only tightens, and sets apart only glyphs that would touch.
  It varies with weight and size, as advances do, and holds on every other axis, so
  animating aperture, contrast, roundness or grade never reflows a line. Tabular figures are
  not kerned (`7.` would move a decimal point out of its column), while `pnum` figures and
  unencoded `GSUB` alternates inherit kerning automatically.

## 5. Order of work

The redesign of November 2026 grows outward from one place, Regular at text size, and moves on
only when each stage reads well in running text beside Helvetica Neue and Geist:

1. The system: the neck, terminals, counters and tension, contrast, spacing and the dot.
2. The lowercase: the hooks, the aperture rule, widths.
3. The capitals.
4. Figures and punctuation.
5. The weight extremes.
6. Optical size and the expressive axes; then kerning and braces measured again.
