// What the five diagram elements share (tinykit #15): their words, h() to build what they draw, and the element itself.
//
// Each kind is an element of its own, shaped as the kit's <tc-feynman>: the text is the element's content (or .source
// from a script), starter="<id>" draws one of its starters, .result is the last reading, and every draw fires an event
// named for the element (tc-levels, tc-bloch, ...) with the reading as its detail. The words follow the nearest lang
// attribute: English, Spanish or Japanese. A kind's file defines its element; ./all.js defines the five.
import WORDS from "./words.js";
import STARTERS from "./starters.js";

export { STARTERS };

/** The language of the words for an element: the nearest lang attribute's, if the diagrams speak it. */
export function langOf(el) {
  const l = (el?.closest?.("[lang]")?.getAttribute("lang") ?? document.documentElement.lang ?? "en").toLowerCase().slice(0, 2);
  return WORDS[l] ? l : "en";
}
/** The words at a key such as "levels.p.up" (under dg), with {name} filled from data; English when a language lacks them. */
export function words(lang, key, data = {}) {
  const at = (w) => key.split(".").reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), w);
  const s = at(WORDS[lang] ?? WORDS.en) ?? at(WORDS.en);
  if (typeof s !== "string") return key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (data[k] === undefined || data[k] === null ? "" : String(data[k])));
}
/** A problem in words: its kind's sentence for its code. */
export const problemText = (lang, kind, p) => words(lang, `${kind}.p.${p.code}`, p.data);

const SVG = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set(["svg", "g", "line", "path", "circle", "rect", "text", "tspan", "polyline", "polygon", "defs", "marker", "ellipse"]);
/** An element, made as JSX would: h("line", { x1: 0, className: "a" }, ...children). Strings and numbers are text;
 *  null, false and undefined are nothing; arrays are spread. on* props are listeners. SVG tags are made as SVG. */
export function h(tag, props, ...kids) {
  if (typeof tag === "function") return tag({ ...(props ?? {}), children: kids });
  const svg = SVG_TAGS.has(tag), el = svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false || k === "key") continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "className") el.setAttribute("class", v);
    else if (k === "ref") v.current = el;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (!svg && (k === "value" || k === "checked" || k === "disabled")) el[k] = v;
    else el.setAttribute(svg ? SVG_ATTR[k] ?? k : HTML_ATTR[k] ?? k, v === true ? "" : String(v));
  }
  const add = (c) => {
    if (c === null || c === undefined || c === false || c === true) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c instanceof Node ? c : String(c));
  };
  kids.forEach(add);
  return el;
}
/** what JSX calls a fragment: its children, which h() spreads */
export const Fragment = ({ children }) => children;
const SVG_ATTR = { textAnchor: "text-anchor", markerEnd: "marker-end", markerUnits: "markerUnits", strokeWidth: "stroke-width", dominantBaseline: "dominant-baseline" };
const HTML_ATTR = { htmlFor: "for", spellCheck: "spellcheck", autoCapitalize: "autocapitalize", autoCorrect: "autocorrect" };

/** The styles every kind shares, inside its shadow: the page's tokens with plain fallbacks, so a bare page reads too.
 *  The type (tinykit #16): the picture names IBM Plex itself (Sans for its words, Mono for its numbers), so it is the
 *  same drawing on every page and in a file; the words around it (title, list, problems, buttons) take the page's
 *  family, so they read like the page they sit in, and its numbers stay Plex Mono. The page serves the faces (the kit's
 *  base.css, or fonts/ beside this sheet). */
export const BASE_CSS = `
:host { display: block; color: var(--ink, #14181f); font-size: 16px; line-height: 1.5; font-family: inherit;
  --dg-ground: var(--ground, var(--sheet, #fff)); }
:host([hidden]) { display: none; }
[hidden] { display: none !important; }
* { box-sizing: border-box; }
code, .dg-num { font-family: "IBM Plex Mono", var(--mono, ui-monospace, monospace); }
.note { margin: 6px 0 0; color: var(--ink2, #3a4250); font-size: 15px; }
.dg-title { margin: 0 0 6px; font-weight: 600; color: var(--ink, #14181f); }
.dg-remark { margin: 6px 0 0; }
.dg-problems { margin: 10px 0 0; padding: 10px 12px; list-style: none; display: grid; gap: 4px; border: 2px solid var(--alert, #b3261e); border-radius: 8px; }
.btn { min-height: 44px; padding: 6px 14px; border: 1.5px solid var(--ink, #14181f); border-radius: 6px; background: var(--ink, #14181f); color: var(--sheet, #fff); font-weight: 600; font-size: 15px; line-height: 1.2; font-family: inherit; cursor: pointer; }
.btn.quiet { background: none; color: var(--ink, #14181f); border-color: var(--line, #b8bfcc); }
.btn:disabled { opacity: .45; cursor: default; }
.btn:focus-visible, input:focus-visible, summary:focus-visible { outline: 3px solid var(--c3, #e0a800); outline-offset: 2px; }
`;

