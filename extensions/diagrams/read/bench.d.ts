// The types of read/bench.js (tinykit #16): beside the reading, so a page or a script that imports it in TypeScript
// gets its shape from here. Written from mathematics' src/diagrams/tinykit.d.ts (pinned at 35ffeef), which these
// replace; a reading that changes shape changes this file in the same commit, and TinyKit's typecheck holds the two
// together (scripts/diagrams-types.ts; the check holds every export of the .js declared here).

export interface Problem {
    line: number;
    code: string;
    data: Record<string, string | number>;
}
export type Kind = "laser" | "splitter" | "mirror" | "plate" | "screen" | "detector";
export interface Part {
    kind: Kind;
    name: string;
    line: number;
    at: [number, number];
    dir: string | null;
    slant: string | null;
    phase: number | null;
    block: boolean;
    wavelength_m: number | null;
}
export interface Beam {
    laser: string;
    from: string;
    to: string | null;
    start: [number, number];
    end: [number, number];
    dir: string;
    amplitude: [number, number];
    intensity: number;
}
export interface Detector {
    name: string;
    kind: "screen" | "detector";
    line: number;
    share: number;
    fringes: {
        angle_deg: number;
        visibility: number;
        spacing_m: number | null;
    } | null;
}
export interface Bench {
    kind: "bench";
    title: string;
    ok: boolean;
    parts: Part[];
    beams: Beam[];
    detectors: Detector[];
    lost: {
        blocked: number;
        left: number;
        absorbed: number;
        looped: number;
    };
    total: number;
    remarks: string[];
    problems: Problem[];
}
export const DIRS: Record<string, [number, number]>;
export function readBench(text: string): Bench;
