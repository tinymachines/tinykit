// Ported from tinymachines/mathematics, src/diagrams/bloch.ts at 043fb4f (tinykit #15): the types taken out, the comments
// kept. Since mathematics switched (20 Nov, its issue 9) this is the one browser copy and mathematics imports it;
// extensions/diagrams/fixture.json, taken from mathematics' API, holds it to api/bloch.py in TinyKit's check.
//
// One difference, on purpose: mathematics passes in its engine's circuit simulator (wasm) and waits for it. Here the
// simulator is ./qubit.js, api/quantum.py's one-qubit path in plain JavaScript, so readBloch(text) answers at once. A
// page with another simulator that gives the same answers may pass it as the second argument.
//
// The bloch cell (docs/diagrams.md, section 2; issue 8): one two-state system as a point on a sphere, its state after
// every line of the text. api/bloch.py does the same for /api/v1/diagrams/bloch, line for line, and the site check
// holds the two together: a change here lands there in the same commit.
//
// The gate lines are the circuit language's single-qubit gates, run through the circuit simulator itself (the engine,
// engine/src/quantum.rs, given as `sim`), so while the state is pure its amplitudes are a one-qubit circuit's to the
// bit and a refused gate line is refused in the circuit's words. dephase p and relax p leave the surface: after the
// first of them the state is a density matrix, and each later gate acts on it as U rho U^dagger with the simulator's
// matrices (copied here from api/quantum.py).
//
//   The mix a pulse writes      the title
//   poles A B                   names for the two states, the upper pole first (20 Nov, tinykit #17; docs/diagrams.md
//                               section 2 at cc8d560): before start; names only, never a number; 0 and 1 without it
//   start 0                     0, 1, or theta phi: cos(theta/2)|0> + e^(i phi) sin(theta/2)|1>, before any gate
//   ry pi/2                     a gate as /circuits reads it, with or without its qubit (0: there is only one)
//   dephase 0.3                 the phase lost with probability p; relax p, a fall to |0> (the ground state)
import { simulate } from "./qubit.js";
const R2 = 1 / Math.sqrt(2);
const ONE = [1, 0], ZERO = [0, 0], I = [0, 1], MI = [0, -1];
const FIXED = {
  x: [[ZERO, ONE], [ONE, ZERO]], y: [[ZERO, MI], [I, ZERO]], z: [[ONE, ZERO], [ZERO, [-1, 0]]],
  h: [[[R2, 0], [R2, 0]], [[R2, 0], [-R2, 0]]], s: [[ONE, ZERO], [ZERO, I]], sdg: [[ONE, ZERO], [ZERO, MI]],
  t: [[ONE, ZERO], [ZERO, [R2, R2]]], tdg: [[ONE, ZERO], [ZERO, [R2, -R2]]],
};
const ROTATIONS = ["rx", "ry", "rz", "phase"];
const MANY = ["cx", "cnot", "cz", "swap", "oracle", "diffuse", "grover", "qubits"];
const LINE = /^Line (\d+): /;
const P = /^(?:0|1|0?\.\d+|0\.|1\.0*)$/;
/** a pole's name: a short word, one to eight letters or digits (in Python: 1 <= len(s) <= 8 and s.isalnum()) */
const POLE = /^[\p{L}\p{N}]{1,8}$/u;
function rotation(name, a) {
  const c = Math.cos(a / 2), s = Math.sin(a / 2);
  if (name === "rx")
    return [[[c, 0], [0, -s]], [[0, -s], [c, 0]]];
  if (name === "ry")
    return [[[c, 0], [-s, 0]], [[s, 0], [c, 0]]];
  if (name === "rz")
    return [[[c, -s], ZERO], [ZERO, [c, s]]];
  return [[ONE, ZERO], [ZERO, [Math.cos(a), Math.sin(a)]]];
}
/** api/quantum.py's angle(), for a token the simulator has already read: a number, pi, products and quotients */
export function angle(tok) {
  let sign = 1, body = tok;
  if (body && "+-".includes(body[0])) {
    sign = body[0] === "-" ? -1 : 1;
    body = body.slice(1);
  }
  const parts = body.split(/([*/])/);
  const vals = parts.filter((_, i) => i % 2 === 0).map((p) => (p === "pi" ? Math.PI : Number(p)));
  let v = vals[0];
  for (let i = 1; i < vals.length; i++)
    v = parts[2 * i - 1] === "*" ? v * vals[i] : v / vals[i];
  return sign * v;
}
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const conj = (a) => [a[0], -a[1]];
/** U rho U^dagger, every product in api/bloch.py's order */
function rhoGate(r, m) {
  const c = [r.re, r.im], cc = [r.re, -r.im], p0 = [r.p0, 0], p1 = [r.p1, 0];
  const m00 = add(mul(m[0][0], p0), mul(m[0][1], cc)), m01 = add(mul(m[0][0], c), mul(m[0][1], p1));
  const m10 = add(mul(m[1][0], p0), mul(m[1][1], cc)), m11 = add(mul(m[1][0], c), mul(m[1][1], p1));
  const r00 = add(mul(m00, conj(m[0][0])), mul(m01, conj(m[0][1])));
  const r01 = add(mul(m00, conj(m[1][0])), mul(m01, conj(m[1][1])));
  const r11 = add(mul(m10, conj(m[1][0])), mul(m11, conj(m[1][1])));
  return { p0: r00[0], p1: r11[0], re: r01[0], im: r01[1] };
}
function step(line, op, r, amps, vec) {
  const [x, y, z] = vec ?? [2 * r.re, -2 * r.im, r.p0 - r.p1];
  const length = Math.sqrt(x * x + y * y + z * z), flat = Math.sqrt(x * x + y * y);
  return { line, op, mixed: amps === null, amplitudes: amps, probabilities: [r.p0, r.p1], bloch: [x, y, z], length,
    theta: length > 1e-12 ? Math.acos(Math.max(-1, Math.min(1, z / length))) : null, phi: flat > 1e-12 ? Math.atan2(y, x) : null };
}
export function readBloch(text, sim = simulate) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out = { kind: "bloch", title: "", ok: true, poles: ["0", "1"], steps: [], remarks: [], problems: [] };
  const say = (line, code, data = {}) => out.problems.push({ line, code, data: { line, ...data } });
  let titled = false, start = [], startLine = 0, ops = [], startSeen = false, polesLine = 0;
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
    const toks = s.split(/\s+/), name = toks[0].toLowerCase(), args = toks.slice(1);
    if (name === "poles") {
      // the names of the two states, before start and any gate; a refused poles line leaves them 0 and 1
      if (ops.length || startSeen)
        say(line, "polesLate");
      else if (polesLine)
        say(line, "polesTwice", { first: polesLine });
      else if (args.length !== 2 || !args.every((a) => POLE.test(a)))
        say(line, "poles");
      else if (args[0] === args[1])
        say(line, "polesSame", { name: args[0] });
      else {
        out.poles = [args[0], args[1]];
        polesLine = line;
      }
      continue;
    }
    if (name === "start") {
      startSeen = true;
      if (ops.length)
        say(line, "startLate");
      else if (startLine)
        say(line, "startTwice", { first: startLine });
      else if (args.length === 1 && args[0] === "0")
        startLine = line;
      else if (args.length === 1 && args[0] === "1") {
        start = ["x 0"];
        startLine = line;
      }
      else if (args.length === 2) {
        start = [`ry 0 ${args[0]}`, `phase 0 ${args[1]}`];
        startLine = line;
      }
      else
        say(line, "start");
      continue;
    }
    if (name === "dephase" || name === "relax") {
      if (args.length !== 1 || !P.test(args[0])) {
        say(line, "channel", { name });
        continue;
      }
      ops.push({ line, op: s, channel: name, p: Number(args[0]) });
      continue;
    }
    if (MANY.includes(name)) {
      say(line, "one", { name });
      continue;
    }
    if (FIXED[name] || ROTATIONS.includes(name)) {
      const want = ROTATIONS.includes(name) ? 2 : 1;
      let circ;
      if (args.length === want - 1)
        circ = [name, "0", ...args].join(" ");
      else {
        if (args.length && /^[0-9]{1,6}$/.test(args[0]) && Number(args[0]) !== 0) {
          say(line, "qubit", { q: args[0] });
          continue;
        }
        circ = [name, ...args].join(" ");
      }
      ops.push({ line, op: s, gate: name, circuit: circ });
      continue;
    }
    say(line, "line", { text: s });
  }
  if (!titled)
    say(0, "empty");
  const gates = ops.filter((o) => "gate" in o);
  const circuit = ["qubits 1", ...start, ...gates.map((o) => o.circuit)];
  const where = [0, ...start.map(() => startLine), ...gates.map((o) => o.line)];
  let upto = lines.length + 1;
  const whole = sim(circuit.join("\n"));
  if (!whole.ok) {
    const m = LINE.exec(whole.error), k = m ? Number(m[1]) : 0;
    upto = k >= 1 && k <= where.length ? where[k - 1] : 0;
    say(upto, "circuit", { text: m ? whole.error.replace(LINE, "") : whole.error });
  }
  if (upto === startLine && startLine)
    start = [];
  ops = ops.filter((o) => o.line < upto);
  const run = (c) => {
    const r = sim(["qubits 1", ...c].join("\n"));
    if (!r.ok)
      throw new Error(r.error);
    return r.a;
  };
  const first = run(start);
  let amps = first.amplitudes;
  let r = { p0: first.probabilities[0], p1: first.probabilities[1], re: 0, im: 0 };
  out.steps.push(step(startLine, "start", r, amps, first.bloch[0]));
  const done = [...start];
  for (const o of ops) {
    if ("gate" in o && amps !== null) {
      done.push(o.circuit);
      const got = run(done);
      amps = got.amplitudes;
      r = { p0: got.probabilities[0], p1: got.probabilities[1], re: 0, im: 0 };
      out.steps.push(step(o.line, o.op, r, amps, got.bloch[0]));
      continue;
    }
    if (amps !== null) {
      const [[ar, ai], [br, bi]] = amps;
      r = { p0: ar * ar + ai * ai, p1: br * br + bi * bi, re: ar * br + ai * bi, im: ai * br - ar * bi };
      amps = null;
    }
    if ("gate" in o) {
      const t = o.circuit.split(/\s+/);
      r = rhoGate(r, FIXED[t[0]] ?? rotation(t[0], angle(t[2])));
    }
    else if (o.channel === "dephase") {
      const k = 1 - o.p;
      r = { ...r, re: r.re * k, im: r.im * k };
    }
    else {
      const k = 1 - o.p, q = Math.sqrt(1 - o.p);
      r = { p0: r.p0 + o.p * r.p1, p1: k * r.p1, re: r.re * q, im: r.im * q };
    }
    out.steps.push(step(o.line, o.op, r, null));
  }
  out.problems.sort((a, b) => a.line - b.line);
  out.ok = out.problems.length === 0;
  return out;
}
/** a gate's turn of the sphere: its axis and angle (a gate is a rotation, up to a phase the sphere cannot see) */
export function turnOf(line) {
  const t = line.trim().toLowerCase().split(/\s+/), a = ROTATIONS.includes(t[0]) ? angle(t[t.length - 1]) : 0, h = Math.SQRT1_2;
  const AXIS = {
    x: [[1, 0, 0], Math.PI], y: [[0, 1, 0], Math.PI], z: [[0, 0, 1], Math.PI], h: [[h, 0, h], Math.PI],
    s: [[0, 0, 1], Math.PI / 2], sdg: [[0, 0, 1], -Math.PI / 2], t: [[0, 0, 1], Math.PI / 4], tdg: [[0, 0, 1], -Math.PI / 4],
    rx: [[1, 0, 0], a], ry: [[0, 1, 0], a], rz: [[0, 0, 1], a], phase: [[0, 0, 1], a],
  };
  const g = AXIS[t[0]];
  return g ? { axis: g[0], angle: g[1] } : null;
}
/** v turned about the unit axis k by a (Rodrigues) */
export function turn(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d * (1 - c));
}
