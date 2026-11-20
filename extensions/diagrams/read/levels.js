// Ported from tinymachines/mathematics, src/diagrams/levels.ts at 043fb4f (tinykit #15): the types taken out, the comments
// kept. Since mathematics switched (20 Nov, its issue 9) this is the one browser copy and mathematics imports it;
// extensions/diagrams/fixture.json, taken from mathematics' API, holds it to api/levels.py in TinyKit's check, and
// ahead.json holds what changed here first (no-photon, 20 Nov) until api/levels.py follows.
//
// The levels cell (docs/diagrams.md, section 1; issue 8): energy levels and the transitions between them, read from
// text. This works every number out for the page; api/levels.py does the same for /api/v1/diagrams/levels, line for
// line, and the site check holds the two to each other on every starter. A change here lands there in the same commit.
//
//   Slow light in sodium            the first line is the title
//   A  0          ground, F = 1     a state: name, energy and unit, then words, then n= l= j= f= m= s= if known
//   E  589 nm     excited, 3P       nm: the photon that reaches it from the lowest state
//   probe    A -> E                 a transition: name, state, arrow, state, then strong, weak, detuned 10 MHz, two-photon,
//                                   no-photon (not made by light: its energy alone, no frequency or wavelength)
//   decay    E ~> A                 -> driven by light, ~> spontaneous decay, x> forbidden, <> a coherence (no photon)
//   # a remark                      scale linear, scale log or scale broken (the default) on a line of its own
//
// Nothing here draws or says words: a problem is a code, its line and its data, and the page and the API put them in
// words from the same copy (src/copy/en.json, dg.levels.p).
/** Planck's constant in eV s, and hc in eV m: the SI's exact values, worked out the same way in api/levels.py. */
export const H_EV = 6.62607015e-34 / 1.602176634e-19;
export const C = 299792458;
export const HC = H_EV * C;
/** eV per unit; nm is not here, since a wavelength is counted from the lowest state */
export const UNITS = { eV: 1, meV: 1e-3, keV: 1e3, MeV: 1e6, GHz: H_EV * 1e9, MHz: H_EV * 1e6, "cm-1": HC * 100 };
const UNIT_NAMES = [...Object.keys(UNITS), "nm"];
const ARROWS = { "->": "drive", "→": "drive", "~>": "decay", "x>": "forbidden", "<>": "coherence" };
const QN = ["n", "l", "j", "f", "m", "s"];
/** a rule broken by one photon, in the order they are tried */
const RULES = ["l", "s", "j", "f", "m"];
/** a gap drawn with a break when it is more than this many times a neighbouring gap */
export const BREAK = 20;
/** a number as written: 1.772, -13.598, 1,058, 2e-3, with a minus sign or a hyphen */
const NUM = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
function num(tok) {
  let s = tok.replace(/−/g, "-");
  if (/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s))
    s = s.replace(/,/g, "");
  return NUM.test(s) ? Number(s) : null;
}
/** "3/2", "-1", "0": a whole or half number, as written (a minus sign read as a hyphen) */
function qn(v) {
  const s = v.replace(/−/g, "-");
  return /^-?\d+(\/2)?$/.test(s) ? s : null;
}
const half = (s) => (s.endsWith("/2") ? Number(s.slice(0, -2)) / 2 : Number(s));
/** "1.772 GHz" or "1.772GHz" from the tokens at i: the value, its unit (or none) and how many tokens it took */
function amount(toks, i) {
  const t = toks[i];
  if (t === undefined)
    return null;
  const v = num(t);
  if (v !== null) {
    const u = toks[i + 1] === "cm⁻¹" ? "cm-1" : toks[i + 1];
    if (u !== undefined && UNIT_NAMES.includes(u))
      return { value: v, unit: u, used: 2, raw: t };
    return { value: v, unit: null, used: 1, raw: t };
  }
  for (const u of [...UNIT_NAMES, "cm⁻¹"].sort((a, b) => b.length - a.length)) {
    if (t.endsWith(u) && t.length > u.length) {
      const w = num(t.slice(0, -u.length));
      if (w !== null)
        return { value: w, unit: u === "cm⁻¹" ? "cm-1" : u, used: 1, raw: t.slice(0, -u.length) };
    }
  }
  return null;
}
export function readLevels(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out = { kind: "levels", title: "", ok: true, scale: "broken", states: [], transitions: [], pairs: [], remarks: [], problems: [] };
  const say = (line, code, data = {}) => out.problems.push({ line, code, data: { line, ...data } });
  // a state given in nm waits for the lowest of the others
  const waiting = [];
  const rawT = [];
  let titled = false;
  for (let i = 0; i < lines.length; i++) {
    const line = i + 1, s = lines[i].trim();
    if (!s)
      continue;
    if (s.startsWith("#")) {
      out.remarks.push(s.replace(/^#+\s*/, ""));
      continue;
    }
    if (!titled) {
      out.title = s;
      titled = true;
      continue;
    }
    const toks = s.split(/\s+/);
    if (toks.length >= 4 && ARROWS[toks[2]]) {
      rawT.push({ name: toks[0], line, from: toks[1], to: toks[3], arrow: ARROWS[toks[2]], words: toks.slice(4) });
      continue;
    }
    if (toks[0] === "scale") {
      if (toks.length === 2 && (toks[1] === "linear" || toks[1] === "log" || toks[1] === "broken"))
        out.scale = toks[1];
      else
        say(line, "scale");
      continue;
    }
    if (toks.length < 2) {
      say(line, "line", { text: s });
      continue;
    }
    if (Object.keys(ARROWS).some((a) => toks.includes(a))) {
      say(line, "transition");
      continue;
    }
    const name = toks[0];
    const a = amount(toks, 1);
    if (!a) {
      say(line, "energy", { token: toks[1] });
      continue;
    }
    if (a.unit === null && a.value !== 0) {
      say(line, "unit", { value: a.raw });
      continue;
    }
    const dup = out.states.find((x) => x.name === name);
    if (dup) {
      say(line, "twice", { name, first: dup.line });
      continue;
    }
    const numbers = {}, words = [];
    let bad = false;
    for (const tok of toks.slice(1 + a.used)) {
      const m = /^([a-z])=(.*)$/.exec(tok);
      if (m && QN.includes(m[1])) {
        const v = qn(m[2]);
        if (v === null || (m[1] === "n" && half(v) < 1) || (m[1] !== "m" && half(v) < 0)) {
          say(line, "number", { token: tok });
          bad = true;
          break;
        }
        numbers[m[1]] = v;
      }
      else
        words.push(tok);
    }
    if (bad)
      continue;
    const st = { name, line, energy_ev: 0, given: a.unit ? `${a.raw} ${a.unit}` : a.raw, label: words.join(" "), numbers };
    if (a.unit === "nm") {
      if (!(a.value > 0)) {
        say(line, "wavelength");
        continue;
      }
      waiting.push({ s: st, nm: a.value });
    }
    else
      st.energy_ev = a.value * (a.unit ? UNITS[a.unit] : 1);
    out.states.push(st);
  }
  if (!titled)
    say(0, "empty");
  // a wavelength counts from the lowest state given by its energy (0 when every state is given by a wavelength)
  const given = out.states.filter((x) => !waiting.some((w) => w.s === x));
  const base = given.length ? Math.min(...given.map((x) => x.energy_ev)) : 0;
  for (const w of waiting)
    w.s.energy_ev = base + HC / (w.nm * 1e-9);
  const byName = new Map(out.states.map((x) => [x.name, x]));
  for (const r of rawT) {
    const t = { name: r.name, line: r.line, from: r.from, to: r.to, arrow: r.arrow, strength: null, two_photon: false, detuning_ev: null, detuning: null,
      no_photon: false, energy_ev: null, frequency_hz: null, wavelength_m: null, breaks: null, drawn_forbidden: r.arrow === "forbidden" };
    let bad = false;
    for (let k = 0; k < r.words.length; k++) {
      const w = r.words[k];
      if (w === "strong" || w === "weak")
        t.strength = w;
      else if (w === "two-photon")
        t.two_photon = true;
      else if (w === "no-photon")
        t.no_photon = true;
      else if (w === "detuned") {
        const a = amount(r.words, k + 1);
        if (!a || a.unit === null || a.unit === "nm") {
          say(r.line, "detuned");
          bad = true;
          break;
        }
        t.detuning_ev = a.value * UNITS[a.unit];
        t.detuning = `${a.raw} ${a.unit}`;
        k += a.used;
      }
      else {
        say(r.line, "word", { word: w });
        bad = true;
        break;
      }
    }
    if (bad)
      continue;
    const a = byName.get(r.from), b = byName.get(r.to);
    if (!a)
      say(r.line, "nostate", { name: r.from });
    if (!b)
      say(r.line, "nostate", { name: r.to });
    if (!a || !b) {
      out.transitions.push(t);
      continue;
    }
    if (a === b) {
      say(r.line, "same", { name: r.from });
      continue;
    }
    const gap = Math.abs(b.energy_ev - a.energy_ev);
    const e = r.arrow === "coherence" ? gap : gap + (t.detuning_ev ?? 0);
    t.energy_ev = e;
    // a step not made by light (a beta decay, a collision) has its energy alone: no photon, so no frequency or wavelength
    t.frequency_hz = t.no_photon ? null : e / H_EV;
    t.wavelength_m = !t.no_photon && r.arrow !== "coherence" && e > 0 ? HC / e : null;
    if (r.arrow === "decay" && !(b.energy_ev < a.energy_ev)) {
      say(r.line, "up", { name: r.name, from: r.from, to: r.to });
      t.drawn_forbidden = true;
    }
    // the dipole rules are a photon's: a step with none claims nothing (breaks stays null)
    if (r.arrow !== "coherence" && !t.no_photon) {
      t.breaks = broken(a, b, t.two_photon);
      if (t.breaks && r.arrow !== "forbidden") {
        say(r.line, `rule.${t.breaks.rule}`, { name: r.name, a: t.breaks.a, b: t.breaks.b });
        t.drawn_forbidden = true;
      }
      if (!t.breaks && r.arrow === "forbidden" && RULES.some((q) => a.numbers[q] !== undefined && b.numbers[q] !== undefined))
        say(r.line, "allowed", { name: r.name });
    }
    out.transitions.push(t);
  }
  // driven transitions sharing an upper state: their photons differ by the two-photon resonance (no photon, no pair)
  const driven = out.transitions.filter((t) => t.arrow === "drive" && !t.drawn_forbidden && !t.no_photon && t.energy_ev !== null);
  const upper = (t) => { const a = byName.get(t.from), b = byName.get(t.to); return a.energy_ev > b.energy_ev ? a : b; };
  const lower = (t) => (upper(t).name === t.from ? t.to : t.from);
  for (let i = 0; i < driven.length; i++) {
    for (let j = i + 1; j < driven.length; j++) {
      const p = driven[i], q = driven[j];
      if (upper(p) !== upper(q) || lower(p) === lower(q))
        continue;
      const e = Math.abs(p.energy_ev - q.energy_ev);
      out.pairs.push({ a: p.name, b: q.name, upper: upper(p).name, energy_ev: e, frequency_hz: e / H_EV });
    }
  }
  out.ok = out.problems.length === 0;
  return out;
}
/** The first rule of one photon (or of two, for a two-photon line) that a transition between a and b breaks, among
*  the quantum numbers both carry. Electric dipole: l by one, s not at all, j, f and m by zero or one, j and f never
*  0 to 0. */
function broken(a, b, two) {
  for (const q of RULES) {
    const x = a.numbers[q], y = b.numbers[q];
    if (x === undefined || y === undefined)
      continue;
    const d = Math.abs(half(y) - half(x));
    if (two) {
      if (q === "l" && d !== 0 && d !== 2)
        return { rule: "two-l", a: x, b: y };
      if (q === "s" && d !== 0)
        return { rule: "s", a: x, b: y };
      continue;
    }
    const bad = q === "l" ? d !== 1 : q === "s" ? d !== 0 : q === "m" ? d > 1 : d > 1 || (half(x) === 0 && half(y) === 0);
    if (bad)
      return { rule: q, a: x, b: y };
  }
  return null;
}
/** States joined by transitions share a panel; a state with none joins the panel of the state before it. Each panel's
*  distinct energies are rows, lowest first, with a height for each gap: in proportion, except that a gap more than
*  BREAK times a neighbour is drawn short and broken (scale broken); in proportion throughout (linear); or by the log
*  of the energy above the lowest (log). */
export function panels(d, tall = 260, minGap = 40, brokenGap = 56) {
  const names = d.states.map((s) => s.name);
  const root = new Map(names.map((n) => [n, n]));
  const find = (n) => { let r = n; while (root.get(r) !== r)
    r = root.get(r); return r; };
  const linked = new Set();
  for (const t of d.transitions) {
    if (!root.has(t.from) || !root.has(t.to))
      continue;
    linked.add(t.from);
    linked.add(t.to);
    root.set(find(t.from), find(t.to));
  }
  let prev = null;
  for (const n of names) {
    if (!linked.has(n) && prev)
      root.set(find(n), find(prev));
    prev = n;
  }
  const groups = [];
  const at = new Map();
  for (const n of names) {
    const r = find(n);
    if (!at.has(r)) {
      at.set(r, groups.length);
      groups.push([]);
    }
    groups[at.get(r)].push(n);
  }
  const energy = new Map(d.states.map((s) => [s.name, s.energy_ev]));
  return groups.map((g) => {
    const es = [...new Set(g.map((n) => energy.get(n)))].sort((a, b) => a - b);
    const rows = es.map((e) => ({ energy: e, states: g.filter((n) => energy.get(n) === e) }));
    const gaps = es.slice(1).map((e, k) => e - es[k]);
    let h, breaks = gaps.map(() => false);
    if (d.scale === "log" && gaps.length) {
      const L = es.slice(1).map((e) => Math.log10(e - es[0]));
      const pos = [L[0] - 1, ...L];
      const span = pos[pos.length - 1] - pos[0] || 1;
      h = pos.slice(1).map((p, k) => Math.max(2, ((p - pos[k]) / span) * tall));
    }
    else {
      if (d.scale === "broken")
        breaks = gaps.map((g0, k) => [gaps[k - 1], gaps[k + 1]].some((n) => n !== undefined && g0 > BREAK * n));
      const whole = gaps.reduce((s, g0, k) => s + (breaks[k] ? 0 : g0), 0) || 1;
      const floor = d.scale === "linear" ? 2 : minGap;
      h = gaps.map((g0, k) => (breaks[k] ? 0 : (g0 / whole) * tall));
      // a broken gap is still drawn the tallest of its neighbours, three times over, so the picture keeps the order of sizes
      h = h.map((x, k) => (breaks[k] ? Math.max(brokenGap, 3 * Math.max(h[k - 1] ?? 0, h[k + 1] ?? 0)) : x));
      const fit = tall / (h.reduce((s, x) => s + x, 0) || 1);
      h = h.map((x, k) => (breaks[k] ? Math.max(brokenGap, x * fit) : Math.max(floor, x * fit)));
    }
    const y = [0];
    for (const x of h)
      y.push(y[y.length - 1] + x);
    const set = new Set(g);
    return { rows, y, breaks, height: y[y.length - 1], transitions: d.transitions.map((t, i) => (set.has(t.from) && set.has(t.to) ? i : -1)).filter((i) => i >= 0) };
  });
}
/** A number in SI with a prefix and four figures: 589.0 nm, 1.772 GHz, 10.20 eV, 1.585 pm. */
export function si(v, unit) {
  if (v === 0)
    return `0 ${unit}`;
  const P = [[1e18, "E"], [1e15, "P"], [1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"], [1e-18, "a"]];
  const a = Math.abs(v);
  const [f, p] = P.find(([f0]) => a >= f0 * 0.99995) ?? P[P.length - 1];
  return `${(v / f).toPrecision(4)} ${p}${unit}`;
}
