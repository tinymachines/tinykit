# extensions

Experiments that sit beside the TinyKit demo and are not part of its build. Each folder here stands on its own:
plain HTML, CSS and JS that opens straight from disk or any static host, with no bun install, no Vite and no kit
import (one may fetch from `docs/`, as `world/` does for Cel Engine, so serve the repository root). Nothing in `src/` imports from here, `bun run check` does not drive these pages, and a change here needs no
deploy.

An extension that proves itself moves into the kit the usual way: rebuilt on the kit's tokens and widgets, checked
and tagged there, then shown in the zoo.

The rules that still hold here: no CDN at runtime (fonts and assets are vendored next to the page), no em dashes in
shipped text, and real data where a page claims to show data (example data says so on the page).

| Folder | What |
| --- | --- |
| `world/` | A thumb-driven world grid: full-screen stations on a 3 by 3 pixel sea chart, swipe to travel, a minimap, dotted routes, and the Cel Engine oriole flying between cards |
| `canvas/` | HD 8-bit pixel-art widgets: a procedural sea chart on canvas, a dialog box, a HUD, a block chart, pixel controls, a palette and an image prompt builder, in four themes |
