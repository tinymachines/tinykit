# world: the thumb-driven world grid

A site as a map you move through with one thumb. Every station is a cell on a 3 by 3 grid drawn as a pixel sea
chart; swipe left, right, up or down (or use the arrow keys, the edge arrows, or tap the minimap) to travel. Each
trip draws a dotted route between the two ports and the oriole from Cel Engine flies along and perches on the new
card. Plain HTML and JS, no build.

Serve the repository root, since the page fetches Cel Engine and the oriole from `docs/cel-engine/`:

```bash
cd tinykit && python3 -m http.server 8787     # then http://localhost:8787/extensions/world/
```

## The grid

```
            [test rig]
[circuit]   [bench]     [parts bin]
            [order desk]
```

Cells are declared in the HTML (`data-cell="col,row"`, a name, and the line the oriole says on arrival); the
script lays them out and hides the edge arrows that lead to open sea. A swipe toward an empty cell meets
resistance and springs back. A swipe past 22 percent of the screen width (18 percent of the height), or a flick
faster than 0.6 px/ms, travels; anything less snaps back.

The five stations are placeholders for the pedal workshop: the bench (the current build and its bars), the
circuit (a 6 by 6 net grid you can toggle), the parts bin (tap parts onto the board; the bench and the order desk
follow), the test rig (a pixel oscilloscope with hard clipping at 1/drive, to be replaced by the Rust sim), and
the order desk (the summary and a Send button that sends nothing).

## How it is drawn

- `#world` is COLS by ROWS screens wide and slides under a fixed `#view` with `translate3d`; a CSS transition does
  the snap, and the finger drives the transform directly while dragging.
- `#sea` is a low-res canvas (96 pixels per screen width, height from the viewport's aspect) scaled up with
  `image-rendering: pixelated`. Stations are drawn as islands (noise plus a radial bias per port), open cells as sea;
  depth is a BFS distance from the coast in dithered bands, the same method as `extensions/canvas`.
- `#trail` is a second canvas the route dots are revealed on, then faded.
- The oriole is `docs/cel-engine` as is. The host registers two root paths on `CelEngine.paths`: `escort`, a damped
  steer toward `character.goal` on the flight rig, and `perch`, which holds the goal on the ground rig. Each frame the
  host sets the goal to the current card's top-left corner and switches between the two by distance. Tap, drag and
  throw still work: the engine's own states take over and hand back to `escort` when they return to `free`.

## Fonts

Vendored in `fonts/` (SIL Open Font License 1.1): Silkscreen 400 and 700, VT323 400. Latin subset only.

## Next

- Real content behind each station: the Rust fuzz sim in the test rig, the circuit editor, the fab order.
- Momentum across more than one cell, and a diagonal (a corner cell) to see whether the thumb wants it.
- The oriole as a guide: `go(station)` from a tap on it, and lines that react to what is on the board.
