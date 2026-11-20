// <tc-orbital> (tinykit #15): the shape of a wavefunction, where the density is and where it is exactly zero. Ported
// from tinymachines/mathematics' src/diagrams/OrbitalOut.tsx at 043fb4f, from React to plain DOM: a hydrogen state's
// density on a plane through the nucleus (a canvas, the one place the cells use one: a density is a picture of every
// point), its sign in two colours, and its nodes drawn over it where the function is zero; the chance of each
// distance; or a pair in a box, one particle's place across and the other's up, with the diagonal where they are in
// the same place. The reading is ./read/orbital.js.
import { h, words, DiagramCell, define } from "./cell.js";
import { readOrbital, radial, angular, pairPsi } from "./read/orbital.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
/** canvases waiting to be painted once they are on the page (they read the theme's colours from it) */
let paints = [];
const problemText = (p) => t(`dg.orbital.p.${p.code}`, p.data);
const LETTER = "spdfghi";
const nameOf = (hy) => `${hy.n}${LETTER[hy.l]}`;
const span = (hy) => 2 * hy.n * hy.n + 3;
const PX = 220;

/** the theme's colour for a token, as the canvas needs it */
function token(el, name, fallback) {
  const probe = document.createElement("span");
  probe.style.color = `var(${name}, ${fallback})`;
  el.appendChild(probe);
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(probe).color);
  probe.remove();
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [128, 128, 128];
}
/** Paint a signed field as density: |f|^2, brightened by a square root, one colour where f > 0 and another where f < 0. */
function paint(cv, f) {
  const n = PX, ctx = cv.getContext("2d");
  if (!ctx) return;
  cv.width = n;
  cv.height = n;
  const vals = new Float64Array(n * n);
  let top = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = f((i + 0.5) / n, 1 - (j + 0.5) / n);
      vals[j * n + i] = v;
      top = Math.max(top, v * v);
    }
  const plus = token(cv, "--brand", "#2f55a4"), minus = token(cv, "--c2", "#b8741a"), ground = token(cv, "--ground", "#f6f7f9");
  const img = ctx.createImageData(n, n);
  for (let k = 0; k < n * n; k++) {
    const w = top ? Math.sqrt((vals[k] * vals[k]) / top) : 0, c = vals[k] >= 0 ? plus : minus;
    for (let ch = 0; ch < 3; ch++) img.data[4 * k + ch] = Math.round(ground[ch] + (c[ch] - ground[ch]) * w);
    img.data[4 * k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cv.dataset.painted = "1";
}
/** A field: the canvas, painted once it is on the page, and the marks over it. */
function Field({ f, label, children }) {
  const cv = h("canvas", { role: "img", "aria-label": label });
  paints.push(() => paint(cv, f));
  return h("figure", { className: "dg-field" },
    cv,
    h("svg", { viewBox: "0 0 1 1", preserveAspectRatio: "none", "aria-hidden": "true" }, children));
}
function Slice({ hy, label }) {
  const L = span(hy), sign = hy.m % 2 ? -1 : 1;
  // x across, z up, from -L to L Bohr radii; on the left half the azimuth is pi, where cos(m phi) is (-1)^m
  const f = (u, v) => {
    const x = (2 * u - 1) * L, z = (2 * v - 1) * L, r = Math.hypot(x, z);
    return radial(hy.n, hy.l, r) * angular(hy.l, hy.m, Math.atan2(Math.abs(x), z)) * (x < 0 ? sign : 1);
  };
  const U = (x) => 0.5 + x / (2 * L), V = (z) => 0.5 - z / (2 * L);
  return h(Field, { f, label },
    hy.node_radii.map((r) => h("ellipse", { className: "dg-node", cx: 0.5, cy: 0.5, rx: r / (2 * L), ry: r / (2 * L) })),
    hy.cone_angles_deg.map((a) => {
      const th = (a * Math.PI) / 180, dx = Math.sin(th) * 2 * L, dz = Math.cos(th) * 2 * L;
      return h("line", { className: "dg-node", x1: U(-dx), y1: V(-dz), x2: U(dx), y2: V(dz) });
    }),
    hy.planes ? h("line", { className: "dg-node", x1: 0.5, y1: 0, x2: 0.5, y2: 1 }) : null);
}
function PairField({ p, label }) {
  const f = (u, v) => pairPsi(p.a, p.b, p.symmetry === "symmetric", u, v);
  return h(Field, { f, label }, h("line", { className: "dg-diag", x1: 0, y1: 1, x2: 1, y2: 0 }));
}
function Radial({ hs, label }) {
  const W = 340, H = 170, P = 26, L = Math.max(...hs.map(span));
  const curves = hs.map((hy) => Array.from({ length: 301 }, (_, i) => { const r = (L * i) / 300; return [r, r * r * radial(hy.n, hy.l, r) ** 2]; }));
  const top = Math.max(...curves.flat().map(([, d]) => d)) || 1;
  const X = (r) => P + ((W - 2 * P) * r) / L, Y = (d) => H - P - ((H - 2 * P) * d) / top;
  return h("svg", { className: "dg-radial", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label },
    h("line", { className: "axis", x1: P, x2: W - P, y1: H - P, y2: H - P }),
    curves.map((c, k) => h("polyline", { className: `c${k % 3}`, points: c.map(([r, d]) => `${X(r).toFixed(1)},${Y(d).toFixed(1)}`).join(" ") })),
    hs.map((hy, k) => hy.node_radii.map((r) => h("circle", { className: `node c${k % 3}`, cx: X(r), cy: H - P, r: 4 }))),
    hs.map((hy, k) => h("line", { className: `peak c${k % 3}`, x1: X(hy.most_likely_r), x2: X(hy.most_likely_r), y1: P / 2, y2: H - P })),
    hs.map((hy, k) => h("text", { className: `c${k % 3}`, x: W - P, y: P / 2 + 12 + 16 * k, textAnchor: "end" }, nameOf(hy), " · ", hy.most_likely_r.toFixed(2), " a₀")),
    h("text", { className: "unit", x: W - P, y: H - 6, textAnchor: "end" }, "r / a₀ → ", L));
}
function OrbitalOut(d) {
  const said = d.problems.map((p) => problemText(p));
  const hs = d.items.filter((x) => x.type === "hydrogen"), ps = d.items.filter((x) => x.type === "pair");
  const hSay = (hy) => t("dg.orbital.h", { name: nameOf(hy), n: hy.n, l: hy.l, m: hy.m, e: hy.energy_ev.toFixed(3) });
  const nodesSay = (hy) => t("dg.orbital.nodes", { r: hy.radial_nodes, a: hy.angular_nodes, cr: hy.counted_radial, ca: hy.counted_angular });
  const peakSay = (hy) => t("dg.orbital.peak", { r: hy.most_likely_r.toFixed(3), i: hy.integral.toFixed(4) });
  const pSay = (p) => t(`dg.orbital.${p.symmetry}`, { a: p.a, b: p.b, diag: p.diagonal.toFixed(4), near: (p.near * 100).toFixed(1), apart: (p.near_distinguishable * 100).toFixed(1), i: p.integral.toFixed(4) });
  const slices = d.view !== "radial";
  return h("div", { className: "dg-orbital" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    (slices && hs.length) || ps.length ? h("div", { className: "dg-fields" },
      slices ? hs.map((hy) => h("div", { className: "dg-fig" },
        h(Slice, { hy, label: `${hSay(hy)} ${nodesSay(hy)}` }),
        h("p", { className: "dg-cap" }, nameOf(hy), hy.m ? ` m=${hy.m}` : "", " · ", t("dg.orbital.scale", { L: span(hy) })))) : null,
      ps.map((p) => h("div", { className: "dg-fig" },
        h(PairField, { p, label: pSay(p) }),
        h("p", { className: "dg-cap" }, t("dg.orbital.pairCap", { a: p.a, b: p.b, s: t(`dg.orbital.sym.${p.symmetry}`) }))))) : null,
    d.view !== "slice" && hs.length ? h(Radial, { hs, label: hs.map((hy) => `${hSay(hy)} ${peakSay(hy)}`).join(" ") }) : null,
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
