// Takes extensions/diagrams/fixture.json (tinykit #15): every starter's answer, and a few other texts', from
// mathematics' public reads (GET /api/v1/diagrams/<kind>?text=...). Run it by hand when mathematics' readings change
// or a starter's text does: the check then holds extensions/diagrams/read/*.js to these answers with no network call
// at run time. Taking it again also brings ahead.json up to date (the extension's README, "A reading changed here
// first"): an entry mathematics now answers the same is dropped, and a change once all its entries are.
//
//   bun run scripts/diagrams-fixture.ts [base]      base: https://mathematics.tinymachines.ai unless given
//   bun run scripts/diagrams-fixture.ts --ahead     fills ahead.json's answers from TinyKit's own readings, for the
//                                                   entries named there by hand; no network
import starters from "../extensions/diagrams/starters.js";
import WORDS from "../extensions/diagrams/words.js";
import { asAnswered, differences } from "../extensions/diagrams/hold.js";
import { readLevels } from "../extensions/diagrams/read/levels.js";
import { readBloch } from "../extensions/diagrams/read/bloch.js";
import { readBench } from "../extensions/diagrams/read/bench.js";
import { readOrbital } from "../extensions/diagrams/read/orbital.js";
import { readSpacetime } from "../extensions/diagrams/read/spacetime.js";

type Text = { id: string; lines: string[] };
type Change = { kind: string; name: string; what: string; spec: string; awaits: string; added?: unknown[]; entries: { id: string; text: string; answer: unknown }[] };
const AHEAD = new URL("../extensions/diagrams/ahead.json", import.meta.url);
const readers: Record<string, (t: string) => unknown> = { levels: readLevels, bloch: readBloch, bench: readBench, orbital: readOrbital, spacetime: readSpacetime };
/** a problem in English, as cell.js's words() says it, without the element (bun has no HTMLElement) */
const say = (kind: string, p: { code: string; data: Record<string, unknown> }) => {
  const s = `${kind}.p.${p.code}`.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), (WORDS as Record<string, unknown>).en);
  return typeof s === "string" ? s.replace(/\{(\w+)\}/g, (_m: string, k: string) => (p.data[k] == null ? "" : String(p.data[k]))) : `${kind}.p.${p.code}`;
};

const BASE = process.argv[2] ?? "https://mathematics.tinymachines.ai";
/** texts besides the starters: most are refused, so the words of a refusal are held as well as the numbers */
const BROKEN: Record<string, Text[]> = {
  levels: [
    { id: "broken-up", lines: ["A decay that goes up", "A  0     ground", "B  2 eV  upper", "fall  A ~> B"] },
    { id: "broken-names", lines: ["Missing and doubled", "A  0  ground", "A  1 eV  again", "B  3", "probe  A -> C", "light  A -> A loud"] },
    { id: "broken-dipole", lines: ["A dipole rule", "1s  0         n=1 l=0", "2s  10.2 eV  n=2 l=0", "jump  1s -> 2s"] },
    // no-photon (20 Nov): not refused, and the dipole rules and the two-photon pair are a photon's, so neither applies
    // (knock would break the l rule and bump would pair with probe at 3p, were they made by light)
    { id: "no-photon-rules", lines: ["Knocked up, not by light", "1s  0          n=1 l=0", "2s  10.2 eV   n=2 l=0", "3p  12.09 eV  n=3 l=1",
      "knock  1s -> 2s  no-photon", "probe  1s -> 3p", "bump   2s -> 3p  no-photon"] },
  ],
  bloch: [
    { id: "broken-two", lines: ["Two systems", "start 0", "cx 0 1", "h 1", "rx 0 pie"] },
    { id: "broken-start", lines: ["A late start", "h", "start 1", "dephase 2", "frob"] },
    // poles A B (20 Nov, tinykit #17; docs/diagrams.md section 2 at cc8d560): the two states named, and every way a
    // poles line is refused (one name, a name too long, the same name twice, a second poles line, after start)
    { id: "poles-named", lines: ["Two states of an atom", "poles A B", "start 0", "ry pi/2", "rz pi/3"] },
    { id: "poles-refused", lines: ["Names that do not read", "poles A", "poles groundstate e", "poles g g", "poles g e", "poles x y", "start 0", "poles a b", "h"] },
  ],
  bench: [
    { id: "broken-place", lines: ["Two in one square", "laser L 0,0 east", "mirror M 3,0 /", "detector D 3,0", "plate P 5,5 phase x"] },
    { id: "broken-none", lines: ["No light", "mirror M 1,1 \\", "detector D 4,1"] },
  ],
  orbital: [
    { id: "broken-numbers", lines: ["Out of range", "hydrogen n=2 l=2 m=0", "hydrogen n=3 l=1 m=3", "view sideways"] },
    { id: "broken-pair", lines: ["A pair too many", "pair box states 1 1 antisymmetric"] },
  ],
  spacetime: [
    { id: "broken-flat", lines: ["Too fast", "worldline rocket 0,0 5,2", "worldline back 0,4 1,2", "boost 1.2"] },
    { id: "broken-horizon", lines: ["Holding still inside", "schwarzschild", "hover at 1.5", "fall from 1"] },
  ],
};

