// <tc-bench> (tinykit #15): an optical bench on a square grid, one photon traced along every beam, drawn from text.
// Ported from tinymachines/mathematics' src/diagrams/BenchOut.tsx at 043fb4f, from React to plain DOM: the parts on
// their grid, every beam drawn as bright as the light it carries (a dark one dashed), each detector's share beside it,
// a slider for each phase plate that rewrites its line, and a screen's fringes where two beams meet on it. The reading
// is ./read/bench.js; the grid is ./scene/bench.js, drawn by the vector layer (tinykit #17).
import { h, words, DiagramCell, define } from "./cell.js";
import { readBench } from "./read/bench.js";
import { si } from "./read/levels.js";
import { benchScene, pc } from "./scene/bench.js";
import { toNodes } from "../vector/scene.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
const problemText = (t, p) => t(`dg.bench.p.${p.code}`, { ...p.data, ...(typeof p.data.dir === "string" ? { dir: t(`dg.bench.dir.${p.data.dir}`) } : {}) });
const amp = ([re, im]) => {
  const r = Math.abs(re) < 5e-13 ? 0 : re, i = Math.abs(im) < 5e-13 ? 0 : im;
  if (!r && !i)
    return "0";
  if (!i)
    return r.toFixed(3);
  if (!r)
    return `${i.toFixed(3)}i`;
  return `${r.toFixed(3)} ${i < 0 ? "−" : "+"} ${Math.abs(i).toFixed(3)}i`;
};
/** The bench drawn in three parts: the grid, a slider for each phase plate, and the numbers. A slider's move rebuilds
 *  the first and last and leaves the slider itself in place, so a finger or a key keeps hold of it. */
function BenchOut(d, text, onPhase) {
  const said = d.problems.map((p) => ({ line: p.line, code: p.code, text: problemText(t, p) }));
  const plates = d.parts.filter((p) => p.kind === "plate" && !p.block);
  const lostAll = d.lost.blocked + d.lost.left + d.lost.absorbed + d.lost.looped;
  const top = h("div", { "data-part": "top" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    d.parts.length ? toNodes(benchScene(d, t), document) : null);
  const sliders = h("div", { "data-part": "sliders" }, plates.map((p) => (h("label", { key: p.name, className: "pc-range dg-phase", "data-plate": p.name },
      h("span", null,
        t("dg.bench.phase", { name: p.name }),
        ": ",
        h("b", null,
          (p.phase ?? 0).toFixed(2),
          "\u03C0")),
      h("input", { type: "range", min: -2, max: 2, step: 0.01, value: p.phase ?? 0, onInput: (e) => onPhase(p, Number(e.target.value), e.target), "aria-valuetext": `${(p.phase ?? 0).toFixed(2)} π` })))));
  const rest = h("div", { "data-part": "rest" },
    h("ul", { className: "dg-list" },
      d.detectors.map((x) => (h("li", { key: x.name },
        h("b", null, x.name),
        " ",
        h("span", { className: "dg-num" }, pc(x.share)),
        x.fringes ? h("small", null, x.fringes.spacing_m !== null
          ? t("dg.bench.fringes", { angle: x.fringes.angle_deg.toFixed(0), spacing: si(x.fringes.spacing_m, "m"), v: x.fringes.visibility.toFixed(2) })
          : t("dg.bench.noSpacing", { angle: x.fringes.angle_deg.toFixed(0) })) : null))),
      lostAll > 5e-13 ? h("li", null, t("dg.bench.lost", { blocked: pc(d.lost.blocked), left: pc(d.lost.left), absorbed: pc(d.lost.absorbed + d.lost.looped) })) : null,
      d.parts.length ? h("li", { className: "dg-total" }, t("dg.bench.total", { p: pc(d.total) })) : null),
    d.beams.length ? (h("details", { className: "dg-beams" },
      h("summary", null, t("dg.bench.beams")),
      h("ul", null, d.beams.map((b, i) => h("li", { key: i },
        h("code", null, t("dg.bench.beam", { from: b.from, dir: t(`dg.bench.dir.${b.dir}`), to: b.to ?? t("dg.bench.edge"), amp: amp(b.amplitude), p: pc(b.intensity) }))))))) : null,
    d.remarks.map((r, i) => h("p", { key: i, className: "note dg-remark" }, r)),
    said.length ? h("ul", { className: "calc-bad dg-problems", role: "alert" }, said.map((p, i) => h("li", { key: i }, p.text))) : null);
  return h("div", { className: "dg-bench" }, top, sliders, rest);
}
/** <tc-bench>: the text in, the bench on the page, the reading on .result. A plate's slider rewrites its line of the
 *  text (the page hears tc-source) and the shares follow at once. */
class TcBench extends DiagramCell {
  static kind = "bench";
  draw(text, lang) {
    t = (key, data) => words(lang, key.replace(/^dg\./, ""), data);
    const d = readBench(text);
    return { node: BenchOut(d, text, (p, v, input) => this.#phase(p, v, input)), result: d };
  }
  /** a plate's phase moved: its line rewritten, the grid and the numbers drawn again, the slider left where it is */
  #phase(p, v, input) {
    const lines = this.source.split("\n");
    lines[p.line - 1] = lines[p.line - 1].replace(/phase\s+\S+/i, `phase ${Number(v.toFixed(2))}`);
    const text = lines.join("\n");
    t = (key, data) => words(this.langNow(), key.replace(/^dg\./, ""), data);
    const d = readBench(text), fresh = BenchOut(d, text, () => {});
    const out = this.shadowRoot.querySelector(".dg-bench");
    for (const part of ["top", "rest"]) out.querySelector(`[data-part="${part}"]`).replaceWith(fresh.querySelector(`[data-part="${part}"]`));
    const label = input.closest("label");
    label.querySelector("b").textContent = `${v.toFixed(2)}π`;
    input.setAttribute("aria-valuetext", `${v.toFixed(2)} π`);
    this.quietly(text, d);
  }
}
define("tc-bench", TcBench);
export default TcBench;
