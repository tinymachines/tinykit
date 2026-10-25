# Cel Engine

Animated SVG characters as an overlay on a web page. Animation cels meets South Park:
a character is a rig of SVG groups, each turning about its own pivot, driven by small
named functions and a declarative state graph. The character knows about the page
(vectors to every tracked element) and reacts to it.

Proof of concept, vanilla JS. Open `index.html` from a static server (it `fetch`es the
character file).

## Files

| file | owns |
|---|---|
| `cel-engine.js` | the loop, the primitive registry, the environment model. UMD; exposes `window.CelEngine`. |
| `oriole.cel.json` | the character: rigs, masks, cels, link bindings, paths, state graph. Pure data. Written by `tools/artkit` (`cels/oriole.json`); edit the spec there, not this file. |
| `index.html` | a host page. Loads both, marks elements with `data-track`. |

## Host integration

```js
const engine = new CelEngine({ track: '[data-track]' });
const def    = await engine.load('oriole.cel.json');
const bird   = engine.spawn(def, { x: 60, y: 300 });
engine.start();

bird.setPath('fly');                       // paths by name
bird.on('contact', el => …);               // events out: contact, leave, state
CelEngine.links.wobble = (n, c, env, dt, p) => ({ th: p.amp * Math.sin(c.t * p.rate) });
```

The host supplies theme tokens: `--cel-edge` (outline under the ink, for dark backgrounds),
`--cel-vec`, `--cel-pivot`.

## Model

```
c'  = T(f(c, p))              root: p is a path, a function of state + env + dt
nᵢ' = Lᵢ(nᵢ, c, env, dt)      each rig node: a link, about its pivot
mask = one bit per node       which parts are drawn; the path (or a state) sets it
cel  = a pose                 per-node θ offsets + root scale, blended with easing
state → {path?, cel, mask?, blend, ease, on: {contact, after}}
```

Loop per frame: inputs → collide → machine → root path → node links → draw.

## Inputs

One bus, many sources. A source writes into the environment (a vector, a magnitude, events) and
never into a character, so the character file names events, not devices:

| source | writes | events | on by default |
|---|---|---|---|
| `pointer` | `env.pointer {x,y,vx,vy,down,age}` | `tap` `grab` `release` `hover` `unhover` (per character) | yes |
| `tilt` | `env.gravity {x,y}` | `shake` (global) | no: `engine.inputs.register(CelEngine.sources.tilt())`, then `.enable()` from a click on iOS |

Each character has one invisible hit circle (its collision radius) that accepts pointer events, with
`touch-action: none`. The overlay stays `pointer-events: none`, so the page keeps scrolling and
clicking everywhere except on the character. A state with `"bounce": false` ignores collisions
while carried. A `release` event hands the pointer's velocity to the root, so a drag ends in a throw.

A new source is `{ name, attach(engine), detach(), update(env, dt), bind?(character) }`; register it
with `engine.inputs.register(src)`, or pass `sources: [...]` to the constructor. TinyKit's sensor layer
can publish into the same bus (e.g. `engine.inputs.emit('shake')`, or write `env.gravity`).

## Character file

```jsonc
{
  "name": "oriole", "scale": 0.28, "radius": 36, "facing": "right", "ink": "#1E1C19",
  "rigs":  { "ground": { "origin": [225,300], "feet": 440, "svg": "<g id=… data-pivot=\"x y\">…" },
             "flight": { "origin": [205,240], "svg": "…" } },          // or "src": "file.svg#id"
  "masks": { "ground": ["tail","body",…],
             "flight": { "base": [...], "cycle": { "frames": ["up","mid","down","mid"],
                         "nodes": ["wing-near-{frame}","wing-far-{frame}"], "fps": 9 } } },
  "links": { "head": { "fn": "look", "range": 320, "gain": 0.35, "clamp": [-22,14] }, … },
  "cels":  { "idle": { "scale": [1,1] }, "squash": { "scale": [1.18,0.78], "head": -18, … } },
  "paths": { "hop": { "fn": "hop", "mask": "ground", "period": 48 }, … },
  "states": { "free": { "cel": "idle", "on": { "contact": "hit" } },
              "hit":  { "cel": "squash", "path": "hold", "blend": 4, "ease": "back",
                        "on": { "after": [14, "recoil"] } }, … },
  "initial": { "state": "free", "path": "hop" }
}
```

Every `<g data-pivot="x y">` in a rig is a node. Node ids must be unique across rigs.
Primitives available: paths `hop fly seek pin hold edge` (`fly` reads `env.gravity`, `seek`/`look` take `target: nearest|pointer|auto`); links `sine flap look wag stride blink still`;
easings `linear in out back`.

## Next

- `data-track="avoid"` for interactive elements, and a `yield` state that moves the character off them
- host API: `go(el)`, `point(el)`, `react(state)`, `dismiss()`
- takeoff / landing states that own the mask swap between rigs
- pose interpolation between drawn cels with matched point counts (first Rust/WASM candidate)
- `cel-pack`: done as `tools/artkit` (`python3 artkit.py cel oriole`): the rigs are cut from the brand boards, so the
  illustration stays the source of truth; Barnaby and Pip next
