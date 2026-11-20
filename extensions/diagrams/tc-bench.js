// <tc-bench> (tinykit #15): an optical bench on a square grid, one photon traced along every beam, drawn from text.
// Ported from tinymachines/mathematics' src/diagrams/BenchOut.tsx at 043fb4f, from React to plain DOM: the parts on
// their grid, every beam drawn as bright as the light it carries (a dark one dashed), each detector's share beside it,
// a slider for each phase plate that rewrites its line, and a screen's fringes where two beams meet on it. The reading
// is ./read/bench.js.
import { h, Fragment, words, DiagramCell, define } from "./cell.js";
import { readBench, DIRS } from "./read/bench.js";
import { si } from "./read/levels.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
const problemText = (t, p) => t(`dg.bench.p.${p.code}`, { ...p.data, ...(typeof p.data.dir === "string" ? { dir: t(`dg.bench.dir.${p.data.dir}`) } : {}) });
const pc = (x) => `${(Math.abs(x) < 5e-13 ? 0 : x * 100).toFixed(1)}%`;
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
  const label = t("dg.bench.figure", { title: d.title, shares: d.detectors.map((x) => t("dg.bench.share", { name: x.name, p: pc(x.share) })).join(", ") || t("dg.levels.none"), lost: pc(lostAll) });
  const top = h("div", { "data-part": "top" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    d.parts.length ? h(Grid, { d: d, label: label }) : null);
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
function Grid({ d, label }) {
  const xs = d.parts.map((p) => p.at[0]), ys = d.parts.map((p) => p.at[1]);
  const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, cols = Math.max(...xs) - x0 + 2, rows = Math.max(...ys) - y0 + 2;
  const c = Math.max(26, Math.min(44, 340 / cols)), W = cols * c, H = rows * c + 14;
  const X = (x) => (x - x0 + 0.5) * c, Y = (y) => (y - y0 + 0.5) * c + 14;
  const share = new Map(d.detectors.map((x) => [x.name, x.share]));
  const r = c * 0.36;
  return (h("svg", { className: "dg-grid", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label },
    Array.from({ length: cols * rows }, (_, i) => h("circle", { key: i, className: "dg-dot", cx: X(x0 + (i % cols)), cy: Y(y0 + Math.floor(i / cols)), r: 1.2 })),
    d.beams.map((b, i) => {
      // a beam that leaves runs on to the edge of the drawing
      const e = b.to === null ? [b.end[0] + DIRS[b.dir][0] * 0.5, b.end[1] + DIRS[b.dir][1] * 0.5] : b.end;
      const dark = b.intensity < 1e-12;
      return h("line", { key: i, className: `dg-beam${dark ? " dark" : ""}`, x1: X(b.start[0]), y1: Y(b.start[1]), x2: X(e[0]), y2: Y(e[1]), style: dark ? undefined : { strokeWidth: 1.5 + 4 * b.intensity, opacity: 0.35 + 0.65 * Math.min(1, b.intensity * 2) } });
    }),
    d.parts.map((p) => {
      const cx = X(p.at[0]), cy = Y(p.at[1]);
      const diag = p.slant === "\\" ? `M${cx - r},${cy - r}L${cx + r},${cy + r}` : `M${cx - r},${cy + r}L${cx + r},${cy - r}`;
      return (h("g", { key: p.name, className: `dg-part ${p.kind}${p.block ? " block" : ""}` },
        p.kind === "laser" ? h(Fragment, null,
          h("rect", { x: cx - r, y: cy - r * 0.7, width: 2 * r, height: 1.4 * r, rx: 3 }),
          h("path", { className: "tip", d: `M${cx},${cy}l${DIRS[p.dir][0] * r * 1.3},${DIRS[p.dir][1] * r * 1.3}` }))
          : p.kind === "mirror" || p.kind === "splitter" ? h("path", { d: diag })
            : p.kind === "plate" ? h("rect", { x: cx - r * 0.75, y: cy - r * 0.75, width: 1.5 * r, height: 1.5 * r, rx: 2 })
              : p.kind === "detector" ? h("circle", { cx: cx, cy: cy, r: r * 0.85 })
                : h("rect", { x: cx - r * 0.9, y: cy - r * 0.9, width: 1.8 * r, height: 1.8 * r }),
        h("text", { className: "dg-pname", x: cx, y: cy - r - 4, textAnchor: "middle" },
          p.name,
          share.has(p.name) ? ` ${pc(share.get(p.name))}` : "")));
    })));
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
