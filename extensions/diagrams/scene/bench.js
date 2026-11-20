// The bench picture as a scene (tinykit #17): a reading in, one scene out, for the vector layer to draw on a page
// (toNodes), as a file (toSVG) or as coordinates (toPoints). No DOM: a server draws it. What it draws is
// tc-bench.js's grid as it was ported from mathematics' BenchOut.tsx: the parts on their grid, every beam as bright as
// the light it carries (a dark one dashed), each detector's share beside its name. The sliders and the numbers around
// the picture stay the element's.
import { DIRS } from "../read/bench.js";

/** a share as a percentage, as the bench says it */
export const pc = (x) => `${(Math.abs(x) < 5e-13 ? 0 : x * 100).toFixed(1)}%`;

/** The picture's name for a reader: its title, each detector's share and what is lost, in t's language. */
export function benchLabel(d, t) {
  const lostAll = d.lost.blocked + d.lost.left + d.lost.absorbed + d.lost.looped;
  return t("dg.bench.figure", { title: d.title, shares: d.detectors.map((x) => t("dg.bench.share", { name: x.name, p: pc(x.share) })).join(", ") || t("dg.levels.none"), lost: pc(lostAll) });
}

/** The scene of a reading, or null when it has no parts to draw. */
export function benchScene(d, t) {
  if (!d.parts.length) return null;
  const xs = d.parts.map((p) => p.at[0]), ys = d.parts.map((p) => p.at[1]);
  const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, cols = Math.max(...xs) - x0 + 2, rows = Math.max(...ys) - y0 + 2;
  const c = Math.max(26, Math.min(44, 340 / cols)), W = cols * c, H = rows * c + 14;
  const X = (x) => (x - x0 + 0.5) * c, Y = (y) => (y - y0 + 0.5) * c + 14;
  const share = new Map(d.detectors.map((x) => [x.name, x.share]));
  const r = c * 0.36;
  const items = [
    ...Array.from({ length: cols * rows }, (_, i) => ({ class: "dg-dot", circle: [X(x0 + (i % cols)), Y(y0 + Math.floor(i / cols)), 1.2] })),
    ...d.beams.map((b) => {
      // a beam that leaves runs on to the edge of the drawing
      const e = b.to === null ? [b.end[0] + DIRS[b.dir][0] * 0.5, b.end[1] + DIRS[b.dir][1] * 0.5] : b.end;
      const dark = b.intensity < 1e-12;
      return { class: `dg-beam${dark ? " dark" : ""}`, line: [X(b.start[0]), Y(b.start[1]), X(e[0]), Y(e[1])], style: dark ? undefined : { strokeWidth: 1.5 + 4 * b.intensity, opacity: 0.35 + 0.65 * Math.min(1, b.intensity * 2) } };
    }),
    ...d.parts.map((p) => {
      const cx = X(p.at[0]), cy = Y(p.at[1]);
      const diag = p.slant === "\\" ? `M${cx - r},${cy - r}L${cx + r},${cy + r}` : `M${cx - r},${cy + r}L${cx + r},${cy - r}`;
      const shape = p.kind === "laser" ? [{ rect: [cx - r, cy - r * 0.7, 2 * r, 1.4 * r], r: 3 }, { class: "tip", path: `M${cx},${cy}l${DIRS[p.dir][0] * r * 1.3},${DIRS[p.dir][1] * r * 1.3}` }]
        : p.kind === "mirror" || p.kind === "splitter" ? [{ path: diag }]
          : p.kind === "plate" ? [{ rect: [cx - r * 0.75, cy - r * 0.75, 1.5 * r, 1.5 * r], r: 2 }]
            : p.kind === "detector" ? [{ circle: [cx, cy, r * 0.85] }]
              : [{ rect: [cx - r * 0.9, cy - r * 0.9, 1.8 * r, 1.8 * r] }];
      return { class: `dg-part ${p.kind}${p.block ? " block" : ""}`, g: [
        ...shape,
        { text: [p.name, share.has(p.name) ? ` ${pc(share.get(p.name))}` : ""], class: "dg-pname", x: cx, y: cy - r - 4, anchor: "middle", face: "mono-600", size: 12 },
      ] };
    }),
  ];
  return { w: W, h: H, class: "dg-grid", label: benchLabel(d, t), items };
}