/** The drawings' own styles: mathematics' src/styles/globals.css, its dg rules, at 043fb4f, each token with a fallback. */
export const DG_CSS = `
.dg-title { margin: 0 0 6px; font-weight: 600; color: var(--ink, #14181f); }
.dg-panels { display: flex; flex-wrap: wrap; gap: 10px; }
.dg-panel { display: block; width: 100%; max-width: 360px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; flex: 1 1 300px; }
.dg-level line { stroke: var(--ink, #14181f); stroke-width: 2.5; }
.dg-name { font: 600 15px/1 "IBM Plex Sans", var(--sans, system-ui, sans-serif); fill: var(--ink, #14181f); }
.dg-given { font: 400 13px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-panel marker path { fill: var(--brand, #1f5fbf); }
.dg-panel marker.decay path { fill: var(--c2, #b8460e); }
.dg-panel marker.forbidden path { fill: var(--mute, #6b7280); }
.dg-arrow path { fill: none; stroke: var(--brand, #1f5fbf); stroke-width: 2; }
.dg-arrow.strong path { stroke-width: 3.5; }
.dg-arrow.weak path { stroke-width: 1.2; }
.dg-arrow.decay path { stroke: var(--c2, #b8460e); }
.dg-arrow.forbidden path { stroke: var(--mute, #6b7280); stroke-dasharray: 5 4; }
.dg-arrow.forbidden path.x { stroke: var(--alert, #b3261e); stroke-dasharray: none; stroke-width: 2.5; }
.dg-arrow.coherence path { stroke: var(--ink2, #3a4250); stroke-dasharray: 1.5 4; stroke-linecap: round; stroke-width: 2.5; }
.dg-arrow.coherence circle { fill: var(--ink2, #3a4250); }
.dg-arrow .virtual { stroke: var(--ink2, #3a4250); stroke-width: 1.5; stroke-dasharray: 3 3; }
.dg-tlabel { font: 400 12px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; stroke-linejoin: round; }
.dg-break rect { fill: var(--ground, #f6f7f9); }
.dg-break path { fill: none; stroke: var(--ink2, #3a4250); stroke-width: 1.5; }
.dg-list { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 6px; }
.dg-list li { overflow-wrap: anywhere; }
.dg-list li.no b { text-decoration: line-through; text-decoration-color: var(--alert, #b3261e); }
.dg-list small { display: block; color: var(--ink2, #3a4250); }
.dg-num { font-family: "IBM Plex Mono", var(--mono, ui-monospace, monospace); font-size: 15px; }
.dg-pair { margin: 10px 0 0; font-weight: 600; }
.dg-remark { margin: 6px 0 0; }
.dg-problems { margin-top: 10px; list-style: none; display: grid; gap: 4px; }
.dg-sphere { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; background: var(--ground, #f6f7f9); border-radius: 6px; touch-action: pan-y; cursor: grab; user-select: none; }
.dg-ball { fill: none; stroke: var(--ink2, #3a4250); stroke-width: 1.5; }
.dg-ring { stroke: var(--ink2, #3a4250); stroke-width: 1.2; }
.dg-ring.faint { opacity: .45; }
.dg-ring.back { stroke-dasharray: 3 4; opacity: .4; }
.dg-axis line { stroke: var(--line, #b8bfcc); stroke-width: 1; }
.dg-axis text { font: 400 14px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-path { stroke: var(--c2, #b8460e); stroke-width: 2.5; stroke-linecap: round; opacity: .55; }
.dg-path.now { opacity: 1; stroke-width: 3; }
.dg-path.back { opacity: .3; }
.dg-vec { stroke: var(--brand, #1f5fbf); stroke-width: 2.5; }
.dg-point { fill: var(--brand, #1f5fbf); stroke: var(--ground, #f6f7f9); stroke-width: 2; }
.dg-point.back { opacity: .55; }
.dg-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 0; }
.dg-steps .btn { min-height: 44px; }
.dg-at { flex: 1 1 100%; color: var(--ink2, #3a4250); overflow-wrap: anywhere; }
.dg-state { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; margin: 0; }
.dg-state dt { color: var(--ink2, #3a4250); }
.dg-state dd { margin: 0; overflow-wrap: anywhere; }
.dg-grid { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; }
.dg-dot { fill: var(--line, #b8bfcc); }
.dg-beam { stroke: var(--c2, #b8460e); stroke-linecap: round; }
.dg-beam.dark { stroke: var(--mute, #6b7280); stroke-width: 1.2; stroke-dasharray: 3 4; opacity: .7; }
.dg-part rect, .dg-part circle, .dg-part path { fill: none; stroke: var(--ink, #14181f); stroke-width: 2.5; }
.dg-part.laser rect { fill: var(--brand, #1f5fbf); stroke: var(--brand, #1f5fbf); }
.dg-part.laser .tip { stroke: var(--brand, #1f5fbf); stroke-width: 3; }
.dg-part.mirror path { stroke-width: 4.5; stroke-linecap: round; }
.dg-part.splitter path { stroke: var(--ink2, #3a4250); stroke-width: 3; stroke-dasharray: 4 3; }
.dg-part.plate rect { stroke: var(--c3, #a37800); fill: var(--ground, #f6f7f9); }
.dg-part.plate.block rect { fill: var(--alert, #b3261e); stroke: var(--alert, #b3261e); }
.dg-part.detector circle { fill: var(--c3, #a37800); stroke: var(--c3, #a37800); }
.dg-part.screen rect { stroke: var(--c3, #a37800); stroke-width: 3; fill: var(--ground, #f6f7f9); }
.dg-pname { font: 600 12px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; stroke-linejoin: round; }
.dg-phase { margin-top: 10px; }
.dg-total { color: var(--ink2, #3a4250); }
.dg-beams { margin-top: 10px; }
.dg-beams summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; color: var(--ink2, #3a4250); }
.dg-beams ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.dg-beams code { overflow-wrap: anywhere; }
.dg-fields { display: flex; flex-wrap: wrap; gap: 12px; }
.dg-fig { flex: 1 1 200px; max-width: 300px; margin: 0; }
.dg-field { position: relative; margin: 0; aspect-ratio: 1; border-radius: 6px; overflow: hidden; background: var(--ground, #f6f7f9); }
.dg-field canvas, .dg-field svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.dg-field canvas { image-rendering: auto; }
.dg-node { fill: none; stroke: var(--ink, #14181f); stroke-width: .006; stroke-dasharray: .015 .012; opacity: .85; }
.dg-diag { stroke: var(--ink, #14181f); stroke-width: .006; stroke-dasharray: .02 .015; }
.dg-cap { margin: 4px 0 0; color: var(--ink2, #3a4250); font-size: 15px; }
.dg-radial { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; margin-top: 10px; }
.dg-radial .axis { stroke: var(--line, #b8bfcc); }
.dg-radial polyline { fill: none; stroke-width: 2.5; }
.dg-radial .c0 { stroke: var(--brand, #1f5fbf); fill: var(--brand, #1f5fbf); }
.dg-radial .c1 { stroke: var(--c2, #b8460e); fill: var(--c2, #b8460e); }
.dg-radial .c2 { stroke: var(--c3, #a37800); fill: var(--c3, #a37800); }
.dg-radial polyline.c0, .dg-radial polyline.c1, .dg-radial polyline.c2 { fill: none; }
.dg-radial .peak { stroke-dasharray: 3 4; stroke-width: 1.2; }
.dg-radial .node { stroke: var(--ground, #f6f7f9); stroke-width: 1.5; }
.dg-radial text { font: 600 13px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); stroke: none; }
.dg-radial text.unit { fill: var(--ink2, #3a4250); font-weight: 400; }
.dg-st { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; }
.dg-st line, .dg-st polyline { fill: none; }
.dg-st-axis line { stroke: var(--line, #b8bfcc); stroke-width: 1.2; }
.dg-st-cone line { stroke: var(--c2, #b8460e); stroke-width: 1.5; }
.dg-st-cone .fill { fill: var(--c2, #b8460e); opacity: .14; }
.dg-st-cone text { font: 600 13px/1 "IBM Plex Sans", var(--sans, system-ui, sans-serif); fill: var(--ink2, #3a4250); }
.dg-st-light line, polyline.dg-st-light { stroke: var(--c2, #b8460e); stroke-width: 2; stroke-dasharray: 6 4; }
.dg-st-boost line { stroke: var(--c3, #a37800); stroke-width: 1.8; }
.dg-st-boost .same line { stroke-width: 1; stroke-dasharray: 2 5; opacity: .7; }
.dg-st-boost text { font: 600 14px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--c3, #a37800); }
.dg-st-wl polyline, line.dg-st-wl, polyline.dg-st-wl { stroke: var(--brand, #1f5fbf); stroke-width: 3; stroke-linejoin: round; }
.dg-st-wl text, .dg-st-ev text { font: 600 13px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; }
.dg-st-ev circle { fill: var(--ink, #14181f); }
.dg-st-inside { fill: var(--alert, #b3261e); opacity: .08; }
.dg-st-horizon { stroke: var(--alert, #b3261e); stroke-width: 2; stroke-dasharray: 8 5; }
.dg-st-centre { stroke: var(--ink2, #3a4250); stroke-width: 3; stroke-dasharray: 2 3; }
.dg-st-flash { stroke: var(--c2, #b8460e); stroke-width: 1.2; opacity: .7; }
.dg-st-unit { font: 400 13px/1 "IBM Plex Mono", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-radial text { stroke: none; }   /* tinykit: a label in a curve's colour is filled, not outlined */
`;

