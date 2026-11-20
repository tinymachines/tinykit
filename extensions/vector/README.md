# vector

One drawing, three ways out (tinykit #17). A drawing before it is drawn is a **scene**: plain JSON, small enough to
write by hand and to send. The same scene becomes live SVG nodes on a page, SVG as text with no DOM (a file, a
server's picture, and through resvg a PNG), or plain coordinates. Brad, 20 Nov: "the output device can be a browser, it
can be a file, it can be just coordinates or whatever."

It has no page of its own: the diagram cells (`../diagrams/`) draw through it, and the check holds them to the
pictures they drew before they moved onto it.

## A scene

```json
{ "w": 360, "h": 120, "class": "dg-panel", "size": true, "hidden": true,
  "items": [
    { "defs": [ { "marker": [ { "path": "M0,0L10,5L0,10z" } ], "id": "tip", "box": "0 0 10 10", "ref": [9, 5], "mark": [12, 12], "orient": "auto-start-reverse" } ] },
    { "g": [ { "line": [74, 98, 266, 98] }, { "text": "g", "class": "dg-name", "x": 66, "y": 103, "anchor": "end", "face": "sans-600", "size": 15 } ], "class": "dg-level" },
    { "path": "M147,98L147,28", "end": "tip", "class": "probe" },
    { "text": [ "ν", { "t": "e", "shift": "sub" } ], "at": [140, 60], "turn": -90, "nudge": [0, -7], "anchor": "middle", "face": "mono", "size": 12 },
    { "raster": { "box": [0, 0, 1, 1], "cols": 220, "rows": 220, "values": [], "ramp": { "plus": ["--brand", "#2f55a4"], "minus": ["--c2", "#b8741a"], "ground": ["--ground", "#f6f7f9"] } } }
  ] }
```

- **Coordinates:** y down, one unit a pixel at 1x, as SVG's viewBox (`0 0 w h`).
- **The root** says what it is: `class`; `label` (an image with that name for a reader); `hidden` (no name, hidden from
  a reader); `size` (width and height as well as the viewBox); `aspect` (preserveAspectRatio); `style`.
- **An item's kind** is the one key it has: `g`, `defs`, `marker`, `clip`, `line`, `path`, `circle`, `ellipse`,
  `rect` (`[x, y, w, h]`, `r` for round corners, a null x or y left out), `polyline`, `text`, `raster`.
- **Every item** may carry `class`, `id`, `data` (written as `data-*`), `aria`, `clipTo` and `end` (a clip path and an
  end marker by id), `style`, and its transform: `at` (translate), `turn` (degrees, about `pivot`), `scale`, then
  `nudge` (translate again, in the turned frame). This is what a rig needs, and what a label along a line needs.
- **Colour is by class and the page's tokens** (`--ink`, `--brand` ...), never by value in the scene. A page's CSS
  colours it; a file carries the kind's CSS with each token put as a theme's colour (`toSVG`'s `css` and `theme`).
- **Text is runs:** a string, or `{ t, class, shift: "sub" | "sup", bar, face }`. A run with a class or a shift is a
  `<tspan>`. `face` and `size` (on the item) are for measuring; on a page the class sets the type.
- **A raster** is a grid of values, row by row from the top, and a ramp of three tokens with fallbacks. The one ramp in
  v1 is signed: from the ground colour toward `plus` where a value is positive and `minus` where it is negative, by the
  square root of its share of the largest. On a page it is painted into a canvas under the picture; in a file it is a
  PNG inside it.

## The three outputs

| Call | Gives | DOM? |
|---|---|---|
| `toNodes(scene, doc, ids)` | the `<svg>`, every item made by the DOM. A raster is left out: `paint(canvas, raster)` fills a canvas the caller puts under it. `ids` (a Map) gets each item's node by its `id`, so an animator moves one transform and never builds again | yes |
| `toSVG(scene, opts)` | SVG as text. `css` and `theme` put the kind's styles inside, tokens as colours; `fonts` puts `@font-face` rules first (the kit's `plexFaces()`); `zlib` deflates a raster's PNG (`node:zlib`'s `deflateSync`; without it the PNG is stored, not compressed); `colours` gives a raster's token colours; `rasters: false` leaves rasters out, as a page does | no |
| `toPoints(scene)` | one entry a mark (`kind`, `id`, `class`, `points`), every group's transform applied; a circle's centre and radii; a text's measured box; a raster's box | no |

Both drawing outputs write every attribute from one function (`attrsOf`), so a number is written as JavaScript writes
it in both, and a page and a file get the same picture.

## Text, measured with no browser

`metrics.js` holds every character's advance width in each of the kit's seven IBM Plex faces (`serif`,
`serif-italic`, `sans`, `sans-600`, `mono`, `mono-600`, `math`), read from the kit's own font files by
`scripts/vector-metrics.py`; the check fails if it differs from the pinned kit's fonts.

- `measure(runs, { face, size })`: the width (each character's advance, no kerning; a sub- or superscript at 0.7 of
  the size), the ascent and descent, the faces used, and `missing`, the characters no face has.
- A character the face lacks is measured in Plex Math, as a browser and resvg draw it: the drawings' font lists name
  `"IBM Plex Math"` after Plex (kit v0.3.206). Plex lacks `⟩` and `⁻` in every face, and Greek in Mono.
- `textBox(item)`: a text item's box by its anchor.
- `place(labels, marks, { within })`: labels moved off each other and off the marks. Each label gives its candidate
  places best first; each takes the first that touches nothing (the marks' lines and boxes, the labels placed before
  it, the edge), else the one that touches least. A label turned along a line gives its own frame, so lines are tested
  against the label as drawn and not its upright box.
- Not in v1: kerning (a small error on two letters), and scripts other than Latin and Greek. The pictures carry names
  and numbers; Japanese stays in the words around them.

## The same picture

`same.js` compares two pictures by their canonical form: one line an element or a run of text, its attributes in name
order, every number in an attribute to a tenth of a pixel, a style's declarations in order, the namespace dropped, a
rect's x or y of 0 the same as none. Anything else is a different picture. The diagrams' picture fixture is held in
this form (`../diagrams/README.md`, "Pictures, held").

## Files

| File | What |
|---|---|
| `scene.js`, `scene.d.ts` | The layer: the outputs, the measures, the placing, the raster and its PNG. No import but `metrics.js`. |
| `metrics.js`, `metrics.d.ts` | Plex's advance widths, made by `scripts/vector-metrics.py`. Not edited by hand. |
| `same.js`, `same.d.ts` | Two pictures compared. |

Its tests are `test/vector.test.ts` (bun, no browser); the check runs them, holds the metrics to the pinned kit's
fonts, and in Chrome holds `toNodes` to `toSVG` and a measure to the browser's own.

## What it does not do

Parse or draw SVG in general (only its own items); kern; shape scripts beyond Latin and Greek; animate (an animator
keeps its own loop and moves transforms through `ids`); output PDF; use a headless browser anywhere.

## Where it goes

Here first, as an extension, while the five diagram kinds move onto it one at a time (levels, spacetime, bench, bloch,
orbital). Then into the kit (`widgets/scene.js`), checked and tagged, with the Feynman drawing on it, and a copy kept
here held equal to the kit's. Not in this step: the Feynman drawing, the Cel Engine.
