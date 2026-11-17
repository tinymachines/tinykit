// The launcher's list, rebuilt when a manifest changes (kit issue 96; Brad, 2026-11-17: "Yes we should have it
// trigger the update"). launch.tinymachines.ai and every pad read fleet.json, and Home reads data/apps.json; both
// were made only by a TinyKit deploy, so a new app or a new name waited for one.
//
// This is run every minute by deploy/tinykit-fleet.timer. It reads the manifests (apps/*.yaml here, and each app's
// own app.yaml and src/app.config.ts in its checkout) and hashes them. Nothing changed: it stops, having read a few
// small files. Something changed: it builds the list again the way a deploy does (scripts/data.ts, then the kit's
// `kit fleet`) in a folder of its own, looks it over, and only then puts it on the live site:
//
//   data/apps.json, data/apps/<id>/   the apps and their marks (Home, and the atlas every app's build reads)
//   fleet.json, fleet/                the pads' list and marks (launch.tinymachines.ai)
//
// A manifest that is broken or half written (bad YAML, a missing field, a path that is not there) fails the build,
// and so does a list that came out empty or lost more than half its apps: the live list is left as it was, the
// reason is said once, and nothing more is tried until a manifest changes again. Each file goes in by a rename, so
// a reader never sees half of one.
//
//   bun scripts/fleet.ts            rebuild if a manifest changed since the last rebuild
//   bun scripts/fleet.ts --force    rebuild now
//   bun scripts/fleet.ts --status   what it last did, and whether the manifests have changed since
//
// TINYKIT_ROOT: the site's folder (default /var/www/tinykit.tinymachines.ai). STATE_DIRECTORY (systemd's) or out/:
// where it keeps what it last built. TINYKIT_APPS: another folder of manifests (the check's). TINYKIT_KIT: another
// kit command than this app's own (to try a kit that is not released yet).
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

const HERE = resolve(import.meta.dir, "..");
const ROOT = resolve(process.env.TINYKIT_ROOT ?? "/var/www/tinykit.tinymachines.ai");
const APPS = process.env.TINYKIT_APPS ? resolve(process.env.TINYKIT_APPS) : join(HERE, "apps");
const STATE = join(process.env.STATE_DIRECTORY ? resolve(process.env.STATE_DIRECTORY.split(":")[0]) : join(HERE, "out"), "fleet-state.json");
const expand = (p: string) => (p.startsWith("~/") ? join(homedir(), p.slice(2)) : p);
const sha = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");

interface State { built?: string; failed?: string; at?: string; said?: string; apps?: number; files?: Record<string, string> }
const state: State = (() => { try { return JSON.parse(readFileSync(STATE, "utf8")) as State; } catch { return {}; } })();
const keep = (s: State) => { mkdirSync(resolve(STATE, ".."), { recursive: true }); writeFileSync(`${STATE}.tmp`, JSON.stringify(s, null, 1) + "\n"); renameSync(`${STATE}.tmp`, STATE); };

/** Every file that says who an app is, with a hash of what it holds now. A manifest that cannot be read as YAML still
 *  counts (its text is hashed), so mending it is a change too. */
function manifests(): Record<string, string> {
  const out: Record<string, string> = {};
  const add = (f: string) => { if (existsSync(f)) out[f] = sha(readFileSync(f)); };
  for (const f of existsSync(APPS) ? readdirSync(APPS).filter((x) => x.endsWith(".yaml")).sort() : []) {
    const file = join(APPS, f);
    add(file);
    let path = "";
    try { const m = Bun.YAML.parse(readFileSync(file, "utf8")) as { path?: unknown } | null; if (typeof m?.path === "string") path = expand(m.path); } catch { /* broken: its text above is what counts */ }
    if (path) { add(join(path, "app.yaml")); add(join(path, "src/app.config.ts")); }
  }
  return out;
}

const count = (file: string, site: boolean): number => {
  try { const j = JSON.parse(readFileSync(file, "utf8")) as { apps?: { id?: unknown; name?: unknown; site?: unknown }[] }; return (j.apps ?? []).filter((a) => typeof a?.id === "string" && typeof a?.name === "string" && (!site || a.site)).length; }
  catch { return -1; }
};

