// The types of read/orbital.js (tinykit #16): beside the reading, so a page or a script that imports it in TypeScript
// gets its shape from here. Written from mathematics' src/diagrams/tinykit.d.ts (pinned at 35ffeef), which these
// replace; a reading that changes shape changes this file in the same commit, and TinyKit's typecheck holds the two
// together (scripts/diagrams-types.ts; the check holds every export of the .js declared here).

export interface Problem {
    line: number;
    code: string;
    data: Record<string, string | number>;
}
export interface HItem {
    type: "hydrogen";
    line: number;
    n: number;
    l: number;
    m: number;
    energy_ev: number;
    radial_nodes: number;
    angular_nodes: number;
    node_radii: number[];
    cone_angles_deg: number[];
    planes: number;
    counted_radial: number;
    counted_angular: number;
    most_likely_r: number;
    integral: number;
    extent: number;
}
export interface PItem {
    type: "pair";
    line: number;
    a: number;
    b: number;
    symmetry: "symmetric" | "antisymmetric";
    integral: number;
    diagonal: number;
    near: number;
    near_distinguishable: number;
}
export interface Orbital {
    kind: "orbital";
    title: string;
    ok: boolean;
    view: "slice" | "radial" | "both";
    items: (HItem | PItem)[];
    remarks: string[];
    problems: Problem[];
}
export const RYDBERG_EV = 13.598;
export function laguerre(k: number, a: number, x: number): number;
export function radial(n: number, l: number, r: number): number;
export function legendre(l: number, m: number, x: number): number;
export function angular(l: number, m: number, theta: number): number;
export const extent: (n: number) => number;
export function hydrogen(n: number, l: number, m: number): Omit<HItem, "line">;
export const box: (a: number, x: number) => number;
/** the pair's wavefunction at (x1, x2): one state twice is already symmetric, with nothing to share out */
export const pairPsi: (a: number, b: number, sym: boolean, x1: number, x2: number) => number;
export function pair(a: number, b: number, sym: boolean): Omit<PItem, "line">;
export function readOrbital(text: string): Orbital;
