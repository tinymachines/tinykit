// The types of say.js (tinykit #17): the diagrams' words with no DOM.

/** The words at a key such as "levels.p.up" (under dg), with {name} filled from data; English when a language lacks them. */
export function words(lang: string, key: string, data?: Record<string, unknown>): string;
/** a words function for one language, taking keys as the elements write them ("dg.levels.p.up") */
export function sayer(lang: string): (key: string, data?: Record<string, unknown>) => string;
