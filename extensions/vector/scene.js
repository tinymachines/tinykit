// The vector layer (tinykit #17; in the kit since v0.3.207): one drawing, a scene, and three ways out of it. A scene is plain JSON (numbers,
// strings, arrays, objects; nothing else), small enough to write by hand and to send. The outputs:
//   toNodes(scene, doc)   live SVG nodes on a page (TinyKit's diagram elements; later the Cel Engine), built by the DOM
//   toSVG(scene, opts)    SVG as text with no DOM: a file, a server's picture, and through resvg a PNG
//   toPoints(scene)       coordinates alone: every mark with its group transforms applied, for a caller that draws by
//                         its own means and for a check on geometry
// Text is measured without a browser, from IBM Plex's own advance widths (./metrics.js, made from the kit's font
// files by the kit's scripts/vector-metrics.py), so a label sits in the same place on a page, in a file and on a server; place()
// moves labels off each other and off the marks by those measured boxes. A raster (a density, a picture of every
// point) is a grid of values and a colour ramp: on a page it is painted into a canvas under the picture (paint()), in a
// file it is a PNG inside it (png()). No DOM is touched except by toNodes and paint(). The README has the schema.
import METRICS from "./metrics.js";

export const SVG_NS = "http://www.w3.org/2000/svg";

/** An item's kind: the one key of these it has. */
const KINDS = ["g", "defs", "marker", "clip", "line", "path", "circle", "ellipse", "rect", "polyline", "text", "raster"];
export const kindOf = (item) => KINDS.find((k) => k in item) ?? null;
const TAG = { clip: "clipPath", raster: "image" };
const GEOMETRY = { line: ["x1", "y1", "x2", "y2"], circle: ["cx", "cy", "r"], ellipse: ["cx", "cy", "rx", "ry"], rect: ["x", "y", "width", "height"] };

/** a number or a string as an attribute's value: a number as JavaScript writes it, so every output agrees */
const val = (v) => String(v);
const kebab = (k) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** An item's transform as SVG writes it: translate(at), rotate(turn about pivot), scale, then translate(nudge). */
export function transformOf(item) {
  const t = [];
  if (item.at) t.push(`translate(${val(item.at[0])},${val(item.at[1])})`);
  if (item.turn != null) t.push(item.pivot ? `rotate(${val(item.turn)},${val(item.pivot[0])},${val(item.pivot[1])})` : `rotate(${val(item.turn)})`);
  if (item.scale != null) t.push(Array.isArray(item.scale) ? `scale(${val(item.scale[0])},${val(item.scale[1])})` : `scale(${val(item.scale)})`);
  if (item.nudge) t.push(`translate(${val(item.nudge[0])},${val(item.nudge[1])})`);
  return t.length ? t.join(" ") : null;
}

/** The attributes an item is drawn with, in one order, as [name, value] pairs: every output draws from this. Who it is
 *  first (id, class, data-*), then where it is (its geometry, its transform), then how it is drawn. */
export function attrsOf(item, k = kindOf(item)) {
  const a = [];
  const put = (n, v) => { if (v !== undefined && v !== null && v !== false) a.push([n, v === true ? "" : val(v)]); };
  if (item.id != null) put("id", item.id);
  if (item.class) put("class", item.class);
  for (const [n, v] of Object.entries(item.data ?? {})) put(`data-${n}`, v);
  if (GEOMETRY[k]) {
    const g = item[k];
    GEOMETRY[k].forEach((n, i) => { if (g[i] !== null && g[i] !== undefined) put(n, g[i]); });
    if (k === "rect" && item.r != null) put("rx", item.r);
  } else if (k === "path") put("d", item.path);
  else if (k === "polyline") put("points", typeof item.polyline === "string" ? item.polyline : item.polyline.map(([x, y]) => `${val(x)},${val(y)}`).join(" "));
  else if (k === "text") { put("x", item.x); put("y", item.y); put("dx", item.dx); put("dy", item.dy); put("text-anchor", item.anchor); }
  else if (k === "marker") {
    put("viewBox", item.box); if (item.ref) { put("refX", item.ref[0]); put("refY", item.ref[1]); }
    put("markerUnits", item.units); if (item.mark) { put("markerWidth", item.mark[0]); put("markerHeight", item.mark[1]); }
    put("orient", item.orient);
  } else if (k === "raster") {
    const r = item.raster;
    put("x", r.box[0]); put("y", r.box[1]); put("width", r.box[2]); put("height", r.box[3]); put("preserveAspectRatio", "none");
  }
  put("transform", transformOf(item));
  if (item.clipTo) put("clip-path", `url(#${item.clipTo})`);
  if (item.end) put("marker-end", `url(#${item.end})`);
  if (item.style) put("style", styleOf(item.style));
  for (const [n, v] of Object.entries(item.aria ?? {})) put(n === "role" ? "role" : `aria-${n}`, v);
  return a;
}
/** inline style as a browser writes it back: "stroke-width: 3; opacity: 0.9;" (a number is kept unitless) */
export const styleOf = (s) => Object.entries(s).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => `${kebab(k)}: ${val(v)};`).join(" ");

