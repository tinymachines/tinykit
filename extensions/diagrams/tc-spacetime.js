// <tc-spacetime> (tinykit #15): worldlines and light cones, flat or at a horizon, drawn from text. Ported from
// tinymachines/mathematics' src/diagrams/SpacetimeOut.tsx at 043fb4f, from React to plain DOM: time up, space across,
// light at 45 degrees; the proper times, and a fall's time to the horizon and the centre. The reading is
// ./read/spacetime.js.
import { h, Fragment, words, DiagramCell, define } from "./cell.js";
import { readSpacetime, fallPath, outgoingT } from "./read/spacetime.js";
import { si } from "./read/levels.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
const problemText = (t, p) => t(`dg.spacetime.p.${p.code}`, p.data);
const f3 = (x) => x.toFixed(3);
const pts = (a) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
function Flat({ d, t, label }) {
  const xs = [0, ...d.events.map((e) => e.x), ...d.worldlines.flatMap((w) => w.points.map((p) => p[0])), ...d.lights.map((l) => l.x), ...d.cones.map((c) => ("x" in c ? c.x : 0))];
  // a cone's past and future both get room, three units each way
  const ts = [0, ...d.events.map((e) => e.t), ...d.worldlines.flatMap((w) => w.points.map((p) => p[1])), ...d.lights.map((l) => l.t), ...d.cones.flatMap((c) => ("t" in c ? [c.t - 3, c.t + 3] : [0]))];
  let x0 = Math.min(...xs) - 1.5, x1 = Math.max(...xs) + 1.5;
  const t0 = Math.min(...ts) - 1, t1 = Math.max(...ts) + 1.5;
  if (x1 - x0 < 6) {
    const m = (x0 + x1) / 2;
    x0 = m - 3;
    x1 = m + 3;
  }
  const s = Math.min(320 / (x1 - x0), 380 / (t1 - t0)), W = (x1 - x0) * s, H = (t1 - t0) * s;
  const X = (x) => (x - x0) * s, Y = (tt) => H - (tt - t0) * s;
  const b = d.boost;
  const lineTo = (x, tt, dx, dt, k) => h("line", { x1: X(x), y1: Y(tt), x2: X(x + dx * k), y2: Y(tt + dt * k) });
  const far = Math.max(x1 - x0, t1 - t0) * 2;
  return (h("svg", { className: "dg-st", viewBox: `0 0 ${W} ${H}`, style: { maxWidth: W }, role: "img", "aria-label": label },
    h("defs", null,
      h("clipPath", { id: "dg-st-clip" },
        h("rect", { width: W, height: H }))),
    h("g", { clipPath: "url(#dg-st-clip)" },
      h("g", { className: "dg-st-axis" },
        lineTo(x0, 0, 1, 0, far),
        lineTo(0, t0, 0, 1, far)),
      d.cones.map((c, i) => "x" in c ? (h("g", { key: `c${i}`, className: "dg-st-cone" },
        h("path", { className: "fill", d: `M${X(c.x)},${Y(c.t)}L${X(c.x - far)},${Y(c.t + far)}L${X(c.x + far)},${Y(c.t + far)}Z M${X(c.x)},${Y(c.t)}L${X(c.x - far)},${Y(c.t - far)}L${X(c.x + far)},${Y(c.t - far)}Z` }),
        lineTo(c.x, c.t, 1, 1, far),
        lineTo(c.x, c.t, -1, 1, far),
        lineTo(c.x, c.t, 1, -1, far),
        lineTo(c.x, c.t, -1, -1, far),
        h("text", { x: X(c.x), y: Y(c.t + 2), textAnchor: "middle" }, t("dg.spacetime.future")),
        h("text", { x: X(c.x), y: Y(c.t - 2) + 10, textAnchor: "middle" }, t("dg.spacetime.past")),
        h("text", { x: X(c.x + 2.2), y: Y(c.t) + 4, textAnchor: "middle" }, t("dg.spacetime.elsewhere")))) : null),
      d.lights.map((l, i) => h("g", { key: `l${i}`, className: "dg-st-light" },
        lineTo(l.x, l.t, 1, 1, far),
        lineTo(l.x, l.t, -1, 1, far))),
      b ? (h("g", { className: "dg-st-boost" },
        lineTo(0, 0, b.v, 1, far),
        lineTo(0, 0, -b.v, -1, far),
        lineTo(0, 0, 1, b.v, far),
        lineTo(0, 0, -1, -b.v, far),
        Array.from({ length: 21 }, (_, k) => k - 10).filter((k) => k).map((k) => h("g", { key: k, className: "same" },
          lineTo(0, k / b.gamma, 1, b.v, far),
          lineTo(0, k / b.gamma, -1, -b.v, far))),
        h("text", { x: X(b.v * (t1 - 0.6)), y: Y(t1 - 0.6), dx: 6 }, "t\u2032"),
        h("text", { x: X(x1 - 0.6), y: Y(b.v * (x1 - 0.6)), dy: -6, textAnchor: "end" }, "x\u2032"))) : null,
      d.worldlines.map((w, i) => (h("g", { key: `w${i}`, className: "dg-st-wl" },
        h("polyline", { points: pts(w.points.map(([x, tt]) => [X(x), Y(tt)])) }),
        (() => {
          const a = w.points[Math.floor((w.points.length - 1) / 2)], b = w.points[Math.ceil((w.points.length - 1) / 2)];
          const at = a === b ? a : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          // on the right half the label reads leftward from the line, and each worldline's sits a line lower
          const right = X(at[0]) > W / 2;
          return h("text", { x: X(at[0]), y: Y(at[1]), dx: right ? -8 : 8, dy: 4 + 16 * i, textAnchor: right ? "end" : "start" },
            w.name,
            " \u00B7 \u03C4 ",
            w.proper_time.toFixed(2));
        })()))),
      d.events.map((e, i) => h("g", { key: `e${i}`, className: "dg-st-ev" },
        h("circle", { cx: X(e.x), cy: Y(e.t), r: 5 }),
        h("text", { x: X(e.x), y: Y(e.t), dx: X(e.x) > W / 2 ? -8 : 8, dy: X(e.x) > W / 2 ? -8 : 4, textAnchor: X(e.x) > W / 2 ? "end" : "start" },
          e.name,
          e.t_boosted !== null ? ` · t′ ${e.t_boosted.toFixed(2)}` : ""))),
      h("text", { className: "dg-st-unit", x: W - 4, y: Y(0) - 4, textAnchor: "end" }, "x"),
      h("text", { className: "dg-st-unit", x: X(0) + 4, y: 12 }, "t"))));
}
function Curved({ d, t, label }) {
  const rs = [6, ...d.cones.map((c) => ("r" in c ? c.r : 0)), ...d.rays.map((r) => r.from), ...d.falls.map((f) => f.from), ...d.hovers.map((h) => h.at)];
  const rmax = Math.max(...rs) + 1.5;
  const paths = d.falls.map((f) => fallPath(f.from));
  const T0 = Math.min(30, Math.max(10, rmax, ...paths.map((p) => p[p.length - 1][1] + 1), ...d.rays.map((r) => (r.centre_t ?? 0) + 1)));
  const s = Math.min(320 / rmax, 520 / T0), W = rmax * s, H = T0 * s;
  const X = (r) => r * s, Y = (tt) => H - tt * s;
  const curve = (f, a, b, n = 120) => pts(Array.from({ length: n + 1 }, (_, i) => { const r = a + ((b - a) * i) / n; return [X(r), Y(f(r))]; }));
  const cone = (r, tt, key) => {
    const L = 0.7, n = Math.hypot(r - 2, r + 2), out = [((r - 2) / n) * L, ((r + 2) / n) * L], inn = [-L / Math.SQRT2, L / Math.SQRT2];
    return (h("g", { key: key, className: "dg-st-cone" },
      h("path", { className: "fill", d: `M${X(r)},${Y(tt)}L${X(r + out[0])},${Y(tt + out[1])}L${X(r + inn[0])},${Y(tt + inn[1])}Z` }),
      h("line", { x1: X(r), y1: Y(tt), x2: X(r + out[0]), y2: Y(tt + out[1]) }),
      h("line", { x1: X(r), y1: Y(tt), x2: X(r + inn[0]), y2: Y(tt + inn[1]) })));
  };
  // flashes a falling body sends outward on its way down: from outside they get away, later and later; from inside, not
  const flashes = paths.flatMap((p, k) => [0.25, 0.5, 0.7, 0.8, 0.86, 0.92].map((q) => { const [r, tt] = p[Math.round(q * (p.length - 1))]; return { r, tt, k }; }));
  return (h("svg", { className: "dg-st", viewBox: `0 0 ${W} ${H}`, style: { maxWidth: W }, role: "img", "aria-label": label },
    h("defs", null,
      h("clipPath", { id: "dg-st-clip2" },
        h("rect", { width: W, height: H }))),
    h("g", { clipPath: "url(#dg-st-clip2)" },
      h("rect", { className: "dg-st-inside", x: 0, y: 0, width: X(2), height: H }),
      h("line", { className: "dg-st-horizon", x1: X(2), x2: X(2), y1: 0, y2: H }),
      h("line", { className: "dg-st-centre", x1: 1, x2: 1, y1: 0, y2: H }),
      d.cones.flatMap((c, i) => ("r" in c ? [cone(c.r, T0 * 0.18, `a${i}`), cone(c.r, T0 * 0.55, `b${i}`)] : [])),
      d.hovers.map((h, i) => h("line", { key: `h${i}`, className: "dg-st-wl", x1: X(h.at), x2: X(h.at), y1: 0, y2: H })),
      flashes.map((f, i) => h("polyline", { key: `f${i}`, className: "dg-st-flash", points: f.r > 2 ? curve((r) => f.tt + outgoingT(f.r, r), f.r, rmax) : curve((r) => f.tt + outgoingT(f.r, r), f.r, 0.001) })),
      d.rays.map((ray, i) => h("polyline", { key: `r${i}`, className: "dg-st-light", points: ray.dir === "in" ? pts([[X(ray.from), Y(0)], [X(0), Y(ray.from)]])
          : ray.from === 2 ? pts([[X(2), Y(0)], [X(2), Y(T0)]]) : ray.from > 2 ? curve((r) => outgoingT(ray.from, r), ray.from, rmax) : curve((r) => outgoingT(ray.from, r), ray.from, 0.001) })),
      paths.map((p, i) => h("polyline", { key: `p${i}`, className: "dg-st-wl fall", points: pts(p.map(([r, tt]) => [X(r), Y(tt)])) })),
      h("text", { className: "dg-st-unit", x: X(2) + 4, y: 14 }, t("dg.spacetime.horizon")),
      h("text", { className: "dg-st-unit", x: 6, y: H - 6 }, t("dg.spacetime.centre")),
      h("text", { className: "dg-st-unit", x: W - 4, y: H - 6, textAnchor: "end" },
        "r \u2192 ",
        Math.round(rmax)))));
}
function SpacetimeOut(d) {
  const said = d.problems.map((p) => ({ line: p.line, code: p.code, text: problemText(t, p) }));
  const sayList = [
    ...d.worldlines.map((w) => t("dg.spacetime.wl", { name: w.name, tau: w.proper_time.toFixed(3), t: w.coordinate_time.toFixed(3) })),
    ...(d.boost ? [t("dg.spacetime.boost", { v: d.boost.v, g: d.boost.gamma.toFixed(3) })] : []),
    ...(d.boost ? d.events.map((e) => t("dg.spacetime.ev", { name: e.name, t: f3(e.t_boosted), x: f3(e.x_boosted) })) : []),
    ...d.falls.map((f) => t("dg.spacetime.fall", { r: f.from, th: f3(f.tau_horizon), tc: f3(f.tau_centre) }) + (f.tau_horizon_s ? t("dg.spacetime.fallS", { m: d.mass_suns, ths: si(f.tau_horizon_s, "s"), tcs: si(f.tau_centre_s, "s") }) : "")),
    ...d.rays.map((r) => (r.fate === "away" ? t("dg.spacetime.rayAway", { r: r.from }) : r.fate === "stays" ? t("dg.spacetime.rayStays", { r: r.from }) : t("dg.spacetime.rayCentre", { dir: t(`dg.spacetime.dir.${r.dir}`), r: r.from, t: f3(r.centre_t) }))),
    ...d.hovers.map((h) => t("dg.spacetime.hover", { r: h.at, rate: f3(h.rate) })),
  ];
  const label = t("dg.spacetime.figure", { title: d.title, says: sayList.join(" ") || t("dg.levels.none") });
  return (h("div", { className: "dg-spacetime" },
    d.title ? h("p", { className: "dg-title" }, d.title) : null,
    d.form === "flat" ? h(Flat, { d: d, t: t, label: label }) : h(Curved, { d: d, t: t, label: label }),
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
