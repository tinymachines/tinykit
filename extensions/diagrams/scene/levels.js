// The levels picture as a scene (tinykit #17): a reading in, one scene a panel out, for the vector layer to draw on a
// page (toNodes), as a file (toSVG) or as coordinates (toPoints). No DOM: mathematics draws it on its server. What it
// draws is tc-levels.js's picture as it was ported from mathematics' LevelsOut.tsx: the levels as lines, the
// transitions as arrows, each arrow's photon (or a no-photon step's energy) on it or beside it, the breaks where the
// ruler skips. The words around the picture (the title, the list, the problems) stay the element's.
import { panels, si } from "../read/levels.js";
import { measure, textBox, place } from "../../vector/scene.js";

export const W = 360, X0 = 74, X1 = 266, TOP = 26, FOOT = 22;
/** the width of one character of an arrow's label (12 px monospace) */
const CH = 7.3;

/** what an arrow says in the list's terms: a no-photon step's energy, else its wavelength or its frequency */
export const photon = (tr) => (tr.no_photon ? si(tr.energy_ev, "eV") : tr.wavelength_m !== null ? si(tr.wavelength_m, "m") : tr.frequency_hz !== null ? si(tr.frequency_hz, "Hz") : "");

/** What an arrow says: its photon by wavelength, or by frequency for microwaves and radio (longer than a millimetre)
 *  and a coherence, or the energy alone for a step with no photon; the whole label along a long arrow, the number
 *  alone along a shorter one, and none along it (the number goes beside) when even that is longer than the arrow. */
export function fitLabel(tr, length) {
  const value = tr.no_photon ? si(tr.energy_ev, "eV") : tr.arrow === "coherence" || (tr.wavelength_m ?? 0) > 1e-3 ? si(tr.frequency_hz, "Hz") : tr.wavelength_m !== null ? si(tr.wavelength_m, "m") : "";
  const room = length - 10 - (tr.detuning ? 12 : 2), full = value ? `${tr.name} · ${value}` : tr.name;
  return { value, along: full.length * CH <= room ? full : value && value.length * CH <= room ? value : null };
}

/** The scenes of a reading: one a panel, each on its own ruler. */
export function levelsScenes(d) {
  return panels(d).map((p) => panelScene(d, p));
}

function panelScene(d, p) {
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
    if (i < 0 || j < 0) continue;
    const u = seg.get(pr.upper), top = clamp((ends[i].x1 + ends[j].x1) / 2, u);
    for (const k of [i, j]) {
      if (trs[k].from === pr.upper) ends[k].x1 = top;
      else ends[k].x2 = top;
    }
  }
  const items = [
    { defs: ["drive", "decay", "forbidden"].map((k) => ({ marker: [{ path: "M0,0L10,5L0,10z" }], id: `dg-tip-${k}`, class: k, box: "0 0 10 10", ref: ["9", "5"], units: "userSpaceOnUse", mark: ["12", "12"], orient: "auto-start-reverse" })) },
    ...p.rows.flatMap((r) => r.states.map((name) => {
      const s = seg.get(name), st = states.get(name);
      return { class: "dg-level", g: [
        { line: [s.x0, s.y, s.x1, s.y] },
        ...(s.split
          ? [{ text: [name, " ", { t: st.given, class: "dg-given" }], class: "dg-name", x: (s.x0 + s.x1) / 2, y: s.y - 7, anchor: "middle", face: "sans-600", size: 15 }]
          : [{ text: name, class: "dg-name", x: X0 - 8, y: s.y + 5, anchor: "end", face: "sans-600", size: 15 },
            { text: st.given, class: "dg-given", x: X1 + 8, y: s.y + 5, face: "mono", size: 13 }]),
      ] };
    })),
    ...trs.map((tr, i) => arrow(tr, ends[i])),
    ...p.breaks.flatMap((b, k) => {
      if (!b) return [];
      const y = (yOf(k) + yOf(k + 1)) / 2;
      return [{ class: "dg-break", g: [
        { rect: [0, y - 5, W, 10] },
        { path: `M${X0 - 10},${y - 5} l6,-3 l6,3 l6,-3 M${X0 - 10},${y + 5} l6,-3 l6,3 l6,-3` },
      ] }];
    }),
  ];
  // the labels, placed (tinykit #17): each where it always went when nothing is in its way; else further along its
  // arrow between the levels it crosses, or beside it, off the levels, their names, the other arrows and the labels
  // placed before it (hydrogen's Balmer-beta once read across the n = 3 line)
  const marks = {
    segments: [...[...seg.values()].map((s) => [s.x0, s.y, s.x1, s.y]), ...trs.map((tr, i) => { const a = along(tr, ends[i]); return [ends[i].x1, ends[i].y1, a.ex, a.ey]; })],
    boxes: items.flatMap((it) => (it.class === "dg-level" ? it.g.filter((x) => "text" in x).map(textBox) : [])),
  };
  const options = trs.map((tr, i) => labelOptions(tr, ends[i], seg));
  const chosen = place(options.map((o) => ({ boxes: o.map((c) => c.box) })), marks, { within: { x: 0, y: 0, w: W, h: H } });
  items.push(...chosen.map((c, i) => options[i][c.index].item));
  return { w: W, h: H, class: "dg-panel", size: true, hidden: true, items };
}

