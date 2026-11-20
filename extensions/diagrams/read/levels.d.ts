// The types of read/levels.js (tinykit #16): beside the reading, so a page or a script that imports it in TypeScript
// gets its shape from here. Written from mathematics' src/diagrams/tinykit.d.ts (pinned at 35ffeef), which these
// replace; a reading that changes shape changes this file in the same commit, and TinyKit's typecheck holds the two
// together (scripts/diagrams-types.ts; the check holds every export of the .js declared here).

/** Planck's constant in eV s, and hc in eV m: the SI's exact values, worked out the same way in api/levels.py. */
export const H_EV: number;
export const C = 299792458;
export const HC: number;
/** eV per unit; nm is not here, since a wavelength is counted from the lowest state */
export const UNITS: Record<string, number>;
export type Qn = "n" | "l" | "j" | "f" | "m" | "s";
/** a gap drawn with a break when it is more than this many times a neighbouring gap */
export const BREAK = 20;
export type Arrow = "drive" | "decay" | "forbidden" | "coherence";
export type Scale = "broken" | "linear" | "log";
export interface Problem {
    line: number;
    code: string;
    data: Record<string, string | number>;
}
export interface LevelState {
    name: string;
    line: number;
    /** eV, on the scale the text gives (hydrogen's may be negative) */
    energy_ev: number;
    /** the energy as written, number and unit */
    given: string;
    label: string;
    /** quantum numbers as written: "3/2", "-1" */
    numbers: Partial<Record<Qn, string>>;
}
export interface Transition {
    name: string;
    line: number;
    from: string;
    to: string;
    arrow: Arrow;
    strength: "strong" | "weak" | null;
    two_photon: boolean;
    /** the detuning in eV (signed), and as written */
    detuning_ev: number | null;
    detuning: string | null;
    /** a step not made by light (no-photon: a beta decay, a collision): its energy alone, frequency and wavelength
     *  null, and no dipole rule (breaks null); never in a pair */
    no_photon: boolean;
    /** the photon's energy, frequency and wavelength (a coherence's energy and frequency, and no wavelength; a no-photon
     *  step's energy alone); null when a state it names is missing */
    energy_ev: number | null;
    frequency_hz: number | null;
    wavelength_m: number | null;
    /** the rule of one photon it breaks, when both states carry that quantum number */
    breaks: {
        rule: Qn | "two-l";
        a: string;
        b: string;
    } | null;
    /** drawn as forbidden: marked x>, breaks a rule, or a decay that goes up */
    drawn_forbidden: boolean;
}
export interface Pair {
    a: string;
    b: string;
    upper: string;
    energy_ev: number;
    frequency_hz: number;
}
export interface Levels {
    kind: "levels";
    title: string;
    ok: boolean;
    scale: Scale;
    states: LevelState[];
    transitions: Transition[];
    /** driven transitions that share an upper state: their photons differ by the two-photon resonance */
    pairs: Pair[];
    remarks: string[];
    problems: Problem[];
}
export function readLevels(text: string): Levels;
export interface Row {
    energy: number;
    states: string[];
}
export interface Panel {
    rows: Row[];
    y: number[];
    breaks: boolean[];
    height: number;
    transitions: number[];
}
/** States joined by transitions share a panel; a state with none joins the panel of the state before it. Each panel's
 *  distinct energies are rows, lowest first, with a height for each gap: in proportion, except that a gap more than
 *  BREAK times a neighbour is drawn short and broken (scale broken); in proportion throughout (linear); or by the log
 *  of the energy above the lowest (log). */
export function panels(d: Levels, tall?: number, minGap?: number, brokenGap?: number): Panel[];
/** A number in SI with a prefix and four figures: 589.0 nm, 1.772 GHz, 10.20 eV, 1.585 pm. */
export function si(v: number, unit: string): string;
