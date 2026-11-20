// Ported from tinymachines/mathematics, src/diagrams/orbital.ts at 043fb4f (tinykit #15): the types taken out, the comments
// kept. Until the switch in tinykit #15 is agreed, mathematics' copy is the source of truth and this one follows it;
// extensions/diagrams/fixture.json, taken from mathematics' API, holds the two to each other in TinyKit's check.
//
// The orbital cell (docs/diagrams.md, section 4; issue 8): where a wavefunction's density is, and where it is exactly
// zero. api/orbital.py does the same for /api/v1/diagrams/orbital, line for line, and the site check holds the two
// together: a change here lands there in the same commit.
//
//   Hydrogen 2p                          the title
//   hydrogen n=2 l=1 m=0                 one of hydrogen's states (l and m 0 when left out); several share a drawing
//   view slice                           slice (the density on a plane through the nucleus), radial or both
//   pair box states 1 2 antisymmetric    two particles in one box, in its states a and b, symmetric or antisymmetric
//
// Hydrogen in Bohr radii, its energy -13.598 eV / n^2 (with the proton's recoil, as the levels cell has it). The nodes
// are counted from the functions themselves and set beside the formulas n - l - 1 and l.
export const RYDBERG_EV = 13.598;
const MAX_N = 7, MAX_BOX = 8, GRID = 4000, PAIR_GRID = 400;
const KV = /^([nlm])=(-?\d{1,2})$/;
const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++)
  f *= i; return f; };
