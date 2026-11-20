// What the five diagram elements share (tinykit #15): their words, h() to build what they draw, and the element itself.
//
// Each kind is an element of its own, shaped as the kit's <tc-feynman>: the text is the element's content (or .source
// from a script), starter="<id>" draws one of its starters, .result is the last reading, and every draw fires an event
// named for the element (tc-levels, tc-bloch, ...) with the reading as its detail. The words follow the nearest lang
// attribute: English, Spanish or Japanese. A kind's file defines its element; ./all.js defines the five.
import WORDS from "./words.js";
import STARTERS from "./starters.js";
import { words } from "./say.js";
import { BASE_CSS, DG_CSS } from "./styles.js";

export { STARTERS };
export { words } from "./say.js";
export { BASE_CSS, DG_CSS } from "./styles.js";

/** The language of the words for an element: the nearest lang attribute's, if the diagrams speak it. */
export function langOf(el) {
  const l = (el?.closest?.("[lang]")?.getAttribute("lang") ?? document.documentElement.lang ?? "en").toLowerCase().slice(0, 2);
  return WORDS[l] ? l : "en";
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
