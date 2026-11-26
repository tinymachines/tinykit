# artkit: the boards' drawings as small, flat SVGs

Amy.io needs about 30 line pictures (amy-io `docs/images.md`, from `src/art.json`). The drawings already exist, on
the seven sketchbook boards in amy-io `docs/brand/sketchbook/`, as linocut-style illustrations about 900 px wide.
artkit cuts each picture out of its board and redraws it as a minimal SVG in the brand's eight colours: flat areas,
no hatching, every edge a straight line or a circular arc, whole numbers, a few kilobytes. A `-night` print comes
with each, the colours lifted for a dark ground.

It is a pipeline, not a drawing tool: one small JSON file a picture says where the picture is on its board and how
plain to make it, and a rebuild is the same every time. The first traces (amy-io `public/art/`, `docs/brand/sketch-art/`)
were vtracer passes at 20 to 140 KB, busy and full of stray marks; these are a tenth of that and cleaner.

## Run it

```bash
cd tools/artkit
uv run artkit.py build                    # every cut in cuts/  (or: build room-shelf notfound)
uv run artkit.py grid 05 450 230 450 280  # a board region, doubled, with page coordinates, to pick a rect
uv run artkit.py sheet                    # sheet.html: every picture and character, source beside the prints
uv run artkit.py install ~/projects/amy-io  # copy into public/art/, mark src/art.json; then its art-placeholders.py
```

The board pages and `src/art.json` are read from an amy-io checkout beside this one (`palette.json`: `pages`, `art`).

### Somebody else's pictures

Nothing here has to change for another project to use it. A project is a folder with its own `palette.json`
(its colours as drawn and as printed, where its pages are, and `pageScale` if its pages are large), its `cuts/`
and its `cels/`; what is built goes in `out/` and `prints/` beside them.

```bash
uv run artkit.py --palette ~/island/palette.json cel iguana    # reads ~/island/cels/iguana.json
uv run artkit.py --palette ~/island/palette.json --pages ~/pictures --out /tmp/try build iguana
```

