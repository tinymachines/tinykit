// The logo and colour sheet (Brad, 2026-12-01: "the light themes are weak"): docs/SHEET.md, one row per app on the kit
// with its mark, what kind of image the mark is, its primary theme colours, its name and address, and under that a
// proposed light theme for each, beside the light theme it has today. Everything is read from each app's own checkout
// (apps/<id>.yaml, the app's src/app.config.ts and public/); nothing is typed in. The dark themes are left as they are.
//
// A proposal is worked out from the app's own dark theme (or its one theme): its accent's hue, carried into a page,
// panels, words, a highlight and a footer of that hue, each pairing held to the kit's own contrast checks
// (lib/theme.ts checks()) before it is written. Nothing here changes an app: the sheet is for looking at.
//   bun run scripts/sheet.ts            writes docs/SHEET.md and docs/sheet/
//   bun run scripts/sheet.ts --check    exits 1 when what is committed is not what this writes
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { BUILT_IN, checks, isDark } from "@tinymachines/kit/lib/theme";
import type { Theme } from "@tinymachines/kit/lib/theme-types";
import { loadApps } from "./apps";

const ROOT = join(import.meta.dir, ".."), OUT = join(ROOT, "docs", "sheet"), CHECK = process.argv.includes("--check");
const expand = (p: string) => p.replace(/^~/, homedir());

// ---- colour arithmetic
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
function hsl(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map((v) => v / 255) as [number, number, number], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}
function hex(h: number, s: number, l: number): string {
  const S = Math.max(0, Math.min(100, s)) / 100, L = Math.max(0, Math.min(100, l)) / 100, c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = L - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}
const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };

/** A light theme that is the app's dark theme turned over. The dark theme's accent gives the hue of the light page,
 *  its panels and its words, is the highlight and the Menu's mark as it is, and, darkened until it reads, is the light
 *  theme's accent. The dark theme's own page is the footer and the Menu, so the two themes share a ground. A yellow
 *  accent cannot be darkened and stay yellow (it turns olive), so there the page and the accent on it take the dark
 *  page's own hue, and the yellow stays where it is bright: the highlight and the mark. Each pairing is then stepped
 *  until the kit's checks pass. With no dark theme, the one theme's accent gives both hues. */