export function laguerre(k, a, x) {
  if (k === 0)
    return 1;
  let p0 = 1, p1 = 1 + a - x;
  for (let j = 1; j < k; j++)
    [p0, p1] = [p1, ((2 * j + 1 + a - x) * p1 - (j + a) * p0) / (j + 1)];
  return p1;
}
export function radial(n, l, r) {
  const norm = Math.sqrt((2 / n) ** 3 * fact(n - l - 1) / (2 * n * fact(n + l)));
  const rho = (2 * r) / n;
  return norm * rho ** l * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho);
}
export function legendre(l, m, x) {
  let pmm = 1;
  const s = Math.sqrt(Math.max(0, 1 - x * x));
  for (let i = 1; i <= m; i++)
    pmm *= (2 * i - 1) * s;
  if (l === m)
    return pmm;
  let pm1 = x * (2 * m + 1) * pmm;
  if (l === m + 1)
    return pm1;
  for (let ll = m + 2; ll <= l; ll++)
    [pmm, pm1] = [pm1, (x * (2 * ll - 1) * pm1 - (ll + m - 1) * pmm) / (ll - m)];
  return pm1;
}
export function angular(l, m, theta) {
  const am = Math.abs(m);
  const k = Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (fact(l - am) / fact(l + am)));
  return (am ? Math.sqrt(2) : 1) * k * legendre(l, am, Math.cos(theta));
}
export const extent = (n) => 2.5 * n * n + 6 * n + 6;
function signChanges(f, a, b, steps) {
  const out = [], h = (b - a) / steps;
  let x0 = a + h * 1e-3, f0 = f(x0);
  for (let i = 1; i <= steps; i++) {
    const x1 = a + h * i - (i === steps ? h * 1e-3 : 0), f1 = f(x1);
    if (f0 === 0 || f0 * f1 < 0) {
      let lo = x0, hi = x1, flo = f0;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2, fm = f(mid);
        if ((fm < 0) === (flo < 0)) {
          lo = mid;
          flo = fm;
        }
        else
          hi = mid;
      }
      out.push((lo + hi) / 2);
    }
    x0 = x1;
    f0 = f1;
  }
  return out;
}
export function hydrogen(n, l, m) {
  const top = extent(n), h = top / GRID;
  const dens = Array.from({ length: GRID + 1 }, (_, i) => (i * h) ** 2 * radial(n, l, i * h) ** 2);
  let odd = 0, even = 0;
  for (let i = 1; i < GRID; i += 2)
    odd += dens[i];
  for (let i = 2; i < GRID; i += 2)
    even += dens[i];
  const integral = (h / 3) * (dens[0] + dens[GRID] + 4 * odd + 2 * even);
  let k = 0;
  for (let i = 1; i <= GRID; i++)
    if (dens[i] > dens[k])
      k = i;
  let peak = k * h;
  if (k > 0 && k < GRID) {
    const a = dens[k - 1], b = dens[k], c = dens[k + 1], den = a - 2 * b + c;
    if (den !== 0)
      peak = (k + (0.5 * (a - c)) / den) * h;
  }
  const nodes = signChanges((r) => radial(n, l, r), 0, top, GRID);
  const cones = signChanges((t) => angular(l, m, t), 0, Math.PI, 2000);
  return { type: "hydrogen", n, l, m, energy_ev: -RYDBERG_EV / (n * n), radial_nodes: n - l - 1, angular_nodes: l, node_radii: nodes,
    cone_angles_deg: cones.map((t) => (t * 180) / Math.PI), planes: Math.abs(m), counted_radial: nodes.length, counted_angular: cones.length + Math.abs(m),
    most_likely_r: peak, integral, extent: top };
}
export const box = (a, x) => Math.sqrt(2) * Math.sin(a * Math.PI * x);
/** the pair's wavefunction at (x1, x2): one state twice is already symmetric, with nothing to share out */
export const pairPsi = (a, b, sym, x1, x2) => a === b ? box(a, x1) * box(a, x2) : (box(a, x1) * box(b, x2) + (sym ? 1 : -1) * box(b, x1) * box(a, x2)) / Math.sqrt(2);
export function pair(a, b, sym) {
  const n = PAIR_GRID, h = 1 / n, s = sym ? 1 : -1;
  const xs = Array.from({ length: n }, (_, i) => (i + 0.5) * h), fa = xs.map((x) => box(a, x)), fb = xs.map((x) => box(b, x));
  let total = 0, diag = 0, near = 0, apart = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const psi = a === b ? fa[i] * fa[j] : (fa[i] * fb[j] + s * fb[i] * fa[j]) / Math.sqrt(2);
      const rho = psi * psi;
      total += rho;
      if (Math.abs(xs[i] - xs[j]) < 0.1) {
        near += rho;
        apart += (fa[i] * fb[j]) ** 2;
      }
      if (i === j)
        diag += rho;
    }
  }
  return { type: "pair", a, b, symmetry: sym ? "symmetric" : "antisymmetric", integral: total * h * h, diagonal: diag * h, near: near * h * h, near_distinguishable: apart * h * h };
}
export function readOrbital(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out = { kind: "orbital", title: "", ok: true, view: "slice", items: [], remarks: [], problems: [] };
  const say = (line, code, data = {}) => out.problems.push({ line, code, data: { line, ...data } });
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
    const toks = s.split(/\s+/), word = toks[0].toLowerCase();
    if (word === "view") {
      if (toks.length === 2 && (toks[1] === "slice" || toks[1] === "radial" || toks[1] === "both"))
        out.view = toks[1];
      else
        say(line, "view");
      continue;
    }
    if (word === "hydrogen") {
      const q = {};
      let bad = false;
      for (const tok of toks.slice(1)) {
        const m = KV.exec(tok.replace(/−/g, "-"));
        if (!m || m[1] in q) {
          say(line, "number", { token: tok });
          bad = true;
          break;
        }
        q[m[1]] = Number(m[2]);
      }
      if (bad)
        continue;
      if (!("n" in q) || q.n < 1 || q.n > MAX_N) {
        say(line, "n", { max: MAX_N });
        continue;
      }
      const n = q.n, l = q.l ?? 0, m = q.m ?? 0;
      if (l < 0 || l >= n) {
        say(line, "l", { n, top: n - 1 });
        continue;
      }
      if (Math.abs(m) > l) {
        say(line, "m", { l });
        continue;
      }
      out.items.push({ line, ...hydrogen(n, l, m) });
      continue;
    }
    if (word === "pair") {
      const ok = toks.length === 6 && toks[1] === "box" && toks[2] === "states" && (toks[5] === "symmetric" || toks[5] === "antisymmetric")
        && /^\d{1,2}$/.test(toks[3]) && /^\d{1,2}$/.test(toks[4]) && Number(toks[3]) >= 1 && Number(toks[3]) <= MAX_BOX && Number(toks[4]) >= 1 && Number(toks[4]) <= MAX_BOX;
      if (!ok) {
        say(line, "pair", { max: MAX_BOX });
        continue;
      }
      const a = Number(toks[3]), b = Number(toks[4]);
      if (a === b && toks[5] === "antisymmetric") {
        say(line, "pauli", { a });
        continue;
      }
      out.items.push({ line, ...pair(a, b, toks[5] === "symmetric") });
      continue;
    }
    say(line, "line", { text: s });
  }
  if (!titled)
    say(0, "empty");
  else if (!out.items.length && !out.problems.length)
    say(0, "none");
  out.ok = out.problems.length === 0;
  return out;
}