async function run(cmd: string[], env: Record<string, string>): Promise<{ ok: boolean; said: string }> {
  const p = Bun.spawn(cmd, { cwd: HERE, env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  // what went wrong, as the program said it: its error lines, not the source it prints round them or its stack
  const lines = (err.trim() || out.trim()).split("\n").map((l) => l.trimEnd()).filter(Boolean);
  const from = lines.findIndex((l) => /^\w*error:/i.test(l)), said = (from >= 0 ? lines.slice(from) : lines.slice(-3)).filter((l) => !/^\s+at |^Bun v|^\s*\d+ \||^\s*\^/.test(l));
  return { ok: code === 0, said: said.slice(0, 4).join(" | ").replace(/^error:\s*/i, "").slice(0, 400) };
}

/** Builds the list in a folder of its own and looks it over. Returns the folder, or why not. */
async function build(): Promise<{ dir: string; apps: number } | { why: string }> {
  const dir = mkdtempSync(join(tmpdir(), "tinykit-fleet-"));
  const got = await make(dir).catch((e) => ({ why: String(e).slice(0, 300) }));
  if ("why" in got) rmSync(dir, { recursive: true, force: true });
  return got;
}
async function make(dir: string): Promise<{ dir: string; apps: number } | { why: string }> {
  const data = await run([process.execPath, "run", "scripts/data.ts"], { TINYKIT_DATA_OUT: join(dir, "data"), TINYKIT_APPS: APPS });
  if (!data.ok) return { why: `the manifests could not be read: ${data.said}` };
  const fleet = await run([process.execPath, process.env.TINYKIT_KIT ?? join(HERE, "node_modules/.bin/kit"), "fleet", dir], {});
  if (!fleet.ok) return { why: `the pads' list could not be made: ${fleet.said}` };
  const listed = count(join(dir, "data/apps.json"), false), apps = count(join(dir, "fleet.json"), true), live = count(join(ROOT, "fleet.json"), true);
  if (listed < 1 || apps < 1) return { why: `the new list is empty (${listed} apps, ${apps} with a site)` };
  if (live > 0 && apps * 2 < live) return { why: `the new list has ${apps} apps and the live one ${live}: more than half gone is taken for a mistake` };
  const made = JSON.parse(readFileSync(join(dir, "fleet.json"), "utf8")) as { apps: { id: string; logo: string | null; logoDark: string | null }[] };
  for (const a of made.apps) for (const m of [a.logo, a.logoDark]) if (m && !existsSync(join(dir, m))) return { why: `${a.id}'s mark ${m} was not made` };
  return { dir, apps };
}

/** Puts a built list on the site: the marks first, then each list by a rename, the pads' last. */
function publish(dir: string) {
  for (const d of ["data/apps", "fleet"]) if (existsSync(join(dir, d))) cpSync(join(dir, d), join(ROOT, d), { recursive: true });
  for (const f of ["data/apps.json", "fleet.json"]) {
    mkdirSync(resolve(join(ROOT, f), ".."), { recursive: true });
    cpSync(join(dir, f), join(ROOT, `${f}.new`));
    renameSync(join(ROOT, `${f}.new`), join(ROOT, f));
  }
}

const now = manifests(), hash = sha(JSON.stringify(now));
const changed = Object.keys({ ...now, ...(state.files ?? {}) }).filter((f) => now[f] !== state.files?.[f]).map((f) => f.replace(homedir(), "~"));
const force = process.argv.includes("--force");

if (process.argv.includes("--status")) {
  console.log(`last: ${state.at ?? "never"}, ${state.said ?? "nothing yet"}`);
  console.log(hash === state.built ? "the manifests are as they were then" : hash === state.failed ? "the manifests are as they were when that failed: nothing is tried until one changes" : `changed since: ${changed.join(", ") || "(first run)"}`);
  process.exit(0);
}
if (!force && (hash === state.built || hash === state.failed)) process.exit(0);
if (!existsSync(ROOT)) { console.error(`fleet: there is no site at ${ROOT}`); process.exit(1); }

const at = new Date().toISOString().replace(/\.\d+Z$/, "Z");
const what = state.files ? (changed.length ? `changed: ${changed.slice(0, 6).join(", ")}${changed.length > 6 ? ` and ${changed.length - 6} more` : ""}` : "asked for") : "first run";
const got = await build();
if ("why" in got) {
  const said = `NOT rebuilt, the live list is kept as it was (${what}): ${got.why}`;
  keep({ ...state, failed: hash, at, said, files: now });
  console.error(`fleet: ${said}`);
  process.exit(1);
}
publish(got.dir);
rmSync(got.dir, { recursive: true, force: true });
const said = `rebuilt from the manifests, ${got.apps} apps (${what})`;
keep({ built: hash, at, said, apps: got.apps, files: now });
console.log(`fleet: ${said}`);
