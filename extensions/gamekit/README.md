# gamekit: one room

The proof of the GameKit design (the kit's `docs/gamekit.md`): a tile game made of the kit's pieces. One room of 16 by
12 tiles drawn as one SVG, a hero built from six 8 by 8 tiles hung on a cel engine rig, a slime that patrols, and a
thumb pad. Walk to the flag; stomp the slime, or do not.

Serve the repository root (the page is an ES module):

```bash
cd tinykit && python3 -m http.server 8787     # then http://localhost:8787/extensions/gamekit/
```

Left, right and jump on the pad, the arrow keys, WASD or space on a keyboard.

## What it shows

- **Tiles as symbols.** Each tile is eight rows of `.123`, the shape the sprites app writes, drawn once as a
  `<symbol>` of run-length `<rect>`s filled from the theme tokens, and placed with `<use>`. The room, the hero and
  the slime share the one `<defs>`.
- **A sprite is panels on a rig.** `rigFrom(panels)` writes the cel engine's rig string from `{ tile, at, pivot,
  parent }`: the head hangs on the torso, the arms and legs too, and turn with it. Links (`swing`, `nod`), cels
  (`idle`, `run`, `air`, `hurt`, `cheer`), masks and states are the engine's own.
- **A body the tiles stop.** `moveInTiles` moves a box axis by axis against `solid(tx, ty)`; `walk` and `patrol` are
  root paths on it. Water slows and sinks.
- **One input bus.** The `pad` source writes `env.stick` and raises `jump` from the buttons or the keyboard.
- **Characters meet by event.** Once a frame the stage looks for overlapping boxes and sends `stomp` and `bounce`,
  or `bump`; each character's state graph answers in its own way.

`cel-engine.js` is a copy of the kit's `widgets/cel-engine.js` at v0.3.129; the kit's is the source. Fonts are
vendored in `fonts/` (OFL 1.1).