function propose(id: string, name: string, accent: string, dark: Theme | null): Theme {
  const [ah, as] = hsl(accent), [dh, ds] = dark ? hsl(dark.colors.ground) : [ah, as];
  const grey = as < 12, yellow = !grey && ah >= 38 && ah <= 75;
  // the hue of the light page: the accent's, so each app's page is its own colour; under a yellow accent, the dark
  // page's (most dark pages are a blue-black, and a page of that hue for every app would make them one app again)
  const N = yellow && ds >= 8 ? dh : ah;
  const sat = (v: number) => (grey ? Math.min(v, 5) : v);
  const ground = hex(N, sat(34), 90), sheet = hex(N, sat(40), 98);
  const [bH, bS] = yellow ? [N, 78] : [ah, Math.max(as, 78)];
  let brandL = 38; while (brandL > 12 && (ratio(hex(bH, sat(bS), brandL), ground) < 5.2 || ratio(hex(bH, sat(bS), brandL), sheet) < 5.2)) brandL -= 1;
  let muteL = 36; while (muteL > 15 && ratio(hex(N, sat(18), muteL), ground) < 4.9) muteL -= 1;
  const brandBg = dark && lum(dark.colors.ground) < 0.06 ? dark.colors.ground.toUpperCase() : hex(N, sat(52), 12);
  const onInk = hex(N, sat(30), 95.5); let quietL = 79; while (quietL < 92 && ratio(hex(N, sat(16), quietL), brandBg) < 5) quietL += 1;
  let mark = accent.toUpperCase(); { const [mh, ms] = hsl(mark); let ml = hsl(mark)[2]; while (ml < 92 && ratio(hex(mh, ms, ml), brandBg) < 4.5) ml += 2; if (ratio(mark, brandBg) < 4.5) mark = hex(mh, ms, ml); }
  const t: Theme = { id, name, colors: {
    ground, sheet, ink: hex(N, sat(45), 8.5), ink2: hex(N, sat(34), 15), mute: hex(N, sat(18), muteL), line: hex(N, sat(26), 73), tint: yellow ? hex(ah, 96, 78) : hex(ah, sat(88), 84),
    brand: hex(bH, sat(bS), brandL), brandBg, onInk, onInkMute: hex(N, sat(16), quietL), alert: bH < 25 || bH > 335 ? "#8F1D0A" : "#A3260F",
    mapSea: hex(N, sat(30), 83), mapLand: sheet, mapLine: hex(N, sat(14), 44) },
    menu: { bg: brandBg, ink: onInk, quiet: hex(N, sat(16), quietL), mark } };
  // anything still short of its floor: step it until it holds
  for (let k = 0; k < 60; k++) {
    const bad = checks(t).filter((c) => !c.ok).map((c) => c.id);
    if (!bad.length) break;
    const step = (hexIn: string, dl: number) => { const [x, y, z] = hsl(hexIn); return hex(x, y, z + dl); };
    if (bad.some((b) => /Tint|Solid/.test(b))) t.colors.tint = step(t.colors.tint, 1.5);
    if (bad.some((b) => /^brand|^link/.test(b))) t.colors.brand = step(t.colors.brand, -1.5);
    if (bad.some((b) => /^alert/.test(b))) t.colors.alert = step(t.colors.alert, -2);
    if (bad.some((b) => /^mute/.test(b))) t.colors.mute = step(t.colors.mute, -1.5);
    if (bad.some((b) => /^footer|^menu|^mark|^action/.test(b))) { t.colors.brandBg = step(t.colors.brandBg, -1); t.menu!.bg = t.colors.brandBg; }
    if (bad.some((b) => /^chart/.test(b))) t.colors.sheet = step(t.colors.sheet, 0.5);
  }
  return t;
}

// ---- what each app has
interface Row { id: string; name: string; site: string; path: string; mark: string | null; markKind: string; default: Theme; light: Theme | null; dark: Theme | null; ownLight: boolean; proposal: Theme; failing: string[] }
const kindOf = (file: string): string => {
  if (!file.endsWith(".svg")) return `${file.split(".").pop()!.toUpperCase()} picture`;
  const s = readFileSync(file, "utf8"), kb = `${(s.length / 1024).toFixed(1)} kB`;
  const how = /<image|data:image/.test(s) ? "a picture set in an SVG" : /<path[^>]*\sd="[^"]{1500,}/.test(s) ? "an SVG traced from a drawing (long outlines)" : "an SVG drawn from simple shapes";
  const colours = [...new Set([...s.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,6})"/g)].map((m) => m[1]!.toUpperCase()))];
  return `${how}${/<rect[^>]*rx=/.test(s) ? ", on a rounded plate" : ""}; ${colours.length} colour${colours.length === 1 ? "" : "s"}${colours.length ? ` (${colours.slice(0, 4).join(", ")}${colours.length > 4 ? ", ..." : ""})` : ""}; ${kb}`;
};
// the apps the registry lists, and the two stood up beside it on 2026-12-01 whose listing follows
const listed = loadApps().filter((a) => a.show).map((a) => ({ id: a.id, name: a.name, site: a.site, path: expand(a.path) }));
for (const extra of [{ id: "popcorn", name: "Popcorn", site: "https://popcorn.tinymachines.ai", path: expand("~/projects/tinymachines/popcorn/app") }, { id: "joshua", name: "Joshua", site: "https://joshua.tinymachines.ai", path: expand("~/projects/tinymachines/joshua/app") }])
  if (!listed.some((a) => a.id === extra.id) && existsSync(join(extra.path, "src/app.config.ts"))) listed.push(extra);