| Option | Meaning |
|---|---|
| `--palette FILE` | That file's colours. Its folder is the project: `cuts/`, `cels/`, `out/` and `prints/` are beside it, and its `pages` and `art` are relative to it |
| `--pages DIR` | Where the pages are, whatever the palette says |
| `--out DIR` | Write `out/` and `prints/` under `DIR` (and a character's file, when its `out` is relative) |

A page is `NN-name.jpg` or `NN-name.png`, or any file by its own name. A PNG with alpha (a generated picture, cut
out already) is laid on the palette's ground, which is then the paper exactly. `pageScale` in the palette shrinks
every page before anything else (0.5 for a 1216 px picture): the knobs are in px of a drawing a few hundred px
wide, and a cut's numbers are px of the page as shrunk. A palette needs no colour called `cream`: the paper's
colour (previews, the day render, a rig's eye) is its ground when it has none (`test_palette.py`:
`uv run --with pytest pytest -q test_palette.py`). `sheet` and `install` are amy-io's and stay as they are.

## The stages

Each writes a preview into `out/preview/<name>/` (and `review.png`, the stages side by side), so a bad result can be
traced to the stage that made it.

| Stage | What it does | Knobs in the cut |
|---|---|---|
| 1 cut | The rect from the board page; erase boxes painted paper (lettering, a neighbour's wing); rotate, flip | `page`, `rect`, `erase`, `rotate`, `flip` |
| 2 separate | k-means on the crop's colours; each cluster named by its nearest brand colour as painted on the boards; the board's paper is the ground | `colors`, `k` |
| 3 simplify | At 4x, each pixel takes the colour most of its neighbourhood has (a Gaussian vote), so hatching becomes flat areas; islands and pinholes under `speck` take the colour around them; only the subject stays (parts at least `keep` of the biggest, or touching `focus`) | `detail`, `inkWeight`, `speck`, `keep`, `focus`, `holes` |
| 4 trace | One mask a colour, in paint order (light fills first, ink last); each fill reaches 1 px under the colours drawn over it, so no ground shows along a seam | |
| 5 fit | Every edge smoothed, placed in the picture's canvas (deliver size, twice the widest shown), and fitted as straight lines and circular arcs within `tol` canvas units; a cubic only where neither fits (`fit.py`) | `tol`, `pad`, `align`, `box` |
| 6 write | Whole numbers, an absolute M a subpath, the rest relative, the fewest separators (`write.py`); day and night prints | `frame`, `extras` |
| 7 check | Under 30 KB (else `tol` grows until it is), rendered on Cream and Night, IoU against stage 3, and a warning when the subject runs off the crop | |

## A cut

`cuts/<name>.json`, the name being the picture's in `src/art.json` (its shape and size come from there):

```json
{
 "page": "05", "rect": [480, 245, 295, 100],
 "erase": [[560, 330, 60, 20]],
 "colors": ["ink", "sky", "ochre", "olive"],
 "detail": 1.6,
 "speck": 10
}
```

| Field | Default | Meaning |
|---|---|---|
| `page` | | Board page, `01` to `07`; leave it out for a purely procedural picture |
| `rect` | | `[x, y, w, h]` in page px |
| `erase` | `[]` | Boxes painted paper before anything else |
| `colors` | `["ink"]` | The brand colours the picture may use (`palette.json`). Fewer is plainer |
| `k` | colours + 3 | k-means clusters before naming |
| `detail` | 1.6 | Source px over which the colours vote. 1 keeps fine lines; 3 is a poster |
| `inkWeight` | 1.25 | How much more ink's vote counts, so thin outlines survive |
| `speck` | 10 | Source px^2: islands and pinholes smaller go |
| `keep` | 0.08 | Keep parts at least this fraction of the biggest |
| `focus` | none | `[x, y, w, h]` page px: keep only parts touching it |
| `holes` | `clear` | Paper inside the subject: `clear` lets the ground show, or a palette colour fills it |
| `pad`, `align`, `box` | 0.06, center | Where the subject sits in the canvas |
| `tol` | 0.9 | Canvas units an edge may stray from the trace. Higher, fewer segments |
| `frame` | none | `circle`: the subject inside a filled circle (`frameFill`), clipped to it |
| `extras` | `[]` | Procedural marks in canvas units: `{"type": "rule", "x0", "y0", "x1", "y1", "w0", "w1", "wobble", "seed"}`, `{"type": "circle", ...}`; `"z": -1` draws one under the subject |

## Characters for the Cel Engine

The same cut makes a character for `docs/cel-engine` (the kit's `tc-cel`): `cels/<name>.json` names a rig a
board drawing, and `uv run artkit.py cel oriole` writes the engine's `oriole.cel.json`.

A rig is a cut plus `parts`: a polygon, a pivot and a parent for each node, in page px. Every pixel goes to the
first part whose polygon holds it (the last part, with no polygon, takes the rest), then each part reaches
`underlap` px (3 by default) under its neighbours, so a joint that turns never opens a gap. The body and the tail
reach further (10 to 16), since the wing lifts off them. An `eye` is drawn as geometry so `blink` can squash it,
and `poses` makes copies of a part turned about its pivot, one node a frame, for the engine's mask cycle (the three
wing beats). Pivots and the feet line go through the same transform as the paths, and `flip` mirrors them all.

A leg that turns shows what is under it, and in one picture nothing is. `layers` are named copies of the rig's
cut, each with its own `erase` marks added (the legs painted out and the belly line drawn through, for the body),
and a part names the copy it is cut from (`layer`). The parts of a copy share its pixels in list order, what none
of them takes is left out, and a part with `skip` takes its pixels and is not drawn. Every copy is fitted to one
canvas, so the layers come out as one rig. `copies` draws a part and the parts under it a second time, renamed and
moved: the far leg of a picture that shows only the near one.

Behaviour (links, cels, paths, states, masks, initial) is data the spec carries or reads from `behaviour`, and is
copied through as it is. The oriole's ground rig is Amy on the pen (page 07), its flight rig the small flying bird
beside her, mirrored to face right; both in ink and terracotta, whole numbers, about 24 KB together.

## Rules the prints keep

- The brand's eight colours only (amy-io `docs/palette.md`); ink is the line, the soft colours are fills. Rust is the
  wing's and the leather's colour in the drawings; in the interface it is the pencil's alone.
- Nothing from outside the boards (amy-io `CLAUDE.md`: "the boards' drawings are cut and traced into public/art/;
  never a drawing from anywhere else"). The wordmark and the A are the brand library's and never come through here.
- No lettering: words on a board are erased or left to the vote.
- Under 30 KB, whole numbers; most land between 1 and 8 KB.

## Files

| File | |
|---|---|
| `artkit.py` | The pipeline and its commands |
| `fit.py` | A closed contour as lines and arcs |
| `write.py` | Fitted contours as one compact whole-number path |
| `palette.json` | The eight colours: day, night, as painted on the boards, paint order; where the boards and the list are |
| `cuts/` | One cut a picture |
| `cel.py`, `cels/` | Characters for the Cel Engine: a spec a character, packed into its `.cel.json` |
| `SOURCES.md` | Which board drawing each picture comes from, and why |
| `prints/` | The prints, `<name>.svg` and `<name>-night.svg` |
| `sheet.html`, `sheet/` | The art sheet: every picture beside its board cut, and the characters (open it in a browser) |
| `out/preview/` | The stages, per picture (scratch, ignored) |
