# extensions

Experiments that sit beside the TinyKit demo and are not part of its build. Each folder here stands on its own:
plain HTML, CSS and JS that opens straight from disk or any static host, with no bun install, no Vite and no kit
import (one may fetch from `docs/`, as `world/` does for Cel Engine, so serve the repository root). Nothing in `src/`
imports from here and nothing here is bundled.

They are live under the demo all the same: the build copies `extensions/` and `docs/cel-engine/` into `dist/` as they
are (`vite.config.ts`, the `tinykit-extensions` plugin), so the deploy carries them and nginx serves them from the same
root, at <https://tinykit.tinymachines.ai/extensions/world/> and <https://tinykit.tinymachines.ai/extensions/canvas/>
(and Cel Engine's own host page at `/docs/cel-engine/`). The service worker passes `/extensions` and `/docs` straight
through (`src/sw.ts`), so an installed app never answers them with its shell, and they are not in its precache. The
check opens all seven pages (`scripts/check-site.ts`, section 5): the oriole on the world and moving when a key travels,
the sea chart drawn, the game room's tiles placed, the bench's anchors holding and its lamp struck by a dead pattern, a ScratchKit ticket scratched slow and fast and
settled by its seed, ThemeKit's five areas in force and a thin pool refused, the diagram cells held to mathematics' answers,
none scrolling sideways on a phone, no errors. `/screens` (the kit's
ScreensPage, v0.3.135) frames each one in a screen of its own beside the kit's six families. A change here ships with the next deploy.

An extension that proves itself moves into the kit the usual way: rebuilt on the kit's tokens and widgets, checked
and tagged there, then shown in the zoo.

The rules that still hold here: no CDN at runtime (fonts and assets are vendored next to the page), no em dashes in
shipped text, and real data where a page claims to show data (example data says so on the page).

| Folder | What |
| --- | --- |
| `gamekit/` | One room of tiles, a hero of six tiles on a cel engine rig, a slime, a thumb pad: the proof of the kit's `docs/gamekit.md` |
| `world/` | A thumb-driven world grid: full-screen stations on a 3 by 3 pixel sea chart, swipe to travel, a minimap, dotted routes, and the Cel Engine oriole flying between cards |
| `bench/` | The instrument look of the mathematics exhibits: one stylesheet, one script and a specimen sheet with every part live on a sieve to a million, in a dark and a light theme |
| `scratchkit/` | A scratch-off ticket as a material: a coating with thickness and grain, a coin that skips when rushed, flakes the phone's tilt slides and a breath scatters, Tick the atom on the cel engine, every ticket drawn by a HotBits decay seed |
| `diagrams/` | Five diagrams that draw themselves from text (tinykit #15, from mathematics): energy levels, a two-state system on a sphere, an optical bench, a wavefunction's shape, worldlines and light cones, as `<tc-levels>` and its four siblings; every starter's numbers held to mathematics' API |
| `vector/` | One drawing, three ways out (tinykit #17): a scene as plain JSON drawn as live SVG nodes, as SVG text with no DOM, or as coordinates, its labels measured from IBM Plex's own widths and placed off each other. No page of its own: the diagram cells draw through it. A copy of the kit's `widgets/vector` (v0.3.207), held equal to it |
| `themekit/` | The areas of a theme (tinykit #5): a backdrop, a pool, a hero, a mark and a panel on one theme, Tide, each switched off and on, with the rule that checks the words against the picture behind them and refuses a pool too thin to read on |
| `canvas/` | HD 8-bit pixel-art widgets: a procedural sea chart on canvas, a dialog box, a HUD, a block chart, pixel controls, a palette and an image prompt builder, in four themes |
