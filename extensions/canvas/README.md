# canvas: the 8-bit theme zoo

HD 8-bit pixel art (crisp square pixels, a limited palette, ordered dithering, near-black outlines, chunky
outlined lettering) as a handful of vanilla HTML and JS widgets. One file, `index.html`, no build and no
dependencies. Open it from disk or serve the folder:

```bash
cd extensions/canvas && bunx serve .     # or any static server
```

## What is on the page

- **Route map.** A sea chart drawn on a 192 by 120 pixel canvas and scaled up with `image-rendering: pixelated`.
  Land comes from seeded value noise (fBm) with a random tilt; water depth is a multi-source BFS distance from
  the coast, cut into four bands and dithered with a 4x4 Bayer matrix. Three ports are picked on the ocean's
  coast (lakes excluded), joined by an 8-way BFS sea route, and drawn with pixel-sprite pins, outlined labels
  and animated cream waypoint squares. Click it for a new world.
- **Dialog box.** A typewriter text box with a speaker tag. Click or press Enter to advance.
- **Voyage HUD.** Segmented 10-cell bars for hull, stores and morale; the three actions change them and write to
  the dialog.
- **Log chart.** Columns of stacked blocks (one block is 2 knots), colored by height. Example data, labeled so.
- **Chart room controls.** A pixel slider, toggles and a segmented control that drive the map: sea level, route,
  dithering, grid, ship speed.
- **Palette.** The current theme's tokens as swatches; click one to copy its hex, or copy all as CSS variables.
- **Prompt builder.** The style prompt below with a scene field and a Copy button.

## Themes

Four palettes, each a block of CSS custom properties on `body[data-zoo]`: `atlantic` (the default, taken from the
reference image), `night`, `desert`, `glacier`. The canvas reads the same tokens through `getComputedStyle`, so
the map and the DOM widgets always match. The theme is kept in the URL hash (`#night`).

Tokens: `deep`, `mid`, `shallow`, `foam` (water by depth), `land`, `high`, `peak` (land by height), `outline`,
`label`, `pin`, `route`, and the page's `bg`, `panel`, `ink`, `muted`.

## The image prompt

For image generators, to set up the style and tack a scene on the end:

```
HD 8-bit pixel art: high-resolution pixel art with crisp, hard-edged square pixels and no anti-aliasing, like a
polished 16-bit console strategy game. Limited palette of about 16 colors: deep indigo-purple, muted teal, pale sky
cyan, sage green, warm peach-orange, crimson-rose, cream, and near-black navy. Flat color fills with ordered Bayer
and checkerboard dithering for every gradient and shadow. Bold 1-2 pixel near-black outlines around shapes. Chunky
cream pixel-font lettering with a dark outline and hard drop shadow. Accents: red teardrop pin icons and cream square
markers outlined in navy. Clean, readable composition, slightly muted retro colors. No blur, no soft gradients, no
photorealism, no 3D rendering.

Scene: <your scene>
```

For maps add: "Top-down cartographic view, water darkening with depth in dithered bands, elevation shown as stepped
color bands." Drop the Accents sentence when pins and labels are not wanted.

## Fonts

Vendored in `fonts/` (no CDN at runtime), from the Fontsource packages, both under the SIL Open Font License 1.1
(`fonts/OFL-*.txt`): Silkscreen 400 and 700 (Jason Kottke) for labels and buttons, VT323 400 (Peter Hull) for body
text. Latin subset only.

## On the way to the kit

To become kit pieces these would move to the kit's theme tokens (checked for contrast), its type scale and its
web components, the way the widget bench's eight were. The map renderer is the likeliest first candidate: it is
self-contained and needs only a palette.
