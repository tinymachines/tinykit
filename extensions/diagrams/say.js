// The diagrams' words with no DOM (tinykit #17): cell.js speaks through this on a page, and a scene (./scene/) or a
// server through it with no page at all.
import WORDS from "./words.js";

/** The words at a key such as "levels.p.up" (under dg), with {name} filled from data; English when a language lacks them. */
export function words(lang, key, data = {}) {
  const at = (w) => key.split(".").reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), w);
  const s = at(WORDS[lang] ?? WORDS.en) ?? at(WORDS.en);
  if (typeof s !== "string") return key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (data[k] === undefined || data[k] === null ? "" : String(data[k])));
}
/** a words function for one language, taking keys as the elements write them ("dg.levels.p.up") */
export const sayer = (lang) => (key, data) => words(lang, key.replace(/^dg\./, ""), data);
