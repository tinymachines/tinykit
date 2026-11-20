// The types of scene/bench.js (tinykit #17): the bench's grid as a scene on the vector layer.
import type { Bench } from "../read/bench.js";
import type { Scene } from "../../vector/scene.js";

type Say = (key: string, data?: Record<string, unknown>) => string;
/** a share as a percentage, as the bench says it */
export function pc(x: number): string;
/** the picture's name for a reader, in t's language */
export function benchLabel(d: Bench, t: Say): string;
/** the scene of a reading, or null when it has no parts to draw */
export function benchScene(d: Bench, t: Say): Scene | null;
