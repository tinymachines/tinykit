// The site's real data, read from local git logs and checkouts at build time; never typed by hand. Run by
// scripts/data.sh (the kit's kit check and kit deploy run it before the build).
//   public/data/activity.json  commits a day over the last 60 days in the kit and every app on it (the bench's
//                              scrubber and ticker, the zoo's bars), and each repo's count and newest tag
//   public/data/apps.json      the apps Home lists: apps/*.yaml joined with what each checkout says (the kit tag it
//                              pins, its commits in the last 60 days, its last commit, its mark and the theme it opens
//                              in (scripts/badge.ts, the mark copied to public/data/apps/<id>/), its family hue, and the
//                              words of its station card as its live site publishes it (/card.json, kit v0.3.131)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { expand, loadApps } from "./apps";
import { badge, family } from "./badge";

const git = (path: string, ...args: string[]) => Bun.spawnSync(["git", "-C", path, ...args]).stdout.toString().trim();
// (TINYKIT_DATA_OUT names another folder: scripts/fleet.ts rebuilds the list between deploys into one of its own,
// never into public/data, which a build may be reading)
const OUT = process.env.TINYKIT_DATA_OUT ? resolve(process.env.TINYKIT_DATA_OUT) : resolve(import.meta.dir, "../public/data");

const today = new Date();
const days = Array.from({ length: 60 }, (_, i) => new Date(today.getTime() - (59 - i) * 86400e3).toLocaleDateString("en-CA"));
const per: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));

// "git@github.com:tinymachines/hotbits.git" or "https://github.com/tinymachines/astrostack.git" -> "tinymachines/hotbits"
const repoOf = (path: string) => git(path, "remote", "get-url", "origin").match(/[:/]([^/:]+\/[^/]+?)(\.git)?$/)?.[1] ?? null;

// A checkout's commits over the 60 days, every branch, counting only those that touch its folder: an app that is one
// folder of a bigger repo (astrostack/site, bradleyio/beta) counts its own work, not the repo's.
const counted = new Map<string, number>();
function commits(path: string): number {
  const seen = counted.get(path);
  if (seen !== undefined) return seen;
  let n = 0;
  for (const d of git(path, "log", "--all", `--since=${days[0]}`, "--format=%cs", "--", ".").split("\n")) if (d in per) { per[d]++; n++; }
  counted.set(path, n);
  return n;
}

// The kit tag an app pins: "git+ssh://git@github.com/tinymachines/kit.git#v0.1.8" -> "v0.1.8"
function kitTag(path: string): string | null {
  if (!existsSync(join(path, "package.json"))) return null;   // a project still in development, not on the kit yet
  const pkg = JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
  return String(pkg.dependencies?.["@tinymachines/kit"] ?? "").match(/#(v[\d.]+)$/)?.[1] ?? null;
}

const repos: Record<string, { repo: string | null; commits60: number; tag: string | null }> = {};
const kit = join(homedir(), "projects/kit");
repos.kit = { repo: repoOf(kit), commits60: commits(kit), tag: git(kit, "describe", "--tags", "--abbrev=0") || null };

// The app's own station card (kit v0.3.131, kit issue 66): what the live site publishes at /card.json, written by the
// kit after every build. The numbers above stay this checkout's (fresher than a site's last deploy); the card adds the
// app's own words, its line for the oriole and its kicker, and says when it was written. A site on an older kit, or one
// not answering in 8 s, has none.
interface CardWords { line?: string; kicker?: string; generated: string; kit?: string }
async function card(site: string | undefined): Promise<CardWords | null> {
  if (!site) return null;
  try {
    const r = await fetch(`${site}/card.json`, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
    if (!r.ok) return null;
    const c = (await r.json()) as { kind?: string; line?: string; kicker?: string; generated?: string; facts?: { k: string; v: string }[] };
    if (c?.kind !== "station" || typeof c.generated !== "string") return null;
    const kit = c.facts?.find((f) => f.k === "the kit")?.v;
    return { ...(c.line ? { line: c.line } : {}), ...(c.kicker ? { kicker: c.kicker } : {}), generated: c.generated, ...(kit ? { kit } : {}) };
  } catch { return null; }
}

const apps = await Promise.all(loadApps().map(async (m) => {
  const path = expand(m.path);
  const n = commits(path);
  repos[m.id] = { repo: repoOf(path), commits60: n, tag: git(path, "describe", "--tags", "--abbrev=0") || null };
  return { id: m.id, name: m.name, site: m.site, what: m.what, show: m.show, kit: kitTag(path), commits60: n, last: git(path, "log", "-1", "--format=%cs", "--", ".") || null,
    ...badge(m.id, path, OUT), family: family(m.site), card: await card(m.site) };
}));

const generated = new Date().toISOString().replace(/\.\d+Z$/, "Z");
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "activity.json"), JSON.stringify({ generated, what: "commits a day in the kit and the apps built on it, from their git logs",
  days: days.map((t) => ({ t, v: per[t] })), repos }, null, 1) + "\n");
writeFileSync(join(OUT, "apps.json"), JSON.stringify({ generated, kit: repos.kit.tag, apps: apps.filter((a) => a.show).map((a) => ({ ...a, show: undefined })) }, null, 1) + "\n");
console.log(`wrote public/data: ${Object.values(per).reduce((a, b) => a + b, 0)} commits over 60 days across ${counted.size} checkouts; ${apps.filter((a) => a.show).length} of ${apps.length} apps shown, ${apps.filter((a) => a.card).length} with a card`);
