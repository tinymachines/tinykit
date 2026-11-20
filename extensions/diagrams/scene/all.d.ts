// The types of scene/all.js (tinykit #17): the kinds whose pictures are scenes on the vector layer.
import type { Scene } from "../../vector/scene.js";

export const SCENES: Record<string, (text: string, t: (key: string, data?: Record<string, unknown>) => string) => Scene[]>;
export const MOVED: string[];
export function scenesOf(kind: string, text: string, lang?: string): Scene[];
export function drawn(kind: string, text: string, colours?: Record<string, number[]>, lang?: string): Promise<{ svgs: string[]; pixels: string[] }>;
