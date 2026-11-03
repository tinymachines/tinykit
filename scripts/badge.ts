// Each app's badge on Home: its mark and the theme it opens in, read from its checkout at build time (scripts/data.ts
// calls this; nothing here is typed in), and its hue in the Meatball Labs family, from meatball.ai's registry.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

// The kit's built-in themes, as the app's pinned kit has them (node_modules/@tinymachines/kit/src/lib/theme.ts: one
// line per theme, its colours in ORDER), read as text: the theme module is for the browser.
const ORDER = ["ground", "sheet", "ink", "ink2", "mute", "line", "tint", "brand", "brandBg", "onInk", "onInkMute", "alert", "mapSea", "mapLand", "mapLine"];
type Swatch = { id: string; name: string; ground: string; sheet: string; ink: string; brand: string };
const builtInCache = new Map<string, Swatch[]>();
function builtIn(path: string): Swatch[] {
  const f = [join(path, "node_modules/@tinymachines/kit/src/lib/theme.ts"), join(homedir(), "projects/kit/src/lib/theme.ts")].find(existsSync);
  if (!f) return [];
  const hit = builtInCache.get(f);
  if (hit) return hit;
  const out: Swatch[] = [];
  for (const m of readFileSync(f, "utf8").matchAll(/\{ id: "([a-z0-9-]+)", name: "([^"]+)", colors: c\("([0-9a-f ]+)"\)/g)) {
    const hex = m[3].split(" ");
    const at = (k: string) => "#" + hex[ORDER.indexOf(k)];
    out.push({ id: m[1], name: m[2], ground: at("ground"), sheet: at("sheet"), ink: at("ink"), brand: at("brand") });
  }
  builtInCache.set(f, out);
  return out;
}

// The app's own themes: object literals with id, name and a colors block, in app.config.ts or a module it imports
// from ./ (amy-io's src/theme.ts).
function ownThemes(src: string, dir: string): Swatch[] {
  const texts = [src];
  for (const m of src.matchAll(/^import \{[^}]*\} from "\.\/([^"]+)";/gm)) {
    const f = [join(dir, m[1] + ".ts"), join(dir, m[1], "index.ts")].find(existsSync);
    if (f) texts.push(readFileSync(f, "utf8"));
  }
  const out: Swatch[] = [];
  for (const t of texts) for (const m of t.matchAll(/\{\s*id: "([a-z0-9-]+)",\s*name: "([^"]+)",\s*colors: \{([^}]*)\}/g)) {
    const col = (k: string) => m[3].match(new RegExp(`\\b${k}: "(#[0-9a-fA-F]{6})"`))?.[1];
    const ground = col("ground"), sheet = col("sheet"), ink = col("ink"), brand = col("brand");
    if (ground && sheet && ink && brand) out.push({ id: m[1], name: m[2], ground: ground.toLowerCase(), sheet: sheet.toLowerCase(), ink: ink.toLowerCase(), brand: brand.toLowerCase() });
  }
  return out;
}

const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export interface Badge { logo: string | null; logoDark: string | null; theme: (Swatch & { dark: boolean }) | null }

// What src/app.config.ts says of the app's mark and theme (plain data, read as text), the mark copied to
// public/data/apps/<id>/ so Home can show it. The theme is the one a new reader sees: `default`, or the light one when
// that is "auto", or the first pair's light, or the kit's Paper; found among the app's own themes, then the kit's.
export function badge(id: string, path: string, out: string): Badge {
  const f = join(path, "src/app.config.ts");
  if (!existsSync(f)) return { logo: null, logoDark: null, theme: null };
  const src = readFileSync(f, "utf8");
  const field = (k: string) => src.match(new RegExp(`^\\s*${k}:\\s*"([^"]*)"`, "m"))?.[1];
  const copy = (served: string | undefined) => {
    if (!served || !existsSync(join(path, "public", served))) return null;
    mkdirSync(join(out, "apps", id), { recursive: true });
    copyFileSync(join(path, "public", served), join(out, "apps", id, basename(served)));
    return `/data/apps/${id}/${basename(served)}`;
  };
  const block = src.match(/^\s*theme:\s*\{(.*)$/m)?.[1] ?? "";   // its first line names the default in every app
  const key = (k: string) => block.match(new RegExp(`\\b${k}: "([^"]+)"`))?.[1];
  let want = key("default");
  if (want === "auto" || !want) want = key("light") ?? block.match(/pairs: \[\{ name: "[^"]+", light: "([^"]+)"/)?.[1] ?? "paper";
  const t = [...ownThemes(src, join(path, "src")), ...builtIn(path)].find((x) => x.id === want) ?? null;
  return { logo: copy(field("logo")), logoDark: copy(field("logoDark")), theme: t && { ...t, dark: lum(t.sheet) < 0.18 } };
}

/** The app's hue in the family: its id (moss), its name as written (Moss), the dot's colour, its page on meatball.ai. */
export interface Family { hue: string; name: string; hex: string; page: string; mark: string | null }

// meatball.ai's family registry (the meatball-labs checkout's site/family/manifest.json: the muted hues, each with a
// hex and an href, and the electric set, each with its tones and site), keyed by the host it names. An app carries a
// hue when its site is that host, or that host's own app, beta or www door (app.amy.io is Amy.io's, beta.bradley.io
// bradley.io's); another host under the same domain (gopher.bradley.io, fuzz.tinymachines.ai) is another site.
let familyByHost: Map<string, Family> | null = null;
export function family(site: string | undefined): Family | null {
  if (!site) return null;
  if (!familyByHost) {
    familyByHost = new Map();
    const f = join(homedir(), "projects/meatball-labs/site/family/manifest.json");
    if (existsSync(f)) {
      type Muted = { hue: string; hex: string; href?: string | null; reserved?: boolean; page: string; assets?: { mark?: string | null } };
      type Electric = { id: string; name: string; tones: { glow: string }; site?: { href: string }; page?: string; assets?: { mark?: string | null } };
      const m = JSON.parse(readFileSync(f, "utf8")) as { hues: Muted[]; electric?: { hues: Electric[] } };
      // the muted set names the site (`name`) and the hue (`hue`); the electric set names the hue (`id`, `name`)
      for (const h of m.hues) if (h.href && !h.reserved) familyByHost.set(new URL(h.href).host, { hue: h.hue, name: h.hue[0].toUpperCase() + h.hue.slice(1), hex: h.hex, page: h.page, mark: h.assets?.mark ?? null });
      for (const h of m.electric?.hues ?? []) if (h.site?.href && h.page) familyByHost.set(new URL(h.site.href).host, { hue: h.id, name: h.name, hex: h.tones.glow, page: h.page, mark: h.assets?.mark ?? null });
    }
  }
  const host = new URL(site).host;
  return familyByHost.get(host) ?? familyByHost.get(host.replace(/^(app|beta|www)\./, "")) ?? null;
}
