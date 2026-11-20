// <tc-spacetime> (tinykit #15): worldlines and light cones, flat or at a horizon, drawn from text. Ported from
// tinymachines/mathematics' src/diagrams/SpacetimeOut.tsx at 043fb4f, from React to plain DOM: time up, space across,
// light at 45 degrees; the proper times, and a fall's time to the horizon and the centre. The reading is
// ./read/spacetime.js; the picture is ./scene/spacetime.js, drawn by the vector layer (tinykit #17).
import { h, words, DiagramCell, define } from "./cell.js";
import { readSpacetime } from "./read/spacetime.js";
import { spacetimeScene, spacetimeSays } from "./scene/spacetime.js";
import { toNodes } from "../vector/scene.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
const problemText = (t, p) => t(`dg.spacetime.p.${p.code}`, p.data);
function SpacetimeOut(d) {
  const said = d.problems.map((p) => ({ line: p.line, code: p.code, text: problemText(t, p) }));
  const sayList = spacetimeSays(d, t);
  return (h("div", { className: "dg-spacetime" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    toNodes(spacetimeScene(d, t), document),
    sayList.length ? h("ul", { className: "dg-list" }, sayList.map((x, i) => h("li", { key: i }, x))) : null,
    d.remarks.map((r, i) => h("p", { key: i, className: "note dg-remark" }, r)),
    said.length ? h("ul", { className: "calc-bad dg-problems", role: "alert" }, said.map((p, i) => h("li", { key: i }, p.text))) : null));
}

/** <tc-spacetime>: the text in, the drawing and what it worked out on the page, the reading on .result. */
class TcSpacetime extends DiagramCell {
  static kind = "spacetime";
  draw(text, lang) {
    t = (key, data) => words(lang, key.replace(/^dg\./, ""), data);
    const d = readSpacetime(text);
    return { node: SpacetimeOut(d), result: d };
  }
}
define("tc-spacetime", TcSpacetime);
export default TcSpacetime;