/** The root's attributes: its class, the viewBox, and what else the scene says of itself (label, size, aspect, style). */
export function rootAttrs(scene) {
  const a = [];
  if (scene.class) a.push(["class", scene.class]);
  a.push(["viewBox", `0 0 ${val(scene.w)} ${val(scene.h)}`]);
  if (scene.size) { a.push(["width", val(scene.w)], ["height", val(scene.h)]); }
  if (scene.aspect) a.push(["preserveAspectRatio", scene.aspect]);
  if (scene.label != null) a.push(["role", "img"], ["aria-label", scene.label]);
  if (scene.hidden) a.push(["aria-hidden", "true"]);
  if (scene.style) a.push(["style", styleOf(scene.style)]);
  return a;
}

/** A text item's runs: a string is one run; a run is a string or { t, class, shift: "sub" | "sup", bar, dy, size, face }.
 *  dy moves the run and what follows it down by that much (up when negative), as a tspan's dy; size is its size as a
 *  share of the item's, for measuring, where its class sets it on a page (a shift is 0.7 of it). */
export const runsOf = (item) => (Array.isArray(item.text) ? item.text : [item.text]).map((r) => (typeof r === "string" || typeof r === "number" ? { t: String(r) } : r));
/** a run's own attributes when it is a tspan, or null when it is plain text */
function runAttrs(r) {
  const a = [];
  if (r.class) a.push(["class", r.class]);
  if (r.dy != null) a.push(["dy", val(r.dy)]);
  if (r.shift) a.push(["baseline-shift", r.shift === "sub" ? "sub" : "super"], ["font-size", "70%"]);
  if (r.bar) a.push(["text-decoration", "overline"]);
  return a.length ? a : null;
}
const childrenOf = (item, k) => (k === "g" || k === "defs" || k === "marker" || k === "clip" ? item[k] : []);

// ---------------------------------------------------------------------------------------------------------------- nodes

/** Live SVG nodes for a scene: its <svg>, every item made by the DOM (a raster is left out: paint() fills a canvas the
 *  caller puts under the picture). ids, when given, is filled with each item's node by its id, so a caller that moves
 *  only transforms (an animator) changes one attribute and never builds again. */
export function toNodes(scene, doc = globalThis.document, ids = null) {
  const svg = doc.createElementNS(SVG_NS, "svg");
  for (const [n, v] of rootAttrs(scene)) svg.setAttribute(n, v);
  for (const it of scene.items) { const n = node(it, doc, ids); if (n) svg.append(n); }
  return svg;
}
/** one item's node, or null for a raster */
export function node(item, doc = globalThis.document, ids = null) {
  const k = kindOf(item);
  if (k === null) throw new TypeError(`vector: an item has none of ${KINDS.join(", ")}`);
  if (k === "raster") return null;
  const el = doc.createElementNS(SVG_NS, TAG[k] ?? k);
  for (const [n, v] of attrsOf(item, k)) el.setAttribute(n, v);
  if (k === "text") {
    for (const r of runsOf(item)) {
      const a = runAttrs(r);
      if (!a) { el.append(r.t); continue; }
      const ts = doc.createElementNS(SVG_NS, "tspan");
      for (const [n, v] of a) ts.setAttribute(n, v);
      ts.append(r.t);
      el.append(ts);
    }
  }
  for (const c of childrenOf(item, k)) { const n = node(c, doc, ids); if (n) el.append(n); }
  if (ids && item.id != null) ids.set(item.id, el);
  return el;
}