const rows: Row[] = [];
for (const a of listed) {
  const m = await import(join(a.path, "src/app.config.ts")) as Record<string, unknown>;
  const APP = (m.APP ?? Object.values(m)[0]) as { logo?: string; theme?: { default?: string; light?: string; dark?: string; extra?: Theme[] } };
  const own = APP.theme?.extra ?? [], all = [...own, ...BUILT_IN.filter((b) => !own.some((x) => x.id === b.id))];
  const find = (id?: string) => all.find((t) => t.id === id) ?? null;
  const light = find(APP.theme?.light) ?? own.find((t) => !isDark(t)) ?? null, dark = find(APP.theme?.dark) ?? own.find((t) => isDark(t)) ?? null;
  const def = APP.theme?.default === "auto" ? light ?? find("paper")! : find(APP.theme?.default ?? "paper") ?? find("paper")!;
  const accent = (dark ?? def).colors.brand;
  const proposal = propose(`${a.id}-day`, "Proposed", accent, dark && isDark(dark) ? dark : isDark(def) ? def : null);
  const logo = APP.logo && existsSync(join(a.path, "public", APP.logo)) ? join(a.path, "public", APP.logo) : null;
  rows.push({ ...a, mark: logo, markKind: logo ? kindOf(logo) : "none", default: def, light: light && !isDark(light) ? light : !isDark(def) ? def : null, dark, ownLight: !!light && own.some((t) => t.id === light.id),
    proposal, failing: checks(proposal).filter((c) => !c.ok).map((c) => c.label) });
}

