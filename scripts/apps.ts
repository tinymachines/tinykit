// The apps built on the kit: one manifest per app in apps/<id>.yaml, the only list there is. A manifest holds what a
// person decides (the name, the address, the line Home shows, whether and where it is listed, where the checkout is);
// everything else (the repo, the kit tag it pins, its commits) is read from that checkout by scripts/data.ts at build
// time. An app with a manifest of its own (app.yaml in its folder, the kit's since v0.3.22) says its name, site, line,
// show and order there, and that wins over apps/<id>.yaml, which then needs only the id and the path; apps/<id> is
// a link to its repo. This file loads and checks the manifests, and is the CLI that keeps them:
//   bun run scripts/apps.ts list
//   bun run scripts/apps.ts show <id>
//   bun run scripts/apps.ts add <path> [key=value ...]   name, site and what start from the app's src/app.config.ts
//   bun run scripts/apps.ts set <id> key=value [...]
//   bun run scripts/apps.ts rm <id>
//   bun run scripts/apps.ts tm [--auth] the entries tm:// (tinymachines/public api/mcp_servers.json) needs for every app
//                                       whose live API is an MCP server (kit v0.3.87): asked of each app's /api/v1/about
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

export interface AppManifest {
  id: string;      // the file name, lowercase: hotbits
  name: string;    // as the app writes it: AstroStack
  site?: string;   // https://...; none yet for a project still in development (Home lists it without a link)
  path: string;    // the local checkout of the app (the folder with its package.json, if it is a kit app): ~/projects/hotbits
  what: string;    // the line Home shows under the name
  show: boolean;   // listed on Home
  order: number;   // place on Home, low first
}

// (TINYKIT_APPS names another folder of manifests: scripts/fleet.ts's own check runs on a copy with one broken)
const DIR = process.env.TINYKIT_APPS ? resolve(process.env.TINYKIT_APPS) : resolve(import.meta.dir, "../apps");
const KEYS: (keyof AppManifest)[] = ["id", "name", "site", "path", "what", "show", "order"];
const file = (id: string) => join(DIR, `${id}.yaml`);
export const expand = (p: string) => (p.startsWith("~/") ? join(homedir(), p.slice(2)) : p);

// Everything wrong with a manifest, in words; empty when it is fine.
export function problems(m: Partial<AppManifest>, id?: string): string[] {
  const out: string[] = [];
  for (const k of KEYS) if (k !== "site" && (m[k] === undefined || m[k] === "")) out.push(`${k} is missing`);
  for (const k of Object.keys(m)) if (!KEYS.includes(k as keyof AppManifest)) out.push(`${k} is not a manifest field (${KEYS.join(", ")})`);
  if (m.id !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(m.id)) out.push(`id "${m.id}" must be lowercase letters, digits and dashes`);
  if (id !== undefined && m.id !== id) out.push(`id "${m.id}" does not match its file ${id}.yaml`);
  if (m.site !== undefined && !/^https:\/\/[^/\s]+\/?$/.test(m.site)) out.push(`site "${m.site}" must be https://host`);
  if (m.show !== undefined && typeof m.show !== "boolean") out.push("show must be true or false");
  if (m.order !== undefined && !Number.isFinite(m.order)) out.push("order must be a number");
  for (const k of ["name", "what"] as const) if (typeof m[k] === "string" && m[k].includes("—")) out.push(`${k} has an em dash`);
  if (typeof m.path === "string" && !existsSync(join(expand(m.path), ".git")) && !existsSync(join(expand(m.path), "package.json"))) out.push(`path ${m.path} is neither a checkout nor an app folder`);
  return out;
}