// ---------------------------------------------------------------------------------------------------------------- text

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");
const open = (tag, attrs) => `<${tag}${attrs.map(([n, v]) => ` ${n}="${escAttr(v)}"`).join("")}>`;

/** SVG as text, with no DOM; an element with nothing in it is closed in place (<path .../>). Options:
 *  - css: rules to put in a <style> inside (the kind's own drawing styles), for a picture with no page around it;
 *  - theme: { token: colour } to put in place of each var(--token, fallback) in css (a file has no page to ask); a token
 *    it does not name keeps its fallback;
 *  - fonts: @font-face rules to put first in the <style> (the kit's plexFaces(read, faces) gives them);
 *  - zlib: a function from bytes to zlib-wrapped deflate (node:zlib's deflateSync) for a raster's PNG; without it the
 *    PNG is stored, not compressed: correct, larger;
 *  - colours: { token: [r, g, b] } for a raster's ramp (with no page, its tokens' colours come from here or their
 *    fallbacks);
 *  - rasters: false leaves the rasters out, as toNodes does (a page paints them into a canvas under the picture), to
 *    compare the picture with a page's.
 *  With none of them it is the picture alone: the same elements and attributes toNodes makes. */
export function toSVG(scene, opts = {}) {
  const style = [opts.fonts ?? "", opts.css ? themed(opts.css, opts.theme ?? {}) : ""].join("");
  // the namespace after the class, as the kit's Feynman pictures have always been written (v0.3.207 held them byte for byte)
  const root = rootAttrs(scene), c = scene.class ? 1 : 0;
  const out = [open("svg", [...root.slice(0, c), ["xmlns", SVG_NS], ...root.slice(c)])];
  if (style) out.push(`<style>${style}</style>`);
  for (const it of scene.items) out.push(svgOf(it, opts));
  out.push("</svg>");
  return out.join("");
}
/** var(--name, fallback) in css, put as the theme's colour for name, or the fallback */
export function themed(css, theme) {
  return css.replace(/var\(--([\w-]+)(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (m, name, fb) => theme[name] ?? (fb !== undefined ? fb.trim() : m));
}
function svgOf(item, opts) {
  const k = kindOf(item);
  if (k === null) throw new TypeError(`vector: an item has none of ${KINDS.join(", ")}`);
  const attrs = attrsOf(item, k);
  if (k === "raster" && opts.rasters === false) return "";
  if (k === "raster") return `${open("image", [...attrs, ["href", `data:image/png;base64,${base64(png(item.raster, opts.colours ?? {}, opts.zlib))}`]]).slice(0, -1)}/>`;
  const tag = TAG[k] ?? k;
  let inner = "";
  if (k === "text") inner = runsOf(item).map((r) => { const a = runAttrs(r); return a ? `${open("tspan", a)}${esc(r.t)}</tspan>` : esc(r.t); }).join("");
  else inner = childrenOf(item, k).map((c) => svgOf(c, opts)).join("");
  return inner === "" ? `${open(tag, attrs).slice(0, -1)}/>` : `${open(tag, attrs)}${inner}</${tag}>`;
}

// ---------------------------------------------------------------------------------------------------------------- points

/** 2D affine matrices [a, b, c, d, e, f], as SVG's */
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
/** an item's own transform as a matrix, in the order transformOf writes it */
export function matrixOf(item) {
  let m = I;
  if (item.at) m = mul(m, [1, 0, 0, 1, item.at[0], item.at[1]]);
  if (item.turn != null) {
    const r = (item.turn * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), [px, py] = item.pivot ?? [0, 0];
    m = mul(m, [1, 0, 0, 1, px, py]); m = mul(m, [c, s, -s, c, 0, 0]); m = mul(m, [1, 0, 0, 1, -px, -py]);
  }
  if (item.scale != null) { const [sx, sy] = Array.isArray(item.scale) ? item.scale : [item.scale, item.scale]; m = mul(m, [sx, 0, 0, sy, 0, 0]); }
  if (item.nudge) m = mul(m, [1, 0, 0, 1, item.nudge[0], item.nudge[1]]);
  return m;
}

/** The points of a path's d: every end point and control point, absolute (M L H V C S Q T Z, either case; an arc gives
 *  its end point). */
export function pathPoints(d) {
  const pts = [], toks = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  const n = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0;
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    const C = cmd.toUpperCase(), rel = cmd !== C, k = n[C];
    if (k === undefined) throw new TypeError(`vector: a path command it does not read: ${cmd}`);
    if (C === "Z") { x = sx; y = sy; pts.push([x, y]); continue; }
    const a = toks.slice(i, i + k).map(Number); i += k;
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === "H") { x = a[0] + (rel ? x : 0); pts.push([x, y]); }
    else if (C === "V") { y = a[0] + (rel ? y : 0); pts.push([x, y]); }
    else if (C === "A") { x = a[5] + ox; y = a[6] + oy; pts.push([x, y]); }
    else { for (let j = 0; j < k; j += 2) pts.push([a[j] + ox, a[j + 1] + oy]); [x, y] = pts[pts.length - 1]; }
    if (C === "M") { sx = x; sy = y; if (cmd === "m") cmd = "l"; else cmd = "L"; }
  }
  return pts;
}

