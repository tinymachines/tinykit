// Ported from tinymachines/mathematics, src/diagrams/bench.ts at 043fb4f (tinykit #15): the types taken out, the comments
// kept. Until the switch in tinykit #15 is agreed, mathematics' copy is the source of truth and this one follows it;
// extensions/diagrams/fixture.json, taken from mathematics' API, holds the two to each other in TinyKit's check.
//
// The bench cell (docs/diagrams.md, section 3; issue 8): an optical bench on a square grid, one photon's amplitude
// traced along every beam from each laser to wherever it ends. api/bench.py does the same for /api/v1/diagrams/bench,
// line for line, and the site check holds the two together: a change here lands there in the same commit.
//
//   Mach-Zehnder                   the title
//   laser     L   0,0  east        a kind, a name, column,row (rows count down), and what the kind needs: a laser its
//   splitter  S1  2,0  \           direction (and a wavelength, 633 nm, for fringes); a mirror or a splitter its slant,
//   plate     P   4,3  phase 0     / or \; a plate its phase in turns of pi, or block; a screen or a detector nothing
//
// A splitter passes 1/sqrt 2 and reflects i/sqrt 2, a mirror reflects i, a plate multiplies by e^(i pi phase). The
// bench is a linear network, so beams that meet again interfere whatever their paths' lengths. Each laser is a photon
// of its own; with several, the shares are their average.
const KINDS = ["laser", "splitter", "mirror", "plate", "screen", "detector"];
export const DIRS = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
const dirName = (d) => Object.keys(DIRS).find((k) => DIRS[k][0] === d[0] && DIRS[k][1] === d[1]);
const R2 = 1 / Math.sqrt(2);
const MAX_PLACE = 60;
const PLACE = /^(\d{1,3}),(\d{1,3})$/;
const PHASE = /^-?(\d+(\.\d*)?|\.\d+)(\/\d+)?$/;
const NM = /^(\d+(\.\d*)?|\.\d+)$/;
function phaseOf(tok) {
  const s = tok.replace(/−/g, "-");
  if (!PHASE.test(s))
    return null;
  if (s.includes("/")) {
    const [a, b] = s.split("/");
    return Number(b) !== 0 ? Number(a) / Number(b) : null;
  }
  return Number(s);
}
const turnBy = (slant, d) => (slant === "\\" ? [d[1], d[0]] : [-d[1], -d[0]]);
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export function readBench(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out = { kind: "bench", title: "", ok: true, parts: [], beams: [], detectors: [], lost: { blocked: 0, left: 0, absorbed: 0, looped: 0 }, total: 0, remarks: [], problems: [] };
  const say = (line, code, data = {}) => out.problems.push({ line, code, data: { line, ...data } });
  let titled = false;
  const byName = new Map(), byPlace = new Map();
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
    const toks = s.split(/\s+/), kind = toks[0].toLowerCase();
    if (toks.length < 3) {
      say(line, "line", { text: s });
      continue;
    }
    if (!KINDS.includes(kind)) {
      say(line, "kind", { kind: toks[0] });
      continue;
    }
    const name = toks[1], place = toks[2], rest = toks.slice(3);
    const m = PLACE.exec(place);
    if (!m || Number(m[1]) > MAX_PLACE || Number(m[2]) > MAX_PLACE) {
      say(line, "place", { place });
      continue;
    }
    const at = [Number(m[1]), Number(m[2])];
    const part = { kind: kind, name, line, at, dir: null, slant: null, phase: null, block: false, wavelength_m: null };
    if (kind === "laser") {
      if (!rest.length || !DIRS[rest[0].toLowerCase()]) {
        say(line, "dir", { name });
        continue;
      }
      part.dir = rest[0].toLowerCase();
      if (rest.length === 3 && NM.test(rest[1]) && rest[2] === "nm" && Number(rest[1]) > 0)
        part.wavelength_m = Number(rest[1]) * 1e-9;
      else if (rest.length !== 1) {
        say(line, "laser", { name });
        continue;
      }
    }
    else if (kind === "mirror" || kind === "splitter") {
      if (rest.length !== 1 || (rest[0] !== "/" && rest[0] !== "\\")) {
        say(line, "slant", { name, kind });
        continue;
      }
      part.slant = rest[0];
    }
    else if (kind === "plate") {
      if (rest.length === 1 && rest[0].toLowerCase() === "block")
        part.block = true;
      else if (rest.length === 2 && rest[0].toLowerCase() === "phase" && phaseOf(rest[1]) !== null)
        part.phase = phaseOf(rest[1]);
      else {
        say(line, "plate", { name });
        continue;
      }
    }
    else if (rest.length) {
      say(line, "nothing", { name, kind });
      continue;
    }
    if (byName.has(name)) {
      say(line, "twice", { name, first: byName.get(name).line });
      continue;
    }
    const key = `${at[0]},${at[1]}`;
    if (byPlace.has(key)) {
      const o = byPlace.get(key);
      say(line, "taken", { name, place, other: o.name, first: o.line });
      continue;
    }
    byName.set(name, part);
    byPlace.set(key, part);
    out.parts.push(part);
  }
  if (!titled)
    say(0, "empty");
  const lasers = out.parts.filter((p) => p.kind === "laser");
  if (titled && !lasers.length)
    say(0, "nolaser");
  if (!out.parts.length) {
    out.problems.sort((a, b) => a.line - b.line);
    out.ok = out.problems.length === 0;
    return out;
  }
  const xs = out.parts.map((p) => p.at[0]), ys = out.parts.map((p) => p.at[1]);
  const lo = [Math.min(...xs) - 1, Math.min(...ys) - 1], hi = [Math.max(...xs) + 1, Math.max(...ys) + 1];
  const walk = (at, d) => {
    let [x, y] = at;
    for (;;) {
      x += d[0];
      y += d[1];
      if (x < lo[0] || y < lo[1] || x > hi[0] || y > hi[1])
        return [null, [x - d[0], y - d[1]]];
      const p = byPlace.get(`${x},${y}`);
      if (p)
        return [p, [x, y]];
    }
  };
  const leave = (part, d) => {
    if (part.kind === "mirror")
      return [[turnBy(part.slant, d), [0, 1]]];
    if (part.kind === "splitter")
      return [[d, [R2, 0]], [turnBy(part.slant, d), [0, R2]]];
    if (part.kind === "plate") {
      if (part.block)
        return "blocked";
      const a = Math.PI * part.phase;
      return [[d, [Math.cos(a), Math.sin(a)]]];
    }
    return part.kind === "detector" || part.kind === "screen" ? "detector" : "absorbed";
  };
  const sinks = new Map(out.parts.filter((p) => p.kind === "detector" || p.kind === "screen").map((p) => [p.name, new Map()]));
  const share = new Map([...sinks.keys()].map((n) => [n, 0]));
  const lost = out.lost, told = new Set();
  let arrivals = null;
  const nk = (name, d) => `${name}|${d[0]},${d[1]}`;
  for (const laser of lasers) {
    const start = { name: laser.name, d: DIRS[laser.dir] };
    const order = [];
    const state = new Map(), loops = new Set();
    const edges = new Map();
    const stack = [[start, 0]];
    while (stack.length) {
      const [node, k] = stack.pop();
      const key = nk(node.name, node.d);
      if (k === 0) {
        if (state.has(key))
          continue;
        state.set(key, "open");
        const [hit, end] = walk(byName.get(node.name).at, node.d);
        let nexts = [];
        if (!hit)
          edges.set(key, { target: "left", end, how: null });
        else {
          const how = leave(hit, node.d);
          edges.set(key, { target: hit.name, end: hit.at, how });
          nexts = typeof how === "string" ? [] : how.map(([d]) => ({ name: hit.name, d }));
        }
        stack.push([node, 1]);
        for (const n of [...nexts].reverse()) {
          const nkey = nk(n.name, n.d);
          if (!state.has(nkey))
            stack.push([n, 0]);
          else if (state.get(nkey) === "open")
            loops.add(`${key}>${nkey}`);
        }
      }
      else {
        state.set(key, "done");
        order.push(node);
      }
    }
    order.reverse();
    const amp = new Map([[nk(start.name, start.d), [1, 0]]]);
    for (const node of order) {
      const key = nk(node.name, node.d), a = amp.get(key) ?? [0, 0];
      const src = byName.get(node.name), { target, end, how } = edges.get(key);
      const seg = { laser: laser.name, from: src.name, to: target === "left" ? null : target, start: src.at, end: [end[0], end[1]], dir: dirName(node.d), amplitude: [a[0], a[1]], intensity: a[0] * a[0] + a[1] * a[1] };
      out.beams.push(seg);
      if (target === "left") {
        lost.left += seg.intensity / lasers.length;
        if (seg.intensity > 1e-24 && !told.has(key)) {
          told.add(key);
          say(src.line, "leaves", { name: src.name, dir: dirName(node.d) });
        }
        continue;
      }
      if (typeof how === "string") {
        if (how === "detector") {
          const m = sinks.get(target), got = m.get(dirName(node.d)) ?? [0, 0];
          m.set(dirName(node.d), [got[0] + a[0], got[1] + a[1]]);
        }
        else
          lost[how] += seg.intensity / lasers.length;
        continue;
      }
      for (const [d, f] of how) {
        const nkey = nk(target, d);
        if (loops.has(`${key}>${nkey}`)) {
          const v = mul(a, f);
          lost.looped += (v[0] * v[0] + v[1] * v[1]) / lasers.length;
          if (!told.has(`loop ${target}`)) {
            told.add(`loop ${target}`);
            say(byName.get(target).line, "loop", { name: target });
          }
          continue;
        }
        const got = amp.get(nkey) ?? [0, 0], v = mul(a, f);
        amp.set(nkey, [got[0] + v[0], got[1] + v[1]]);
      }
    }
    for (const [name, dirs] of sinks) {
      for (const a of dirs.values())
        share.set(name, share.get(name) + (a[0] * a[0] + a[1] * a[1]) / lasers.length);
      if (lasers.length > 1)
        sinks.set(name, new Map());
    }
    if (lasers.length === 1)
      arrivals = sinks;
  }
  const wl = lasers.length === 1 ? lasers[0].wavelength_m : null;
  for (const p of out.parts) {
    if (p.kind !== "detector" && p.kind !== "screen")
      continue;
    const arr = arrivals?.get(p.name) ?? new Map();
    let fr = null;
    const two = [...arr.entries()].map(([d, a]) => [a[0] * a[0] + a[1] * a[1], d]).sort((x, y) => y[0] - x[0]);
    if (p.kind === "screen" && two.length >= 2 && two[1][0] > 1e-24) {
      const [[i1, d1], [i2, d2]] = two, u = DIRS[d1], v = DIRS[d2];
      const angle = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
      fr = { angle_deg: (angle * 180) / Math.PI, visibility: (2 * Math.sqrt(i1 * i2)) / (i1 + i2), spacing_m: wl ? wl / (2 * Math.sin(angle / 2)) : null };
    }
    out.detectors.push({ name: p.name, kind: p.kind, line: p.line, share: share.get(p.name), fringes: fr });
  }
  out.total = out.detectors.reduce((s, d) => s + d.share, 0) + lost.blocked + lost.left + lost.absorbed + lost.looped;
  out.problems.sort((a, b) => a.line - b.line);
  out.ok = out.problems.length === 0;
  return out;
}
