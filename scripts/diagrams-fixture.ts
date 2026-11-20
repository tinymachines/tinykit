// Takes extensions/diagrams/fixture.json (tinykit #15): every starter's answer, and a few broken texts', from
// mathematics' public reads (GET /api/v1/diagrams/<kind>?text=...). Run it by hand, once, when mathematics' readings
// change: the check then holds extensions/diagrams/read/*.js to these answers with no network call at run time.
//
//   bun run scripts/diagrams-fixture.ts [base]      base: https://mathematics.tinymachines.ai unless given
import starters from "../extensions/diagrams/starters.js";

const BASE = process.argv[2] ?? "https://mathematics.tinymachines.ai";
/** texts each kind refuses, so the words of a refusal are held as well as the numbers */
const BROKEN: Record<string, { id: string; lines: string[] }[]> = {
  levels: [
    { id: "broken-up", lines: ["A decay that goes up", "A  0     ground", "B  2 eV  upper", "fall  A ~> B"] },
    { id: "broken-names", lines: ["Missing and doubled", "A  0  ground", "A  1 eV  again", "B  3", "probe  A -> C", "light  A -> A loud"] },
    { id: "broken-dipole", lines: ["A dipole rule", "1s  0         n=1 l=0", "2s  10.2 eV  n=2 l=0", "jump  1s -> 2s"] },
  ],
  bloch: [
    { id: "broken-two", lines: ["Two systems", "start 0", "cx 0 1", "h 1", "rx 0 pie"] },
    { id: "broken-start", lines: ["A late start", "h", "start 1", "dephase 2", "frob"] },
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

const entries: { kind: string; id: string; text: string; answer: unknown }[] = [];
for (const [kind, list] of Object.entries(starters as Record<string, { id: string; lines: string[] }[]>)) {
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
