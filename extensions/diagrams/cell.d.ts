// The types of cell.js (tinykit #16): what the five diagram elements share. Beside the module, as read/<kind>.d.ts are.

export { default as STARTERS } from "./starters.js";

/** a problem as a reading gives it: its line, its code and what its words need */
export interface ProblemLike { code: string; data: Record<string, string | number> }
/** The language of an element's words: the nearest lang attribute's, if the diagrams speak it (en, es, ja). */
export function langOf(el: Element | null): string;
/** The words at a key such as "levels.p.up" (under dg), with {name} filled from data; English when a language lacks them. */
export function words(lang: string, key: string, data?: Record<string, unknown>): string;
/** A problem in words: its kind's sentence for its code, in that language. */
export function problemText(lang: string, kind: string, p: ProblemLike): string;

type Kid = Node | string | number | null | undefined | boolean | Kid[];
/** An element made as JSX would: h("line", { x1: 0, className: "a" }, ...children). SVG tags are made as SVG. */
export function h(tag: string | ((props: Record<string, unknown>) => unknown), props: Record<string, unknown> | null, ...kids: Kid[]): Element;
/** what JSX calls a fragment: its children, which h() spreads */
export const Fragment: (props: { children: Kid[] }) => Kid[];
/** the styles every kind shares, and the drawings' own, inside each element's shadow */
export const BASE_CSS: string;
export const DG_CSS: string;

/** The element every kind is: the text as its content or .source, starter="<id>", .result, an event named for it. */
export class DiagramCell extends HTMLElement {
  static kind: string;
  static css?: string;
  static observedAttributes: string[];
  /** the starters of this kind */
  static get starters(): { id: string; lines: string[] }[];
  /** the diagram's text; set it to draw another, null to go back to the element's own text */
  get source(): string;
  set source(v: string | null);
  /** the last reading, as the element's event carried it */
  get result(): unknown;
  /** the language the words are in now */
  langNow(): string;
  /** a kind that redrew part of itself for a new text keeps the text and reading and says so (tc-source, its event) */
  quietly(text: string, result: unknown): void;
  /** read the text again and draw it */
  redraw(): void;
  /** a kind's drawing: the text in its words' language to what goes in the shadow and the reading */
  draw(text: string, lang: string): { node: Node | Node[] | null; result: unknown };
}
/** define a kind's element once */
export const define: (name: string, cls: CustomElementConstructor) => void;
