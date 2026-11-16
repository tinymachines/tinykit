# bench: the instrument look

The technical UI style of the interactive exhibits in `tinymachines/mathematics`, captured in one place: a
stylesheet (`bench.css`), a small script (`bench.js`) and a specimen sheet (`index.html`) that shows every part
live. No build and no dependencies. Open `index.html` from disk or serve the folder:

```bash
cd extensions/bench && bunx serve .     # or any static server
```

A new instrument links the two files (or inlines them, when it must be one self-contained HTML file) and puts
`class="bench"` on its `body`.

## Where it comes from

Seven exhibits, three dialects of one idea. This is what each gave and what was settled between them.

| Source | What it gave | What changed on the way in |
| --- | --- | --- |
| The PRIMALITY instruments (atlas, orchestra, zoo, zeta-forge, storm-plates; `primes/notes/STYLE.md`) | The premise, the panel anatomy, the channel chip, the lamp, the stat line, the note, and colour as meaning | Type under 11px is gone. Dim text was 3.5:1 on the panel and is now 6.2:1. The system mono stack became IBM Plex Mono, so every machine draws the same page |
| Choptuik Critical Collapse Lab | The eyebrow, numbered section rules, fact chips, metric tiles, the status line, the lab log, the footnote, sans for prose | Its violet became `--mark`, the instrument's own voice. Its red and green joined `--kill` and `--live` |
| Standard Model Coupling Matrix | A light theme, toggle chips with a glyph, the magnitude ramp, cells that are buttons, the detail sheet | The sheet and the cells take the bench's surfaces. The ramp is kept as it was, in both themes |

## The premise

An instrument, not a website: something between an oscilloscope, a mixing desk and a lab notebook. Every mark
either measures something or explains a measurement. There is no decoration, and colour is never one.

## Colour is meaning

Six accents, each with one meaning. They are never reassigned and never used because a chart needs another colour.

| Token | Says | Used for |
| --- | --- | --- |
| `--signal` (cyan) | What the instrument itself produces | Live traces, computed numbers, the chosen button, focus rings |
| `--guard` (amber) | An independent prediction, not fitted to the data. Also the selected object | Dashed curves, the probe, watched numbers, channel chips, the one verb button |
| `--kill` (magenta) | Refuted, forbidden, or the residue left after the guard | The struck lamp, barriers, residuals |
| `--live` (green) | Proved | The plain lamp. Never lit for a conjecture |
| `--open` (blue) | An open problem | Badges and regions that say nobody knows |
| `--mark` (violet) | The instrument's own voice | The eyebrow, section numbers, procedural lines in the log |

`--r0` to `--r4` is the one ramp for size, weak to strong. A magnitude always has its number printed beside the
colour. `--signal-quiet` is for structure that must not compete with a live trace (a critical line, an envelope).

What follows from this: a chart with no amber curve is missing its guard, so add one or say why not. Colour is the
first channel and never the only one: the kill lamp is struck through, a toggle chip that is off is struck through
and carries a glyph, a matrix cell prints its number. Every accent passes 4.5:1 on every surface in both themes.

## Type

Two families. **Mono measures, sans explains.** IBM Plex Mono is for everything that is scanned: names, labels,
controls, readouts, canvas annotations. IBM Plex Sans is for everything that is read as sentences: the note, the
sheet, the footnote.

| Token | Size | Role |
| --- | --- | --- |
| `--t-xs` | 11px | Engraved labels (tracked wide, capitals), badges, legends, canvas text, the footer |
| `--t-sm` | 12px | Controls, stat lines, panel titles, the log |
| `--t-md` | 13px | The page's own mono; the footnote |
| (note) | 14px | Notes and sheets, in sans, to 78 characters a line |
| `--t-lg` | 15px | The instrument's name |
| `--t-xl` | 18px | A metric tile's value |

Nothing is under 11px, on a canvas either (`Bench.fit` sets the context to 11px mono). Wide tracking is for
identity text only; it reads as engraving. Mathematics inside a capitalised label goes in `<span class="m">` so π
does not become Π. Hierarchy comes from size, tracking and colour, not from weight alone.

This is still far below the kit's own type, on purpose. The kit's rule (large type, never shrink) is for the kit's
pages; this look lives in an extension and in the exhibits until the kit decides otherwise (kit issue 20).

## Geometry

Hairlines are 1px. Radii are 3px for chips and cells, 4px for controls and wells, 6px for panels. A control is at
least 32px tall under a mouse and 44px under a thumb (`--hit`, switched on `pointer: coarse`). The page is capped at
1600px and prose at 78 characters. Traces on a canvas are 1 to 1.8px.

## The parts

All on the specimen sheet except the range slider, which is styled and waits for a use.

