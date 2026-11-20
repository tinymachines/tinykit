# diagrams

Five kinds of diagram that draw themselves from a few lines of text, brought in from `tinymachines/mathematics`
(tinykit #15; built there on 19 Nov 2026, live at <https://mathematics.tinymachines.ai/diagrams>). They are siblings
of the kit's Feynman element (`tc-feynman`, kit #95): the text is the diagram, the drawing carries numbers it worked
out, and each kind has a check of its own that says a problem in words with its line.

| Element | Draws | Works out |
|---|---|---|
| `<tc-levels>` | Energy levels and transitions | Each photon's energy, frequency and wavelength; a pair's two-photon difference; the dipole rules; a step not made by light (`no-photon`), its energy alone |
| `<tc-bloch>` | One two-state system on a sphere | Amplitudes, probabilities, angles, the vector's length |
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
| `cell.js` | What the five share: the words, `h()` to build what they draw, the element's base class, the styles. |
| `words.js`, `starters.js` | Mathematics' `dg` words in en, es and ja, and its `src/diagrams/starters.json`. |
| `all.js` | All five elements, for a page that shows them all. |
| `fixture.json` | Every starter's answer, and twelve other texts', taken from mathematics' API (`GET /api/v1/diagrams/<kind>?text=`). |
| `ahead.json` | Answers changed here before mathematics' API has them, with what mathematics has to do (above). Empty when nothing is ahead, as now. |
| `hold.js` | Compares the readings with the fixture and `ahead.json`: numbers to a part in a billion, words exactly. |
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

One difference, on purpose: `readBloch(text, sim)` takes a simulator, and with none it answers on `read/qubit.js`.
`<tc-bloch>` passes its `sim` property when a page sets one (mathematics hands it its engine's), and none otherwise.
The fixture holds the numbers, so a negative zero matters: `qubit.js` sums as `quantum.py` does, so that φ keeps its
sign.

## Serving

ES modules: they open from any static host, the TinyKit deploy included. Chrome will not run a module from a
`file://` page, so a page opened straight from disk needs `python3 -m http.server` or the like, as ScratchKit and
GameKit do. The fonts are beside the page: IBM Plex Sans and Mono, the kit's own cut (kit v0.3.204,
`src/fonts/plex/`, OFL). Nothing comes from a CDN.
