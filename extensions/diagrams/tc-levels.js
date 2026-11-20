// <tc-levels> (tinykit #15): energy levels and the transitions between them, drawn from text. Ported from
// tinymachines/mathematics' src/diagrams/LevelsOut.tsx at 043fb4f, from React to plain DOM: the levels as lines, the
// transitions as arrows, each photon's wavelength on its arrow and in the list under it (a no-photon step's energy
// alone), the two-photon resonance of a pair that shares an upper state, and every problem in words with its line.
// The reading is ./read/levels.js; the picture is ./scene/levels.js, drawn by the vector layer (tinykit #17).
import { h, words, DiagramCell, define } from "./cell.js";
import { readLevels, panels, si } from "./read/levels.js";
import { levelsScenes, photon } from "./scene/levels.js";
import { toNodes } from "../vector/scene.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
/** a problem in the reader's words (the API says the same in English, from the same copy) */
const problemText = (t, p) => t(`dg.levels.p.${p.code}`, p.data);
function LevelsOut(d) {
  const ps = (panels(d));
  const said = d.problems.map((p) => ({ line: p.line, code: p.code, text: problemText(t, p) }));
  const how = (tr) => [t(`dg.levels.arrow.${tr.drawn_forbidden && tr.arrow !== "coherence" ? "forbidden" : tr.arrow}`), tr.two_photon ? t("dg.levels.twoPhoton") : "", tr.no_photon ? t("dg.levels.noPhoton") : "", tr.detuning ? t("dg.levels.detuned", { d: tr.detuning }) : ""].filter(Boolean).join(", ");
  const drawn = d.transitions.filter((tr) => tr.energy_ev !== null);
  const label = t("dg.levels.figure", {
    title: d.title,
    states: d.states.map((s) => t("dg.levels.fstate", { name: s.name, given: s.given })).join("; ") || t("dg.levels.none"),
    transitions: drawn.map((tr) => t("dg.levels.ftrans", { name: tr.name, from: tr.from, to: tr.to, how: how(tr), e: tr.arrow === "coherence" ? si(tr.frequency_hz, "Hz") : photon(tr) })).join("; ") || t("dg.levels.none"),
  });
  return (h("div", { className: "dg-levels" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    h("div", { className: "dg-panels", role: "img", "aria-label": label }, levelsScenes(d).map((sc) => toNodes(sc, document))),
    ps.some((p) => p.breaks.some(Boolean)) ? h("p", { className: "note" }, t("dg.levels.brk")) : null,
    drawn.length ? (h("ul", { className: "dg-list" }, drawn.map((tr, i) => (h("li", { key: i, className: tr.drawn_forbidden ? "no" : undefined },
      h("b", null, tr.name),
      " ",
      t("dg.levels.row", { between: `${tr.from} ${tr.arrow === "coherence" ? "↔" : "→"} ${tr.to}`, how: how(tr) }),
      ":",
      " ",
      // a no-photon step: its energy alone (the row's words already say no photon)
      tr.no_photon ? h("span", { className: "dg-num" }, si(tr.energy_ev, "eV")) : h("span", { className: "dg-num" },
        si(tr.energy_ev, "eV"),
        " \u00B7 ",
        si(tr.frequency_hz, "Hz"),
        tr.wavelength_m !== null ? ` · ${si(tr.wavelength_m, "m")}` : ` · ${t("dg.levels.noPhoton")}`),
      tr.breaks ? h("small", null, t(`dg.levels.why.${tr.breaks.rule}`, { a: tr.breaks.a, b: tr.breaks.b })) : null))))) : null,
    d.pairs.map((p, i) => h("p", { key: i, className: "dg-pair" }, t("dg.levels.pair", { a: p.a, b: p.b, upper: p.upper, e: si(p.energy_ev, "eV"), f: si(p.frequency_hz, "Hz") }))),
    d.remarks.map((r, i) => h("p", { key: i, className: "note dg-remark" }, r)),
    said.length ? h("ul", { className: "calc-bad dg-problems", role: "alert" }, said.map((p, i) => h("li", { key: i }, p.text))) : null));
}
/** <tc-levels>: the text in, the drawing and what it worked out on the page, the reading on .result. */
class TcLevels extends DiagramCell {
  static kind = "levels";
  draw(text, lang) {
    t = (key, data) => words(lang, key.replace(/^dg\./, ""), data);
    const d = readLevels(text);
    return { node: LevelsOut(d), result: d };
  }
}
define("tc-levels", TcLevels);
export default TcLevels;
