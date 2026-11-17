# ThemeKit

A theme that is more than its colours (tinykit issue 5). Today a theme is its colours, a Menu palette and an edge.
ThemeKit adds named areas to it, so an app ships a look like GratefulPi's by supplying art and a few values, with no
stylesheet of its own.

This folder is the proof, as an extension: plain HTML, CSS and JS, no build, no kit import.

| File | What |
| --- | --- |
| `themekit.css` | The layers, keyed on the areas in force. Colours from the theme's tokens only |
| `themekit.js` | `window.ThemeKit`: turns a theme's areas into the layers, checks the words, makes the icons and the small picture |
| `index.html` | The bench: one theme, Tide, each area switched off and on, the pool's floor shown live |
| `art/` | Tide's own art, drawn for this bench: the backdrop tall and wide, the boat, the mark |

## The areas

- **Backdrop.** One picture behind the whole page, fixed while the page scrolls. A tall one for a phone and a wide one
  for a desk. A veil of the ground colour over it, per theme. The page stays the ground colour before the picture
  arrives and offline.
- **Pool.** The surface the words sit on: the ground colour at an opacity, a large radius, a feathered edge.
- **Hero.** An image over the top of the pool. A page that shows the mark itself has none.
- **Mark.** The app's icons, all from one drawing: the tab icon, a home-screen icon on a plate, a maskable icon.
- **Panel.** How a sheet is edged: border weight, radius, drop.
- **Edge.** Where the page meets the footer: a wave with a crest, a line, or nothing. Already in the kit; here so the
  set is whole.

## What a theme says

Beside its colours, every part optional:

```js
{ id: "tide-day", name: "Tide day", colors: { /* the kit's tokens */ },
  edge: { kind: "wave", color: "#F0785A" },
  areas: {
    backdrop: { tall: "art/tide-tall.svg", wide: "art/tide-wide.svg", veil: 0, tones: ["#0B2F3A", "#F3D9A0"] },
    pool: { opacity: 0.95, radius: 30, feather: 16 },
    hero: { src: "art/boat.svg", height: [150, 230] },
    mark: { src: "art/mark.svg", plate: "#0B2F3A" },
    panel: { border: 1.5, radius: 12, drop: 2 },
  } }
```

`veil` and `opacity` run from 0 to 1. `height` is the hero's least and most, in px. `tones` is the darkest and the
lightest colour in the backdrop, used only where the browser will not read the picture back.

## The page

```html
<link rel="stylesheet" href="themekit.css">
<body>
  <header>...</header>
  <main class="tk-pool">
    <div class="tk-hero"></div>
    <section class="tk-panel">...</section>
  </main>
  <footer class="tk-foot">...</footer>
  <script src="themekit.js"></script>
  <script>ThemeKit.apply(theme).then(function (report) { /* what was set, what was refused */ });</script>
</body>
```

`apply` writes the tokens and the areas' values on `<html>`, lists the areas in force in `data-tk`, and makes the
backdrop's element. A second argument, `{ areas: ["backdrop", "pool"] }`, keeps it to those. A page marks the place it
shows the mark with `data-tk-mark`, and the hero stands down on that page.

| Call | Gives |
| --- | --- |
| `ThemeKit.apply(theme, opts)` | A promise of the report |
| `ThemeKit.check(theme, tones, areas)` | The same report, from colours handed in |
| `ThemeKit.sample(src)` | A promise of the colours in a picture |
| `ThemeKit.picture(theme, canvas)` | The theme drawn small on the canvas, areas and all |
| `ThemeKit.icons(theme)` | A promise of the three icons as canvases |

## The contrast rule

Words are checked against what is really behind them, and need 4.5 to 1 as in the kit's `checks()`.

1. Both backdrop pictures are read, 32 by 32. Each colour found is put under the veil, then under the pool.
2. Text, body text, quiet text, the brand and the warning colour are each tried on every one.
3. The floor is the thinnest pool at which all of them pass. A pool asked for under the floor is refused and drawn at
   the floor. The report says so (`pool.asked`, `pool.floor`, `pool.used`, `pool.raised`).
4. A backdrop with no pool over it shows only if the words pass on the veiled picture itself. Otherwise the backdrop
   is withheld and the page stays its ground colour (`backdrop.withheld`).
5. A theme whose words fail on its own plain ground is not mended by any pool (`ok: false`).

Tide day's floor is 87% and it asks for 95%. Tide night's veil of 60% brings its floor down to 46%.

## What the build taught, kept here

- The picture sits over the body's own colour and under its content: `body { isolation: isolate }` and a fixed layer
  at `z-index: -1`.
- The layer is a fixed element, not `background-attachment: fixed`, which iOS does not keep.
- The ground colour stays on the body, so the kit's check for no flash on reload stays true.
- The hero opts out with `:has([data-tk-mark])`.
- A page opened from disk cannot read its pictures back. The theme's `tones` stand in, and without them black and
  white, the worst case.

## Moving it up

Left for the merge, since these touch files other work has open:

- A row for `themekit/` in `extensions/README.md`.
- A step in `scripts/check-site.ts`, section 5. The page sets `data-ready` on `<html>` once the areas are applied.
  Worth holding: `data-tk` lists five areas; `#verdict` starts with "Held"; setting `#pool` to 0.5 gives a verdict
  that starts with "Refused" and `--tk-pool` of 0.87; `#rows` has five rows, none "Too faint"; `#icons` has three
  canvases and `#minis` two; nothing scrolls sideways at 390px.
- A screen on `/screens`, if it earns one. The page posts its height as `{t: "po-h", h}` when framed.

Left for the kit, from the issue's list:

- `areas` on the kit's `Theme` type, read by `lib/theme.ts`, with this folder's rule beside `checks()`.
- Backdrop pictures in the service worker's offline list.
- GratefulPi's hand-written block moved onto it, then deleted.
- The theme page showing `picture()` beside the swatches.
- The build-time icons (`scripts/icons.tsx` in GratefulPi) taking `areas.mark`. Here they are drawn in the browser
  to show the set.
