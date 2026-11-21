# vector

The vector layer (tinykit #17): one drawing, a scene, and three ways out of it. Live SVG nodes on a page (`toNodes`),
SVG as text with no DOM (`toSVG`, for a file, a server's picture, and through resvg a PNG), or coordinates alone
(`toPoints`). Text is measured with no browser from IBM Plex's own widths, and `place()` moves labels off each other
and off the marks.

It was proved here first: the five diagram cells (`../diagrams/`) moved onto it one at a time (levels, spacetime,
bench, bloch, orbital), each held picture for picture to what it drew before. Since kit v0.3.207 it is the kit's
(`widgets/vector/`), with the kit's Feynman drawing on it. **The schema, the outputs, the measures and the placing
are written up in the kit's `docs/vector.md`.**

## This copy

Extensions import nothing from the kit, so the layer is kept here as a copy:

| File | What |
|---|---|
| `scene.js`, `scene.d.ts` | The layer. |
| `metrics.js`, `metrics.d.ts` | Plex's advance widths, made in the kit by `scripts/vector-metrics.py` from its fonts. |
| `same.js`, `same.d.ts` | Two pictures compared by their canonical form, as the diagrams' picture fixture is held. |

The check holds all six to the pinned kit's `widgets/vector/` byte for byte, so a change to the layer is made in the
kit, checked and tagged, then copied here with the new pin. `test/vector.test.ts` is the kit's own test run on this
copy, and the check also holds `toNodes` to `toSVG` in Chrome and `measure()` to Chrome's own widths.
