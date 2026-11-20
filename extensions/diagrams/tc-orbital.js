// <tc-orbital> (tinykit #15): the shape of a wavefunction, where the density is and where it is exactly zero. Ported
// from tinymachines/mathematics' src/diagrams/OrbitalOut.tsx at 043fb4f, from React to plain DOM: a hydrogen state's
// density on a plane through the nucleus (a canvas, the one place the cells use one: a density is a picture of every
// point), its sign in two colours, and its nodes drawn over it where the function is zero; the chance of each
// distance; or a pair in a box, one particle's place across and the other's up, with the diagonal where they are in
// the same place. The reading is ./read/orbital.js; the pictures are ./scene/orbital.js, drawn by the vector layer
// (tinykit #17), each density a raster painted into its canvas.
import { h, words, DiagramCell, define } from "./cell.js";
import { readOrbital } from "./read/orbital.js";
import { says, nameOf, span, sliceScene, pairScene, radialScene } from "./scene/orbital.js";
import { toNodes, paint } from "../vector/scene.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
/** canvases waiting to be painted once they are on the page (they read the theme's colours from it) */
let paints = [];
const problemText = (p) => t(`dg.orbital.p.${p.code}`, p.data);
/** A field: its density painted into a canvas, once it is on the page, under the scene's marks drawn by the layer. */
function Field(scene, label) {
  const cv = h("canvas", { role: "img", "aria-label": label }), raster = scene.items[0].raster;
  paints.push(() => paint(cv, raster));
  return h("figure", { className: "dg-field" }, cv, toNodes(scene, document));
}
function OrbitalOut(d) {
  const said = d.problems.map((p) => problemText(p));
  const hs = d.items.filter((x) => x.type === "hydrogen"), ps = d.items.filter((x) => x.type === "pair");
  const say = says(t), hSay = say.h, nodesSay = say.nodes, peakSay = say.peak, pSay = say.pair;
  const slices = d.view !== "radial";
  return h("div", { className: "dg-orbital" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    (slices && hs.length) || ps.length ? h("div", { className: "dg-fields" },
      slices ? hs.map((hy) => h("div", { className: "dg-fig" },
        Field(sliceScene(hy), `${hSay(hy)} ${nodesSay(hy)}`),
        h("p", { className: "dg-cap" }, nameOf(hy), hy.m ? ` m=${hy.m}` : "", " · ", t("dg.orbital.scale", { L: span(hy) })))) : null,
      ps.map((p) => h("div", { className: "dg-fig" },
        Field(pairScene(p), pSay(p)),
        h("p", { className: "dg-cap" }, t("dg.orbital.pairCap", { a: p.a, b: p.b, s: t(`dg.orbital.sym.${p.symmetry}`) }))))) : null,
    d.view !== "slice" && hs.length ? toNodes(radialScene(hs, hs.map((hy) => `${hSay(hy)} ${peakSay(hy)}`).join(" ")), document) : null,
    h("ul", { className: "dg-list" },
      hs.map((hy) => h("li", null, h("b", null, hSay(hy)), " ", nodesSay(hy), " ", h("span", { className: "dg-num" }, peakSay(hy)))),
      ps.map((p) => h("li", null, pSay(p)))),
    d.remarks.map((r) => h("p", { className: "note dg-remark" }, r)),
    said.length ? h("ul", { className: "calc-bad dg-problems", role: "alert" }, said.map((p) => h("li", null, p))) : null);
}

/** <tc-orbital>: the text in, the densities and what they come to on the page, the reading on .result. */
class TcOrbital extends DiagramCell {
  static kind = "orbital";
  draw(text, lang) {
    t = (key, data) => words(lang, key.replace(/^dg\./, ""), data);
    paints = [];
    const d = readOrbital(text), node = OrbitalOut(d), mine = paints;
    // the canvases are painted once the drawing is on the page, which is as soon as this returns
    queueMicrotask(() => mine.forEach((f) => f()));
    return { node, result: d };
  }
}
define("tc-orbital", TcOrbital);
export default TcOrbital;
