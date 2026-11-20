// The types of read/spacetime.js (tinykit #16): beside the reading, so a page or a script that imports it in TypeScript
// gets its shape from here. Written from mathematics' src/diagrams/tinykit.d.ts (pinned at 35ffeef), which these
// replace; a reading that changes shape changes this file in the same commit, and TinyKit's typecheck holds the two
// together (scripts/diagrams-types.ts; the check holds every export of the .js declared here).

export interface Problem {
    line: number;
    code: string;
    data: Record<string, string | number>;
}
export interface Spacetime {
    kind: "spacetime";
    title: string;
    ok: boolean;
    form: "flat" | "schwarzschild";
    events: {
        name: string;
        line: number;
        x: number;
        t: number;
        t_boosted: number | null;
        x_boosted: number | null;
    }[];
    worldlines: {
        name: string;
        line: number;
        points: [number, number][];
        proper_time: number;
        coordinate_time: number;
    }[];
    lights: {
        line: number;
        x: number;
        t: number;
    }[];
    cones: ({
        line: number;
        x: number;
        t: number;
    } | {
        line: number;
        r: number;
    })[];
    boost: {
        line: number;
        v: number;
        gamma: number;
    } | null;
    rays: {
        line: number;
        dir: string;
        from: number;
        centre_t: number | null;
        fate: "centre" | "away" | "stays" | "";
    }[];
    falls: {
        line: number;
        from: number;
        tau_horizon: number;
        tau_centre: number;
        tau_horizon_s?: number | null;
        tau_centre_s?: number | null;
    }[];
    hovers: {
        line: number;
        at: number;
        rate: number;
    }[];
    mass_suns: number | null;
    unit_s: number | null;
    remarks: string[];
    problems: Problem[];
}
export const GM_SUN_S = 0.000004925490947641267;
/** A body dropped from rest at r0 > 2 (M = 1): its own time to the horizon and to the centre, in units of M. */
export function fallTimes(r0: number): [number, number];
/** Ingoing Eddington-Finkelstein time for outgoing light from r0 (at time 0) to reach r. */
export const outgoingT: (r0: number, r: number) => number;
export function readSpacetime(text: string): Spacetime;
/** A body dropped from rest at r0, as the page draws it: [r, ingoing Eddington-Finkelstein time] from r0 to the centre,
 *  on the cycloid r = (r0/2)(1 + cos eta), with dt/d eta = (E r dtau/d eta + 2 dr/d eta) / (r - 2), E = sqrt(1 - 2/r0). */
export function fallPath(r0: number, n?: number): [number, number][];