/** The element every kind is: subclasses give static kind and css, and draw(text, lang) returning { node, result }. */
export class DiagramCell extends HTMLElement {
  static observedAttributes = ["starter", "lang"];
  #source = null; #watch = null; #result = null; #langWatch = null;
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${BASE_CSS}${DG_CSS}${this.constructor.css ?? ""}</style><div class="dg-out" part="diagram"></div>`;
  }
  /** the diagram's text; set it to draw another, null to go back to the element's own text */
  get source() { return this.#text(); }
  set source(v) { this.#source = v == null ? null : String(v); this.redraw(); }
  /** the last reading, as the element's event carried it */
  get result() { return this.#result; }
  /** the starters of this kind: [{ id, lines }] */
  static get starters() { return STARTERS[this.kind] ?? []; }
  connectedCallback() {
    // the element's own text may arrive after it is attached (a parser still at work, a framework's render)
    this.#watch = new MutationObserver(() => { if (this.#source === null) this.redraw(); });
    this.#watch.observe(this, { childList: true, characterData: true, subtree: true });
    // a page that changes its language redraws the words
    this.#langWatch = new MutationObserver(() => this.redraw());
    this.#langWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    this.redraw();
  }
  disconnectedCallback() { this.#watch?.disconnect(); this.#langWatch?.disconnect(); this.#watch = this.#langWatch = null; }
  attributeChangedCallback() { if (this.isConnected) this.redraw(); }
  #text() {
    if (this.#source !== null) return this.#source;
    const id = this.getAttribute("starter");
    const s = id ? this.constructor.starters.find((x) => x.id === id) : null;
    if (s) return s.lines.join("\n");
    return this.textContent ?? "";
  }
  /** the language the words are in now: the nearest lang attribute's */
  langNow() { return langOf(this); }
  /** a kind that has redrawn part of itself for a new text (the bench's phase slider) says so: the text and the reading
   *  are kept, the page hears tc-source with the text, and the element's own event with the reading */
  quietly(text, result) {
    this.#source = text;
    this.#result = result;
    this.dispatchEvent(new CustomEvent("tc-source", { bubbles: true, composed: true, detail: text }));
    this.dispatchEvent(new CustomEvent(this.localName, { bubbles: true, composed: true, detail: result }));
  }
  redraw() {
    const out = this.shadowRoot.querySelector(".dg-out"), text = this.#text();
    if (!text.trim()) { out.replaceChildren(); this.#result = null; return; }
    const { node, result } = this.draw(text, langOf(this));
    out.replaceChildren(...[node].flat().filter(Boolean));
    this.#result = result;
    this.dispatchEvent(new CustomEvent(this.localName, { bubbles: true, composed: true, detail: result }));
  }
}
/** define a kind's element once */
export const define = (name, cls) => { if (!customElements.get(name)) customElements.define(name, cls); };
