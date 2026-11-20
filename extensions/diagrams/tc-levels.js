// <tc-levels> (tinykit #15): energy levels and the transitions between them, drawn from text. Ported from
// tinymachines/mathematics' src/diagrams/LevelsOut.tsx at 043fb4f, from React to plain DOM: the levels as lines, the
// transitions as arrows, each photon's wavelength on its arrow and in the list under it (a no-photon step's energy
// alone), the two-photon resonance of a pair that shares an upper state, and every problem in words with its line.
// The reading is ./read/levels.js.
import { h, Fragment, words, DiagramCell, define } from "./cell.js";
import { readLevels, panels, si } from "./read/levels.js";

/** the words, in the language of the element being drawn (set by draw) */
let t = (key) => key;
const W = 360, X0 = 74, X1 = 266, TOP = 26, FOOT = 22;
/** the width of one character of an arrow's label (12 px monospace) */
const CH = 7.3;
/** a problem in the reader's words (the API says the same in English, from the same copy) */
const problemText = (t, p) => t(`dg.levels.p.${p.code}`, p.data);
const photon = (tr) => (tr.no_photon ? si(tr.energy_ev, "eV") : tr.wavelength_m !== null ? si(tr.wavelength_m, "m") : tr.frequency_hz !== null ? si(tr.frequency_hz, "Hz") : "");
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
    h("div", { className: "dg-panels", role: "img", "aria-label": label }, ps.map((p, i) => h(LevelPanel, { key: i, d: d, p: p }))),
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
/** One panel: the states joined by transitions, on their own ruler. */
function LevelPanel({ d, p }) {
  const H = TOP + p.height + FOOT;
  const yOf = (k) => TOP + p.height - p.y[k];
  const states = new Map(d.states.map((s) => [s.name, s]));
  // where each state's line is: a row of one runs the width; a row of several (the same energy) splits it
  const seg = new Map();
  p.rows.forEach((r, k) => {
    const n = r.states.length, w = (X1 - X0 - 10 * (n - 1)) / n;
    r.states.forEach((s, j) => seg.set(s, { x0: X0 + j * (w + 10), x1: X0 + j * (w + 10) + w, y: yOf(k), split: n > 1 }));
  });
  const trs = p.transitions.map((i) => d.transitions[i]).filter((tr) => tr.energy_ev !== null);
  const n = trs.length, mid = (X0 + X1) / 2, step = n > 1 ? Math.min(46, (X1 - X0 - 40) / (n - 1)) : 0;
  const clamp = (x, s) => Math.min(s.x1 - 6, Math.max(s.x0 + 6, x));
  // arrows whose label fits along them take the columns first, in the text's order; the short ones, labelled beside,
  // go to the right, where nothing else crosses their labels
  const fits = trs.map((tr) => fitLabel(tr, Math.abs(seg.get(tr.to).y - seg.get(tr.from).y)).along !== null);
  const order = trs.map((_, i) => i).sort((i, j) => Number(!fits[i]) - Number(!fits[j]) || i - j);
  const ends = trs.map((tr, i) => {
    const x = mid + (order.indexOf(i) - (n - 1) / 2) * step, a = seg.get(tr.from), b = seg.get(tr.to);
    return { x1: clamp(x, a), y1: a.y, x2: clamp(x, b), y2: b.y };
  });
  // a pair of driven lines that share an upper state meet at it, so a lambda looks like one
  for (const pr of d.pairs) {
    const i = trs.findIndex((tr) => tr.name === pr.a), j = trs.findIndex((tr) => tr.name === pr.b);
    if (i < 0 || j < 0)
      continue;
    const u = seg.get(pr.upper), top = clamp((ends[i].x1 + ends[j].x1) / 2, u);
    for (const k of [i, j]) {
      if (trs[k].from === pr.upper)
        ends[k].x1 = top;
      else
        ends[k].x2 = top;
    }
  }
  return (h("svg", { className: "dg-panel", viewBox: `0 0 ${W} ${H}`, width: W, height: H, "aria-hidden": "true" },
    h("defs", null, ["drive", "decay", "forbidden"].map((k) => (h("marker", { key: k, id: `dg-tip-${k}`, className: k, viewBox: "0 0 10 10", refX: "9", refY: "5", markerUnits: "userSpaceOnUse", markerWidth: "12", markerHeight: "12", orient: "auto-start-reverse" },
      h("path", { d: "M0,0L10,5L0,10z" }))))),
    p.rows.map((r) => r.states.map((name) => {
      const s = seg.get(name), st = states.get(name);
      return (h("g", { key: name, className: "dg-level" },
        h("line", { x1: s.x0, x2: s.x1, y1: s.y, y2: s.y }),
        s.split ? h("text", { className: "dg-name", x: (s.x0 + s.x1) / 2, y: s.y - 7, textAnchor: "middle" },
          name,
          " ",
          h("tspan", { className: "dg-given" }, st.given))
          : h(Fragment, null,
            h("text", { className: "dg-name", x: X0 - 8, y: s.y + 5, textAnchor: "end" }, name),
            h("text", { className: "dg-given", x: X1 + 8, y: s.y + 5 }, st.given))));
    })),
    trs.map((tr, i) => h(Arrow, { key: i, tr: tr, ...ends[i], part: "line" })),
    p.breaks.map((b, k) => {
      if (!b)
        return null;
      const y = (yOf(k) + yOf(k + 1)) / 2;
      return (h("g", { key: `b${k}`, className: "dg-break" },
        h("rect", { x: 0, width: W, y: y - 5, height: 10 }),
        h("path", { d: `M${X0 - 10},${y - 5} l6,-3 l6,3 l6,-3 M${X0 - 10},${y + 5} l6,-3 l6,3 l6,-3` })));
    }),
    trs.map((tr, i) => h(Arrow, { key: `l${i}`, tr: tr, ...ends[i], part: "label" }))));
}
/** What an arrow says: its photon by wavelength, or by frequency for microwaves and radio (longer than a millimetre)
*  and a coherence, or the energy alone for a step with no photon; the whole label along a long arrow, the number alone along a shorter one, and none along it (the
*  number goes beside) when even that is longer than the arrow. */
function fitLabel(tr, length) {
  const value = tr.no_photon ? si(tr.energy_ev, "eV") : tr.arrow === "coherence" || (tr.wavelength_m ?? 0) > 1e-3 ? si(tr.frequency_hz, "Hz") : tr.wavelength_m !== null ? si(tr.wavelength_m, "m") : "";
  const room = length - 10 - (tr.detuning ? 12 : 2), full = value ? `${tr.name} · ${value}` : tr.name;
  return { value, along: full.length * CH <= room ? full : value && value.length * CH <= room ? value : null };
}
/** A transition's arrow, or its label: the labels are drawn last, over the breaks. */
function Arrow({ tr, x1, y1, x2, y2, part }) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  // the tip stops short of the level: a little for the head, more when the light is detuned
  const short = tr.detuning ? 12 : tr.arrow === "coherence" ? 0 : 2;
  const ex = x2 - ux * short, ey = y2 - uy * short;
  const cls = `dg-arrow ${tr.drawn_forbidden && tr.arrow !== "coherence" ? "forbidden" : tr.arrow}${tr.strength ? ` ${tr.strength}` : ""}`;
  let d = `M${x1},${y1}L${ex},${ey}`;
  if (tr.arrow === "decay" && !tr.drawn_forbidden) {
    // a wavy line, then a straight run into the head
    const run = Math.max(0, len - short - 10), waves = [`M${x1},${y1}`];
    for (let s = 0; s <= run; s += 2) {
      const off = 4 * Math.sin((s / 10) * 2 * Math.PI);
      waves.push(`L${(x1 + ux * s - uy * off).toFixed(1)},${(y1 + uy * s + ux * off).toFixed(1)}`);
    }
    waves.push(`L${ex},${ey}`);
    d = waves.join("");
  }
  const mx = (x1 + ex) / 2, my = (y1 + ey) / 2;
  let ang = (Math.atan2(ey - y1, ex - x1) * 180) / Math.PI;
  if (ang >= 90)
    ang -= 180;
  if (ang < -90)
    ang += 180;
  const { value, along } = fitLabel(tr, Math.hypot(ex - x1, ey - y1));
  if (part === "label") {
    return along ? h("text", { className: "dg-tlabel", transform: `translate(${mx},${my}) rotate(${ang}) translate(0,-7)`, textAnchor: "middle" }, along)
      : h("text", { className: "dg-tlabel", x: mx + 9, y: my + 4 }, value || tr.name);
  }
  return (h("g", { className: cls },
    h("path", { d: d, markerEnd: tr.arrow === "coherence" ? undefined : `url(#dg-tip-${tr.drawn_forbidden ? "forbidden" : tr.arrow})` }),
    tr.arrow === "coherence" ? h(Fragment, null,
      h("circle", { cx: x1, cy: y1, r: 3 }),
      h("circle", { cx: x2, cy: y2, r: 3 })) : null,
    tr.drawn_forbidden && tr.arrow !== "coherence" ? h("path", { className: "x", d: `M${mx - 6},${my - 6}L${mx + 6},${my + 6}M${mx + 6},${my - 6}L${mx - 6},${my + 6}` }) : null,
    tr.two_photon ? h("line", { className: "virtual", x1: mx - 10, x2: mx + 10, y1: my, y2: my }) : null,
    tr.detuning ? h("line", { className: "virtual", x1: x2 - 9, x2: x2 + 9, y1: ey, y2: ey }) : null));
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
