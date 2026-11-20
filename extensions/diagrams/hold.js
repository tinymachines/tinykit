// Holds the readings to mathematics' answers (tinykit #15): each entry of fixture.json read again here and compared
// field by field, numbers to a part in a billion, words exactly. TinyKit's check runs it in the page; it runs in bun
// too. hold(fixture, readers, say) answers { held, failed: [{ kind, id, path, want, got }] }.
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
/** a reading as the API answers it: each problem as its line, code and English words */
export const asAnswered = (reading, say) => ({ ...reading, problems: reading.problems.map((p) => ({ line: p.line, code: p.code, text: say(reading.kind, p) })) });
export function hold(fixture, readers, say) {
  const failed = [];
  let held = 0;
  for (const e of fixture.entries) {
    const out = [];
    same(e.answer, asAnswered(readers[e.kind](e.text), say), "", out);
    if (out.length) failed.push(...out.slice(0, 3).map((f) => ({ kind: e.kind, id: e.id, ...f })));
    else held++;
  }
  return { held, failed };
}