| Part | Markup | Rule |
| --- | --- | --- |
| Header | `header` > `.eyebrow`, `h1` (a dim `·` in a `span`), `.sub` | The name is a workshop: ORCHESTRA, FORGE, BENCH. The sub lists hard facts |
| Fact chip | `.facts` > `.fact` (`b` for the value) | Constants and ranges, never a control |
| Section rule | `h2.sec` (`.n` for the number) | Only on a page long enough to need chapters |
| Panel | `section.panel` > `.phead`, controls, lamp line, canvas, `.stat`, `.note` | One channel, one question, in that order. `.cols` sets two side by side |
| Channel chip | `.chan` | `CH·A`, `CH·ρ`: letters for wings, digits for series, Greek for objects. One namespace across instruments |
| Readout | `.readout` in the head | The one number the panel is about, right aligned |
| Button group | `.btn[data-v]` in a `role="group"`, `Bench.group` | One is chosen; the state is `aria-pressed`, not a class |
| Toggle chip | `button.chip[aria-pressed]` with an `svg`, `Bench.toggle` | On or off, for layers of a plot |
| Inputs | `input[type=text]`, `input[type=range]` | Each has an `aria-label` |
| Play button | `.btn.go`, `Bench.play` | A verb label (`▶ sweep`). With reduced motion it jumps to the end; it is never hidden |
| Lamp and verdict | `.lampline` > `.lamp` + `.verdict`, `Bench.lamp` | Verdicts only. The word always stands beside the lamp. Kill is struck through |
| Badge | `.badge.is-live`, `.is-open`, `.is-kill`, `.is-guard` | A regime or a status, with its reason in the text |
| Status line | `.status.is-live` or `.is-kill` | The result of a check the page ran on itself |
| Canvas well | `canvas`, `Bench.fit`, `Bench.watch` | Colours come from the tokens (`Bench.tok`), so a theme change is a redraw |
| Legend and ramp | `.legend` > `.key` > `.sw` (plain, `.dash`, `.fill`, `.dot`); `.ramp` + `.ticks` | Every trace on a plot has a key in words |
| Stat line | `.stat` (`em` amber for the watched number, `b` cyan for a computed one) | Reads like a log line, not a sentence |
| Metric tile | `.metrics` > `.metric` > `.k`, `.v` | A headline number, a few at most |
| Lab log | `.log`, `Bench.log` | What the instrument did, numbered, newest last |
| Matrix and sheet | `table.matrix` of `button.cell`; `.sheet` | A cell is a real button with a label that says what it holds. The sheet reads the selected one in sentences |
| Words | `.note`, `.footnote`, `footer` | Every panel ships its manual. The footer is one dense line |

## Behaviour

- Everything is computed in the page at load. A number printed in the prose is counted again by the page, and the
  status line says whether they agree. (While this sheet was being written that check failed: the twin pair count
  read 8,170 against the anchor 8,169, because 1 was being taken for a prime.)
- One pointer path for mouse, pen and touch (`Bench.drag`), and every dragged point has a keyboard path
  (`Bench.keys`: arrows, Shift for ten times the step, Home and End), with a polite live region reading the value.
- A canvas that takes a drag must leave the page able to scroll: `touch-action: pan-y` (`canvas.probe`), or
  `touch-action: none` with a margin left on a phone to scroll by. Never a full-width trap.
- Reduced motion stops animation and removes no control.
- `:hover` is under `@media (hover: hover)`. Focus rings are 2px `--signal`, on everything.
- In a frame, `Bench.report()` posts `{t: "po-h", h}` to the parent, as the exhibits do.

## Voice

Terse, technical, declarative. A note names the mechanism, then the guard, then the knob that tests it. Caveats go
in the note, in plain words. A kill is a theorem and says which; a survival that is only conjectured says so.
Interpuncts separate; there are no exclamation marks and no em dashes.

## Themes

`bench` (dark) is the default and the look's identity. `paper` (light, `:root[data-theme="light"]`) is for
daylight, print and a projector. The sheet keeps the choice in the URL hash (`#paper`).

## Before shipping an instrument

1. Does every chart carry a guard that was not fitted to its own data?
2. Does every accent mean what the table says?
3. Does every panel's note name mechanism, guard and knob?
4. Is every printed number counted again by the page?
5. Can every control be reached and worked from the keyboard, and does a phone still scroll?
6. Is anything under 11px, or said by colour alone?

## Fonts

Vendored in `fonts/` (no CDN at runtime), from the Fontsource packages: IBM Plex Mono 400 and 600 (Latin) and IBM
Plex Sans 400 and 600 (Latin and Greek), by IBM, under the SIL Open Font License 1.1 (`fonts/OFL-IBM-Plex.txt`,
the package's own licence file). Greek in mono text falls back to the system mono.
