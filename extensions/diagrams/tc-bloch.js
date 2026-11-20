// <tc-bloch> (tinykit #15): one two-state system as a point on a sphere, its state after every line of the text.
// Ported from tinymachines/mathematics' src/diagrams/BlochOut.tsx at 043fb4f, from React to plain DOM: the sphere, its
// axes named for the states, the point and the path it took, one arc a line of text. Drag sideways to turn the sphere
// (up and down too, with a mouse); step through the lines and the point moves along its arc, or jumps when the reader
// asks for less motion. The reading is ./read/bloch.js, on ./read/qubit.js unless a page hands the element a simulator
// of its own (.sim; mathematics hands it its engine's, so its gates run where its circuit calculator's do).
import { h, Fragment, words, DiagramCell, define } from "./cell.js";
import { readBloch, turn, turnOf } from "./read/bloch.js";

const S = 320, C = 160, R = 112;
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const f4 = (x) => (Math.abs(x) < 5e-13 ? 0 : x).toFixed(4);
const cx = ([re, im]) => `${f4(re)} ${im < -5e-13 ? "−" : "+"} ${f4(Math.abs(im))}i`;
const pi = (a, none) => (a === null ? none : `${(a / Math.PI).toFixed(3)}π`);

/** The points of the path from one step to the next: a gate turns the sphere, a channel moves the point straight. */
function arc(from, to, op, n = 24) {
  const g = turnOf(op);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push(g && g.angle !== 0 ? turn(from, g.axis, g.angle * f) : [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * f));
  }
  pts[n] = to;
  return pts;
}