export function loadApps(): AppManifest[] {
  const apps: AppManifest[] = [];
  const bad: string[] = [];
  for (const f of readdirSync(DIR).filter((f) => f.endsWith(".yaml")).sort()) {
    const id = f.slice(0, -5);
    // a manifest that will not parse (half written, say) is named with the rest, not thrown from the middle
    const yaml = <T,>(file: string, as: string): T | null => { try { return Bun.YAML.parse(readFileSync(file, "utf8")) as T; } catch (e) { bad.push(`${as}: ${String((e as Error)?.message ?? e)}`); return null; } };
    let m = yaml<Partial<AppManifest>>(join(DIR, f), `apps/${f}`);
    if (m === null) continue;
    const own = typeof m?.path === "string" ? join(expand(m.path), "app.yaml") : "";
    if (own && existsSync(own)) {
      const a = yaml<Partial<AppManifest> & Record<string, unknown>>(own, own);
      if (a === null) continue;
      if (a?.id !== id) { bad.push(`${own}: its id "${a?.id}" is not ${id}`); continue; }
      m = { ...m, ...Object.fromEntries((["name", "site", "what", "show", "order"] as const).filter((k) => a[k] !== undefined).map((k) => [k, a[k]])) };
    }
    const p = problems(m ?? {}, id);
    if (p.length) bad.push(`apps/${f}: ${p.join("; ")}`);
    else apps.push(m as AppManifest);
  }
  if (bad.length) throw new Error(bad.join("\n"));
  return apps.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

function save(m: AppManifest) {
  const p = problems(m, m.id);
  if (p.length) throw new Error(`apps/${m.id}.yaml not written: ${p.join("; ")}`);
  const ordered = Object.fromEntries(KEYS.filter((k) => m[k] !== undefined && m[k] !== "").map((k) => [k, m[k]]));
  writeFileSync(file(m.id), Bun.YAML.stringify(ordered, null, 2) + "\n");
}

// key=value pairs from the command line, typed for the fields that are not strings.
function pairs(args: string[]): Partial<AppManifest> {
  const out: Record<string, unknown> = {};
  for (const a of args) {
    const i = a.indexOf("=");
    if (i < 1) throw new Error(`"${a}" is not key=value`);
    const k = a.slice(0, i), v = a.slice(i + 1);
    out[k] = k === "show" ? v === "true" : k === "order" ? Number(v) : v;
  }
  return out as Partial<AppManifest>;
}

// What an app says about itself in src/app.config.ts, where it is a plain string literal.
function fromConfig(path: string): Partial<AppManifest> {
  const f = join(path, "src/app.config.ts");
  if (!existsSync(f)) return {};
  const src = readFileSync(f, "utf8");
  const field = (k: string) => src.match(new RegExp(`^\\s*${k}:\\s*"([^"]*)"`, "m"))?.[1];
  const name = field("name"), site = field("site"), tagline = field("tagline");
  return { ...(name && { name }), ...(site && { site }), ...(tagline && { what: tagline[0].toUpperCase() + tagline.slice(1) + "." }) };
}

const tilde = (p: string) => (p.startsWith(homedir() + "/") ? "~/" + p.slice(homedir().length + 1) : p);

function show(m: AppManifest) {
  console.log(Bun.YAML.stringify(Object.fromEntries(KEYS.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])), null, 2));
}

// tm:// reads an MCP server by its endpoint, over streamable HTTP. Without `auth` it reads anonymously: an app's public
// reads, which is what tm:// lists. --auth adds the name of an environment variable holding the Authorization header
// (scheme and token, never written here): a read token minted for tm:// on the app, set in tm's service first.
async function tm(apps: AppManifest[], withAuth: boolean) {
  const out: Record<string, { endpoint: string; transport: string; what: string; auth?: string }> = {};
  const skipped: string[] = [];
  for (const a of apps.filter((a) => a.site)) {
    const about = await fetch(`${a.site}/api/v1/about`, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as { links?: { mcp?: string }; line?: string } | null;
    if (!about?.links?.mcp) { skipped.push(a.id); continue; }
    out[a.id] = { endpoint: `${a.site}${about.links.mcp}`, transport: "streamable-http", what: about.line ?? `${a.name}: ${a.what}`, ...(withAuth ? { auth: `KIT_${a.id.toUpperCase().replace(/-/g, "_")}_TOKEN` } : {}) };
  }
  console.log(JSON.stringify(out, null, 1));
  console.error(`${Object.keys(out).length} with MCP; not yet (no API, or a kit before v0.3.87): ${skipped.join(", ")}`);
}

function main([cmd, ...rest]: string[]) {
  const apps = loadApps();
  const find = (id?: string) => apps.find((a) => a.id === id) ?? (() => { throw new Error(`no app "${id}" (${apps.map((a) => a.id).join(", ")})`); })();
  switch (cmd) {
    case undefined:
    case "list":
      for (const a of apps) console.log(`${String(a.order).padStart(3)}  ${a.show ? "shown " : "hidden"}  ${a.id.padEnd(12)} ${(a.site ?? "(no site yet)").padEnd(36)} ${a.path}`);
      break;
    case "show":
      show(find(rest[0]));
      break;
    case "add": {
      const [where, ...kv] = rest;
      if (!where) throw new Error("add <path to the app's checkout> [key=value ...]");
      const path = resolve(expand(where));
      const top = Bun.spawnSync(["git", "-C", path, "rev-parse", "--show-toplevel"]).stdout.toString().trim();
      const m = { id: basename(top || path), show: true, order: Math.max(0, ...apps.map((a) => a.order)) + 10, ...fromConfig(path), path: tilde(path), ...pairs(kv) } as AppManifest;
      m.id = m.id.toLowerCase().replace(/[^a-z0-9-]/g, "");
      if (existsSync(file(m.id))) throw new Error(`apps/${m.id}.yaml exists; use set`);
      save(m);
      console.log(`wrote apps/${m.id}.yaml`);
      show(m);
      break;
    }
    case "set": {
      const m = { ...find(rest[0]), ...pairs(rest.slice(1)) };
      if (m.id !== rest[0]) throw new Error("the id is the file name; rm and add to rename");
      save(m);
      show(m);
      break;
    }
    case "rm":
      rmSync(file(find(rest[0]).id));
      console.log(`removed apps/${rest[0]}.yaml`);
      break;
    case "tm":
      return tm(apps, rest.includes("--auth"));
    default:
      throw new Error(`unknown command "${cmd}": list, show, add, set, rm, tm`);
  }
}

if (import.meta.main) {
  try { await main(process.argv.slice(2)); } catch (e) { console.error((e as Error).message); process.exit(1); }
}
