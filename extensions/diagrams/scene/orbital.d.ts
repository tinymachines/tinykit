// The types of scene/orbital.js (tinykit #17): the orbital pictures as scenes on the vector layer.
import type { Orbital, HItem, PItem } from "../read/orbital.js";
import type { Scene } from "../../vector/scene.js";

type Say = (key: string, data?: Record<string, unknown>) => string;
type Pair = PItem;
export function nameOf(hy: HItem): string;
export function span(hy: HItem): number;
/** a density's side in pixels */
export const PX: number;
/** what the pictures say in words, in t's language */
export function says(t: Say): { h: (hy: HItem) => string; nodes: (hy: HItem) => string; peak: (hy: HItem) => string; pair: (p: Pair) => string };
/** a hydrogen state on the plane through the nucleus: its density a raster, its nodes over it */
export function sliceScene(hy: HItem): Scene;
/** two particles in a box: their density a raster, the diagonal over it */
export function pairScene(p: Pair): Scene;
/** the chance of each distance, every hydrogen state on one axis */
export function radialScene(hs: HItem[], label: string): Scene;
/** every picture of a reading, in the order drawn */
export function orbitalScenes(d: Orbital, t: Say): Scene[];
