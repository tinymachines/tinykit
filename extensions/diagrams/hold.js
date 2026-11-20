// Holds the readings to mathematics' answers (tinykit #15): each entry of fixture.json read again here and compared
// field by field, numbers to a part in a billion, words exactly. TinyKit's check runs it in the page; it runs in bun
// too. A change made here before mathematics' API has it is in ahead.json (README, "A reading changed here first"):
// an entry named there is held to TinyKit's own answer, and a field the change adds is set aside elsewhere only where
// it has its usual value. hold(fixture, readers, say, ahead, starters) answers
// { held, ahead, entries, failed: [{ kind, id, path, want, got }] }: held to mathematics, held to ahead.json, in all.
const close = (a, b) => a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
function same(want, got, path, out) {
  if (typeof want === "number" && typeof got === "number") { if (!close(want, got)) out.push({ path, want, got }); return; }
  if (Array.isArray(want)) {
    if (!Array.isArray(got) || got.length !== want.length) { out.push({ path, want: JSON.stringify(want)?.slice(0, 80), got: JSON.stringify(got)?.slice(0, 80) }); return; }
    want.forEach((w, i) => same(w, got[i], `${path}[${i}]`, out));
    return;
  }
  if (want && typeof want === "object") {
    if (!got || typeof got !== "object") { out.push({ path, want: "an object", got }); return; }
    for (const k of new Set([...Object.keys(want), ...Object.keys(got)])) same(want[k], got[k], `${path}.${k}`, out);
    return;
  }
  if (want !== got) out.push({ path, want, got });
}
/** the differences between two answers, [] when they hold */
export const differences = (want, got) => { const out = []; same(want, got, "", out); return out; };
/** a reading as the API answers it: each problem as its line, code and English words */
export const asAnswered = (reading, say) => ({ ...reading, problems: reading.problems.map((p) => ({ line: p.line, code: p.code, text: say(reading.kind, p) })) });
/** an answer with the fields a change added taken out where they have their usual value ({ in: "transitions",
 *  field: "no_photon", usual: false } in each of a list's items, or { in: null, field: "poles", usual: ["0", "1"] } on
 *  the answer itself); a field with any other value stays, so it still differs */
export function withoutAdded(answer, added = []) {
  const a = { ...answer };
  for (const f of added) {
    if (f.in == null) { if (differences(f.usual, a[f.field]).length === 0) delete a[f.field]; continue; }
    if (!Array.isArray(a[f.in])) continue;
    a[f.in] = a[f.in].map((x) => { if (x && x[f.field] === f.usual) { const y = { ...x }; delete y[f.field]; return y; } return x; });
  }
  return a;
}
export function hold(fixture, readers, say, ahead = { changes: [] }, starters = null) {
  const failed = [];
  let held = 0, kept = 0;
  const added = (kind) => ahead.changes.filter((c) => c.kind === kind).flatMap((c) => c.added ?? []);
  const own = new Map(ahead.changes.flatMap((c) => c.entries.map((e) => [`${c.kind}/${e.id}`, { ...e, kind: c.kind }])));
  const fail = (e, out) => failed.push(...out.slice(0, 3).map((f) => ({ kind: e.kind, id: e.id, ...f })));
  for (const e of fixture.entries) {
    // the fixture is mathematics' answer to the starter as it is now: a starter changed since it was taken fails here
    const st = starters?.[e.kind]?.find((s) => s.id === e.id);
    if (st && st.lines.join("\n") !== e.text) fail(e, [{ path: "text", want: "the starter's text now", got: "the text the fixture was taken for" }]);
    const mine = own.get(`${e.kind}/${e.id}`);
    if (mine) {
      own.delete(`${e.kind}/${e.id}`);
      if (mine.text !== e.text) { fail(e, [{ path: "text", want: "ahead.json's text", got: "the fixture's" }]); continue; }
      const out = differences(mine.answer, asAnswered(readers[e.kind](e.text), say));
      if (out.length) fail(e, out); else kept++;
      continue;
    }
    const out = differences(e.answer, withoutAdded(asAnswered(readers[e.kind](e.text), say), added(e.kind)));
    if (out.length) fail(e, out); else held++;
  }
  // an ahead entry with no fixture entry under it holds nothing to mathematics: take the fixture again
  for (const e of own.values()) fail(e, [{ path: "", want: "a fixture entry under ahead.json's", got: "none" }]);
  return { held, ahead: kept, entries: fixture.entries.length, failed };
}
