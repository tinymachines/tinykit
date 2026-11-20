// Holds the pictures to the picture fixture (tinykit #17): pictures.json, taken from the five elements before any kind
// moved onto the vector layer, and pictures-ahead.json, the pictures a change made here on purpose (each with what and
// why). Every text's pictures must be the fixture's, element for element and attribute for attribute in canonical form
// (../vector/same.js), and every canvas's pixels the same bytes; or, where the text is listed in pictures-ahead.json,
// that entry's. No DOM: the check runs it under bun on what toSVG draws, and on what the page's elements drew.
import { normal } from "../vector/same.js";

/** what each text's pictures must be: the ahead list's where it lists the text, else the fixture's. A text newer than
 *  the fixture (added to fixture.json since) is held only by a change that says so (new: true). */
export function expected(pictures, ahead = { changes: [] }) {
  const want = new Map();
  for (const e of pictures.entries) want.set(`${e.kind}/${e.id}`, { svgs: e.svgs, pixels: e.pixels, change: null });
  for (const c of ahead.changes) for (const e of c.entries) {
    const k = `${c.kind}/${e.id}`;
    if (!want.has(k) && !c.new) throw new Error(`pictures-ahead.json: ${k} is not a text in pictures.json, and ${c.name} does not say it is new`);
    if (want.has(k) && c.new) throw new Error(`pictures-ahead.json: ${k} is in pictures.json, and ${c.name} says it is new`);
    if (want.get(k)?.change) throw new Error(`pictures-ahead.json: ${k} is in two changes`);
    want.set(k, { svgs: e.svgs, pixels: e.pixels, change: c.name });
  }
  return want;
}

/** The first line two canonical pictures differ on, both ways. */
function firstDiff(a, b) {
  const x = a.split("\n"), y = b.split("\n");
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return `line ${i + 1}: was ${x[i] ?? "(nothing)"}, now ${y[i] ?? "(nothing)"}`;
  return "";
}

/** Hold what was drawn ([{ kind, id, svgs: [SVG text], pixels: [sha256] }]) to the fixture and the ahead list. Gives
 *  { held, ahead, entries, failed: [{ kind, id, why }], changes } where held counts the texts that match the fixture,
 *  ahead those that match their ahead entry, and changes names the ahead changes met. */
export function holdPictures(pictures, ahead, taken) {
  const want = expected(pictures, ahead), failed = [], changes = new Set();
  let held = 0, onAhead = 0;
  for (const t of taken) {
    const w = want.get(`${t.kind}/${t.id}`);
    if (!w) { failed.push({ kind: t.kind, id: t.id, why: "not a text in pictures.json" }); continue; }
    const got = t.svgs.map(normal);
    let why = "";
    if (got.length !== w.svgs.length) why = `${got.length} pictures, the fixture ${w.svgs.length}`;
    else { const i = got.findIndex((g, i) => g !== w.svgs[i]); if (i >= 0) why = `picture ${i + 1}, ${firstDiff(w.svgs[i], got[i])}`; }
    if (!why && JSON.stringify(t.pixels) !== JSON.stringify(w.pixels)) why = `the canvases' pixels differ (${t.pixels.length} canvases, the fixture ${w.pixels.length})`;
    if (why) failed.push({ kind: t.kind, id: t.id, why: w.change ? `${why} (held to pictures-ahead.json's ${w.change})` : why });
    else if (w.change) { onAhead++; changes.add(w.change); }
    else held++;
  }
  return { held, ahead: onAhead, entries: taken.length, failed, changes: [...changes] };
}