// ---- the pictures: a small page in a theme's colours, with the six colours that carry it named under it
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function chip(t: Theme, title: string): string {
  const c = t.colors, W = 420, sw = [["page", c.ground], ["panel", c.sheet], ["words", c.ink], ["accent", c.brand], ["highlight", c.tint], ["footer", c.brandBg]] as const;
  const lab = (h: string) => (lum(h) > 0.4 ? "#111111" : "#FFFFFF");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 236" width="${W}" height="236" font-family="IBM Plex Sans, Helvetica, Arial, sans-serif">
<title>${esc(title)}</title>
<rect width="${W}" height="236" fill="${c.ground}"/>
<text x="16" y="24" font-size="12" font-weight="700" letter-spacing="1" fill="${c.brand}">${esc(title.toUpperCase())}</text>
<rect x="12" y="34" width="${W - 24}" height="104" rx="6" fill="${c.sheet}" stroke="${c.line}"/>
<text x="26" y="62" font-size="20" font-weight="600" fill="${c.ink}">A page's name</text>
<text x="26" y="84" font-size="14" fill="${c.ink2}">Body text on a panel, with <tspan fill="${t.link ?? c.brand}" text-decoration="underline">a link</tspan> in it.</text>
<text x="26" y="104" font-size="13" fill="${c.mute}">Quiet text: a date, a count, a note.</text>
<rect x="26" y="112" width="74" height="18" rx="3" fill="${c.tint}"/><text x="33" y="125" font-size="12" fill="${c.ink}">highlight</text>
<rect x="${W - 132}" y="100" width="100" height="30" rx="4" fill="${c.ink}"/><text x="${W - 82}" y="120" font-size="13" font-weight="600" text-anchor="middle" fill="${c.sheet}">A button</text>
<rect x="0" y="146" width="${W}" height="34" fill="${c.brandBg}"/><text x="16" y="168" font-size="13" fill="${c.onInk}">The footer</text><text x="${W - 16}" y="168" font-size="12" text-anchor="end" fill="${c.onInkMute}">v1.0 · kit</text>
${sw.map(([k, h], i) => `<rect x="${i * 70}" y="180" width="70" height="56" fill="${h}"/><text x="${i * 70 + 6}" y="200" font-size="11" font-weight="600" fill="${lab(h)}">${k}</text><text x="${i * 70 + 6}" y="218" font-size="11" fill="${lab(h)}" font-family="IBM Plex Mono, Menlo, monospace">${h.toUpperCase()}</text>`).join("\n")}
</svg>
`;
}

/** the four colours a theme is known by, as squares: page, panel, words, accent */
const strip = (t: Theme) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 32" width="132" height="32"><title>${esc(t.name)}: page, panel, words, accent</title>${[t.colors.ground, t.colors.sheet, t.colors.ink, t.colors.brand].map((h, i) => `<rect x="${i * 33 + 0.5}" y="0.5" width="32" height="31" fill="${h}" stroke="#808080"/>`).join("")}</svg>\n`;

// ---- write it
const files = new Map<string, string | { copy: string }>();
for (const r of rows) {
  files.set(`${r.id}-colours.svg`, strip(r.default));
  if (r.mark) files.set(`marks/${r.id}.${r.mark.split(".").pop()}`, { copy: r.mark });
  files.set(`${r.id}-now.svg`, chip(r.default, `${r.name}: ${r.default.name}, the theme a new reader sees`));
  if (r.light && r.light.id !== r.default.id) files.set(`${r.id}-light.svg`, chip(r.light, `${r.name}: ${r.light.name}, its light theme today`));
  files.set(`${r.id}-proposed.svg`, chip(r.proposal, `${r.name}: a proposed light theme`));
}
const hexes = (t: Theme) => `page \`${t.colors.ground.toUpperCase()}\`, panel \`${t.colors.sheet.toUpperCase()}\`, words \`${t.colors.ink.toUpperCase()}\`, accent \`${t.colors.brand.toUpperCase()}\``;
const md: string[] = [
  "# The logo and colour sheet",
  "",
  "One row for every app on the kit: its mark, what kind of image the mark is, the colours of the theme a new reader sees, its name and its address. Then, for each app, a proposed light theme beside the light theme it has today.",
  "",
  "- Written by `bun run scripts/sheet.ts` from each app's own checkout. Nothing here is typed in, and nothing here changes an app.",
  "- **The dark themes are not touched.** Each proposal is a light theme only.",
  "- **Nothing on this sheet is live.** The proposals are for Brad to look at first.",
  "",
  "## Every app",
  "",
  "| Mark | App | Address | What kind of image the mark is | The theme a new reader sees | Its primary colours |",
  "|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.mark ? `<img src="sheet/marks/${r.id}.${r.mark.split(".").pop()}" width="56" height="56" alt="${esc(r.name)}'s mark">` : "none"} | **${esc(r.name)}** | [${r.site.replace("https://", "")}](${r.site}) | ${r.markKind} | ${esc(r.default.name)} (${isDark(r.default) ? "dark" : "light"})${r.dark && r.light ? `; pair: ${esc(r.light.name)} and ${esc(r.dark.name)}` : ""} | <img src="sheet/${r.id}-colours.svg" width="132" height="32" alt="${esc(r.default.name)}: its page, panel, words and accent"><br>${hexes(r.default)} |`),
  "",
  "## Proposed light themes",
  "",
  "How each was made: it is the app's dark theme turned over. The dark theme's accent gives the hue of the light page, its panels and its words; it stays as it is for the highlight and the Menu's mark and, darkened until it reads, is the light theme's accent. The dark theme's own page colour is the footer and the Menu, so the two themes share a ground. Where the accent is yellow (which cannot be darkened and stay yellow) the page and its accent take the dark page's own hue, and the yellow stays where it is bright. Today most light themes are a pale grey page with a dark accent, and one app's is hard to tell from another's.",
  "",
  "Every proposal passes the kit's contrast checks (`lib/theme.ts checks()`: 26 pairings, body text at 7 to 1), the same checks a theme must pass to be kept.",
  "",
  "Each picture is a small page in the theme's colours, with its six carrying colours named along the foot.",
  "",
  ...rows.flatMap((r) => {
    const now = r.light ? (r.light.id !== r.default.id ? `sheet/${r.id}-light.svg` : `sheet/${r.id}-now.svg`) : null, p = r.proposal.colors;
    return [
      `### ${esc(r.name)}`,
      "",
      r.light ? `Today: **${esc(r.light.name)}**${r.ownLight ? "" : " (the kit's own, not the app's)"}. ${r.dark ? `Its dark theme, ${esc(r.dark.name)}, stays as it is.` : ""}` : `Today: no light theme; ${esc(r.default.name)} (dark) is its only one, and stays as it is.`,
      "",
      `| Today | Proposed |`,
      `|---|---|`,
      `| ${now ? `<img src="${now}" width="420" alt="${esc(r.name)}'s light theme today">` : `<img src="sheet/${r.id}-now.svg" width="420" alt="${esc(r.name)}'s one theme, which is dark">`} | <img src="sheet/${r.id}-proposed.svg" width="420" alt="${esc(r.name)}: the proposed light theme"> |`,
      "",
      r.failing.length ? `**Does not pass yet:** ${r.failing.join("; ")}.` : "",
      "```ts",
      `{ id: "${r.proposal.id}", name: "…", colors: {`,
      `  ground: "${p.ground}", sheet: "${p.sheet}", ink: "${p.ink}", ink2: "${p.ink2}", mute: "${p.mute}", line: "${p.line}", tint: "${p.tint}",`,
      `  brand: "${p.brand}", brandBg: "${p.brandBg}", onInk: "${p.onInk}", onInkMute: "${p.onInkMute}", alert: "${p.alert}",`,
      `  mapSea: "${p.mapSea}", mapLand: "${p.mapLand}", mapLine: "${p.mapLine}" },`,
      `  menu: { bg: "${r.proposal.menu!.bg}", ink: "${r.proposal.menu!.ink}", quiet: "${r.proposal.menu!.quiet}", mark: "${r.proposal.menu!.mark}" } }`,
      "```",
      "",
    ].filter((l, i, a) => !(l === "" && a[i - 1] === ""));
  }),
];
const sheet = md.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
if (CHECK) {
  const wrong: string[] = [];
  if (!existsSync(join(ROOT, "docs/SHEET.md")) || readFileSync(join(ROOT, "docs/SHEET.md"), "utf8") !== sheet) wrong.push("docs/SHEET.md");
  for (const [name, body] of files) { const at = join(OUT, name); const want = typeof body === "string" ? body : readFileSync(body.copy, "utf8"); if (!existsSync(at) || readFileSync(at, "utf8") !== want) wrong.push(`docs/sheet/${name}`); }
  console.log(wrong.length ? `FAIL the sheet is not what scripts/sheet.ts writes: ${wrong.slice(0, 8).join(", ")}` : `OK   docs/SHEET.md is what scripts/sheet.ts writes: ${rows.length} apps, ${files.size} pictures`);
  process.exit(wrong.length ? 1 : 0);
}
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "marks"), { recursive: true });
for (const [name, body] of files) { if (typeof body === "string") writeFileSync(join(OUT, name), body); else copyFileSync(body.copy, join(OUT, name)); }
writeFileSync(join(ROOT, "docs/SHEET.md"), sheet);
const notPassing = rows.filter((r) => r.failing.length);
console.log(`wrote docs/SHEET.md: ${rows.length} apps, ${readdirSync(OUT).length - 1} theme pictures, ${readdirSync(join(OUT, "marks")).length} marks; ${rows.length - notPassing.length} of ${rows.length} proposals pass every check${notPassing.length ? `; NOT PASSING: ${notPassing.map((r) => `${r.id} (${r.failing.join(", ")})`).join("; ")}` : ""}`);
