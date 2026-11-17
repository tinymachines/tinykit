# scratchkit: a scratch-off, as a material

A fake scratch-off ticket ("Half-Life Jackpot") that models how a real one behaves under a coin, instead of erasing
pixels under a cursor. Plain HTML, CSS and JS: no build, no library but the kit's own Cel Engine. Serve the
repository root (the page is an ES module):

```bash
cd tinykit && python3 -m http.server 8787     # then http://localhost:8787/extensions/scratchkit/
```

`?seed=<number>` deals that ticket and asks no other host; `?wand` lets Tick scratch it on arrival.

## The layers

| Layer | What | Where |
| --- | --- | --- |
| `#print` | The ticket and everything under the coating: one SVG, written from the deal | `ticket.js` |
| `#coat` | The coating, the one raster: a thickness (0 to 1) for every point, two points a ticket unit | `scratchkit.js` |
| `.gloss` | The card's lamination: a band of light that follows the tilt | `scratchkit.css` |
| `#top` | Flakes, the winner's ring and banner, and the areas a finger can scratch: one SVG | `scratchkit.js` |
| Tick, coins | Two Cel Engine characters; the tilt and the breath are sources on the engine's input bus | `tick.cel.js` |

The coating is a canvas because a thickness per point is a raster by nature. Everything else is SVG.

## The model

- **Bite.** One pass removes `pressure × grip × tool ÷ hardness ÷ thickness` of the coating, less where the grain
  grips well. The coating is drawn from what is left: thin coating scuffs pale and lets go first in the grain's weak
  spots, so a half-scratched spot looks torn, not faded.
- **Grip.** `grip = 1 / (1 + (speed / skip speed)²)`. Past the skip speed the edge rides over the coating, and stick
  and slip leave chatter marks across the stroke. A rushed ticket takes more passes.
- **Pressure.** No browser gives a finger's force, so it is inferred. A device that reports real pressure (a pen,
  some phones) is believed. Otherwise the contact patch stands in (a fingertip flattens as it presses; the smallest
  patch seen is the light touch), with the motion: slow strokes and quick reversals read as firm. The read-out says
  which source is in use.
- **Tools.** Coin, fingernail, key: the width of the edge, how far it reaches along the stroke, how hard it bites. The
  edge lies across the direction of travel, as a coin's does.
- **Flakes.** What comes off is banked and leaves as flakes in the foil's colours (some land face down). They are
  thrown along the stroke, the tool plows the ones in its way, and friction stops them on the ticket.
- **Tilt.** Device orientation, zeroed where the ticket was held when tilt was turned on. Past the cling angle the
  flakes slide to the low edge and off. Without a sensor, the pad sets the tilt. A shake jolts them.
- **Breath.** The microphone's signal goes through a 1,024-point Fourier transform written here (`fft`,
  `fingerprint`). Blowing is turbulence: its power sits under 600 Hz and is spread flat. A voice is low but peaked;
  hiss is flat but high. Only the first, above the room's own quiet, becomes wind, blowing from the bottom edge where
  a phone's microphone is. Nothing is recorded or sent. `Hold to blow` does the same without a microphone.
- **Feel.** A scratch sound made in the page (filtered noise that follows speed and pressure, brighter on bare
  paper) and a short buzz where the device allows one.

## The game

Nine amounts; three alike win that amount; the multiplier (1X, 2X, 5X) multiplies a win. 300 tickets in 1,000 win
(`PRIZES` in `ticket.js`); the ticket prints its odds. A losing ticket shows near misses (pairs of big amounts), the
way real tickets do, and a dial turns them off. The currency is the glint. It is not money: nothing can be bought,
won or cashed.

Each ticket is dealt from one seed: 48 bits of radioactive decay from HotBits (`/v1/seeds`, its Geiger archive,
replayed and not exclusive). The seed feeds a small generator that picks the prize and lays out the spots, so the
same seed always deals the same ticket. The proof strip on the ticket shows the seed and says where it came from; if
HotBits does not answer, the browser draws the seed and the strip says so.

## Tick

Tick is an atom in a top hat on the Cel Engine: his pupils follow the finger, he leans in while the coin bites,
cheers a win, droops at a loss, leans back in a gust and wobbles at a shake. Tap him and he scratches the ticket
himself. A win's coins are engine characters too, pulled by the same tilt as the flakes.

`cel-engine.js` is a copy of the kit's `widgets/cel-engine.js` at v0.3.192; the kit's is the source. Fonts are IBM
Plex, vendored in `fonts/` (OFL 1.1).

## Not here yet

- Real force: no browser exposes it for a finger. The inference is a stand-in and says so.
- The breath's thresholds were set against made signals (low noise, a harmonic tone, hiss), not yet against many
  phones' microphones. The `Ear for breath` dial is the adjustment.
- The ticket's back, and a second game.
