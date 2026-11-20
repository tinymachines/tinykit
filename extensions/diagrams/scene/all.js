// The kinds whose pictures are scenes on the vector layer (tinykit #17), each from its text, with no DOM: what the
// check holds to the picture fixture under bun, and what a server draws. A kind is listed here once it has moved;
// the elements draw the same scenes through toNodes.
import { sayer } from "../say.js";
import { toSVG, pixels, kindOf } from "../../vector/scene.js";
import { readLevels } from "../read/levels.js";
import { levelsScenes } from "./levels.js";
import { readSpacetime } from "../read/spacetime.js";
import { spacetimeScene } from "./spacetime.js";
import { readBench } from "../read/bench.js";
import { benchScene } from "./bench.js";
import { readBloch } from "../read/bloch.js";
import { blochScene, blochLabel, VIEW } from "./bloch.js";
import { readOrbital } from "../read/orbital.js";
import { orbitalScenes } from "./orbital.js";

/** text (and the language of the words the picture carries) to the kind's scenes, one a picture, in the order drawn */
export const SCENES = {
  levels: (text) => levelsScenes(readLevels(text)),
  spacetime: (text, t) => [spacetimeScene(readSpacetime(text), t)],
  bench: (text, t) => [benchScene(readBench(text), t)].filter(Boolean),
  // the sphere as an element first shows it: at its last step, the point arrived, from where it is first looked at
  orbital: (text, t) => orbitalScenes(readOrbital(text), t),
  bloch: (text, t) => { const d = readBloch(text), k = d.steps.length - 1; return [blochScene(d, k, 1, VIEW, blochLabel(d, k, t))]; },
};
/** the kinds on the layer */
export const MOVED = Object.keys(SCENES);
/** a kind's scenes for a text, the picture's words in a language (English unless said) */
export const scenesOf = (kind, text, lang = "en") => SCENES[kind](text, sayer(lang));

/** every raster in a scene, in the order drawn */
const rastersIn = (items) => items.flatMap((it) => (kindOf(it) === "raster" ? [it.raster] : kindOf(it) === "g" ? rastersIn(it.g) : []));
const hex = async (bytes) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
/** A kind's pictures for a text as toSVG draws them, with no DOM: { svgs, pixels } in the shape pictures.js gives for
 *  an element (the rasters left out of the SVG, as a page paints them into canvases under it, and their pixels in the
 *  colours given as a SHA-256). */
export async function drawn(kind, text, colours = {}, lang = "en") {
  const sc = scenesOf(kind, text, lang);
  return { svgs: sc.map((s) => toSVG(s, { rasters: false })), pixels: await Promise.all(sc.flatMap((s) => rastersIn(s.items)).map((r) => hex(pixels(r, colours)))) };
}