/** Coordinates alone: one entry a mark, { kind, id, class, points } in scene units with every group's transform
 *  applied; a circle or ellipse also gives its centre and radii, a text its measured box's four corners (and its
 *  runs), a raster its box's. */
export function toPoints(scene) {
  const out = [];
  const walk = (items, m) => {
    for (const it of items) {
      const k = kindOf(it), mm = mul(m, matrixOf(it));
      if (k === "defs" || k === "marker" || k === "clip") continue;   // drawn only where something uses them
      if (k === "g") { walk(it.g, mm); continue; }
      const e = { kind: k, id: it.id ?? null, class: it.class ?? null, points: [] };
      if (k === "line") e.points = [[it.line[0], it.line[1]], [it.line[2], it.line[3]]];
      else if (k === "polyline") e.points = typeof it.polyline === "string" ? it.polyline.trim().split(/\s+/).map((p) => p.split(",").map(Number)) : it.polyline;
      else if (k === "path") e.points = pathPoints(it.path);
      else if (k === "circle" || k === "ellipse") {
        const [cx, cy, rx, ry = rx] = it[k];
        e.centre = apply(mm, [cx, cy]); e.radii = [rx, ry];
        e.points = [[cx - rx, cy], [cx, cy - ry], [cx + rx, cy], [cx, cy + ry]];
      } else if (k === "rect") { const [x = 0, y = 0, w, h] = it.rect; e.points = [[x ?? 0, y ?? 0], [(x ?? 0) + w, y ?? 0], [(x ?? 0) + w, (y ?? 0) + h], [x ?? 0, (y ?? 0) + h]]; }
      else if (k === "raster") { const [x, y, w, h] = it.raster.box; e.points = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
      else if (k === "text") { const b = textBox(it); e.text = runsOf(it).map((r) => r.t).join(""); e.points = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]; }
      e.points = e.points.map((p) => apply(mm, p));
      out.push(e);
    }
  };
  walk(scene.items, I);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------- measure

/** The faces the metrics know: the kit's seven Plex faces, by the kit's names (lib/plex's FACES). */
export const FACES = Object.keys(METRICS.faces);
/** a character's advance in a face, in em, and the face it came from: the face's own, else Plex Math's (a font list
 *  names it after Plex, so a browser and resvg take a sign the face lacks from there), else null */
export function advance(ch, face) {
  const f = METRICS.faces[face];
  if (!f) throw new TypeError(`vector: no metrics for the face "${face}" (it has ${FACES.join(", ")})`);
  const w = f.fixed && f.has.includes(ch) ? f.fixed : f.w?.[ch];
  if (w !== undefined) return { em: w / METRICS.upm, face };
  const m = METRICS.faces.math.w[ch];
  return m !== undefined ? { em: m / METRICS.upm, face: "math" } : null;
}
/** How wide a label is and how far it reaches above and below its baseline, in px at size: each run's characters by
 *  its face's own advance widths (no kerning), a sub- or superscript at 0.7 of the size. missing lists the characters
 *  no face has, which a check refuses so nothing falls back unseen in a PNG. */
export function measure(runs, { face = "sans", size = 16 } = {}) {
  let width = 0;
  const missing = [], from = new Set();
  let up = METRICS.faces[face].asc, down = METRICS.faces[face].desc;
  let moved = 0;   // how far a run's dy has moved the baseline, in em, down
  for (const r0 of Array.isArray(runs) ? runs : [runs]) {
    const r = typeof r0 === "string" || typeof r0 === "number" ? { t: String(r0) } : r0;
    const s = r.size ?? (r.shift ? 0.7 : 1), rf = r.face ?? face;
    for (const ch of r.t) {
      const a = advance(ch, rf);
      if (!a) { missing.push(ch); continue; }
      width += a.em * size * s;
      from.add(a.face);
    }
    if (r.shift === "sup") up = Math.max(up, 0.33 + 0.7 * METRICS.faces[rf].asc);
    if (r.shift === "sub") down = Math.max(down, 0.2 + 0.7 * METRICS.faces[rf].desc);
    if (r.dy) { moved += r.dy / size; up = Math.max(up, s * METRICS.faces[rf].asc - moved); down = Math.max(down, s * METRICS.faces[rf].desc + moved); }
  }
  return { width, ascent: up * size, descent: down * size, missing, faces: [...from] };
}
/** A text item's box in its own coordinates (before its transform): x and y at its top left, by its anchor, from its
 *  face and size (sans 16 unless the item says). */
export function textBox(item) {
  const m = measure(runsOf(item), { face: item.face ?? "sans", size: item.size ?? 16 });
  const x0 = (item.x ?? 0) + (item.dx ?? 0), y0 = (item.y ?? 0) + (item.dy ?? 0);
  const x = item.anchor === "middle" ? x0 - m.width / 2 : item.anchor === "end" ? x0 - m.width : x0;
  return { x, y: y0 - m.ascent, w: m.width, h: m.ascent + m.descent };
}

// ---------------------------------------------------------------------------------------------------------------- place

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** how much of a segment [x1, y1, x2, y2] lies inside a box, as a length */
function cut(b, [x1, y1, x2, y2]) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - b.x], [dx, b.x + b.w - x1], [-dy, y1 - b.y], [dy, b.y + b.h - y1]]) {
    if (p === 0) { if (q < 0) return 0; continue; }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    if (t0 > t1) return 0;
  }
  return (t1 - t0) * Math.hypot(dx, dy);
}
/** a segment in a turned label's own frame: moved by -at, turned by -turn degrees */
function intoFrame([x1, y1, x2, y2], { at, turn }) {
  const r = (-turn * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const f = (x, y) => [c * (x - at[0]) - s * (y - at[1]), s * (x - at[0]) + c * (y - at[1])];
  return [...f(x1, y1), ...f(x2, y2)];
}
/** Labels placed off each other and off the marks. labels: [{ at: [[x, y], ...] candidate boxes' top-left corners in
 *  order of preference, w, h }], or [{ boxes: [{ x, y, w, h }, ...] }] when the candidates differ in size (a label
 *  turned along a slanting line). A candidate turned with its line may also give frame: { at, turn } and local: its box
 *  in that frame, so the marks' lines are tested against the label as drawn and not its upright bounding box; marks: { boxes: [{ x, y, w, h }], segments: [[x1, y1, x2, y2]] }; within: a box the
 *  labels should stay inside. In order, each label takes its first candidate that touches nothing already there (the
 *  marks, the labels placed before it, the edge); when every candidate touches something it takes the one that touches
 *  least. Gives each label's chosen index and box, and whether it is clear. */
export function place(labels, marks = {}, { within = null, pad = 1 } = {}) {
  const placed = [], boxes = marks.boxes ?? [], segs = marks.segments ?? [];
  return labels.map((l) => {
    let best = null;
    (l.boxes ?? l.at.map(([x, y]) => ({ x, y, w: l.w, h: l.h }))).forEach((o, i) => {
      const b = { x: o.x - pad, y: o.y - pad, w: o.w + 2 * pad, h: o.h + 2 * pad };
      const lb = o.local && { x: o.local.x - pad, y: o.local.y - pad, w: o.local.w + 2 * pad, h: o.local.h + 2 * pad };
      const crossed = segs.reduce((s, g) => s + 4 * (o.frame ? cut(lb, intoFrame(g, o.frame)) : cut(b, g)), 0);
      let cost = boxes.reduce((s, x) => s + overlap(b, x), 0) + placed.reduce((s, x) => s + overlap(b, x), 0) + crossed;
      if (within) cost += b.w * b.h - overlap(b, within);
      if (!best || cost < best.cost - 1e-9) best = { i, cost, box: o };
    });
    placed.push(best.box);
    return { index: best.i, box: best.box, clear: best.cost < 1e-9 };
  });
}

// ---------------------------------------------------------------------------------------------------------------- raster

/** A ramp's colours: each token's from colours ({ token: [r, g, b] }), else its fallback. */
const rgbOf = (hex) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const rampColours = (raster, colours = {}) => Object.fromEntries(Object.entries(raster.ramp).map(([k, [token, fb]]) => [k, colours[token] ?? rgbOf(fb)]));
/** A raster's pixels, RGBA, row by row from the top. The "signed" ramp (the only one in v1): |v|^2 brightened by a
 *  square root, from the ground colour toward plus where v >= 0 and toward minus where v < 0. */
export function pixels(raster, colours = {}) {
  const { cols, rows, values } = raster, c = rampColours(raster, colours), n = cols * rows, out = new Uint8ClampedArray(4 * n);
  let top = 0;
  for (let k = 0; k < n; k++) top = Math.max(top, values[k] * values[k]);
  for (let k = 0; k < n; k++) {
    const w = top ? Math.sqrt((values[k] * values[k]) / top) : 0, to = values[k] >= 0 ? c.plus : c.minus;
    for (let ch = 0; ch < 3; ch++) out[4 * k + ch] = Math.round(c.ground[ch] + (to[ch] - c.ground[ch]) * w);
    out[4 * k + 3] = 255;
  }
  return out;
}
/** Paint a raster into a canvas on a page, its colours from the page's tokens as the canvas sees them. */
export function paint(canvas, raster) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = raster.cols;
  canvas.height = raster.rows;
  const colours = {};
  for (const [token, fb] of Object.values(raster.ramp)) colours[token] = tokenColour(canvas, token, fb);
  const img = ctx.createImageData(raster.cols, raster.rows);
  img.data.set(pixels(raster, colours));
  ctx.putImageData(img, 0, 0);
  canvas.dataset.painted = "1";
}
/** a token's colour where an element is, as [r, g, b] */
export function tokenColour(el, name, fallback) {
  const probe = el.ownerDocument.createElement("span");
  probe.style.color = `var(${name}, ${fallback})`;
  el.appendChild(probe);
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(probe).color);
  probe.remove();
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [128, 128, 128];
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** zlib with stored (uncompressed) blocks: what png() uses when it is not handed a deflate */
function stored(b) {
  const blocks = Math.max(1, Math.ceil(b.length / 65535)), out = new Uint8Array(2 + b.length + 5 * blocks + 4);
  out[0] = 0x78; out[1] = 0x01;
  let o = 2, a = 1, s = 0;
  for (let i = 0; i < blocks; i++) {
    const part = b.subarray(i * 65535, (i + 1) * 65535), last = i === blocks - 1 ? 1 : 0;
    out[o++] = last; out[o++] = part.length & 255; out[o++] = part.length >> 8; out[o++] = ~part.length & 255; out[o++] = (~part.length >> 8) & 255;
    out.set(part, o); o += part.length;
  }
  for (const x of b) { a = (a + x) % 65521; s = (s + a) % 65521; }
  out[o++] = s >> 8; out[o++] = s & 255; out[o++] = a >> 8; out[o++] = a & 255;
  return out;
}
/** A raster as a PNG file's bytes (RGB, 8 bits). zlib: a function from bytes to zlib-wrapped deflate; without one the
 *  data is stored, not compressed. */
export function png(raster, colours = {}, zlib = stored) {
  const { cols, rows } = raster, px = pixels(raster, colours), raw = new Uint8Array(rows * (1 + 3 * cols));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (let ch = 0; ch < 3; ch++) raw[y * (1 + 3 * cols) + 1 + 3 * x + ch] = px[4 * (y * cols + x) + ch];
  const chunk = (type, data) => {
    const c = new Uint8Array(12 + data.length), v = new DataView(c.buffer);
    v.setUint32(0, data.length); for (let i = 0; i < 4; i++) c[4 + i] = type.charCodeAt(i);
    c.set(data, 8); v.setUint32(8 + data.length, crc32(c.subarray(4, 8 + data.length)));
    return c;
  };
  const ihdr = new Uint8Array(13), hv = new DataView(ihdr.buffer);
  hv.setUint32(0, cols); hv.setUint32(4, rows); ihdr[8] = 8; ihdr[9] = 2;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", new Uint8Array(zlib(raw))), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function base64(b) {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
