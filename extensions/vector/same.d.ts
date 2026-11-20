// The types of same.js (tinykit #17): two pictures compared in their canonical form.

export interface Parsed { tag: string; attrs: [string, string][]; kids: (Parsed | string)[] }
/** the elements of an SVG's text */
export function parse(svg: string): (Parsed | string)[];
/** the canonical lines of an SVG's picture: one an element or a run of text */
export function normal(svg: string): string;
/** where two pictures differ: null when they are the same */
export function differ(a: string, b: string): { line: number; was: string; now: string } | null;
