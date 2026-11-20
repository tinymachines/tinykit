// The types of read/bloch.js (tinykit #16): beside the reading, so a page or a script that imports it in TypeScript
// gets its shape from here. Written from mathematics' src/diagrams/tinykit.d.ts (pinned at 35ffeef), which these
// replace; a reading that changes shape changes this file in the same commit, and TinyKit's typecheck holds the two
// together (scripts/diagrams-types.ts; the check holds every export of the .js declared here).

export interface Problem {
    line: number;
    code: string;
    data: Record<string, string | number>;
}
export interface Step {
    line: number;
    op: string;
    mixed: boolean;
    /** [[re, im], [re, im]] for |0> and |1> while the state is pure; null once it is a mix */
    amplitudes: [number, number][] | null;
    probabilities: [number, number];
    bloch: [number, number, number];
    length: number;
    theta: number | null;
    phi: number | null;
}
export interface Bloch {
    kind: "bloch";
    title: string;
    ok: boolean;
    /** the two states' names, the upper pole first: ["0", "1"] unless a poles line names them (20 Nov, tinykit #17) */
    poles: [string, string];
    steps: Step[];
    remarks: string[];
    problems: Problem[];
}
/** A circuit simulator: a circuit's text in, its answer (api/quantum.py's shape) or its refusal in words out. The
 *  reading calls it and uses the answer at once, so it answers at once. read/qubit.js's simulate is one; <tc-bloch>
 *  takes another as .sim (mathematics hands it its engine's wasm). */
export type Sim = (circuit: string) => {
    ok: true;
    a: {
        amplitudes: [number, number][];
        probabilities: number[];
        bloch: [number, number, number][];
    };
} | {
    ok: false;
    error: string;
};
/** api/quantum.py's angle(), for a token the simulator has already read: a number, pi, products and quotients */
export function angle(tok: string): number;
/** without a sim, on read/qubit.js, the one-qubit port of api/quantum.py */
export function readBloch(text: string, sim?: Sim): Bloch;
export type V = [number, number, number];
/** a gate's turn of the sphere: its axis and angle (a gate is a rotation, up to a phase the sphere cannot see) */
export function turnOf(line: string): {
    axis: V;
    angle: number;
} | null;
/** v turned about the unit axis k by a (Rodrigues) */
export function turn(v: V, k: V, a: number): V;