const texts = (kind: string) => [...((starters as Record<string, Text[]>)[kind] ?? []), ...(BROKEN[kind] ?? [])];
const ahead = (await Bun.file(AHEAD).json().catch(() => ({ changes: [] }))) as { rule?: string; changes: Change[] };
const writeAhead = () => Bun.write(AHEAD, `${JSON.stringify(ahead, null, 1)}\n`);

if (process.argv[2] === "--ahead") {
  for (const c of ahead.changes) {
    for (const e of c.entries) {
      const t = texts(c.kind).find((x) => x.id === e.id);
      if (!t) throw new Error(`ahead.json: ${c.kind} ${e.id} is not a starter or one of this script's texts`);
      e.text = t.lines.join("\n");
      e.answer = asAnswered(readers[c.kind](e.text) as Parameters<typeof asAnswered>[0], say);
      console.log(`${c.kind} ${e.id}: TinyKit's answer written`);
    }
  }
  await writeAhead();
  process.exit(0);
}

const entries: { kind: string; id: string; text: string; answer: unknown }[] = [];
for (const [kind, list] of Object.entries(starters as Record<string, Text[]>)) {
  for (const s of [...list, ...(BROKEN[kind] ?? [])]) {
    const text = s.lines.join("\n");
    const r = await fetch(`${BASE}/api/v1/diagrams/${kind}?text=${encodeURIComponent(text)}`);
    if (!r.ok) throw new Error(`${kind} ${s.id}: HTTP ${r.status}`);
    const answer = (await r.json()) as Record<string, unknown>;
    delete answer.page;
    entries.push({ kind, id: s.id, text, answer });
    console.log(`${kind} ${s.id}: ${answer.ok ? "ok" : `${(answer.problems as unknown[]).length} problems`}`);
  }
}
const health = (await (await fetch(`${BASE}/api/v1/health`)).json().catch(() => ({}))) as { commit?: string };
const out = { from: BASE, commit: health.commit ?? null, taken: new Date().toLocaleDateString("en-CA"), entries };
await Bun.write(new URL("../extensions/diagrams/fixture.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${entries.length} answers written, mathematics at ${out.commit ?? "an unknown commit"}`);

// what mathematics now answers the same leaves ahead.json; a change goes when all its entries have
for (const c of ahead.changes) {
  c.entries = c.entries.filter((e) => {
    const f = entries.find((x) => x.kind === c.kind && x.id === e.id);
    const left = !f || f.text !== e.text || differences(e.answer, f.answer).length > 0;
    console.log(`ahead ${c.kind} ${e.id}: ${left ? "mathematics does not answer the same yet" : "mathematics answers the same now: dropped"}`);
    return left;
  });
}
ahead.changes = ahead.changes.filter((c) => c.entries.length > 0);
await writeAhead();
console.log(ahead.changes.length ? `still ahead of mathematics: ${ahead.changes.map((c) => `${c.kind} (${c.entries.length})`).join(", ")}` : "nothing ahead of mathematics");
