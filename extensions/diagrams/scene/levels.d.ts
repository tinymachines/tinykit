// The types of scene/levels.js (tinykit #17): the levels picture as scenes on the vector layer.
import type { Levels, Transition } from "../read/levels.js";
import type { Scene } from "../../vector/scene.js";

export const W: number, X0: number, X1: number, TOP: number, FOOT: number;
/** what an arrow says in the list's terms: a no-photon step's energy, else its wavelength or its frequency */
export function photon(tr: Transition): string;
/** an arrow's label: the value, and the label along the arrow if it fits its length, else null */
export function fitLabel(tr: Transition, length: number): { value: string; along: string | null };
/** one scene a panel, each on its own ruler, its labels placed */
export function levelsScenes(d: Levels): Scene[];