/** where an arrow's line runs and where its label sits */
function along(tr, { x1, y1, x2, y2 }) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  // the tip stops short of the level: a little for the head, more when the light is detuned
  const short = tr.detuning ? 12 : tr.arrow === "coherence" ? 0 : 2;
  const ex = x2 - ux * short, ey = y2 - uy * short;
  const mx = (x1 + ex) / 2, my = (y1 + ey) / 2;
  let ang = (Math.atan2(ey - y1, ex - x1) * 180) / Math.PI;
  if (ang >= 90) ang -= 180;
  if (ang < -90) ang += 180;
  return { len, ux, uy, short, ex, ey, mx, my, ang };
}

/** A transition's arrow. */
function arrow(tr, e) {
  const { x1, y1, x2, y2 } = e, { len, ux, uy, short, ex, ey, mx, my } = along(tr, e);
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
  const g = [{ path: d, end: tr.arrow === "coherence" ? undefined : `dg-tip-${tr.drawn_forbidden ? "forbidden" : tr.arrow}` }];
  if (tr.arrow === "coherence") g.push({ circle: [x1, y1, 3] }, { circle: [x2, y2, 3] });
  if (tr.drawn_forbidden && tr.arrow !== "coherence") g.push({ class: "x", path: `M${mx - 6},${my - 6}L${mx + 6},${my + 6}M${mx + 6},${my - 6}L${mx - 6},${my + 6}` });
  if (tr.two_photon) g.push({ class: "virtual", line: [mx - 10, my, mx + 10, my] });
  if (tr.detuning) g.push({ class: "virtual", line: [x2 - 9, ey, x2 + 9, ey] });
  return { class: cls, g };
}

const LABEL = { class: "dg-tlabel", face: "mono", size: 12 };
/** the box a label's item covers, turned as it is drawn: its upright bounding box, and for a turned label its own
 *  frame and its box in that frame, so place() tests lines against the label itself */
function boxOf(item) {
  const b = textBox(item);
  if (!item.at) return b;
  const r = ((item.turn ?? 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), [nx, ny] = item.nudge ?? [0, 0];
  const local = { x: b.x + nx, y: b.y + ny, w: b.w, h: b.h }, xs = [], ys = [];
  for (const [x, y] of [[local.x, local.y], [local.x + b.w, local.y], [local.x + b.w, local.y + b.h], [local.x, local.y + b.h]]) {
    xs.push(item.at[0] + c * x - s * y);
    ys.push(item.at[1] + s * x + c * y);
  }
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), frame: { at: item.at, turn: item.turn ?? 0 }, local };
}
/** Where a transition's label may go, best first, each { item, box }: first where it always went (along the arrow's
 *  middle if it fits, else beside it); then along the arrow in each stretch between the levels it crosses that holds
 *  it; then beside it, right and then left, a line lower or higher at a time. Drawn after the breaks, over them. */
function labelOptions(tr, e, seg) {
  const { x1, y1 } = e, { ex, ey, mx, my, ang } = along(tr, e);
  const { value, along: on } = fitLabel(tr, Math.hypot(ex - x1, ey - y1));
  const out = [], put = (item) => out.push({ item, box: boxOf(item) });
  const onAt = (t, x, y) => put({ text: t, ...LABEL, at: [x, y], turn: ang, nudge: [0, -7], anchor: "middle" });
  const beside = value || tr.name;
  if (on) onAt(on, mx, my);
  else put({ text: beside, ...LABEL, x: mx + 9, y: my + 4 });
  // the stretches of the arrow between the levels it crosses, each as long as it is
  const len = Math.hypot(ex - x1, ey - y1) || 1, ts = [0, 1];
  for (const s of seg.values()) {
    const t = (s.y - y1) / (ey - y1), x = x1 + (ex - x1) * t;
    if (t > 0.001 && t < 0.999 && x >= s.x0 && x <= s.x1) ts.push(t);
  }
  ts.sort((a, b) => a - b);
  for (const t of [on, value].filter(Boolean)) {
    const need = measure(t, LABEL).width + 12;
    for (let k = 0; k + 1 < ts.length; k++) {
      const gap = (ts[k + 1] - ts[k]) * len, c = (ts[k] + ts[k + 1]) / 2;
      if (gap >= need) onAt(t, x1 + (ex - x1) * c, y1 + (ey - y1) * c);
    }
  }
  for (const dy of [0, 14, -14, 28, -28]) {
    put({ text: beside, ...LABEL, x: mx + 9, y: my + 4 + dy });
    put({ text: beside, ...LABEL, x: mx - 9, y: my + 4 + dy, anchor: "end" });
  }
  return out;
}
