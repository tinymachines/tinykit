// The spacetime picture as a scene (tinykit #17): a reading in, one scene out, for the vector layer to draw on a page
// (toNodes), as a file (toSVG) or as coordinates (toPoints). No DOM: a server draws it. What it draws is
// tc-spacetime.js's picture as it was ported from mathematics' SpacetimeOut.tsx: time up, space across, light at 45
// degrees; flat (worldlines, events, light cones, a boost's axes) or at a horizon (falls, rays, hovers, the flashes a
// falling body sends out). The words around the picture (the title, the list, the problems) stay the element's.
import { fallPath, outgoingT } from "../read/spacetime.js";
import { si } from "../read/levels.js";

const f3 = (x) => x.toFixed(3);
const pts = (a) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** What a reading says in words, one line each: the worldlines' proper times, the boost and each event in it, the
 *  falls, the rays and the hovers. The element lists them under the picture, and the picture's name is made of them. */
export function spacetimeSays(d, t) {
  return [
    ...d.worldlines.map((w) => t("dg.spacetime.wl", { name: w.name, tau: w.proper_time.toFixed(3), t: w.coordinate_time.toFixed(3) })),
    ...(d.boost ? [t("dg.spacetime.boost", { v: d.boost.v, g: d.boost.gamma.toFixed(3) })] : []),
    ...(d.boost ? d.events.map((e) => t("dg.spacetime.ev", { name: e.name, t: f3(e.t_boosted), x: f3(e.x_boosted) })) : []),
    ...d.falls.map((f) => t("dg.spacetime.fall", { r: f.from, th: f3(f.tau_horizon), tc: f3(f.tau_centre) }) + (f.tau_horizon_s ? t("dg.spacetime.fallS", { m: d.mass_suns, ths: si(f.tau_horizon_s, "s"), tcs: si(f.tau_centre_s, "s") }) : "")),
    ...d.rays.map((r) => (r.fate === "away" ? t("dg.spacetime.rayAway", { r: r.from }) : r.fate === "stays" ? t("dg.spacetime.rayStays", { r: r.from }) : t("dg.spacetime.rayCentre", { dir: t(`dg.spacetime.dir.${r.dir}`), r: r.from, t: f3(r.centre_t) }))),
    ...d.hovers.map((hv) => t("dg.spacetime.hover", { r: hv.at, rate: f3(hv.rate) })),
  ];
}

/** The scene of a reading, its words (the cone's "future" and the rest, and the picture's name for a reader) in t's
 *  language. */
export function spacetimeScene(d, t) {
  const label = t("dg.spacetime.figure", { title: d.title, says: spacetimeSays(d, t).join(" ") || t("dg.levels.none") });
  return d.form === "flat" ? flat(d, t, label) : curved(d, t, label);
}

/** the root of either form: its size, its name, and every mark inside one group clipped to the picture */
const root = (W, H, label, id, items) => ({
  w: W, h: H, class: "dg-st", style: { maxWidth: `${W}px` }, label,
  items: [{ defs: [{ clip: [{ rect: [null, null, W, H] }], id }] }, { g: items, clipTo: id }],
});

