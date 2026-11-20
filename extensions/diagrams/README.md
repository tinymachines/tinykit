# diagrams

Five kinds of diagram that draw themselves from a few lines of text, brought in from `tinymachines/mathematics`
(tinykit #15; built there on 19 Nov 2026, live at <https://mathematics.tinymachines.ai/diagrams>). They are siblings
of the kit's Feynman element (`tc-feynman`, kit #95): the text is the diagram, the drawing carries numbers it worked
out, and each kind has a check of its own that says a problem in words with its line.

| Element | Draws | Works out |
|---|---|---|
| `<tc-levels>` | Energy levels and transitions | Each photon's energy, frequency and wavelength; a pair's two-photon difference; the dipole rules; a step not made by light (`no-photon`), its energy alone |
| `<tc-bloch>` | One two-state system on a sphere | Amplitudes, probabilities, angles, the vector's length; `poles A B` names the two states (ahead of mathematics, below) |
| `<tc-bench>` | An optical bench on a grid, beams traced | One photon's amplitude on every beam, each detector's share, fringe spacing |
| `<tc-orbital>` | Hydrogen's shapes with their nodes; two particles in a box | Node counts, most likely distance, the density on the diagonal |
| `<tc-spacetime>` | Worldlines and light cones, flat and at a horizon | Proper times; a fall's time to the horizon and the centre |

Thirty-one starters across the five, each a real piece of physics from mathematics' notes. The spec is mathematics'
`docs/diagrams.md`.

## Use

```html
<script type="module" src="tc-levels.js"></script>
<tc-levels>
Slow light in sodium
A  0          ground, F = 1
B  1.772 GHz  ground, F = 2
E  589 nm     excited, 3P
probe    A -> E
control  B -> E  strong
</tc-levels>

<tc-bench starter="mach-zehnder"></tc-bench>
```

Each element has the shape of `<tc-feynman>`:

- The text is the element's content, or `.source` from a script.
- `starter="<id>"` draws one of its starters.
- `.result` is the last reading.
- Every draw fires an event named for the element (`tc-levels` and so on), bubbling, with the reading as its detail.
- A drawing that rewrites its own text, as the bench's phase slider does, also fires `tc-source` with the new text.
- `<tc-bloch>` has `.step`, the step shown, and `.sim`: a page may hand it a synchronous simulator, the shape
  `readBloch(text, sim)` takes, and it draws again on it. With none it runs on `read/qubit.js`.
- The words follow the nearest `lang` attribute: English, Spanish or Japanese.
- The styles take the kit's tokens (`--ink`, `--brand`, `--ground` and the rest), with plain fallbacks for a bare page.
- **The type** (tinykit #16):
  - The picture names IBM Plex itself: Plex Sans for its words, Plex Mono for its numbers. It is the same drawing on
    every page, in an SVG file and in a PNG, as the kit's Feynman picture is in Plex Serif.
  - The words around the picture (the title, the worked-out list, the problems, the buttons) take the page's family,
    so a page with its own type needs to override nothing. The list's numbers stay in Plex Mono.
  - The page serves the faces: a kit app has them from the kit's `base.css` (v0.3.204), and this sheet has them in
    `fonts/`, the kit's own files.

A fenced block named after a kind (`levels`) maps to its element by name alone, as `feynman` maps to `tc-feynman`.

## Files

| File | What |
|---|---|
| `read/<kind>.js` | The readings: text in, the reading out. No DOM, no kit. Ported line for line from mathematics' `src/diagrams/<kind>.ts` at 043fb4f. |
| `read/qubit.js` | A one-qubit circuit simulator for `bloch`: mathematics' `api/quantum.py`, in place of its wasm engine. |
| `read/<kind>.d.ts`, `cell.d.ts`, `starters.d.ts`, `words.d.ts` | Their types, beside them (tinykit #16). TinyKit's typecheck compiles `scripts/diagrams-types.ts` against them, and the check fails if a `.js` exports a name its `.d.ts` does not declare. |
| `tc-<kind>.js` | The elements: mathematics' `src/diagrams/<Kind>Out.tsx`, from React to plain DOM. |
| `scene/<kind>.js` | A kind's picture as a scene on the vector layer (`../vector/`, tinykit #17): the reading in, the scenes out, no DOM. The element draws them with `toNodes`, a server with `toSVG`. One a kind as each moves (below). |
| `scene/all.js` | The kinds on the layer, each from its text, and their pictures as `toSVG` draws them. |
| `cell.js` | What the five share: `h()` to build what they draw around the picture, the element's base class. |
| `say.js`, `styles.js` | The words lookup and the styles, with no DOM, so a scene or a server can use them; `cell.js` re-exports both. |
| `words.js`, `starters.js` | Mathematics' `dg` words in en, es and ja, and its `src/diagrams/starters.json`. |
| `all.js` | All five elements, for a page that shows them all. |
| `fixture.json` | Every starter's answer, and twelve other texts', taken from mathematics' API (`GET /api/v1/diagrams/<kind>?text=`). |
| `ahead.json` | Answers changed here before mathematics' API has them, with what mathematics has to do (above). Empty when nothing is ahead; now `bloch`'s `poles`. |
| `hold.js` | Compares the readings with the fixture and `ahead.json`: numbers to a part in a billion, words exactly. |
| `pictures.json` | The picture fixture (tinykit #17): every text in `fixture.json` as the five elements drew it before any moved onto the vector layer, in canonical form, and each canvas's pixels as a SHA-256. |
| `pictures-ahead.json` | Pictures changed here on purpose, each change with what and why. Empty until a change needs it. |
| `pictures.js`, `pictures-hold.js` | What an element has drawn, in a page; and the pictures held to the two files above, anywhere. |
| `index.html`, `page.js`, `diagrams.css` | The specimen sheet: every kind and every starter live and editable, in three languages and two themes. |

## One copy, and which to edit (tinykit #15)

The readings and elements here are the one browser copy. Mathematics switched on 20 Nov (its issue 9, live at
f459c89): it imports them by path from TinyKit, pinned to a TinyKit commit, as it imports the Feynman element from the
kit. Mathematics keeps its Python mirror (`api/*.py`, behind `/api/v1/diagrams/<kind>`) under its own check. The
spec is still mathematics' `docs/diagrams.md`.

- **Edit here.** A reading changes in `read/<kind>.js`, and its drawing in `tc-<kind>.js`. Mathematics follows by
  moving its pin and bringing its Python mirror to the same answers.
- **The guard.** TinyKit's check reads every answer in `fixture.json` again in the page and fails on any difference.
  The specimen sheet says the same at its top.
- **When mathematics' API changes an answer first:** take the fixture again (`bun run scripts/diagrams-fixture.ts`,
  from TinyKit's root), port the change here, and run the check.

### A reading changed here first (`ahead.json`)

Since the switch, a change can land here before mathematics' API has it. Here is how the check holds it until then:

1. **`fixture.json` stays mathematics' answers.** It is only ever written by `scripts/diagrams-fixture.ts` from
   mathematics' API, for the texts as they are now, and never by hand.
2. **A change made here first goes in `ahead.json`.** Each change records:
   - what changed, the line of the spec it follows, and what mathematics has to do;
   - for each text it touches, TinyKit's whole answer, written by TinyKit's own reading
     (`bun run scripts/diagrams-fixture.ts --ahead`) and reviewed in the commit;
   - any field it adds to every answer of its kind, with its usual value.
3. **The check:**
   - An entry named in `ahead.json` is held to the answer there, every number and word.
   - Every other entry is still held to mathematics. An added field is set aside only where it has its usual value.
   - Every fixture text must be its starter's current text.
   - The sheet's top line says how many answers hold to mathematics and how many to TinyKit's own.
4. **When mathematics follows.** Taking the fixture again drops each ahead entry that mathematics now answers the
   same, and drops a change once all its entries are gone. It lists anything still ahead. Nothing is taken out of
   `ahead.json` by hand.

The first change went round once, all on 20 Nov. `levels`' `no-photon` landed here first (4854219, pinned by
mathematics as 35ffeef). Mathematics' API followed at dbcfde2. Taking the fixture again then dropped all three ahead
entries, and `ahead.json` is empty: all 43 answers hold to mathematics' API.

The second is ahead now. `bloch`'s `poles A B` landed here first (tinykit #17), following mathematics'
`docs/diagrams.md` section 2 at cc8d560. Every bloch answer carries `poles`, `["0", "1"]` unless a line names them,
and the check sets that field aside where it has that usual value (`added` with `in: null`: a field on the answer
itself). Two texts hold the change, `poles-named` and `poles-refused`, both added to the fixture's texts. Mathematics'
API refuses both today, as `fixture.json` records.

One difference, on purpose: `readBloch(text, sim)` takes a simulator, and with none it answers on `read/qubit.js`.
`<tc-bloch>` passes its `sim` property when a page sets one (mathematics hands it its engine's), and none otherwise.
The fixture holds the numbers, so a negative zero matters: `qubit.js` sums as `quantum.py` does, so that φ keeps its
sign.

## Pictures, held (tinykit #17)

The five kinds move onto the vector layer one at a time (levels, spacetime, bench, bloch, orbital), so that a server
can draw their pictures with no browser. Each move is proved picture for picture:

1. **The fixture was taken first,** before any kind moved: every text in `fixture.json` (the starters and the broken
   texts, 43) drawn by the elements in headless Chrome at a phone's width, in English and the paper theme, by
   `bun run scripts/diagrams-pictures.ts`. Each `<svg>` is kept in canonical form (`../vector/same.js`: attributes in
   order, numbers to a tenth of a pixel, nothing else forgiven), and each canvas as a SHA-256 of its pixels with the
   colours it was painted in. Taking it twice gave the same file.
2. **The check holds every picture, every time.** In Chrome, every text drawn by the elements as they are must give
   the fixture's pictures. Under bun, every text of a kind that has moved, drawn by `toSVG` with no browser, must give
   them too, and the same pixels for its rasters.
3. **An intended difference is never waved through.** It goes in `pictures-ahead.json` as a change: its kind, a name,
   what it changes and why, and the texts it touches. Their new pictures are written by
   `bun run scripts/diagrams-pictures.ts --ahead` from the page's drawing and reviewed in the commit. Those texts are
   held to their new pictures, and every other text still to the fixture.
4. **The fixture is not taken again to make a move pass.** `--again` is for a drawing that is to be the new standard,
   said so in its commit.

`bun run scripts/diagrams-pictures.ts --check` says the same as the check, for a look while working.

**Moved so far:**
- **levels** (20 Nov). The port alone held all 11 of its pictures to the fixture, in Chrome and under bun. Then its
  labels were placed (`pictures-ahead.json`, `labels-placed`). A label with nothing in its way stays where it was.
  One that crossed a level line moves along its arrow or beside it. That changed two pictures: hydrogen's Balmer-beta
  label had crossed the n = 3 line, and helium's two labels had crossed the 2³S and 2¹S lines.
- **spacetime** (20 Nov). All seven pictures matched the fixture except for one mend (`clip-mended`). The port had
  made the clip as an HTML element, written back as `<clippath>`, and named it with an attribute SVG does not read, so
  nothing was ever clipped. It is now an SVG `clipPath`, named by `clip-path`. Those two lines are the whole
  difference, checked for all seven texts when the change was written. It doesn't show on a page.
- **bench** (20 Nov): all nine pictures held to the fixture with no change. The phase slider still redraws the grid
  and the numbers, and leaves itself in place.
- **bloch** (20 Nov): all eight pictures held to the fixture with no change. A drag draws the scene again at the new
  view, inside the same `<svg>`, so the pointer keeps its hold. The two `poles` texts are newer than the fixture. Their
  pictures, with the axes named, are in `pictures-ahead.json` as `poles`, a change that says it is new.
- **orbital** (20 Nov): all six texts held to the fixture with no change, the canvases' pixels included. Each
  density is a raster on the layer, painted into the same canvas. Under bun, its pixels in the fixture's colours give
  the same bytes as Chrome's canvas, and `toSVG` puts it in a file as a PNG. Its labels did not crowd at 390 px: that
  wish was levels', and is met there.

All five kinds are on the layer. A server can draw every picture with `scenesOf(kind, text)` and
`toSVG(scene, { css: DG_CSS, theme, fonts, zlib })`, and a PNG through resvg (given the kit's seven TTFs), with no
browser. One known difference in a PNG: a Mono label with a Greek letter ("Lyman-α · 121.6 nm", "home · τ 10.00")
comes out wholly in Plex Serif. When a face lacks a sign and another loaded face has the sign and all the line's Latin,
resvg sets the whole line in that other face, even with the sign in a `<tspan>` of its own. A browser takes only the
sign from Plex Math. `⟩` and `⁻`, which no face but Plex Math has, fall back per sign in resvg as well.

## Serving

ES modules: they open from any static host, the TinyKit deploy included. Chrome will not run a module from a
`file://` page, so a page opened straight from disk needs `python3 -m http.server` or the like, as ScratchKit and
GameKit do. The fonts are beside the page: IBM Plex Sans and Mono, the kit's own cut (kit v0.3.204,
`src/fonts/plex/`, OFL), and Plex Math (kit v0.3.206) for the signs they lack, which the drawings' font lists name after
them; the check holds each file to the pinned kit's, byte for byte. Nothing comes from a CDN.
