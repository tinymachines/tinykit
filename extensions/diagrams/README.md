# diagrams

Five kinds of diagram that draw themselves from a few lines of text, brought in from `tinymachines/mathematics`
(tinykit #15; built there on 19 Nov 2026, live at <https://mathematics.tinymachines.ai/diagrams>). They are siblings
of the kit's Feynman element (`tc-feynman`, kit #95): the text is the diagram, the drawing carries numbers it worked
out, and each kind has a check of its own that says a problem in words with its line.

| Element | Draws | Works out |
|---|---|---|
| `<tc-levels>` | Energy levels and transitions | Each photon's energy, frequency and wavelength; a pair's two-photon difference; the dipole rules |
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
- `<tc-bloch>` has `.step`, the step shown.
- The words follow the nearest `lang` attribute: English, Spanish or Japanese.
- The styles take the kit's tokens (`--ink`, `--brand`, `--ground` and the rest), with plain fallbacks for a bare page.

A fenced block named after a kind (`levels`) maps to its element by name alone, as `feynman` maps to `tc-feynman`.

## Files

| File | What |
|---|---|
| `read/<kind>.js` | The readings: text in, the reading out. No DOM, no kit. Ported line for line from mathematics' `src/diagrams/<kind>.ts` at 043fb4f. |
| `read/qubit.js` | A one-qubit circuit simulator for `bloch`: mathematics' `api/quantum.py`, in place of its wasm engine. |
| `tc-<kind>.js` | The elements: mathematics' `src/diagrams/<Kind>Out.tsx`, from React to plain DOM. |
| `cell.js` | What the five share: the words, `h()` to build what they draw, the element's base class, the styles. |
| `words.js`, `starters.js` | Mathematics' `dg` words in en, es and ja, and its `src/diagrams/starters.json`. |
| `all.js` | All five elements, for a page that shows them all. |
| `fixture.json` | Every starter's answer, and eleven broken texts', taken from mathematics' API (`GET /api/v1/diagrams/<kind>?text=`). |
| `hold.js` | Compares the readings with the fixture: numbers to a part in a billion, words exactly. |
| `index.html`, `page.js`, `diagrams.css` | The specimen sheet: every kind and every starter live and editable, in three languages and two themes. |

## One copy, and which to edit (tinykit #15)

The readings here are to become the one browser copy: mathematics will import them as it imports the Feynman element
from the kit, and keep only its Python mirror under its own check. That switch is Brad's to agree. Until then
mathematics' `src/diagrams/*.ts` is the source of truth and this copy follows it.

- **The guard.** TinyKit's check reads every answer in `fixture.json` again in the page and fails on any difference.
  The specimen sheet says the same at its top.
- **When mathematics changes a reading:**
  1. Take the fixture again: `bun run scripts/diagrams-fixture.ts`, from TinyKit's root.
  2. Port the change here.
  3. Run the check.
- **After the switch:** edit here, and mathematics follows.

One difference, on purpose: mathematics' `readBloch(text, sim)` waits on its engine. Here `readBloch(text)` answers at
once on `read/qubit.js`. The fixture holds the numbers, so a negative zero matters: `qubit.js` sums as `quantum.py`
does, so that φ keeps its sign.

## Serving

ES modules: they open from any static host, the TinyKit deploy included. Chrome will not run a module from a
`file://` page, so a page opened straight from disk needs `python3 -m http.server` or the like, as ScratchKit and
GameKit do. The fonts are beside the page (IBM Plex, OFL), and nothing comes from a CDN.
