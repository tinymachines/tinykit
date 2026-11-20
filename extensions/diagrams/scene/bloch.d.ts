// The types of scene/bloch.js (tinykit #17): the sphere as a scene on the vector layer.
import type { Bloch } from "../read/bloch.js";
import type { Scene } from "../../vector/scene.js";

type V3 = [number, number, number];
export const S: number, C: number, R: number;
/** where the sphere is looked at from until a drag turns it */
export const VIEW: { yaw: number; el: number };
/** the points of the path from one step to the next */
export function arc(from: V3, to: V3, op: string, n?: number): V3[];
/** the picture's name for a reader at step k, in t's language */
export function blochLabel(d: Bloch, k: number, t: (key: string, data?: Record<string, unknown>) => string): string;
/** the sphere at step k, prog of the way along the arc into it, turned to view */
export function blochScene(d: Bloch, k: number, prog?: number, view?: { yaw: number; el: number }, label?: string | null): Scene;