/** What is inside the sphere's picture at step k, `prog` of the way along the arc into it, turned to `view`. */
function sphere(d, k, prog, view) {
  const P = (v) => {
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), ce = Math.cos(view.el), se = Math.sin(view.el);
    const x1 = v[0] * cy - v[1] * sy, y1 = v[0] * sy + v[1] * cy;
    return { x: C + R * y1, y: C - R * (-x1 * se + v[2] * ce), depth: x1 * ce + v[2] * se };
  };
  const paths = d.steps.slice(1).map((s, i) => arc(d.steps[i].bloch, s.bloch, s.op));
  const ring = (f) => Array.from({ length: 73 }, (_, i) => f((i / 72) * 2 * Math.PI));
  const seg = (pts, cls) => pts.slice(1).map((p, i) => {
    const a = P(pts[i]), b = P(p);
    return h("line", { className: `${cls}${(a.depth + b.depth) / 2 < 0 ? " back" : ""}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  });
  // the point: at step k, or part of the way along the arc into it
  const into = k > 0 ? paths[k - 1] : null;
  const shownPts = into ? into.slice(0, Math.max(1, Math.round(prog * (into.length - 1))) + 1) : null;
  const here = shownPts ? shownPts[shownPts.length - 1] : d.steps[0].bloch;
  const pt = P(here), o = P([0, 0, 0]);
  const axis = (v, name) => { const a = P(v), b = P(v.map((x) => x * 1.17)); return { a, b, name }; };
  const axes = [axis([0, 0, 1], "|0⟩"), axis([0, 0, -1], "|1⟩"), axis([1, 0, 0], "|+⟩"), axis([-1, 0, 0], "|−⟩"), axis([0, 1, 0], "|+i⟩"), axis([0, -1, 0], "|−i⟩")];
  return [
    h("circle", { className: "dg-ball", cx: C, cy: C, r: R }),
    seg(ring((a) => [Math.cos(a), Math.sin(a), 0]), "dg-ring"),
    seg(ring((a) => [Math.sin(a), 0, Math.cos(a)]), "dg-ring faint"),
    seg(ring((a) => [0, Math.sin(a), Math.cos(a)]), "dg-ring faint"),
    axes.map((x) => h("g", { className: "dg-axis" },
      h("line", { x1: o.x, y1: o.y, x2: x.a.x, y2: x.a.y }),
      h("text", { x: x.b.x, y: x.b.y + 5, textAnchor: "middle" }, x.name))),
    paths.slice(0, Math.max(0, k - 1)).map((pts) => seg(pts, "dg-path")),
    shownPts ? seg(shownPts, "dg-path now") : null,
    h("line", { className: "dg-vec", x1: o.x, y1: o.y, x2: pt.x, y2: pt.y }),
    h("circle", { className: `dg-point${pt.depth < 0 ? " back" : ""}`, cx: pt.x, cy: pt.y, r: 7 }),
  ];
}

/** <tc-bloch>: the text in, the sphere and the state at each step on the page, the reading on .result. .step is the
 *  step shown (0 is the start); setting it steps there as the buttons do. .sim is the simulator the gates run on, in
 *  the shape readBloch(text, sim) takes and answering at once: set it and the element reads again on it, keeping its
 *  step; null (the start) runs on ./read/qubit.js. */
class TcBloch extends DiagramCell {
  static kind = "bloch";
  #d = null; #at = null; #prog = 1; #view = { yaw: -0.6, el: 0.35 }; #drag = null; #lang = "en"; #frame = 0; #text = null; #sim = null;
  get sim() { return this.#sim; }
  set sim(s) {
    if (s != null && typeof s !== "function") throw new TypeError("tc-bloch: sim is a function, as readBloch(text, sim) takes, or null");
    this.#sim = s ?? null;
    if (this.isConnected) this.redraw();
  }
  get step() { return this.#d ? Math.min(this.#at ?? this.#d.steps.length - 1, this.#d.steps.length - 1) : 0; }
  set step(n) { this.#go(Math.max(0, Math.min(Number(n) || 0, this.#d ? this.#d.steps.length - 1 : 0))); }
  draw(text, lang) {
    this.#lang = lang;
    // with no simulator handed in, readBloch runs on read/qubit.js (its default), exactly as before .sim
    this.#d = this.#sim ? readBloch(text, this.#sim) : readBloch(text);
    // a new text starts at its last step; the same text drawn again (its words in another language) keeps its place
    if (text !== this.#text) { this.#at = null; this.#prog = 1; cancelAnimationFrame(this.#frame); }
    this.#text = text;
    return { node: this.#build(), result: this.#d };
  }
  #t(key, data) { return words(this.#lang, key.replace(/^dg\./, ""), data); }
  #build() {
    const d = this.#d, t = (k, x) => this.#t(k, x), last = d.steps.length - 1, k = this.step, s = d.steps[k];
    const said = d.problems.map((p) => t(`dg.bloch.p.${p.code}`, p.data));
    const label = t("dg.bloch.figure", { title: d.title, step: k ? t("dg.bloch.after", { line: s.line, op: s.op }) : t("dg.bloch.atStart"),
      p0: (s.probabilities[0] * 100).toFixed(1), p1: (s.probabilities[1] * 100).toFixed(1), len: s.length.toFixed(3) });
    const svg = h("svg", { className: "dg-sphere", viewBox: `0 0 ${S} ${S}`, role: "img", "aria-label": label,
      onPointerDown: (e) => { this.#drag = { x: e.clientX, y: e.clientY, yaw: this.#view.yaw, el: this.#view.el }; e.currentTarget.setPointerCapture?.(e.pointerId); },
      onPointerMove: (e) => {
        const g = this.#drag;
        if (!g) return;
        const el = e.pointerType === "mouse" ? Math.max(-1.3, Math.min(1.3, g.el + (e.clientY - g.y) * 0.01)) : g.el;
        this.#view = { yaw: g.yaw + (e.clientX - g.x) * 0.01, el };
        // only the picture's insides are drawn again, so the pointer keeps its hold on the sphere
        e.currentTarget.replaceChildren(...sphere(d, this.step, this.#prog, this.#view).flat(3).filter(Boolean));
      },
      onPointerUp: () => { this.#drag = null; }, onPointerCancel: () => { this.#drag = null; } },
      sphere(d, k, this.#prog, this.#view));
    return h("div", { className: "dg-bloch" },
      d.title ? h("p", { className: "dg-title" }, d.title) : null,
      svg,
      h("div", { className: "dg-steps", role: "group", "aria-label": t("dg.bloch.steps") },
        h("button", { type: "button", className: "btn quiet", "data-go": "first", disabled: k === 0, onClick: () => this.#go(0) }, t("dg.bloch.first")),
        h("button", { type: "button", className: "btn quiet", "data-go": "back", disabled: k === 0, onClick: () => this.#go(k - 1) }, t("dg.bloch.back")),
        h("button", { type: "button", className: "btn", "data-go": "next", disabled: k === last, onClick: () => this.#go(k + 1) }, t("dg.bloch.next")),
        h("span", { className: "dg-at" }, t("dg.bloch.of", { n: k, of: last }), ": ", h("code", null, k ? s.op : t("dg.bloch.atStart")))),
      h("dl", { className: "dg-state" },
        s.amplitudes ? h(Fragment, null,
          h("dt", null, t("dg.bloch.amps")),
          h("dd", null, h("code", null, "|0⟩ ", cx(s.amplitudes[0])), h("br", null), h("code", null, "|1⟩ ", cx(s.amplitudes[1]))))
          : h(Fragment, null, h("dt", null, t("dg.bloch.amps")), h("dd", null, t("dg.bloch.mixed"))),
        h("dt", null, t("dg.bloch.probs")),
        h("dd", null, h("code", null, "P(0) ", (s.probabilities[0] * 100).toFixed(2), "% · P(1) ", (s.probabilities[1] * 100).toFixed(2), "%")),
        h("dt", null, t("dg.bloch.angles")),
        h("dd", null, h("code", null, "θ ", pi(s.theta, t("dg.levels.none")), " · φ ", pi(s.phi, t("dg.levels.none")))),
        h("dt", null, t("dg.bloch.length")),
        h("dd", null, h("code", null, s.length.toFixed(4)), " ", s.length > 1 - 1e-9 ? t("dg.bloch.surface") : t("dg.bloch.inside"))),
      d.remarks.map((r) => h("p", { className: "note dg-remark" }, r)),
      said.length ? h("ul", { className: "calc-bad dg-problems", role: "alert" }, said.map((p) => h("li", null, p))) : null);
  }
  /** draw it again where it is, keeping the focus on the step button that had it */
  #paint() {
    const out = this.shadowRoot.querySelector(".dg-out"), had = this.shadowRoot.activeElement?.getAttribute?.("data-go");
    out.replaceChildren(this.#build());
    if (had) { const b = out.querySelector(`[data-go="${had}"]`); (b && !b.disabled ? b : out.querySelector("[data-go]:not(:disabled)"))?.focus(); }
  }
  #go(n) {
    const k = this.step;
    this.#at = n;
    cancelAnimationFrame(this.#frame);
    if (still() || n < k) { this.#prog = 1; this.#paint(); return; }
    const t0 = performance.now();
    const tick = (now) => { this.#prog = Math.min(1, (now - t0) / 700); this.#paint(); if (this.#prog < 1) this.#frame = requestAnimationFrame(tick); };
    this.#prog = 0;
    this.#paint();
    this.#frame = requestAnimationFrame(tick);
  }
}
define("tc-bloch", TcBloch);
export default TcBloch;
