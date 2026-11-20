// A one-qubit circuit simulator for the bloch reading (tinykit #15): tinymachines/mathematics' api/quantum.py at 043fb4f,
// cut to what a sphere can show. Mathematics' page runs its engine (engine/src/quantum.rs, wasm) here; an extension
// cannot load it, so this carries the same matrices, applied in the same order, and the same refusals in the same words.
// TinyKit's check holds the answers to mathematics' API (extensions/diagrams/fixture.json).
//
//   qubits 1          the register's size; the bloch reading always says 1
//   h 0               x y z h s t sdg tdg on qubit 0
//   rx 0 pi/2         rx ry rz phase with an angle: a number, pi, or forms like pi/4 and -2*pi/3
//
// simulate(text) answers { ok: true, a: { amplitudes, probabilities, bloch } } or { ok: false, error } with the words
// the circuit language uses ("Line 3: ...").

const MAX_QUBITS = 1;
const MAX_GATES = 200;
const MAX_TEXT = 4000;
const GATES = "x, y, z, h, s, t, sdg, tdg, rx, ry, rz, phase, cx, cz, swap, oracle, diffuse, grover";

const R2 = 1 / Math.sqrt(2);
const ONE = [1, 0], ZERO = [0, 0], I = [0, 1], MI = [0, -1];
export const FIXED = {
  x: [[ZERO, ONE], [ONE, ZERO]],
  y: [[ZERO, MI], [I, ZERO]],
  z: [[ONE, ZERO], [ZERO, [-1, 0]]],
  h: [[[R2, 0], [R2, 0]], [[R2, 0], [-R2, 0]]],
  s: [[ONE, ZERO], [ZERO, I]],
  sdg: [[ONE, ZERO], [ZERO, MI]],
  t: [[ONE, ZERO], [ZERO, [R2, R2]]],
  tdg: [[ONE, ZERO], [ZERO, [R2, -R2]]],
};
export const ROTATIONS = ["rx", "ry", "rz", "phase"];
const TWO = ["cx", "cnot", "cz", "swap"];

export function rotation(name, a) {
  const c = Math.cos(a / 2), s = Math.sin(a / 2);
  if (name === "rx") return [[[c, 0], [0, -s]], [[0, -s], [c, 0]]];
  if (name === "ry") return [[[c, 0], [-s, 0]], [[s, 0], [c, 0]]];
  if (name === "rz") return [[[c, -s], ZERO], [ZERO, [c, s]]];
  return [[ONE, ZERO], [ZERO, [Math.cos(a), Math.sin(a)]]];
}

