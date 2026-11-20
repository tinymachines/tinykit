// The bloch picture as a scene (tinykit #17): a reading, the step shown, how far along the arc into it, and the view,
// in; one scene out, for the vector layer to draw on a page (toNodes), as a file (toSVG) or as coordinates
// (toPoints). No DOM: a server draws it. What it draws is tc-bloch.js's sphere as it was ported from mathematics'
// BlochOut.tsx: the sphere turned to the view, its axes named for the states (the two poles by their names: poles A B,
// added 20 Nov), the point and the path it took, one arc a line of text. The steps, the buttons and the numbers
// around the picture stay the element's; a drag draws the scene again at the new view.
import { turn, turnOf } from "../read/bloch.js";

export const S = 320, C = 160, R = 112;
/** where the sphere is looked at from until a drag turns it */
export const VIEW = { yaw: -0.6, el: 0.35 };

/** The points of the path from one step to the next: a gate turns the sphere, a channel moves the point straight. */
export function arc(from, to, op, n = 24) {
  const g = turnOf(op);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push(g && g.angle !== 0 ? turn(from, g.axis, g.angle * f) : [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * f));
  }
  pts[n] = to;
  return pts;
}

/** The picture's name for a reader at step k: its title, the step, the two probabilities by the poles' names, and how
 *  far the point is from the centre, in t's language. */
export function blochLabel(d, k, t) {
  const s = d.steps[k], [a, b] = d.poles ?? ["0", "1"];
  return t("dg.bloch.figure", { title: d.title, step: k ? t("dg.bloch.after", { line: s.line, op: s.op }) : t("dg.bloch.atStart"),
    a, b, p0: (s.probabilities[0] * 100).toFixed(1), p1: (s.probabilities[1] * 100).toFixed(1), len: s.length.toFixed(3) });
}

/** The sphere at step k, prog of the way along the arc into it, turned to view: its scene, named for a reader by
 *  label (blochLabel's words, or none). */
export function blochScene(d, k, prog = 1, view = VIEW, label = null) {
  const P = (v) => {
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), ce = Math.cos(view.el), se = Math.sin(view.el);
    const x1 = v[0] * cy - v[1] * sy, y1 = v[0] * sy + v[1] * cy;
    return { x: C + R * y1, y: C - R * (-x1 * se + v[2] * ce), depth: x1 * ce + v[2] * se };
  };
  const paths = d.steps.slice(1).map((s, i) => arc(d.steps[i].bloch, s.bloch, s.op));
  const ring = (f) => Array.from({ length: 73 }, (_, i) => f((i / 72) * 2 * Math.PI));
  const seg = (pts, cls) => pts.slice(1).map((p, i) => {
    const a = P(pts[i]), b = P(p);
    return { class: `${cls}${(a.depth + b.depth) / 2 < 0 ? " back" : ""}`, line: [a.x, a.y, b.x, b.y] };
  });
  // the point: at step k, or part of the way along the arc into it
  const into = k > 0 ? paths[k - 1] : null;
  const shownPts = into ? into.slice(0, Math.max(1, Math.round(prog * (into.length - 1))) + 1) : null;
  const here = shownPts ? shownPts[shownPts.length - 1] : d.steps[0].bloch;
  const pt = P(here), o = P([0, 0, 0]);
  const [up, down] = d.poles ?? ["0", "1"];
  const axis = (v, name) => { const a = P(v), b = P(v.map((x) => x * 1.17)); return { a, b, name }; };
  const axes = [axis([0, 0, 1], `|${up}⟩`), axis([0, 0, -1], `|${down}⟩`), axis([1, 0, 0], "|+⟩"), axis([-1, 0, 0], "|−⟩"), axis([0, 1, 0], "|+i⟩"), axis([0, -1, 0], "|−i⟩")];
  const items = [
    { class: "dg-ball", circle: [C, C, R] },
    ...seg(ring((a) => [Math.cos(a), Math.sin(a), 0]), "dg-ring"),
    ...seg(ring((a) => [Math.sin(a), 0, Math.cos(a)]), "dg-ring faint"),
    ...seg(ring((a) => [0, Math.sin(a), Math.cos(a)]), "dg-ring faint"),
    ...axes.map((x) => ({ class: "dg-axis", g: [
      { line: [o.x, o.y, x.a.x, x.a.y] },
      { text: x.name, x: x.b.x, y: x.b.y + 5, anchor: "middle", face: "mono", size: 14 },
    ] })),
    ...paths.slice(0, Math.max(0, k - 1)).flatMap((pts) => seg(pts, "dg-path")),
    ...(shownPts ? seg(shownPts, "dg-path now") : []),
    { class: "dg-vec", line: [o.x, o.y, pt.x, pt.y] },
    { class: `dg-point${pt.depth < 0 ? " back" : ""}`, circle: [pt.x, pt.y, 7] },
  ];
  return { w: S, h: S, class: "dg-sphere", ...(label != null ? { label } : {}), items };
}
