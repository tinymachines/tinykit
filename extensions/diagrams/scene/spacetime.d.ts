// The types of scene/spacetime.js (tinykit #17): the spacetime picture as a scene on the vector layer.
import type { Spacetime } from "../read/spacetime.js";
import type { Scene } from "../../vector/scene.js";

type Say = (key: string, data?: Record<string, unknown>) => string;
/** what a reading says in words, one line each, in t's language */
export function spacetimeSays(d: Spacetime, t: Say): string[];
/** the scene of a reading, its words in t's language */
export function spacetimeScene(d: Spacetime, t: Say): Scene;