class CircuitError extends Error {}
/** Python's repr of a plain string, as the circuit language's words quote a token */
const repr = (s) => (s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`);
const NUMBER = /^[0-9]+(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?$/;
const thousands = (n) => n.toLocaleString("en-US");

/** A number, pi, or a product and quotient of them with a sign in front: pi/4, -2*pi/3, 0.25. */
export function angle(tok, line) {
  const bad = () => new CircuitError(`Line ${line}: cannot read the angle ${repr(tok)}. Write a number, pi, or forms like pi/4 and -2*pi/3.`);
  let sign = 1, body = tok;
  if (body && "+-".includes(body[0])) { sign = body[0] === "-" ? -1 : 1; body = body.slice(1); }
  const parts = body.split(/([*/])/), vals = [];
  for (let i = 0; i < parts.length; i += 2) {
    const p = parts[i];
    if (p === "pi") vals.push(Math.PI);
    else if (NUMBER.test(p)) vals.push(Number(p));
    else throw bad();
  }
  let v = vals[0];
  for (let i = 1; i < vals.length; i++) {
    if (parts[2 * i - 1] === "*") v = v * vals[i];
    else { if (vals[i] === 0) throw bad(); v = v / vals[i]; }
  }
  return sign * v;
}
const whole = (tok) => (/^[0-9]{1,6}$/.test(tok) ? Number(tok) : null);

/** The register's size and the gates, refused in words with the line, as api/quantum.py's parse(). */
function parse(text, maxQubits = MAX_QUBITS) {
  const tooLong = `A circuit may be ${thousands(MAX_TEXT)} characters and ${MAX_GATES} gates at most.`;
  if (text.length > MAX_TEXT) throw new CircuitError(tooLong);
  let declared = null, need = 0, highest = -1;
  const gates = [];
  text.split("\n").forEach((raw, i) => {
    const k = i + 1, toks = raw.split("#")[0].split(/\s+/).filter(Boolean);
    if (!toks.length) return;
    const name = toks[0].toLowerCase(), args = toks.slice(1);
    if (name === "qubits") {
      if (gates.length || declared !== null) throw new CircuitError(`Line ${k}: qubits goes on the first line.`);
      const n = args.length === 1 ? whole(args[0]) : null;
      if (n === null || !(n >= 1 && n <= maxQubits)) throw new CircuitError(`Line ${k}: qubits takes a number from 1 to ${maxQubits}.`);
      declared = n;
      return;
    }
    const qubit = (tok) => { const q = whole(tok); if (q === null) throw new CircuitError(`Line ${k}: ${repr(tok)} is not a qubit. Qubits are numbered from 0.`); return q; };
    if (FIXED[name] || ROTATIONS.includes(name)) {
      const want = ROTATIONS.includes(name) ? 2 : 1;
      if (args.length !== want) throw new CircuitError(`Line ${k}: ${name} takes ${want === 2 ? "a qubit and an angle" : "one qubit"}.`);
      const q = qubit(args[0]);
      gates.push({ name, qs: [q], arg: want === 2 ? angle(args[1], k) : null, k });
      highest = Math.max(highest, q);
    } else if (TWO.includes(name)) {
      if (args.length !== 2) throw new CircuitError(`Line ${k}: ${name} takes two qubits${name === "cx" || name === "cnot" ? ", the control first" : ""}.`);
      const a = qubit(args[0]), b = qubit(args[1]);
      if (a === b) throw new CircuitError(`Line ${k}: ${name} needs two different qubits.`);
      gates.push({ name, qs: [a, b], arg: null, k });
      highest = Math.max(highest, a, b);
    } else if (name === "oracle" || name === "grover") {
      const m = args.length === 1 ? whole(args[0]) : null;
      if (m === null) throw new CircuitError(`Line ${k}: ${name} takes the basis state it marks, a whole number such as 5.`);
      gates.push({ name, qs: [], arg: m, k });
      need = Math.max(need, m === 0 ? 0 : Math.floor(Math.log2(m)) + 1);
    } else if (name === "diffuse") {
      if (args.length) throw new CircuitError(`Line ${k}: diffuse takes nothing: it acts on the whole register.`);
      gates.push({ name, qs: [], arg: null, k });
    } else throw new CircuitError(`Line ${k}: no gate called ${repr(name)}. The gates are ${GATES}.`);
    if (gates.length > MAX_GATES) throw new CircuitError(tooLong);
  });
  if (!gates.length && declared === null) throw new CircuitError("Give a circuit, one gate per line, such as h 0 then cx 0 1.");
  const n = declared !== null ? declared : Math.max(highest + 1, need);
  if (n === 0) throw new CircuitError("Name the register's size first, as in qubits 3, when no gate names a qubit.");
  if (n > maxQubits) throw new CircuitError(`This simulator holds up to ${maxQubits} qubits (${thousands(2 ** maxQubits)} amplitudes), and the circuit names ${n}.`);
  for (const g of gates) {
    for (const q of g.qs) if (q >= n) throw new CircuitError(`Line ${g.k}: qubit ${q} is past the register's ${n}.`);
    if ((g.name === "oracle" || g.name === "grover") && g.arg >= 2 ** n) throw new CircuitError(`Line ${g.k}: the basis state ${g.arg} is past the register's ${thousands(2 ** n)} states.`);
  }
  return { n, gates };
}

export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

/** a 2x2 matrix on qubit 0 of one qubit: every product and sum in api/quantum.py's apply1 order */
function apply1(re, im, m) {
  const u0 = [re[0], im[0]], u1 = [re[1], im[1]];
  const a = cmul(m[0][0], u0), b = cmul(m[0][1], u1), c = cmul(m[1][0], u0), d = cmul(m[1][1], u1);
  re[0] = a[0] + b[0]; im[0] = a[1] + b[1];
  re[1] = c[0] + d[0]; im[1] = c[1] + d[1];
}

/** Run a one-qubit circuit: { ok, a: { amplitudes, probabilities, bloch } } or { ok: false, error }. */
export function simulate(text) {
  let parsed;
  try { parsed = parse(text); } catch (e) { if (e instanceof CircuitError) return { ok: false, error: e.message }; throw e; }
  const re = [1, 0], im = [0, 0];
  for (const g of parsed.gates) apply1(re, im, FIXED[g.name] ?? rotation(g.name, g.arg));
  const probabilities = [re[0] * re[0] + im[0] * im[0], re[1] * re[1] + im[1] * im[1]];
  // the Bloch vector from rho01 = a0 conj(a1), as api/quantum.py's bloch(): summed from zero, as it is there, so a
  // negative zero comes out positive and the angle phi keeps its sign (atan2(-0, -1) is -pi, atan2(0, -1) is pi)
  let p0 = 0, p1 = 0, xr = 0, xi = 0;
  p0 += probabilities[0]; p1 += probabilities[1];
  xr += re[0] * re[1] + im[0] * im[1];
  xi += im[0] * re[1] - re[0] * im[1];
  return { ok: true, a: { amplitudes: [[re[0], im[0]], [re[1], im[1]]], probabilities, bloch: [[2 * xr, -2 * xi, p0 - p1]] } };
}
