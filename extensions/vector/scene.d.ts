// The types of scene.js (tinykit #17; in the kit since v0.3.207): the vector layer's scene, its three outputs, its measures and its placing.

export const SVG_NS: string;

/** a point in scene units, y down */
export type Pt = [number, number];
/** a box: its top-left corner, its width and its height */
export interface Box { x: number; y: number; w: number; h: number }
/** A run of a label: its text, and optionally its class (a tspan), a shift into a sub- or superscript, an overline, a
 *  dy (the run and what follows moved down by that much), and a face and a size (a share of the item's) to measure it
 *  in (the item's otherwise). */
export interface RunOf { t: string; class?: string; shift?: "sub" | "sup"; bar?: boolean; dy?: number; size?: number; face?: Face }
export type Run = string | number | RunOf;
/** the kit's seven IBM Plex faces, by the kit's names */
export type Face = "serif" | "serif-italic" | "sans" | "sans-600" | "mono" | "mono-600" | "math";

/** What every item may carry besides its kind: class, id, data-* and aria, a clip and an end marker by id, inline
 *  style, and its transform: translate(at), rotate(turn about pivot), scale, then translate(nudge). */
export interface Common {
  class?: string; id?: string; data?: Record<string, string | number>; aria?: Record<string, string>;
  clipTo?: string; end?: string; style?: Record<string, string | number | undefined>;
  at?: Pt; turn?: number; pivot?: Pt; scale?: number | Pt; nudge?: Pt;
}
/** A signed density: values row by row from the top, painted from the ground colour toward plus or minus. Each ramp
 *  colour is a token and its fallback. */
export interface Raster { box: [number, number, number, number]; cols: number; rows: number; values: ArrayLike<number>; ramp: { plus: [string, string]; minus: [string, string]; ground: [string, string] } }
export type Item = Common & (
  | { g: Item[] } | { defs: Item[] } | { clip: Item[] }
  | { marker: Item[]; box?: string; ref?: [number | string, number | string]; units?: string; mark?: [number | string, number | string]; orient?: string }
  | { line: [number, number, number, number] }
  | { path: string }
  | { circle: [number, number, number] }
  | { ellipse: [number, number, number, number] }
  | { rect: [number | null, number | null, number, number]; r?: number }
  | { polyline: Pt[] | string }
  | { text: Run | Run[]; x?: number; y?: number; dx?: number; dy?: number; anchor?: "start" | "middle" | "end"; face?: Face; size?: number }
  | { raster: Raster }
);
/** A drawing before it is drawn: its size (the viewBox, 0 0 w h), what it says of itself, and its items. size writes
 *  width and height too; label makes it an image with that name; hidden hides it from a reader. */
export interface Scene { w: number; h: number; class?: string; label?: string; hidden?: boolean; size?: boolean; aspect?: string; style?: Record<string, string | number>; items: Item[] }

export function kindOf(item: object): string | null;
export function transformOf(item: Common): string | null;
export function attrsOf(item: Item, kind?: string | null): [string, string][];
export function styleOf(style: Record<string, string | number | undefined>): string;
export function rootAttrs(scene: Scene): [string, string][];
export function runsOf(item: { text: Run | Run[] }): RunOf[];

/** live SVG nodes for a scene (a raster is left out: paint() fills a canvas under the picture); ids gets each item's
 *  node by its id */
export function toNodes(scene: Scene, doc?: Document, ids?: Map<string, Element> | null): SVGSVGElement;
export function node(item: Item, doc?: Document, ids?: Map<string, Element> | null): Element | null;
export interface SVGOptions { css?: string; theme?: Record<string, string>; fonts?: string; zlib?: (bytes: Uint8Array) => Uint8Array; colours?: Record<string, number[]>; rasters?: boolean }
/** SVG as text, with no DOM */
export function toSVG(scene: Scene, opts?: SVGOptions): string;
export function themed(css: string, theme: Record<string, string>): string;

export function matrixOf(item: Common): [number, number, number, number, number, number];
export function pathPoints(d: string): Pt[];
export interface Mark { kind: string; id: string | null; class: string | null; points: Pt[]; centre?: Pt; radii?: [number, number]; text?: string }
/** coordinates alone: every mark with its groups' transforms applied */
export function toPoints(scene: Scene): Mark[];

export const FACES: Face[];
export function advance(ch: string, face: Face): { em: number; face: Face } | null;
export function measure(runs: Run | Run[], opts?: { face?: Face; size?: number }): { width: number; ascent: number; descent: number; missing: string[]; faces: Face[] };
export function textBox(item: { text: Run | Run[]; x?: number; y?: number; dx?: number; dy?: number; anchor?: string; face?: Face; size?: number }): Box;

/** a candidate's box, and for a label turned along a line its frame and its box in that frame */
export type Candidate = Box & { frame?: { at: Pt; turn: number }; local?: Box };
export function place(labels: ({ at: Pt[]; w: number; h: number } | { boxes: Candidate[] })[], marks?: { boxes?: Box[]; segments?: [number, number, number, number][] }, opts?: { within?: Box | null; pad?: number }): { index: number; box: Box; clear: boolean }[];

export function rampColours(raster: Raster, colours?: Record<string, number[]>): Record<"plus" | "minus" | "ground", number[]>;
export function pixels(raster: Raster, colours?: Record<string, number[]>): Uint8ClampedArray;
export function paint(canvas: HTMLCanvasElement, raster: Raster): void;
export function tokenColour(el: Element, name: string, fallback: string): [number, number, number];
export function png(raster: Raster, colours?: Record<string, number[]>, zlib?: (bytes: Uint8Array) => Uint8Array): Uint8Array;
