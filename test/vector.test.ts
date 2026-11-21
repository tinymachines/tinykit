// The vector layer's own tests (tinykit #17), the kit's test/vector.test.ts at v0.3.207 run on this copy, under bun with no browser: what each item writes, the transforms, the
// coordinates, the measures from Plex's widths, the placing, the raster's pixels and its PNG, the canonical form the
// picture fixture is held in. The kit's check runs them; TinyKit's, which keeps a copy of the layer held equal to this one, holds toNodes to toSVG in Chrome.
import { describe, expect, test } from "bun:test";
import { inflateSync, deflateSync } from "node:zlib";
import { advance, attrsOf, matrixOf, measure, pathPoints, pixels, place, png, textBox, themed, toPoints, toSVG, transformOf } from "../extensions/vector/scene.js";
import { differ, normal, parse } from "../extensions/vector/same.js";
import METRICS from "../extensions/vector/metrics.js";

const near = (a: number, b: number, e = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(e);

describe("a scene as SVG", () => {
  test("each kind writes its geometry, its class, its data and its transform", () => {
    expect(attrsOf({ line: [1, 2, 3, 4.5], class: "a b", data: { line: 3 } })).toEqual([["class", "a b"], ["data-line", "3"], ["x1", "1"], ["y1", "2"], ["x2", "3"], ["y2", "4.5"]]);
    expect(attrsOf({ rect: [null, null, 10, 20], r: 2 })).toEqual([["width", "10"], ["height", "20"], ["rx", "2"]]);
    expect(transformOf({ at: [5, 6], turn: -90, nudge: [0, -7] })).toBe("translate(5,6) rotate(-90) translate(0,-7)");
    expect(transformOf({ turn: 30, pivot: [1, 2], scale: [2, 3] })).toBe("rotate(30,1,2) scale(2,3)");
    expect(attrsOf({ path: "M0,0L1,1", end: "tip", clipTo: "c", style: { strokeWidth: 3.5, opacity: 1 } })).toEqual([["d", "M0,0L1,1"], ["clip-path", "url(#c)"], ["marker-end", "url(#tip)"], ["style", "stroke-width: 3.5; opacity: 1;"]]);
  });
  test("a whole scene: the root says what it is, text is escaped, runs become tspans, a raster an image", () => {
    const svg = toSVG({ w: 100, h: 50, class: "pic", label: "A & B", size: true, items: [
      { defs: [{ marker: [{ path: "M0,0L10,5L0,10z" }], id: "tip", box: "0 0 10 10", ref: [9, 5], mark: [12, 12], orient: "auto" }] },
      { g: [{ text: ["n", { t: "<2>", class: "given" }, { t: "e", shift: "sub" }], x: 4, y: 20, anchor: "middle" }], class: "lv", at: [1, 1] },
    ] });
    expect(svg).toBe('<svg class="pic" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50" role="img" aria-label="A &amp; B">'
      + '<defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" orient="auto"><path d="M0,0L10,5L0,10z"/></marker></defs>'
      + '<g class="lv" transform="translate(1,1)"><text x="4" y="20" text-anchor="middle">n<tspan class="given">&lt;2&gt;</tspan><tspan baseline-shift="sub" font-size="70%">e</tspan></text></g></svg>');
  });
  test("a run moved by dy is a tspan with its dy, and is measured at its own size and face (the Feynman names, v0.3.207)", () => {
    const item = { text: ["ν", { t: "e", class: "small", dy: 3.5, size: 0.7, face: "serif" as const }], x: 10, y: 20, face: "serif-italic" as const, size: 15 };
    expect(toSVG({ w: 1, h: 1, items: [item] })).toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text x="10" y="20">ν<tspan class="small" dy="3.5">e</tspan></text></svg>');
    const m = measure(item.text, { face: "serif-italic", size: 15 });
    near(m.width, 15 * advance("ν", "serif-italic")!.em + 10.5 * advance("e", "serif")!.em);
    expect(m.descent).toBeGreaterThan(measure("ν", { face: "serif-italic", size: 15 }).descent);
  });
  test("a file's sheet: its tokens put as a theme's colours, or their fallbacks; its faces first", () => {
    const css = ".a { fill: var(--ink, #111); stroke: var(--line, #ccc); font-family: \"IBM Plex Mono\", var(--mono, ui-monospace, monospace); }";
    expect(themed(css, { ink: "#000" })).toBe('.a { fill: #000; stroke: #ccc; font-family: "IBM Plex Mono", ui-monospace, monospace; }');
    const svg = toSVG({ w: 1, h: 1, items: [] }, { css, theme: { ink: "#000" }, fonts: "@font-face{font-family:x}" });
    expect(svg).toContain("<style>@font-face{font-family:x}.a { fill: #000;");
  });
});

describe("coordinates", () => {
  test("a group's transforms apply to what is in it, in SVG's order", () => {
    const m = matrixOf({ at: [10, 0], turn: 90 });
    const pts = toPoints({ w: 1, h: 1, items: [{ g: [{ line: [0, 0, 1, 0] }, { g: [{ circle: [1, 0, 2] }], at: [0, 5] }], at: [10, 0], turn: 90 }] });
    expect(m.map((x) => Math.round(x * 1e9) / 1e9)).toEqual([0, 1, -1, 0, 10, 0]);
    near(pts[0].points[1][0], 10); near(pts[0].points[1][1], 1);
    near(pts[1].centre![0], 5); near(pts[1].centre![1], 1);
  });
  test("a path's points: absolute and relative, H and V, closed back to its start", () => {
    expect(pathPoints("M10,20 l5,0 V30 h-5 z")).toEqual([[10, 20], [15, 20], [15, 30], [10, 30], [10, 20]]);
    expect(pathPoints("M0 0C1 2 3 4 5 6")).toEqual([[0, 0], [1, 2], [3, 4], [5, 6]]);
  });
});

describe("measures, from Plex's own widths", () => {
  test("the table is the seven faces at 1000 units to the em, the monospaced as one width", () => {
    expect(Object.keys(METRICS.faces).sort()).toEqual(["math", "mono", "mono-600", "sans", "sans-600", "serif", "serif-italic"]);
    expect(METRICS.upm).toBe(1000);
    expect(advance("M", "mono")!.em).toBe(0.6);
  });
  test("a label's width is its characters' advances; a sign the face lacks comes from Plex Math; none is missing", () => {
    const m = measure("486.3 nm", { face: "mono", size: 12 });
    near(m.width, 8 * 0.6 * 12, 1e-9);
    expect(m.missing).toEqual([]);
    const k = measure("|0⟩", { face: "mono", size: 14 });
    expect(k.faces.sort()).toEqual(["math", "mono"]);
    expect(measure("θ", { face: "mono" }).faces).toEqual(["math"]);
    expect(measure("θ", { face: "sans" }).faces).toEqual(["sans"]);
    expect(measure("中", { face: "sans" }).missing).toEqual(["中"]);
    near(measure([{ t: "e" }, { t: "2", shift: "sup" }], { face: "serif", size: 10 }).width, (advance("e", "serif")!.em + 0.7 * advance("2", "serif")!.em) * 10);
  });
  test("a text's box follows its anchor", () => {
    const w = measure("ab", { face: "sans", size: 10 }).width;
    expect(textBox({ text: "ab", x: 50, y: 20, anchor: "end", size: 10 }).x).toBeCloseTo(50 - w, 9);
    expect(textBox({ text: "ab", x: 50, y: 20, anchor: "middle", size: 10 }).x).toBeCloseTo(50 - w / 2, 9);
    expect(textBox({ text: "ab", x: 50, y: 20, size: 10 }).y).toBeCloseTo(20 - 7.8, 9);
  });
});

describe("placing labels", () => {
  test("a label takes its first place that touches nothing, else the one that touches least", () => {
    const line = [0, 10, 100, 10];
    const r = place([{ at: [[0, 5], [0, 20], [0, 40]], w: 30, h: 10 }, { at: [[0, 20], [40, 20]], w: 30, h: 10 }], { segments: [line] });
    expect(r.map((x) => x.index)).toEqual([1, 1]);
    expect(r.every((x) => x.clear)).toBe(true);
    const crowded = place([{ at: [[0, 5], [0, 6]], w: 30, h: 10 }], { segments: [line] });
    expect(crowded[0].clear).toBe(false);
  });
  test("a label turned along its line is tested as drawn, not by its upright box", () => {
    // a label turned 45 degrees, 7 px off the line it runs along: clear of it, though its upright box holds the line
    const frame = { at: [50, 50], turn: 45 }, local = { x: -20, y: -16, w: 40, h: 12 };
    const r = place([{ boxes: [{ x: 26, y: 26, w: 48, h: 48, frame, local }] }], { segments: [[0, 0, 100, 100]] });
    expect(r[0].clear).toBe(true);
  });
});

describe("a raster", () => {
  const raster = { box: [0, 0, 1, 1], cols: 2, rows: 2, values: [1, -1, 0.5, 0], ramp: { plus: ["--brand", "#0000ff"], minus: ["--c2", "#ff0000"], ground: ["--ground", "#ffffff"] } };
  test("signed: from the ground toward plus or minus by the square root of the density", () => {
    expect([...pixels(raster)]).toEqual([0, 0, 255, 255, 255, 0, 0, 255, 128, 128, 255, 255, 255, 255, 255, 255]);
    expect([...pixels(raster, { "--brand": [0, 255, 0] }).slice(0, 4)]).toEqual([0, 255, 0, 255]);
  });
  test("as a PNG, stored or deflated, its rows are the pixels", () => {
    for (const z of [undefined, (b: Uint8Array) => deflateSync(b)]) {
      const p = png(raster, {}, z);
      expect([...p.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      const v = new DataView(p.buffer, p.byteOffset);
      expect([v.getUint32(16), v.getUint32(20), p[24], p[25]]).toEqual([2, 2, 8, 2]);
      const idat = p.subarray(41, 41 + v.getUint32(33));
      expect([...inflateSync(idat)]).toEqual([0, 0, 0, 255, 255, 0, 0, 0, 128, 128, 255, 255, 255, 255]);
    }
  });
  test("toSVG puts it in as an image, or leaves it out to compare with a page", () => {
    const sc = { w: 1, h: 1, items: [{ raster }, { line: [0, 0, 1, 1] }] };
    expect(toSVG(sc)).toMatch(/<image x="0" y="0" width="1" height="1" preserveAspectRatio="none" href="data:image\/png;base64,/);
    expect(toSVG(sc, { rasters: false })).not.toContain("<image");
  });
});

describe("the same picture", () => {
  test("attribute order, a tenth of a pixel, a style's order, the namespace and a rect's x of 0 are forgiven", () => {
    const a = '<svg viewBox="0 0 10 10"><rect x="0" width="10" height="2.04" style="opacity: 0.873333; stroke-width: 3.2"></rect><text x="1">a &amp; b</text></svg>';
    const b = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect height="2" width="10.0" style="stroke-width: 3.2; opacity: 0.8733333333;"></rect><text x="1">a &amp; b</text></svg>';
    expect(differ(a, b)).toBeNull();
  });
  test("anything else is a different picture: a word, a number past a twentieth, an element", () => {
    const a = '<svg><text x="1">121.6 nm</text></svg>';
    expect(differ(a, '<svg><text x="1">121.7 nm</text></svg>')).not.toBeNull();
    expect(differ(a, '<svg><text x="1.06">121.6 nm</text></svg>')).not.toBeNull();
    expect(differ(a, '<svg><text x="1">121.6 nm</text><line></line></svg>')).not.toBeNull();
    expect(normal('<svg><style>.a{}</style><g class="x"></g></svg>')).toBe('<svg>\n  <g class="x">');
    expect(() => parse("<svg><g></svg>")).toThrow();
  });
});