function flat(d, t, label) {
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
  const lineTo = (x, tt, dx, dt, k) => ({ line: [X(x), Y(tt), X(x + dx * k), Y(tt + dt * k)] });
  const far = Math.max(x1 - x0, t1 - t0) * 2;
  const items = [
    { class: "dg-st-axis", g: [lineTo(x0, 0, 1, 0, far), lineTo(0, t0, 0, 1, far)] },
    ...d.cones.filter((c) => "x" in c).map((c) => ({ class: "dg-st-cone", g: [
      { class: "fill", path: `M${X(c.x)},${Y(c.t)}L${X(c.x - far)},${Y(c.t + far)}L${X(c.x + far)},${Y(c.t + far)}Z M${X(c.x)},${Y(c.t)}L${X(c.x - far)},${Y(c.t - far)}L${X(c.x + far)},${Y(c.t - far)}Z` },
      lineTo(c.x, c.t, 1, 1, far),
      lineTo(c.x, c.t, -1, 1, far),
      lineTo(c.x, c.t, 1, -1, far),
      lineTo(c.x, c.t, -1, -1, far),
      { text: t("dg.spacetime.future"), x: X(c.x), y: Y(c.t + 2), anchor: "middle", face: "sans-600", size: 13 },
      { text: t("dg.spacetime.past"), x: X(c.x), y: Y(c.t - 2) + 10, anchor: "middle", face: "sans-600", size: 13 },
      { text: t("dg.spacetime.elsewhere"), x: X(c.x + 2.2), y: Y(c.t) + 4, anchor: "middle", face: "sans-600", size: 13 },
    ] })),
    ...d.lights.map((l) => ({ class: "dg-st-light", g: [lineTo(l.x, l.t, 1, 1, far), lineTo(l.x, l.t, -1, 1, far)] })),
    ...(b ? [{ class: "dg-st-boost", g: [
      lineTo(0, 0, b.v, 1, far),
      lineTo(0, 0, -b.v, -1, far),
      lineTo(0, 0, 1, b.v, far),
      lineTo(0, 0, -1, -b.v, far),
      ...Array.from({ length: 21 }, (_, k) => k - 10).filter((k) => k).map((k) => ({ class: "same", g: [lineTo(0, k / b.gamma, 1, b.v, far), lineTo(0, k / b.gamma, -1, -b.v, far)] })),
      { text: "t′", x: X(b.v * (t1 - 0.6)), y: Y(t1 - 0.6), dx: 6, face: "mono-600", size: 14 },
      { text: "x′", x: X(x1 - 0.6), y: Y(b.v * (x1 - 0.6)), dy: -6, anchor: "end", face: "mono-600", size: 14 },
    ] }] : []),
    ...d.worldlines.map((w, i) => {
      const a = w.points[Math.floor((w.points.length - 1) / 2)], c = w.points[Math.ceil((w.points.length - 1) / 2)];
      const at = a === c ? a : [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      // on the right half the label reads leftward from the line, and each worldline's sits a line lower
      const right = X(at[0]) > W / 2;
      return { class: "dg-st-wl", g: [
        { polyline: pts(w.points.map(([x, tt]) => [X(x), Y(tt)])) },
        { text: [w.name, " · τ ", w.proper_time.toFixed(2)], x: X(at[0]), y: Y(at[1]), dx: right ? -8 : 8, dy: 4 + 16 * i, anchor: right ? "end" : "start", face: "mono-600", size: 13 },
      ] };
    }),
    ...d.events.map((e) => {
      const right = X(e.x) > W / 2;
      return { class: "dg-st-ev", g: [
        { circle: [X(e.x), Y(e.t), 5] },
        { text: [e.name, e.t_boosted !== null ? ` · t′ ${e.t_boosted.toFixed(2)}` : ""], x: X(e.x), y: Y(e.t), dx: right ? -8 : 8, dy: right ? -8 : 4, anchor: right ? "end" : "start", face: "mono-600", size: 13 },
      ] };
    }),
    { text: "x", class: "dg-st-unit", x: W - 4, y: Y(0) - 4, anchor: "end", face: "mono", size: 13 },
    { text: "t", class: "dg-st-unit", x: X(0) + 4, y: 12, face: "mono", size: 13 },
  ];
  return root(W, H, label, "dg-st-clip", items);
}

function curved(d, t, label) {
  const rs = [6, ...d.cones.map((c) => ("r" in c ? c.r : 0)), ...d.rays.map((r) => r.from), ...d.falls.map((f) => f.from), ...d.hovers.map((hv) => hv.at)];
  const rmax = Math.max(...rs) + 1.5;
  const paths = d.falls.map((f) => fallPath(f.from));
  const T0 = Math.min(30, Math.max(10, rmax, ...paths.map((p) => p[p.length - 1][1] + 1), ...d.rays.map((r) => (r.centre_t ?? 0) + 1)));
  const s = Math.min(320 / rmax, 520 / T0), W = rmax * s, H = T0 * s;
  const X = (r) => r * s, Y = (tt) => H - tt * s;
  const curve = (f, a, b, n = 120) => pts(Array.from({ length: n + 1 }, (_, i) => { const r = a + ((b - a) * i) / n; return [X(r), Y(f(r))]; }));
  const cone = (r, tt) => {
    const L = 0.7, n = Math.hypot(r - 2, r + 2), out = [((r - 2) / n) * L, ((r + 2) / n) * L], inn = [-L / Math.SQRT2, L / Math.SQRT2];
    return { class: "dg-st-cone", g: [
      { class: "fill", path: `M${X(r)},${Y(tt)}L${X(r + out[0])},${Y(tt + out[1])}L${X(r + inn[0])},${Y(tt + inn[1])}Z` },
      { line: [X(r), Y(tt), X(r + out[0]), Y(tt + out[1])] },
      { line: [X(r), Y(tt), X(r + inn[0]), Y(tt + inn[1])] },
    ] };
  };
  // flashes a falling body sends outward on its way down: from outside they get away, later and later; from inside, not
  const flashes = paths.flatMap((p, k) => [0.25, 0.5, 0.7, 0.8, 0.86, 0.92].map((q) => { const [r, tt] = p[Math.round(q * (p.length - 1))]; return { r, tt, k }; }));
  const items = [
    { class: "dg-st-inside", rect: [0, 0, X(2), H] },
    { class: "dg-st-horizon", line: [X(2), 0, X(2), H] },
    { class: "dg-st-centre", line: [1, 0, 1, H] },
    ...d.cones.flatMap((c) => ("r" in c ? [cone(c.r, T0 * 0.18), cone(c.r, T0 * 0.55)] : [])),
    ...d.hovers.map((hv) => ({ class: "dg-st-wl", line: [X(hv.at), 0, X(hv.at), H] })),
    ...flashes.map((f) => ({ class: "dg-st-flash", polyline: f.r > 2 ? curve((r) => f.tt + outgoingT(f.r, r), f.r, rmax) : curve((r) => f.tt + outgoingT(f.r, r), f.r, 0.001) })),
    ...d.rays.map((ray) => ({ class: "dg-st-light", polyline: ray.dir === "in" ? pts([[X(ray.from), Y(0)], [X(0), Y(ray.from)]])
      : ray.from === 2 ? pts([[X(2), Y(0)], [X(2), Y(T0)]]) : ray.from > 2 ? curve((r) => outgoingT(ray.from, r), ray.from, rmax) : curve((r) => outgoingT(ray.from, r), ray.from, 0.001) })),
    ...paths.map((p) => ({ class: "dg-st-wl fall", polyline: pts(p.map(([r, tt]) => [X(r), Y(tt)])) })),
    { text: t("dg.spacetime.horizon"), class: "dg-st-unit", x: X(2) + 4, y: 14, face: "mono", size: 13 },
    { text: t("dg.spacetime.centre"), class: "dg-st-unit", x: 6, y: H - 6, face: "mono", size: 13 },
    { text: ["r → ", Math.round(rmax)], class: "dg-st-unit", x: W - 4, y: H - 6, anchor: "end", face: "mono", size: 13 },
  ];
  return root(W, H, label, "dg-st-clip2", items);
}
