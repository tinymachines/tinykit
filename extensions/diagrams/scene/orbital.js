// The orbital pictures as scenes (tinykit #17): a reading in, its scenes out, for the vector layer to draw on a page
// (toNodes, with each density painted into a canvas under its marks), as a file (toSVG, the density a PNG inside it)
// or as coordinates (toPoints). No DOM: a server draws them. What they draw is tc-orbital.js's pictures as they were
// ported from mathematics' OrbitalOut.tsx: a hydrogen state's density on a plane through the nucleus, its sign in two
// colours, its nodes over it where the function is zero; a pair in a box, with the diagonal where the two are in the
// same place; the chance of each distance. The captions and the list around the pictures stay the element's.
import { radial, angular, pairPsi } from "../read/orbital.js";

const LETTER = "spdfghi";
export const nameOf = (hy) => `${hy.n}${LETTER[hy.l]}`;
export const span = (hy) => 2 * hy.n * hy.n + 3;
/** a density's side in pixels */
export const PX = 220;
/** the density's colours: the sign's two, from the ground up */
const RAMP = { plus: ["--brand", "#2f55a4"], minus: ["--c2", "#b8741a"], ground: ["--ground", "#f6f7f9"] };

/** What the pictures say in words (the element lists them too and names each picture by them), in t's language. */
export const says = (t) => ({
  h: (hy) => t("dg.orbital.h", { name: nameOf(hy), n: hy.n, l: hy.l, m: hy.m, e: hy.energy_ev.toFixed(3) }),
  nodes: (hy) => t("dg.orbital.nodes", { r: hy.radial_nodes, a: hy.angular_nodes, cr: hy.counted_radial, ca: hy.counted_angular }),
  peak: (hy) => t("dg.orbital.peak", { r: hy.most_likely_r.toFixed(3), i: hy.integral.toFixed(4) }),
  pair: (p) => t(`dg.orbital.${p.symmetry}`, { a: p.a, b: p.b, diag: p.diagonal.toFixed(4), near: (p.near * 100).toFixed(1), apart: (p.near_distinguishable * 100).toFixed(1), i: p.integral.toFixed(4) }),
});

/** a signed field f(u, v) on the unit square (v up) as a raster PX by PX, row by row from the top */
function raster(f) {
  const values = new Array(PX * PX);
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) values[j * PX + i] = f((i + 0.5) / PX, 1 - (j + 0.5) / PX);
  return { box: [0, 0, 1, 1], cols: PX, rows: PX, values, ramp: RAMP };
}
/** a field's scene: its density as a raster, and its marks over it, on the unit square stretched to its box */
const field = (f, marks) => ({ w: 1, h: 1, aspect: "none", hidden: true, items: [{ raster: raster(f) }, ...marks] });

/** A hydrogen state on the plane through the nucleus: x across, z up, from -L to L Bohr radii; on the left half the
 *  azimuth is pi, where cos(m phi) is (-1)^m. */
export function sliceScene(hy) {
  const L = span(hy), sign = hy.m % 2 ? -1 : 1;
  const f = (u, v) => {
    const x = (2 * u - 1) * L, z = (2 * v - 1) * L, r = Math.hypot(x, z);
    return radial(hy.n, hy.l, r) * angular(hy.l, hy.m, Math.atan2(Math.abs(x), z)) * (x < 0 ? sign : 1);
  };
  const U = (x) => 0.5 + x / (2 * L), V = (z) => 0.5 - z / (2 * L);
  return field(f, [
    ...hy.node_radii.map((r) => ({ class: "dg-node", ellipse: [0.5, 0.5, r / (2 * L), r / (2 * L)] })),
    ...hy.cone_angles_deg.map((a) => {
      const th = (a * Math.PI) / 180, dx = Math.sin(th) * 2 * L, dz = Math.cos(th) * 2 * L;
      return { class: "dg-node", line: [U(-dx), V(-dz), U(dx), V(dz)] };
    }),
    ...(hy.planes ? [{ class: "dg-node", line: [0.5, 0, 0.5, 1] }] : []),
  ]);
}
/** Two particles in a box: one's place across, the other's up, the diagonal where they are in the same place. */
export function pairScene(p) {
  return field((u, v) => pairPsi(p.a, p.b, p.symmetry === "symmetric", u, v), [{ class: "dg-diag", line: [0, 1, 1, 0] }]);
}
/** The chance of each distance, every hydrogen state on one axis, each one's most likely distance marked and named. */
export function radialScene(hs, label) {
  const W = 340, H = 170, P = 26, L = Math.max(...hs.map(span));
  const curves = hs.map((hy) => Array.from({ length: 301 }, (_, i) => { const r = (L * i) / 300; return [r, r * r * radial(hy.n, hy.l, r) ** 2]; }));
  const top = Math.max(...curves.flat().map(([, d]) => d)) || 1;
  const X = (r) => P + ((W - 2 * P) * r) / L, Y = (d) => H - P - ((H - 2 * P) * d) / top;
  return { w: W, h: H, class: "dg-radial", label, items: [
    { class: "axis", line: [P, H - P, W - P, H - P] },
    ...curves.map((c, k) => ({ class: `c${k % 3}`, polyline: c.map(([r, d]) => `${X(r).toFixed(1)},${Y(d).toFixed(1)}`).join(" ") })),
    ...hs.flatMap((hy, k) => hy.node_radii.map((r) => ({ class: `node c${k % 3}`, circle: [X(r), H - P, 4] }))),
    ...hs.map((hy, k) => ({ class: `peak c${k % 3}`, line: [X(hy.most_likely_r), P / 2, X(hy.most_likely_r), H - P] })),
    ...hs.map((hy, k) => ({ class: `c${k % 3}`, text: [nameOf(hy), " · ", hy.most_likely_r.toFixed(2), " a₀"], x: W - P, y: P / 2 + 12 + 16 * k, anchor: "end", face: "mono-600", size: 13 })),
    { class: "unit", text: ["r / a₀ → ", L], x: W - P, y: H - 6, anchor: "end", face: "mono", size: 13 },
  ] };
}

/** Every picture of a reading, in the order drawn: each hydrogen slice, each pair, then the radial chart. */
export function orbitalScenes(d, t) {
  const say = says(t), hs = d.items.filter((x) => x.type === "hydrogen"), ps = d.items.filter((x) => x.type === "pair");
  return [
    ...(d.view !== "radial" ? hs.map(sliceScene) : []),
    ...ps.map(pairScene),
    ...(d.view !== "slice" && hs.length ? [radialScene(hs, hs.map((hy) => `${say.h(hy)} ${say.peak(hy)}`).join(" "))] : []),
  ];
}
