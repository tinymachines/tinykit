// Ported from tinymachines/mathematics, src/diagrams/spacetime.ts at 043fb4f (tinykit #15): the types taken out, the comments
// kept. Until the switch in tinykit #15 is agreed, mathematics' copy is the source of truth and this one follows it;
// extensions/diagrams/fixture.json, taken from mathematics' API, holds the two to each other in TinyKit's check.
//
// The spacetime cell (docs/diagrams.md, section 5; issue 8): worldlines and light cones, flat or at a horizon.
// api/spacetime.py does the same for /api/v1/diagrams/spacetime, line for line, and the site check holds the two
// together: a change here lands there in the same commit.
//
// Flat (the default), time up, space across, light at 45 degrees (c = 1): event A 3,4; worldline twin 0,0 4,5 0,10
// (its proper time worked out); light from 0,0; cone 0,0; boost 0.6 (a second observer's axes, and each event's time
// and place for it).
// Schwarzschild (a line `schwarzschild`), the horizon at r = 2 (G = c = M = 1), up the ingoing Eddington-Finkelstein
// time: cones 1.2 2 3 5; light out from 2.5, light in from 4; fall from 6 (its own time to the horizon and the
// centre); hover at 3 (its clock's rate; refused inside); mass 10 suns (for the times in seconds).
export const GM_SUN_S = 4.925490947641267e-6;
const XT = /^(-?\d+(\.\d+)?),(-?\d+(\.\d+)?)$/;
const R = /^\d+(\.\d+)?$/;
const FLAT = ["event", "worldline", "light", "cone", "boost"], CURVED = ["cones", "fall", "hover", "mass"];
const xt = (tok) => { const m = XT.exec(tok.replace(/−/g, "-")); return m ? [Number(m[1]), Number(m[3])] : null; };
const rOf = (tok) => (tok !== undefined && R.test(tok) && Number(tok) > 0 ? Number(tok) : null);
/** A body dropped from rest at r0 > 2 (M = 1): its own time to the horizon and to the centre, in units of M. */
export function fallTimes(r0) {
  const k = (r0 / 2) * Math.sqrt(r0 / 2), eta = Math.acos(4 / r0 - 1);
  return [k * (eta + Math.sin(eta)), k * Math.PI];
}
/** Ingoing Eddington-Finkelstein time for outgoing light from r0 (at time 0) to reach r. */
export const outgoingT = (r0, r) => r - r0 + 4 * Math.log(Math.abs((r - 2) / (r0 - 2)));
export function readSpacetime(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out = { kind: "spacetime", title: "", ok: true, form: "flat", events: [], worldlines: [], lights: [], cones: [], boost: null, rays: [], falls: [], hovers: [],
    mass_suns: null, unit_s: null, remarks: [], problems: [] };
  const say = (line, code, data = {}) => out.problems.push({ line, code, data: { line, ...data } });
  let titled = false;
  const pending = [];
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
    if ((toks[0].toLowerCase() === "flat" || toks[0].toLowerCase() === "schwarzschild") && toks.length === 1) {
      out.form = toks[0].toLowerCase();
      continue;
    }
    pending.push([line, toks]);
  }
  const curved = out.form === "schwarzschild";
  for (const [line, toks] of pending) {
    const w = toks[0].toLowerCase();
    if (FLAT.includes(w) && curved && !(w === "light" && toks.length === 4 && (toks[1] === "out" || toks[1] === "in"))) {
      say(line, "flatOnly", { word: w });
      continue;
    }
    if (CURVED.includes(w) && !curved) {
      say(line, "curvedOnly", { word: w });
      continue;
    }
    if (w === "event") {
      const p = toks.length === 3 ? xt(toks[2]) : null;
      if (!p) {
        say(line, "event");
        continue;
      }
      out.events.push({ name: toks[1], line, x: p[0], t: p[1], t_boosted: null, x_boosted: null });
    }
    else if (w === "worldline") {
      const pts = toks.slice(2).map(xt);
      if (toks.length < 4 || pts.some((p) => p === null)) {
        say(line, "worldline");
        continue;
      }
      let tau = 0, bad = false;
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, t0] = pts[k], [x1, t1] = pts[k + 1], dx = x1 - x0, dt = t1 - t0;
        if (Math.abs(dx) >= Math.abs(dt) && dx !== 0) {
          say(line, "ftl", { name: toks[1], a: toks[2 + k], b: toks[3 + k] });
          bad = true;
          break;
        }
        if (dt <= 0) {
          say(line, "back", { name: toks[1], a: toks[2 + k], b: toks[3 + k] });
          bad = true;
          break;
        }
        tau += Math.sqrt(dt * dt - dx * dx);
      }
      if (bad)
        continue;
      out.worldlines.push({ name: toks[1], line, points: pts, proper_time: tau, coordinate_time: pts[pts.length - 1][1] - pts[0][1] });
    }
    else if (w === "light" && !curved) {
      const p = toks.length === 3 && toks[1] === "from" ? xt(toks[2]) : null;
      if (!p) {
        say(line, "light");
        continue;
      }
      out.lights.push({ line, x: p[0], t: p[1] });
    }
    else if (w === "cone") {
      const p = toks.length === 2 ? xt(toks[1]) : null;
      if (!p) {
        say(line, "cone");
        continue;
      }
      out.cones.push({ line, x: p[0], t: p[1] });
    }
    else if (w === "boost") {
      const v = toks.length === 2 && /^-?(0?\.\d+|0)$/.test(toks[1].replace(/−/g, "-")) ? Number(toks[1].replace(/−/g, "-")) : null;
      if (v === null) {
        say(line, "boost");
        continue;
      }
      out.boost = { line, v, gamma: 1 / Math.sqrt(1 - v * v) };
    }
    else if (w === "light") {
      const r = toks.length === 4 && toks[2] === "from" ? rOf(toks[3]) : null;
      if (r === null) {
        say(line, "ray");
        continue;
      }
      const ray = { line, dir: toks[1], from: r, centre_t: null, fate: "" };
      if (toks[1] === "in") {
        ray.fate = "centre";
        ray.centre_t = r;
      }
      else if (r > 2)
        ray.fate = "away";
      else if (r === 2)
        ray.fate = "stays";
      else {
        ray.fate = "centre";
        ray.centre_t = outgoingT(r, 0);
      }
      out.rays.push(ray);
    }
    else if (w === "cones") {
      const rs = toks.slice(1).map(rOf);
      if (!rs.length || rs.some((r) => r === null)) {
        say(line, "cones");
        continue;
      }
      for (const r of rs)
        out.cones.push({ line, r: r });
    }
    else if (w === "fall") {
      const r = toks.length === 3 && toks[1] === "from" ? rOf(toks[2]) : null;
      if (r === null) {
        say(line, "fall");
        continue;
      }
      if (r <= 2) {
        say(line, "inside", { what: "fall from", r: toks[2] });
        continue;
      }
      const [th, tc] = fallTimes(r);
      out.falls.push({ line, from: r, tau_horizon: th / 2, tau_centre: tc / 2 });
    }
    else if (w === "hover") {
      const r = toks.length === 3 && toks[1] === "at" ? rOf(toks[2]) : null;
      if (r === null) {
        say(line, "hover");
        continue;
      }
      if (r <= 2) {
        say(line, "inside", { what: "hover at", r: toks[2] });
        continue;
      }
      out.hovers.push({ line, at: r, rate: Math.sqrt(1 - 2 / r) });
    }
    else if (w === "mass") {
      const m = toks.length === 3 && (toks[2] === "suns" || toks[2] === "sun") && R.test(toks[1]) && Number(toks[1]) > 0 ? Number(toks[1]) : null;
      if (m === null) {
        say(line, "mass");
        continue;
      }
      out.mass_suns = m;
    }
    else
      say(line, "line", { text: toks.join(" ") });
  }
  if (curved) {
    out.unit_s = out.mass_suns ? 2 * GM_SUN_S * out.mass_suns : null;
    for (const f of out.falls) {
      f.tau_horizon_s = out.unit_s ? f.tau_horizon * out.unit_s : null;
      f.tau_centre_s = out.unit_s ? f.tau_centre * out.unit_s : null;
    }
  }
  const b = out.boost;
  for (const e of out.events) {
    e.t_boosted = b ? b.gamma * (e.t - b.v * e.x) : null;
    e.x_boosted = b ? b.gamma * (e.x - b.v * e.t) : null;
  }
  if (!titled)
    say(0, "empty");
  out.problems.sort((a, c) => a.line - c.line);
  out.ok = out.problems.length === 0;
  return out;
}
/** A body dropped from rest at r0, as the page draws it: [r, ingoing Eddington-Finkelstein time] from r0 to the centre,
*  on the cycloid r = (r0/2)(1 + cos eta), with dt/d eta = (E r dtau/d eta + 2 dr/d eta) / (r - 2), E = sqrt(1 - 2/r0). */
export function fallPath(r0, n = 400) {
  const E = Math.sqrt(1 - 2 / r0), k = (r0 / 2) * Math.sqrt(r0 / 2), h = Math.PI / n, out = [[r0, 0]];
  let t = 0;
  for (let i = 0; i < n; i++) {
    const eta = (i + 0.5) * h, r = (r0 / 2) * (1 + Math.cos(eta));
    const dtau = k * (1 + Math.cos(eta)), dr = -(r0 / 2) * Math.sin(eta);
    t += (h * (E * r * dtau + 2 * dr)) / (r - 2);
    out.push([(r0 / 2) * (1 + Math.cos((i + 1) * h)), t]);
  }
  return out;
}
