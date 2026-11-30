// The done-check, in headless Chrome, against a built dist/ (served by the kit's kit check) or the live site: every page opens with
// no error and the frame carries the name and the mark; the Menu lists the doors; Home lists every app in apps.json
// (apps/*.yaml) with its commits and kit tag; the zoo renders every specimen with its markup read back; the busy portal
// covers and settles; every widget on the bench is a defined custom element and the scrubber has the real data; the
// sensors page has its tiles; the account service answers and offers passkeys; the extensions (world, canvas, gamekit, bench, scratchkit, themekit, diagrams) are
// served beside the app with Cel Engine from /docs; a theme pick survives a reload; the app opens offline. Ends in ALL OK or a failure.
//   bun run scripts/check-site.ts [origin]      default http://127.0.0.1:4441
import { sun } from "@tinymachines/kit/lib/sky";
import puppeteer, { type Page } from "puppeteer-core";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APP } from "../src/app.config";

const origin = (process.argv[2] ?? "http://127.0.0.1:4441").replace(/\/$/, "");
let fails = 0;
const ok = (good: boolean, what: string) => { if (!good) fails++; console.log(`${good ? "OK  " : "FAIL"} ${what}`); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--disable-gpu"] });
// a step that throws (a navigation timeout, say) ends the run before browser.close(). Puppeteer itself kills Chrome when
// this process exits (@puppeteer/browsers subscribes to the exit event), so this is a belt to that: nothing holds the
// check's copy of the API after a crash. The hang seen twice on 2026-10-27 (tinymachines/kit issue 1: a ceiling on the
// check-site step) is not explained by a surviving browser; none was found.
process.on("exit", () => { browser.process()?.kill(); });
const ctx = await browser.createBrowserContext();
const page: Page = await ctx.newPage();
const errors: string[] = [];

// the sharing engine's chunk 4 (kit v0.3.210): the copy files are written out beside /seo.json, which names them, and
// each holds every English key (app.yaml copy: strict), so the engine reads a page's words in each language
{
  const seo = await fetch(`${origin}/seo.json`).then((r) => r.json()).catch(() => null) as { copy?: Record<string, string> } | null;
  const named = Object.entries(seo?.copy ?? {});
  ok(["en", "es", "ja", "en-plain"].every((l) => seo?.copy?.[l] === `/copy/${l}.json`), `/seo.json names the copy files (${named.map(([l]) => l).join(", ") || "none"})`);
  const got: Record<string, Record<string, unknown>> = {};
  for (const [l, path] of named) {
    const c = await fetch(`${origin}${path}`).then((r) => r.json()).catch(() => null) as { lang?: string; words?: Record<string, unknown> } | null;
    got[l] = c?.words ?? {};
    ok(c?.lang === l && Object.keys(got[l]!).length > 0, `${path} is served: ${Object.keys(got[l]!).length} words in ${l}`);
  }
  const en = Object.keys(got.en ?? {});
  ok(en.length > 0 && ["es", "ja"].every((l) => en.every((k) => k in (got[l] ?? {}))), `es and ja hold all ${en.length} English keys, the home page's and the config's own (app.pages./.title: "${String(got.es?.["app.pages./.title"] ?? "")}")`);
}
// what the kit writes into every build at the same names each deploy is asked for again each visit, as index.html is
// (Brad, 2026-11-21; the kit's template since v0.3.212): the copy files, the page table, the app pad's list. The site
// file kit nginx writes says so; against the live site, the headers themselves
{
  const host = new URL(APP.site).host;
  const conf = readFileSync(new URL(`../deploy/${host}.nginx`, import.meta.url), "utf8");
  const lines = ["location /copy/", "location = /seo.json", "location = /fleet.json"];
  ok(lines.every((l) => conf.includes(`${l} { add_header Cache-Control "no-cache" always;`)), `deploy/${host}.nginx sends /copy/, /seo.json and /fleet.json no-cache`);
  if (origin === APP.site.replace(/\/$/, "")) {
    const got = await Promise.all(["/copy/es.json", "/seo.json", "/fleet.json"].map((u) => fetch(`${origin}${u}`, { method: "HEAD" }).then((r) => `${u} ${r.headers.get("cache-control") ?? "none"}`).catch(() => `${u} nothing`)));
    ok(got.every((g) => g.endsWith(" no-cache")), `the live site sends them Cache-Control: ${got.join(", ")}`);
  }
}
// each page's data (kit v0.3.211, the sharing engine's chunk 5): /seo.json carries the reads the page table declares,
// for the engine; kit check's own step holds them to what each page asks for
{
  const seo = await fetch(`${origin}/seo.json`).then((r) => r.json()).catch(() => null) as { pages?: { path: string; reads?: string[] }[] } | null;
  const reads = Object.fromEntries((seo?.pages ?? []).filter((p) => p.reads).map((p) => [p.path, p.reads!]));
  ok(reads["/"]?.[0] === "/data/apps.json" && reads["/zoo"]?.includes("/data/activity.json") === true, `/seo.json names each page's reads (${Object.keys(reads).length} pages read data: ${Object.keys(reads).join(", ")})`);
}
let offline = false;
page.on("pageerror", (e) => errors.push(e.message));
// Kit v0.3.253: kit check's browsers reach nothing but this machine, and ScratchKit deals each ticket from a HotBits seed
// (extensions/scratchkit). The check answers that one address itself, in Chrome, in the shape of HotBits' /v1/seeds, with
// eight seeds read from HotBits on 2026-11-30 (real decay data, as the site shows): no other site is asked.
const seeder = await page.createCDPSession();
seeder.on("Fetch.requestPaused", (e: { requestId: string }) => {
  void seeder.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }],
    body: Buffer.from(JSON.stringify({"conditioning": "none", "max": 281474976710655, "note": "the check's own answer: seeds read from HotBits on 2026-11-30", "seeds": [219470211145093, 205247909044162, 179280973898118, 124677396145358, 25771206084740, 224866813551002, 14696981578928, 127710886951471], "source": "geiger-archive"})).toString("base64") }).catch(() => {});
});
await seeder.send("Fetch.enable", { patterns: [{ urlPattern: "https://hotbits.tinymachines.ai/v1/seeds*", requestStage: "Request" }] });
page.on("console", (m) => { const t = m.text(); if (m.type() === "error" && !offline && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && !/401|Not signed in/.test(t)) errors.push(t); });
await page.setViewport({ width: 390, height: 844 });
const text = (sel: string) => page.evaluate((s) => document.querySelector(s)?.textContent?.trim() ?? "", sel);
const clickText = (sel: string, t: string) => page.evaluate((s, t) => { const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.textContent?.includes(t)); el?.click(); return !!el; }, sel, t);

// 1. every page
for (const p of ["/", "/zoo", "/zoo/widgets", "/zoo/buttons", "/zoo/melt", "/screens", "/sensors", "/look", "/scan", "/mesh", "/start", "/theme", "/app", "/account", "/files", "/share", "/developers", "/nowhere"]) {
  await page.goto(`${origin}${p}`, { waitUntil: "networkidle0" });
  const h1 = await text("main h1"), brand = await text("header .brand");
  const logo = await page.evaluate(() => (document.querySelector("header .brand img") as HTMLImageElement | null)?.naturalWidth ?? 0);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  ok(h1.length > 0 && brand === APP.name && logo > 0 && !wide, `${p}: "${h1}", brand "${brand}", logo ${logo}px, ${wide ? "SCROLLS SIDEWAYS" : "fits a phone"}`);
}
ok((await page.title()) === `Not here · ${APP.name}`, `an unknown address says Not here (${await page.title()})`);
// tinykit #4: MeltKit (kit v0.3.178, pages/MeltPage). The kit's own check drives every control; here, that the page is
// this site's and works on it: the player melts through its filter while the desk beside it does not, the strength
// moves, and the tie-dye ring turns round every button on the stage, each still 44px
{
  await page.goto(`${origin}/zoo/melt`, { waitUntil: "networkidle0" }); await sleep(500);
  const mk = () => page.evaluate(() => {
    const st = document.querySelector<HTMLElement>('[data-k="melt-stage"]');
    const b = st?.querySelector<HTMLElement>(".btn");
    return { filter: st?.style.filter ?? "", desk: document.querySelector(".mk-desk") ? getComputedStyle(document.querySelector(".mk-desk")!).filter : "", live: Number(st?.dataset.live ?? 0),
      angle: b ? getComputedStyle(b).getPropertyValue("--td-angle").trim() : "", ring: b ? /conic-gradient/.test(getComputedStyle(b).backgroundImage) : false,
      h: Math.min(...[...(st?.querySelectorAll("button") ?? [])].map((x) => x.getBoundingClientRect().height)) };
  });
  // the strength breathes (a sine) and is shown to a tenth: two looks either side of its peak can read the same, so it is
  // looked at again, for up to 3 s, until it has moved
  const a0 = await mk(); let a1 = a0;
  for (let i = 0; i < 8 && (a1.live === a0.live || a1.angle === a0.angle); i++) { await sleep(i ? 350 : 400); a1 = await mk(); }
  ok(/kit-melt/.test(a0.filter) && a0.desk === "none" && a0.live > 0 && a0.live !== a1.live && a0.ring && a0.angle !== a1.angle && a0.h >= 44,
     `MeltKit: /zoo/melt melts its player (${a0.filter}, ${a0.live} then ${a1.live} px), not its desk (${a0.desk}); the ring turns (${a0.angle} then ${a1.angle}), buttons at least ${a0.h.toFixed(0)}px`);
}
// kit #97 (v0.3.213): the action button on this site's Buttons page. The kit's own check measures every state; here,
// that the specimen is on /zoo/buttons: five in a row, each a 44px box, named, the docked row, and one in each theme row
{
  await page.goto(`${origin}/zoo/buttons`, { waitUntil: "networkidle0" });
  const ab = await page.evaluate(() => {
    const row = [...document.querySelectorAll<HTMLElement>('[data-k="bt-action-row"] .action-btn')];
    return { n: row.length, named: row.every((b) => !!b.getAttribute("aria-label")), box: row.map((b) => { const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }),
      dock: document.querySelectorAll('[data-k="bt-action-dock"] .action-btn').length, themes: document.querySelectorAll('[data-k="bt-theme-action"]').length };
  });
  ok(ab.n === 5 && ab.named && ab.box.every((b) => b === "44x44") && ab.dock > 0 && ab.themes > 0,
     `the action button (kit #97) on /zoo/buttons: ${ab.n} named, ${[...new Set(ab.box)].join(", ")}; ${ab.dock} docked; in ${ab.themes} theme rows`);
}
// kit #82: the full-screen app pad, for the home screen. /pad loaded directly, no header or footer, true black, every
// app in fleet.json with no scroll, and the pad's own manifest (start and scope /pad) and iOS name "Apps"
{
  const fleetN = await fetch(`${origin}/fleet.json`).then((r) => (r.ok ? r.json() : null)).then((f) => f?.apps?.length ?? 0).catch(() => 0);
  const res = await page.goto(`${origin}/pad`, { waitUntil: "networkidle0" });
  await sleep(300);
  const pad = await page.evaluate(() => ({
    n: document.querySelectorAll('[data-k="pad-page"] a.tc-pad-app').length, frame: !!document.querySelector(".tc-head, .tc-foot"),
    bg: getComputedStyle(document.documentElement).backgroundColor, scroll: document.documentElement.scrollHeight > innerHeight + 1,
    manifest: document.head.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? "", title: document.head.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute("content") ?? "" }));
  const man = await fetch(`${origin}${pad.manifest}`).then((r) => r.json()).catch(() => ({}));
  ok(res?.status() === 200 && fleetN > 0 && pad.n === fleetN && !pad.frame && pad.bg === "rgb(0, 0, 0)" && !pad.scroll && man.start_url === "/pad" && man.scope === "/pad" && pad.title === "Apps",
     `the full-screen pad: /pad answers ${res?.status()}, ${pad.n} of ${fleetN} apps on ${pad.bg}, no header or footer, no scroll; installs as "${pad.title}" from ${pad.manifest} (start ${man.start_url})`);
  // launch.tinymachines.ai: the same build, the pad at its root and at any path, with the launcher's manifest (start and
  // scope /, so iOS adds it to a home screen); here launch.localhost (Chrome sends *.localhost to this machine), live the host itself
  const u = new URL(origin), lo = /^(127\.0\.0\.1|localhost)$/.test(u.hostname);
  const launch = lo ? `${u.protocol}//launch.localhost:${u.port}` : u.hostname === "tinykit.tinymachines.ai" ? "https://launch.tinymachines.ai" : "";
  if (launch) {
    const seen: { path: string; n: number; frame: boolean; manifest: string }[] = [];
    for (const path of ["/", "/zoo"]) {
      await page.goto(`${launch}${path}`, { waitUntil: "networkidle0" }); await sleep(300);
      seen.push({ path, ...(await page.evaluate(() => ({ n: document.querySelectorAll('[data-k="pad-page"] a.tc-pad-app').length, frame: !!document.querySelector(".tc-head, .tc-foot, main h1"), manifest: document.head.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? "" }))) });
    }
    // kit v0.3.197 (Brad, 2026-11-17: "It should refresh from the manifests automatically. Text should be a little
    // smaller"): the launcher's list is the one this build made from the manifests (fleet.json carries the same
    // stamp as data/apps.json, and every app there with a site), and its names are 12px
    const at = lo ? origin : launch;
    const [fl, atlas] = await Promise.all([fetch(`${at}/fleet.json`).then((r) => r.json()).catch(() => null), fetch(`${origin}/data/apps.json`).then((r) => r.json()).catch(() => null)]) as
      [{ generated: string; apps: { id: string }[] } | null, { generated: string; apps: { id: string; site?: string }[] } | null];
    const want = (atlas?.apps ?? []).filter((x) => x.site).map((x) => x.id).sort().join(), have = (fl?.apps ?? []).map((x) => x.id).sort().join();
    const type = await page.evaluate(() => { const n = document.querySelector('[data-k="pad-page"] .tc-pad-name'); return n ? getComputedStyle(n).fontSize : ""; });
    ok(!!fl && !!atlas && fl.generated === atlas.generated && have === want && type === "12px",
       `the launcher's list is this build's own, from the manifests: fleet.json and data/apps.json both made ${fl?.generated} (${atlas?.generated}), the same ${fl?.apps.length} apps; its names are ${type}`);
    const lm = await fetch(`${lo ? origin : launch}/launch.manifest.json`).then((r) => r.json()).catch(() => ({}));
    ok(seen.every((s) => s.n === fleetN && !s.frame && s.manifest === "/launch.manifest.json") && lm.start_url === "/" && lm.scope === "/" && lm.name === "Apps",
       `the launcher at ${launch}: the pad alone at / and /zoo (${seen.map((s) => s.n).join(", ")} apps, no frame), installing from ${seen[0]?.manifest} (start ${lm.start_url}, scope ${lm.scope})`);
  }
}
// kit #96 (Brad, 2026-11-17: "Yes we should have it trigger the update"): the launcher's list rebuilds itself when a
// manifest changes, with no deploy (scripts/fleet.ts, run every minute by deploy/tinykit-fleet.timer). Here it is run
// by hand on a copy of the manifests and a site folder of its own: the first run builds the list; a run with nothing
// changed does nothing; a touched manifest moves the list's stamp; a half-written manifest and a set with most of its
// apps gone are refused, said, and the list on the site is left byte for byte as it was. Not run against the live site.
if (/^(127\.0\.0\.1|localhost)$/.test(new URL(origin).hostname)) {
  const dir = mkdtempSync(join(tmpdir(), "tinykit-fleet-check-")), root = join(dir, "root"), apps = join(dir, "apps"), state = join(dir, "state");
  for (const d of [root, apps, state]) mkdirSync(d);
  const yamls = readdirSync("apps").filter((f) => f.endsWith(".yaml"));
  for (const f of yamls) copyFileSync(join("apps", f), join(apps, f));
  const run = () => { const r = spawnSync(process.execPath, ["scripts/fleet.ts"], { env: { ...process.env, KIT_FLEET: "", TINYKIT_ROOT: root, TINYKIT_APPS: apps, STATE_DIRECTORY: state }, encoding: "utf8" }); return { code: r.status, said: `${r.stdout}${r.stderr}`.trim() }; };
  const list = () => { try { const raw = readFileSync(join(root, "fleet.json"), "utf8"), f = JSON.parse(raw) as { generated: string; apps: { id: string; logo: string | null }[] }, a = JSON.parse(readFileSync(join(root, "data/apps.json"), "utf8")) as { generated: string };
    return { raw, made: f.generated, atlas: a.generated, n: f.apps.length, marks: f.apps.filter((x) => x.logo && readFileSync(join(root, x.logo)).length > 0).length }; } catch { return { raw: "", made: "", atlas: "", n: 0, marks: 0 }; } };
  try {
    const first = run(), l1 = list();
    const again = run(), l2 = list();
    ok(first.code === 0 && /rebuilt from the manifests/.test(first.said) && l1.n >= 20 && l1.marks === l1.n && l1.made === l1.atlas && again.code === 0 && again.said === "" && l2.raw === l1.raw,
       `the launcher's trigger: the first run builds the list from the manifests (${l1.n} apps, ${l1.marks} marks, fleet.json and data/apps.json both made ${l1.made}); a run with nothing changed does nothing and says nothing ("${again.said.slice(0, 60)}")`);
    await sleep(1100);   // the stamp is to the second
    const one = yamls.find((f) => f === "hotbits.yaml") ?? yamls[0];
    appendFileSync(join(apps, one), "# touched by the check\n");
    const touched = run(), l3 = list();
    ok(touched.code === 0 && touched.said.includes(one) && l3.made > l1.made && l3.made === l3.atlas && l3.n === l1.n,
       `the launcher's trigger: a touched manifest (${one}) rebuilds the list with no deploy: its stamp moves from ${l1.made} to ${l3.made}, the same ${l3.n} apps`);
    const whole = readFileSync(join(apps, one), "utf8");
    writeFileSync(join(apps, one), 'id: hotbits\nname: "Hot');
    const half = run(), l4 = list(), halfAgain = run();
    writeFileSync(join(apps, one), whole);
    for (const f of yamls.slice(0, Math.ceil(yamls.length * 0.7))) rmSync(join(apps, f));
    const gutted = run(), l5 = list();
    ok(half.code === 1 && /NOT rebuilt, the live list is kept/.test(half.said) && half.said.includes(`apps/${one}`) && l4.raw === l3.raw && halfAgain.code === 0 && halfAgain.said === ""
       && gutted.code === 1 && /more than half gone/.test(gutted.said) && l5.raw === l3.raw,
       `the launcher's trigger: a half-written manifest is refused in words ("${half.said.split("): ").pop()?.slice(0, 70)}") and not tried again until it changes; a set with most of its apps gone is refused ("${gutted.said.split("): ").pop()?.slice(0, 60)}"); the list on the site is byte for byte as it was (${l5.n} apps)`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
// kit v0.3.201 (Brad, 2026-11-17: "add the kit version along with the app version in the footer for all apps. Make the
// text a little smaller for the version / time block also"): the footer says the kit this build pins, in 11px
{
  await page.goto(`${origin}/`, { waitUntil: "networkidle0" });
  const pinned = (JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> }).dependencies["@tinymachines/kit"].match(/#v([\d.]+)$/)?.[1] ?? "";
  const foot = await page.evaluate(() => { const b = document.querySelector<HTMLElement>(".tc-foot .build"); return { text: b?.textContent ?? "", size: b ? getComputedStyle(b).fontSize : "" }; });
  ok(new RegExp(`^v\\d+\\.\\d+\\.\\d+ · kit ${pinned.replace(/\./g, "\\.")} · `).test(foot.text) && foot.size === "11px", `the footer says the app's version and the kit's: "${foot.text}" (the kit this build pins is ${pinned}), in ${foot.size}`);
}
await page.goto(`${origin}/`, { waitUntil: "networkidle0" });
await page.click("header .menu-btn"); await sleep(300);
const doors = await page.evaluate(() => [...(document.getElementById("tc-menu")?.shadowRoot?.querySelectorAll("button, a") ?? [])].map((b) => b.textContent?.trim() ?? "").filter(Boolean));
ok(doors.some((d) => d.startsWith("The kit")) && doors.some((d) => d.startsWith("You")), `the Menu lists the doors: ${doors.slice(0, 4).join(" | ")}`);
const listed = (await (await fetch(`${origin}/data/apps.json`)).json()) as { apps: { id: string; name: string; logo: string | null; theme: { name: string; ground: string } | null; family: { name: string } | null; card?: { line?: string; generated: string } | null }[] };
const cards = await page.$$eval(".tk-cards .card", (els) => els.map((e) => e.textContent ?? ""));
ok(listed.apps.length > 0 && cards.length === listed.apps.length && listed.apps.every((a, i) => cards[i].startsWith(a.name)),
  `Home lists every app in apps.json, in order: ${listed.apps.map((a) => a.name).join(", ")}`);
ok(cards.every((c) => /\d+ commits? in the last 60 days · kit v[\d.]+/.test(c) || /In development, no site yet/.test(c)), "every app carries its commit count and the kit tag it pins, or says it is still in development");
// the station cards (kit v0.3.131): data.ts reads each live site's /card.json; an app with one carries its own line here,
// and this site publishes its own card (written by the kit after the build)
const carded = listed.apps.filter((a) => a.card);
const lines = await page.$$eval(".tk-cards .card .tk-line", (els) => els.map((e) => e.textContent ?? ""));
const ownCard = (await (await fetch(`${origin}/card.json`)).json().catch(() => null)) as { kind?: string; id?: string; facts?: { k: string; v: string }[]; rooms?: unknown[] } | null;
ok(carded.every((a) => /^\d{4}-\d{2}-\d{2}T/.test(a.card!.generated)) && lines.length === carded.filter((a) => a.card!.line).length && ownCard?.kind === "station" && ownCard.id === "tinykit" && (ownCard.facts ?? []).some((f) => f.k === "the kit" && /^v0\.3\.\d+$/.test(f.v)) && (ownCard.rooms ?? []).length >= 5,
   `${carded.length} of ${listed.apps.length} apps publish a station card (${lines.length} with a line of their own shown); this site's own card is tinykit's with ${ownCard?.rooms?.length} rooms`);
const badges = await page.$$eval(".tk-cards .card", (els) => els.map((e) => { const img = e.querySelector<HTMLImageElement>(".app-plate img"); return { mark: !!img && img.naturalWidth > 0, theme: e.querySelector(".app-chip.theme")?.textContent ?? null, fam: e.querySelector(".app-chip.family")?.textContent ?? null }; }));
ok(listed.apps.every((a, i) => (!a.logo || badges[i].mark) && (a.theme?.name ?? null) === badges[i].theme && (a.family?.name ?? null) === badges[i].fam),
  `every app's badge is its mark, drawn, with the theme it opens in and its family hue: ${listed.apps.filter((a) => a.logo).length} marks, ${listed.apps.filter((a) => a.family).length} in the family`);

// 2. the zoo
await page.goto(`${origin}/zoo`, { waitUntil: "networkidle0" }); await sleep(500);
const specs = await page.$$eval(".zoo-spec", (els) => els.map((e) => ({ id: e.id, code: (e.querySelector(".zoo-code code")?.textContent ?? "").length })));
ok(specs.length >= 20 && specs.every((s) => s.code > 10), `the zoo renders ${specs.length} specimens, every one with its markup read back`);
const charts = await page.evaluate(() => ({ bars: document.querySelectorAll("#bars .bars i").length, barsLabel: document.querySelector("#bars .bars")?.getAttribute("aria-label") ?? "", spark: document.querySelector("#spark svg.spark path")?.getAttribute("d")?.split("L").length ?? 0, sparkLabel: document.querySelector("#spark svg.spark")?.getAttribute("aria-label") ?? "" }));
ok(charts.bars >= 30 && /^Commits a day, last \d+ days: [\d,]+ in all$/.test(charts.barsLabel) && charts.spark === charts.bars && /readings, latest \d+, the mean [\d.]+$/.test(charts.sparkLabel),
   `the charts draw this demo's own commits: ${charts.bars} bars ("${charts.barsLabel}"), a sparkline of ${charts.spark} readings ("${charts.sparkLabel.slice(-40)}")`);
const where = await page.evaluate(() => ({ health: [...document.querySelectorAll("#health-now .tag.health")].map((t) => t.textContent).join(", "), chip: document.querySelector("#src-chip .src-chip")?.textContent ?? "", cover: document.querySelector("#cover .cover-bar")?.getAttribute("aria-label") ?? "",
  specs: document.querySelectorAll(".zoo-spec").length }));
ok(where.health.includes("●API answering"), `the health tags: ${where.health}`);
const ta = await page.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('#typeahead input[role="combobox"]')].map((b) => `${b.labels?.[0]?.textContent}:${b.getAttribute("aria-autocomplete")}`));
ok(ta.join("|") === "Go to a page:list|Search the pages:list", `the type-ahead: ${ta.join(", ")}`);
ok(new RegExp(`^${APP.name}, commit [0-9a-f]{7}(read .+)?$`).test(where.chip) && where.cover.startsWith(`The ${where.specs} specimens on this page: `), `the source chip reads "${where.chip}"; the coverage bar says "${where.cover}"`);
ok((await page.$$eval("#bars .bars i", (b) => b.length)) === 60, "the per-day bars carry 60 real days");
// nothing on the zoo may hold a cover once the page has loaded: the cover is fixed across the whole pane
ok(!(await page.evaluate(() => !!document.querySelector(".busy-cover"))), "nothing covers the zoo once it has loaded");
await clickText("button", "Hold the view for 3 seconds"); await sleep(600);
const covered = await page.evaluate(() => !!document.querySelector("#busy .busy-cover"));
await sleep(3200);
const settled = await page.evaluate(() => !document.querySelector(".busy-cover"));
ok(covered && settled, `the busy portal covers the view (${covered}) and settles by itself (${settled})`);
await clickText("button", "Show a first load for 3 seconds"); await sleep(600);
const faceOn = await page.evaluate(() => !!document.querySelector(".busy-cover"));
await sleep(3200);
const faceOff = await page.evaluate(() => !document.querySelector(".busy-cover"));
ok(faceOn && faceOff, `the busy face shows on demand (${faceOn}) and clears by itself (${faceOff})`);

// lib/io (the wait face sweep): the zoo's slow read shows the kit's cover with its label, a click under it reaches
// nothing, and it clears; this app's own reads (the activity and the apps, quiet) never showed one while the zoo loaded
{
  await page.evaluate(() => document.querySelector("#io")?.scrollIntoView({ block: "center" }));
  await clickText("#io button", "Read the front page, slowly");
  await sleep(800);
  const on = await page.evaluate(() => ({ label: document.querySelector(".io-cover .busy-face")?.textContent ?? "", held: document.documentElement.classList.contains("tc-held") }));
  const pressed = await page.evaluate(() => { const b = document.createElement("button"); b.id = "under-io"; let n = 0; b.onclick = () => { n++; b.dataset.n = String(n); }; b.style.cssText = "position:fixed;left:30px;top:50%"; document.body.append(b); return true; });
  const at = await page.evaluate(() => { const r = document.getElementById("under-io")!.getBoundingClientRect(); return { x: r.left + 4, y: r.top + 4 }; });
  await page.mouse.click(at.x, at.y);
  await sleep(2600);
  const after = await page.evaluate(() => ({ on: !!document.querySelector(".io-cover"), n: document.getElementById("under-io")?.dataset.n ?? "0", said: document.querySelector("[data-io-said]")?.textContent ?? "" }));
  await page.evaluate(() => document.getElementById("under-io")?.remove());
  ok(pressed && /front page…/.test(on.label) && on.held && after.n === "0" && !after.on && /^Read [\d,]+ characters\.$/.test(after.said),
     `lib/io's cover on the zoo: "${on.label}", a click under it reached ${after.n}, cleared (${after.said})`);
}

// 3. the widget bench
await page.goto(`${origin}/zoo/widgets`, { waitUntil: "networkidle0" }); await sleep(800);
const defined = await page.evaluate(() => ["tc-ticker", "tc-scrub", "tc-dial", "tc-hold", "tc-param", "tc-params", "tc-reader", "tc-cel", "tc-compass", "tc-level", "tc-gyro", "tc-accel", "tc-feynman"].map((t) => [t, !!customElements.get(t) && !!document.querySelector(t)]));
ok(defined.every(([, d]) => d), `every widget is defined and on the page: ${defined.map(([t, d]) => `${t}${d ? "" : " MISSING"}`).join(", ")}`);
// kit #95 (kit v0.3.199): a Feynman diagram from text. The bench's gallery opens on beta decay: drawn (five lines, one a
// wave, a bar over the antineutrino), legal, the W's mass under the line, and the page is told the cells it uses
const fd = await page.evaluate(() => { const el = document.getElementById("wb-feynman") as (HTMLElement & { result?: { ok: boolean; order: number; loops: number; cells: unknown[]; amplitude: { text: string } | null } }) | null, r = el?.shadowRoot;
  return { name: r?.querySelector(".name")?.textContent ?? "", lines: r?.querySelectorAll("svg .ln").length ?? 0, wavy: r?.querySelectorAll("svg .ln.wavy").length ?? 0, bars: r?.querySelectorAll("svg .bar").length ?? 0,
    ok: el?.result?.ok, order: el?.result?.order, loops: el?.result?.loops, cells: el?.result?.cells.length ?? 0, amp: el?.result?.amplitude?.text ?? "", out: document.getElementById("wb-feynman-out")?.textContent ?? "",
    bad: document.getElementById("wb-feynman-bad")?.shadowRoot?.querySelectorAll(".problems li").length ?? 0,
    // what is drawn, not what is marked hidden (kit v0.3.200: the legal diagram showed an empty box for its problems, and the single one an empty chooser)
    box: (r?.querySelector<HTMLElement>(".problems")?.getClientRects().length ?? 0) > 0, chooser: (document.getElementById("wb-feynman-bad")?.shadowRoot?.querySelector<HTMLElement>(".pick")?.getClientRects().length ?? 0) > 0 }; });
ok(fd.name === "Beta decay" && fd.lines === 5 && fd.wavy === 1 && fd.bars === 1 && fd.ok === true && fd.order === 2 && fd.loops === 0 && fd.cells === 10 && /m_W/.test(fd.amp) && /u with d/.test(fd.out) && fd.bad === 2 && !fd.box && !fd.chooser,
   `a Feynman diagram from text: "${fd.name}" drawn (${fd.lines} lines, ${fd.wavy} a wave), ${fd.order} vertices, ${fd.loops} loops, ${fd.cells} cells told to the page, amplitude "${fd.amp}"; the diagram that breaks the rules says ${fd.bad} of them; no empty box under the legal one${fd.box ? " (THERE IS ONE)" : ""}, no chooser on the single one${fd.chooser ? " (THERE IS ONE)" : ""}`);
// kit v0.3.204 (tinykit #16): the names in IBM Plex Serif italic, its file from this site's own origin
const fdType = await page.evaluate(async () => {
  const lbl = document.getElementById("wb-feynman")?.shadowRoot?.querySelector("svg .lbl");
  await document.fonts.ready;
  const res = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => /Plex.*\.woff2/.test(u));
  return { family: lbl ? getComputedStyle(lbl).fontFamily.split(",")[0] : "", loaded: document.fonts.check('italic 15px "IBM Plex Serif"'), files: res.length, ours: res.every((u) => new URL(u).origin === location.origin) };
});
ok(/IBM Plex Serif/.test(fdType.family) && fdType.loaded && fdType.files > 0 && fdType.ours,
   `the Feynman picture's names are set in ${fdType.family} italic, loaded from this site's own origin (${fdType.files} Plex files, none from another host)`);
const scrubN = await page.evaluate(() => ((document.getElementById("wb-scrub") as unknown as { data?: unknown[] })?.data ?? []).length);
ok(scrubN === 60, `the scrubber has the 60 real days (${scrubN})`);
await page.evaluate(() => document.getElementById("tc-cel")?.scrollIntoView({ block: "center" })); await sleep(500);
const celT = () => page.evaluate(() => document.querySelector(".cel-overlay g.cel-char")?.getAttribute("transform") ?? "");
const celA = await celT(); await sleep(500); const celB = await celT();
ok(!!celA && celA !== celB, `the oriole moves in its yard on the bench`);
// the knob is inside the dial's shadow root (role=slider); arrow keys there step it, and the page's readout follows
await page.evaluate(() => (document.getElementById("wb-dial")?.shadowRoot?.querySelector(".dial") as HTMLElement | null)?.focus());
await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp"); await sleep(200);
ok(/^3[12] days/.test(await text("#wb-dial-out")), `the dial steps with the arrow keys and reports it: ${await text("#wb-dial-out")}`);

// 3b. sharing (kit v0.3.202, kit #85; Brad, 2026-11-17: "by default, sharing should present as a large info panel",
// "URL should sit behind public shortlinks"). Home's Share button opens the panel on short links from the kit's CDN,
// asked for the page on TinyKit's own site: the link shown is a short one and the picture is the page's card, 1200 by
// 630. A link-preview crawler that follows the short link is shown the page's own name and blurb with that picture
// (the large panel); a person is sent on to the page. And the page's own head names the app's large card, by its
// whole address, so a pasted plain link opens large too.
// Kit v0.3.218 (the sharing engine's E2): Share sends one vignette's links on TinyKit's own domain, /vignette/<id> with
// each channel's tag, and the engine is sent the page's address and the language and nothing else. The check answers
// that one ask itself, in Chrome (a Fetch pattern of its own, as the kit's vignette step does, so nothing else on the
// page is held), so no check makes a vignette on the live engine; its picture is the live card, which is only read.
// The old short links must still work, so the check asks for Home's own (the same slugs every time: nothing is made)
// and reads the copy link as a crawler and as a person. On a kit before v0.3.218 the panel's short link is checked as
// it was. Kit v0.3.219 (E2, Brad: "it should be like magic"): one tap on Share copies the vignette's Copy link with no
// panel in between, and More ways to share opens the panel on the same vignette, asking nothing more.
const KIT_VERSION = (JSON.parse(readFileSync("node_modules/@tinymachines/kit/package.json", "utf8")) as { version: string }).version;
const atLeast = (v: string, w: string) => { const a = v.split(".").map(Number), b = w.split(".").map(Number); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! > b[i]!; return true; };
/** a link preview of a short link: the large card, and a person sent on to the page */
const previewOfShort = async (link: string) => {
  const bot = await fetch(link, { headers: { "user-agent": "facebookexternalhit/1.1 Facebot Twitterbot/1.0" }, redirect: "manual" });
  const html = await bot.text(), meta = (p: string) => html.match(new RegExp(`<meta (?:property|name)="${p}" content="([^"]*)"`))?.[1] ?? "";
  const pic = meta("og:image") ? await fetch(meta("og:image")) : null, bytes = pic ? new Uint8Array(await pic.arrayBuffer()) : new Uint8Array();
  // a PNG says its size in its first chunk: bytes 16 to 23
  const dv = new DataView(bytes.buffer), size = bytes.length > 24 && bytes[1] === 0x50 ? `${dv.getUint32(16)} by ${dv.getUint32(20)}` : "not a PNG";
  const person = await fetch(link, { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1" }, redirect: "manual" });
  ok(bot.status === 200 && meta("twitter:card") === "summary_large_image" && meta("og:title") === APP.name && meta("og:description").length > 40 && meta("og:image") === `${link}.png` && size === "1200 by 630"
     && person.status === 307 && person.headers.get("location") === `${APP.site}/`,
     `a link preview of the short link ${link.replace("https://cdn.tinymachines.ai", "")} is a large card: "${meta("og:title")}", "${meta("og:description").slice(0, 50)}...", a picture ${size}; a person is sent on to ${person.headers.get("location")} (${person.status})`);
};
if (atLeast(KIT_VERSION, "0.3.218")) {
  const ID = "kcshare01", TAGS: Record<string, string> = { link: "", copy: "/c", qr: "/q", native: "/n", messages: "/m", email: "/e", social: "/s" };
  const card = `https://cdn.tinymachines.ai/api/v1/card?url=${encodeURIComponent(`${APP.site}/`)}`;
  const sent: string[] = [];
  const cdp = await page.createCDPSession();
  cdp.on("Fetch.requestPaused", (e: { requestId: string; request: { url: string; method: string; postData?: string } }) => {
    if (e.request.method === "OPTIONS") { void cdp.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 204, responseHeaders: [{ name: "access-control-allow-origin", value: origin }, { name: "access-control-allow-methods", value: "POST" }, { name: "access-control-allow-headers", value: "content-type" }] }).catch(() => {}); return; }
    if (e.request.method !== "POST") { void cdp.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {}); return; }
    sent.push(e.request.postData ?? "");
    const body = { id: ID, link: `${APP.site}/vignette/${ID}`, links: Object.fromEntries(Object.entries(TAGS).map(([c, t]) => [c, `${APP.site}/vignette/${ID}${t}`])), title: APP.name, blurb: "", app: APP.name, picture: card };
    void cdp.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 201, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: origin }],
      body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
  });
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "https://cdn.tinymachines.ai/api/v1/vignettes", requestStage: "Request" }] });
  const oneTap = atLeast(KIT_VERSION, "0.3.219");
  await page.goto(`${origin}/`, { waitUntil: "networkidle0" }); await sleep(300);
  if (oneTap) {
    await ctx.overridePermissions(origin, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"]);
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main button")].find((b) => b.classList.contains("share-open"))?.click());
    await page.waitForFunction(() => !!document.querySelector("main .share-one-said")?.textContent, { timeout: 15_000 }).catch(() => null);
    const tap = await page.evaluate(async () => ({ said: document.querySelector("main .share-one-said")?.textContent ?? "", more: document.querySelector("main .share-more-ways")?.textContent ?? "",
      panel: !!document.querySelector("dialog.share-panel[open]"), board: await navigator.clipboard.readText().catch((e: Error) => `refused: ${e.message}`) }));
    ok(tap.said === "Link copied" && tap.more === "More ways to share" && !tap.panel && tap.board === `${APP.site}/vignette/${ID}/c`,
       `one tap on Share copies the vignette's Copy link (${tap.board}), says "${tap.said}", opens no panel, and offers "${tap.more || "NOTHING"}"`);
    await page.evaluate(() => document.querySelector<HTMLElement>("main .share-more-ways")?.click());
  } else {
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main button")].find((b) => b.classList.contains("share-open"))?.click());
  }
  await page.waitForFunction(() => { const d = document.querySelector<HTMLElement>("dialog.share-panel[open]"); return !!d && d.dataset.short === "yes" && !!d.querySelector<HTMLImageElement>("img.share-card")?.src.startsWith("blob:"); }, { timeout: 10_000 }).catch(() => null);
  const sh = await page.evaluate(async () => { const d = document.querySelector<HTMLElement>("dialog.share-panel[open]"), img = d?.querySelector<HTMLImageElement>("img.share-card"); await img?.decode().catch(() => null);
    return { short: d?.dataset.short ?? "", vignette: d?.dataset.vignette ?? "", link: d?.querySelector<HTMLInputElement>(".share-url input")?.value ?? "", sms: decodeURIComponent(d?.querySelector<HTMLAnchorElement>('a[data-place="sms"]')?.href ?? ""), w: img?.naturalWidth ?? 0, h: img?.naturalHeight ?? 0 }; });
  await page.keyboard.press("Escape"); await sleep(150);
  await cdp.send("Fetch.disable").catch(() => {}); await cdp.detach().catch(() => {});
  ok(sh.short === "yes" && sh.vignette === ID && sh.link === `${APP.site}/vignette/${ID}` && sh.sms.includes(`${APP.site}/vignette/${ID}/m`) && sh.w === 1200 && sh.h === 630,
     `the share panel sends one vignette's links on TinyKit's own domain (${sh.link || "NONE"}, Messages ${sh.sms.includes(`/vignette/${ID}/m`) ? "/m" : "NOT TAGGED"}) and shows the page's card, ${sh.w} by ${sh.h}`);
  ok(sent.length === 1 && sent[0] === JSON.stringify({ url: `${APP.site}/`, lang: "en" }), `Share sends the engine only the page's address and the language, once${oneTap ? " (the tap; More ways to share asks nothing more)" : ""}: ${sent.join(" | ") || "NOTHING"}`);
  const r = await fetch("https://cdn.tinymachines.ai/api/v1/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: `${APP.site}/`, lang: "en", channels: ["copy"] }) });
  const copy = r.ok ? ((await r.json()) as { links?: { copy?: string } }).links?.copy ?? "" : "";
  ok(/^https:\/\/cdn\.tinymachines\.ai\/s\/[a-z0-9]{6,8}$/.test(copy), `the old short links are still made for an app on an older kit (Home's copy link: ${copy || `NONE, ${r.status}`})`);
  if (copy) await previewOfShort(copy);
  const head = readFileSync("dist/index.html", "utf8"), og = head.match(/<meta property="og:image" content="([^"]*)"/)?.[1] ?? "";
  ok(og === card && /og:image:width" content="1200"/.test(head) && /name="twitter:image"/.test(head), `the page's own head names the app's large card by its whole address: ${og || "NONE"}`);
} else {
  await page.goto(`${origin}/`, { waitUntil: "networkidle0" }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main button")].find((b) => b.classList.contains("share-open"))?.click());
  await page.waitForFunction(() => { const d = document.querySelector<HTMLElement>("dialog.share-panel[open]"); return !!d && d.dataset.short !== "asking" && !!d.querySelector<HTMLImageElement>("img.share-card")?.src.startsWith("blob:"); }, { timeout: 10_000 }).catch(() => null);
  const sh = await page.evaluate(async () => { const d = document.querySelector<HTMLElement>("dialog.share-panel[open]"), img = d?.querySelector<HTMLImageElement>("img.share-card"); await img?.decode().catch(() => null);
    return { short: d?.dataset.short ?? "", link: d?.querySelector<HTMLInputElement>(".share-url input")?.value ?? "", w: img?.naturalWidth ?? 0, h: img?.naturalHeight ?? 0 }; });
  await page.keyboard.press("Escape"); await sleep(150);
  ok(sh.short === "yes" && /^https:\/\/cdn\.tinymachines\.ai\/s\/[a-z0-9]{6,8}$/.test(sh.link) && sh.w === 1200 && sh.h === 630, `the share panel sends a short link (${sh.link || "NONE"}) and shows the page's card, ${sh.w} by ${sh.h}`);
  if (sh.link.startsWith("https://cdn.tinymachines.ai/s/")) await previewOfShort(sh.link);
  const head = readFileSync("dist/index.html", "utf8"), og = head.match(/<meta property="og:image" content="([^"]*)"/)?.[1] ?? "";
  ok(og === `https://cdn.tinymachines.ai/api/v1/card?url=${encodeURIComponent(`${APP.site}/`)}` && /og:image:width" content="1200"/.test(head) && /name="twitter:image"/.test(head),
     `the page's own head names the app's large card by its whole address: ${og || "NONE"}`);
}

// 4. sensors, sign-in, a theme, offline
await page.goto(`${origin}/sensors`, { waitUntil: "networkidle0" });
const tiles = await page.evaluate(() => document.querySelectorAll("tc-gps, tc-motion, tc-sound, tc-battery, tc-network, tc-clock, tc-compass").length);
ok(tiles >= 6, `the sensors page has ${tiles} tiles`);
// read aloud on Home: the press starts it, and Stop ends it
await page.goto(`${origin}/`, { waitUntil: "networkidle0" });
const aloud = await page.evaluate(async () => {
  const b = [...document.querySelectorAll<HTMLElement>(".read-aloud button")].find((x) => x.textContent === "Read this page aloud");
  b?.click(); await new Promise((r) => setTimeout(r, 200));
  [...document.querySelectorAll<HTMLElement>(".read-aloud button")].find((x) => x.textContent === "Stop")?.click();
  return !!b;
});
ok(aloud, "Home offers Read this page aloud");
// the look page: the sky placed for Columbus, Ohio, as the check works it out itself, and the view drawing it
await ctx.overridePermissions(origin, ["geolocation"]);
await page.setGeolocation({ latitude: 39.9612, longitude: -82.9988, accuracy: 40 });
await page.goto(`${origin}/look`, { waitUntil: "networkidle0" });
await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#where button")].find((b) => b.textContent?.includes("Use where I am"))?.click());
await page.waitForSelector("#sky", { timeout: 8000 }).catch(() => null);
const sunRow = await page.evaluate(() => document.querySelector("#sky dd")?.textContent ?? "");
const sunNow = sun(new Date(), { lat: 39.9612, lon: -82.9988 });
const look = await page.evaluate(() => (document.querySelector("tc-look") as (HTMLElement & { points: { id: string }[] }) | null)?.points.map((p) => p.id) ?? []);
ok(Math.abs(Number(/^(\d+)°/.exec(sunRow)?.[1]) - sunNow.az) <= 1 && look.includes("sun") && look.includes("moon"), `look around: the sun at ${sunRow.split(";")[0]} (the check makes it ${sunNow.az.toFixed(1)}°), ${look.length} points in the view`);
// scanning: a photo of a code (made by qrencode, not the kit) picked on /scan is read on the page, by the kit's own
// reader here (headless Chrome on Linux has no BarcodeDetector), and the page says where the link goes
{
  const png = join(mkdtempSync(join(tmpdir(), "tinykit-scan-")), "code.png");
  spawnSync("qrencode", ["-o", png, "-s", "8", "-m", "4", "-l", "Q", "https://tinykit.tinymachines.ai/start?from=a-code"]);
  await page.goto(`${origin}/scan`, { waitUntil: "networkidle0" });
  const input = await page.evaluateHandle(() => document.querySelector("tc-scan")?.shadowRoot?.querySelector("input[type=file]"));
  await (input as unknown as { uploadFile: (p: string) => Promise<void> }).uploadFile(png);
  await page.waitForFunction(() => !!document.querySelector("#scanned h2"), { timeout: 8000 }).catch(() => null);
  const got = await page.evaluate(() => ({ h2: document.querySelector("#scanned h2")?.textContent ?? "", href: document.querySelector<HTMLAnchorElement>("#scanned a.btn")?.getAttribute("href") ?? "", reader: (document.querySelector("tc-scan") as HTMLElement | null)?.dataset.reader }));
  ok(got.h2 === "A link to tinykit.tinymachines.ai" && got.href === "https://tinykit.tinymachines.ai/start?from=a-code", `scan: a photo of a code reads with the ${got.reader} reader ("${got.h2}", opens ${got.href})`);
}
const auth = await page.evaluate(async () => { const r = await fetch("/api/v1/auth"); return r.ok ? r.json() : r.status; });
ok((auth as { passkey?: boolean })?.passkey === true, `the account service answers and offers passkeys: ${JSON.stringify(auth)}`);
const pushKey = await page.evaluate(async () => { const r = await fetch("/api/v1/push/key"); return r.ok ? ((await r.json()) as { public_key: string }).public_key : String(r.status); });
ok((auth as { push?: boolean })?.push === true && pushKey.length === 87, `notifications are on and the service hands out its key (${pushKey.length} characters)`);
// TinyKit's own API (api/, on the kit's kitapi): the base routes answer behind the same /api/ the account service is
// on, about is this app at this commit, and nobody is signed in here
const own = await page.evaluate(async () => {
  const get = async (p: string) => { const r = await fetch(p, { cache: "no-store" }); return r.ok ? r.json() : { status: r.status }; };
  return { health: await get("/api/v1/health"), about: await get("/api/v1/about"), whoami: await get("/api/v1/whoami"), docs: (await get("/api/openapi.json") as { info?: { title?: string } }).info?.title };
}) as { health: { ok?: boolean }; about: { id?: string; site?: string; commit?: string; kitapi?: string }; whoami: { signed_in?: boolean }; docs?: string };
// kit live (v0.3.75) gives the live commit when HEAD is past it by .md files only: the API is held to that
const head = process.env.KIT_LIVE_COMMIT || spawnSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).stdout.trim();
ok(own.health.ok === true && own.about.id === "tinykit" && own.about.site === "https://tinykit.tinymachines.ai" && own.about.commit === head && own.whoami.signed_in === false && own.docs === `${APP.name} API`,
   `${APP.name}'s own API: health, about (${own.about.id} at ${own.about.commit}, kitapi ${own.about.kitapi}), whoami (${JSON.stringify(own.whoami)}), docs "${own.docs}"`);
// the API for programs (kit v0.3.87): about lists the endpoints, read from the routes; /api/mcp is an MCP server whose
// tools are the reads, and a tool called with no token is nobody; /api/docs is the API's own guide (kit v0.3.101):
// HTML to a browser, Markdown to a program, naming the MCP address and every endpoint; /developers is the same guide
// inside the app, which says how to get a token and connect an assistant, and draws every endpoint the API lists
type Ep = { method: string; path: string; scope: string; tool: string | null };
const progs = await page.evaluate(async (name: string) => {
  const about = await fetch("/api/v1/about", { cache: "no-store" }).then((r) => r.json()) as { endpoints?: Ep[]; links?: { mcp?: string; docs?: string; developers?: string } };
  const rpc = (method: string, params?: object) => fetch("/api/mcp", { method: "POST", credentials: "omit", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) }) }).then((r) => r.json());
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "tinykit-check", version: "1" } });
  const tools = await rpc("tools/list");
  const who = await rpc("tools/call", { name: "whoami", arguments: {} });
  const md = await fetch("/api/docs", { headers: { accept: "*/*" } }).then(async (r) => ({ type: r.headers.get("content-type") ?? "", text: await r.text() }));
  // a browser is sent to the guide inside the app, in its theme (kit v0.3.136); ?page=1 is the API's own plain page
  const html = await fetch("/api/docs?page=1", { headers: { accept: "text/html" } }).then(async (r) => ({ type: r.headers.get("content-type") ?? "", text: await r.text() }));
  const sent = await fetch("/api/docs", { headers: { accept: "text/html" } }).then((r) => (r.redirected ? new URL(r.url).pathname : ""));
  const docs = md.type.startsWith("text/markdown") && md.text.startsWith(`# Use ${name} from a program`) && md.text.includes("/api/mcp") && md.text.includes("`GET /api/v1/about`")
    && html.type.startsWith("text/html") && html.text.includes(`<h1>Use ${name} from a program</h1>`) && !/<script/i.test(html.text)
    && sent === "/developers" && about.links?.docs === "/api/docs" && about.links?.developers === "/developers";
  return { endpoints: about.endpoints ?? [], mcp: about.links?.mcp, server: init.result?.serverInfo?.name, tools: (tools.result?.tools ?? []).map((t: { name: string }) => t.name), who: who.result?.structuredContent, docs };
}, APP.name) as { endpoints: Ep[]; mcp?: string; server?: string; tools: string[]; who?: { signed_in?: boolean }; docs: boolean };
const reads = progs.endpoints.filter((e) => e.tool).map((e) => e.tool).sort();
ok(progs.endpoints.length >= 3 && progs.mcp === "/api/mcp" && progs.server === "tinykit" && JSON.stringify(progs.tools.sort()) === JSON.stringify(reads) && progs.who?.signed_in === false && progs.docs,
   `the API for programs: ${progs.endpoints.length} endpoints in about; /api/mcp answers as ${progs.server} with ${progs.tools.length} tools (${progs.tools.join(", ")}), whoami without a token is nobody; /api/docs is the API's own guide, Markdown to a program, a browser sent to /developers, named in about`);
await page.goto(`${origin}/developers`, { waitUntil: "networkidle0" });
for (let i = 0; i < 20 && !(await page.$('[data-k="endpoint"]')); i++) await sleep(250);
const devPage = await page.evaluate(() => ({ steps: ["token", "mcp", "api", "endpoints"].filter((k) => document.querySelector(`[data-k="${k}"]`)).length,
  mcpAt: [...document.querySelectorAll('[data-k="mcp"] code')].map((c) => c.textContent ?? ""), eps: document.querySelectorAll('[data-k="endpoint"]').length }));
ok(devPage.steps === 4 && devPage.mcpAt.some((c) => c === `${origin}/api/mcp`) && devPage.mcpAt.some((c) => c.startsWith("claude mcp add --transport http ")) && devPage.eps === progs.endpoints.length,
   `/developers: the token, the assistant (${devPage.mcpAt.length} lines to copy), calling it, and the ${devPage.eps} endpoints the API lists`);
await page.goto(`${origin}/account`, { waitUntil: "networkidle0" });
ok(/passkey/i.test(await text("main")), "the account page offers a passkey");
// your files, signed out: a file picked through <tc-pick> is kept on this device, and opens
const sample = join(mkdtempSync(join(tmpdir(), "tinykit-check-")), "hello.txt");
writeFileSync(sample, "hello from tinykit's check\n");
await page.goto(`${origin}/files`, { waitUntil: "networkidle0" });
const input = await page.evaluateHandle(() => document.querySelector("tc-pick")!.shadowRoot!.querySelector("input.files"));
await (input as unknown as { uploadFile(p: string): Promise<void> }).uploadFile(sample);
let rows: string[] = [];
for (let i = 0; i < 40 && !rows.some((r) => r.startsWith("hello.txt")); i++) { await sleep(250); rows = await page.evaluate(() => [...document.querySelectorAll(".kfiles li")].map((li) => `${li.querySelector(".open")?.textContent} | ${li.querySelector(".state")?.textContent}`)); }
ok(rows.some((r) => /^hello\.txt \| On this device/.test(r)), `your files: a picked file is kept on this device (${rows.join("; ")})`);
await clickText(".kfiles .open", "hello.txt");
await page.waitForSelector(".kfile-view pre", { timeout: 4000 }).catch(() => null);
ok((await text(".kfile-view pre")).startsWith("hello from tinykit's check"), "your files: opening it shows what it holds");
// a file shared to TinyKit from another app (the Share menu's multipart POST, taken by the service worker) lands there
await page.goto(`${origin}/app`, { waitUntil: "networkidle0" });
await page.evaluate(() => navigator.serviceWorker.ready);
const landed = await page.evaluate(async () => {
  const form = new FormData();
  form.append("files", new File(["shared from another app\n"], "shared note.txt", { type: "text/plain" }));
  const r = await fetch("/share", { method: "POST", body: form });
  return new URL(r.url).pathname + new URL(r.url).search;
});
await page.goto(`${origin}${landed}`, { waitUntil: "networkidle0" });
await page.waitForFunction(() => /Open it in Your files/.test(document.querySelector("main")?.textContent ?? ""), { timeout: 8000 }).catch(() => null);
ok(/Open it in Your files/.test(await text("main")), `share: the share page says the file went to Your files (${landed})`);
await page.goto(`${origin}/files`, { waitUntil: "networkidle0" });
rows = [];
for (let i = 0; i < 40 && !rows.some((r) => r.startsWith("shared note.txt")); i++) { await sleep(250); rows = await page.evaluate(() => [...document.querySelectorAll(".kfiles li .open")].map((b) => b.textContent ?? "")); }
ok(rows.includes("shared note.txt"), `share: it is in Your files (${rows.join("; ")})`);
// 5. the extensions (extensions/README.md): plain pages copied into dist/ beside the app and served from the same
// root, outside the bundle and the shell. world/ boots Cel Engine from docs/cel-engine (that copy is live too), the
// oriole is on the page, and an arrow key travels to another station with the bird following; canvas/ draws its sea
// chart in more than a few colours. Neither scrolls sideways on a phone, and neither raises an error.
{
  await page.goto(`${origin}/extensions/world/`, { waitUntil: "networkidle0" }); await sleep(800);
  const cel = () => page.evaluate(() => document.querySelector("svg.cel-overlay g.cel-char")?.getAttribute("transform") ?? "");
  const w0 = await page.evaluate(() => ({ title: document.title, cells: document.querySelectorAll(".cell").length, said: document.getElementById("sayText")?.textContent ?? "", wide: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  const before = await cel();
  await page.keyboard.press("ArrowUp"); await sleep(700);
  const w1 = await page.evaluate(() => ({ said: document.getElementById("sayText")?.textContent ?? "", hidden: [...document.querySelectorAll<HTMLButtonElement>(".edge")].filter((b) => b.hidden).map((b) => b.id) }));
  const after = await cel();
  const def = await page.evaluate(async () => { const r = await fetch("../../docs/cel-engine/oriole.cel.json"); return r.ok ? Object.keys((await r.json()) as object).length : 0; });
  ok(w0.title === "World Grid" && w0.cells === 5 && !w0.wide && !!before && after !== before && /^Test rig\./.test(w1.said) && w1.hidden.includes("e-up") && def > 3,
     `extensions/world: ${w0.cells} stations, the oriole on the page and moving, ArrowUp reaches the test rig ("${w1.said.slice(0, 30)}", ${w1.hidden.length} edges to open sea hidden), Cel Engine served from /docs (${def} keys)`);
  await page.goto(`${origin}/extensions/canvas/`, { waitUntil: "networkidle0" }); await sleep(600);
  const c0 = await page.evaluate(() => { const cv = document.querySelector<HTMLCanvasElement>("canvas#map"); if (!cv) return { colours: 0, wide: true, zoo: "" };
    const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data, seen = new Set<number>();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return { colours: seen.size, wide: document.documentElement.scrollWidth > document.documentElement.clientWidth, zoo: document.body.dataset.zoo ?? "" }; });
  ok(c0.colours >= 6 && !c0.wide, `extensions/canvas: the sea chart draws in ${c0.colours} colours (theme ${c0.zoo || "default"}), fits a phone`);
  // gamekit/ (the proof of the kit's docs/gamekit.md): the room's tiles placed, the status line up, and nothing scrolls sideways
  await page.goto(`${origin}/extensions/gamekit/`, { waitUntil: "networkidle0" }); await sleep(800);
  const gk = await page.evaluate(() => ({ title: document.title, tiles: document.querySelectorAll("#room use").length, status: document.getElementById("status")?.textContent ?? "", pad: document.querySelectorAll("#pad button").length,
    wide: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  ok(gk.title === "GameKit Room" && gk.tiles >= 40 && /Walk to the flag/.test(gk.status) && gk.pad >= 3 && !gk.wide,
     `extensions/gamekit: ${gk.tiles} tiles placed, ${gk.pad} pad buttons, "${gk.status.slice(0, 40)}", fits a phone`);
  // bench/ (the instrument look): the sieve's counts match the printed anchors, a pattern that covers mod 3 strikes the
  // lamp, the plot's probe answers the keyboard, no text is under 11px, and nothing scrolls sideways
  await page.goto(`${origin}/extensions/bench/`, { waitUntil: "networkidle0" }); await sleep(600);
  await page.click('#offBox button[data-v="0,2,4"]'); await page.focus("#chart"); await page.keyboard.press("End"); await sleep(100);
  const bn = await page.evaluate(() => ({ title: document.title, pi: document.getElementById("mPi")?.textContent ?? "", status: document.getElementById("status")?.textContent ?? "",
    lamp: document.getElementById("lamp")?.className ?? "", probe: document.getElementById("probeLive")?.textContent ?? "", panels: document.querySelectorAll(".panel").length,
    small: [...document.querySelectorAll("body *")].filter((e) => e.children.length === 0 && (e.textContent ?? "").trim() !== "" && parseFloat(getComputedStyle(e).fontSize) < 11).length,
    wide: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  ok(bn.title === "Bench" && bn.pi === "78,498" && /^ANCHORS HOLD/.test(bn.status) && bn.lamp === "lamp kill" && /x₀ = 100,000/.test(bn.probe) && bn.panels >= 6 && bn.small === 0 && !bn.wide,
     `extensions/bench: ${bn.panels} panels, π(10⁶) = ${bn.pi} and "${bn.status.slice(0, 12)}", {0, 2, 4} strikes the lamp, End moves the probe ("${bn.probe.slice(0, 13)}"), ${bn.small} texts under 11px, fits a phone`);
  // scratchkit/ (a scratch-off as a material): a ticket dealt from the seed in the address (so no outside host is asked),
  // a slow pass of the coin bites and a rushed one skips, what comes off becomes flakes, Tick's wand clears the ticket
  // and it settles as the seed says, a tilt slides every flake off, and the breath's fingerprint tells blowing from a
  // voice and from hiss
  await page.goto(`${origin}/extensions/scratchkit/?seed=123456789012`, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready]", { timeout: 15000 });
  const sk = await page.evaluate(async () => {
    type Area = { x: number; y: number; clear: number; total: number };
    type Print = { blow: boolean };
    const k = (window as unknown as { scratchkit: { areas: Area[]; flakes: unknown[]; settled: boolean; sense: { pad: { x: number; y: number } }; ticket: { prize: number; spots: number[] };
      stroke(points: number[][], p: number): void; wand(speed: number): Promise<void>; fingerprint(samples: Float32Array, rate: number): Print } }).scratchkit;
    const row = (a: Area, ms: number) => [[a.x + 4, a.y + 30, 0], ...Array.from({ length: 22 }, (_, i) => [a.x + 8 + i * 4, a.y + 30, ms])];
    k.stroke(row(k.areas[0], 40), 1); const slow = k.areas[0].clear / k.areas[0].total;
    k.stroke(row(k.areas[1], 3), 1); const fast = k.areas[1].clear / k.areas[1].total;
    const made = k.flakes.length;
    await k.wand(900);
    const left = k.areas.reduce((s, a) => s + a.total - a.clear, 0) / k.areas.reduce((s, a) => s + a.total, 0);
    // the tilt slides every flake off: waited for, up to 8 s, not given a fixed 1.8 s (which a slow frame rate
    // missed by one flake on the live site, once in three runs, 2026-11-17)
    k.sense.pad = { x: 0.8, y: 0.3 }; for (let i = 0; i < 80 && (i < 5 || k.flakes.length); i++) await new Promise((r) => setTimeout(r, 100));
    let s = 1; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1, n = 1024, rate = 48000;
    const blow = new Float32Array(n), voice = new Float32Array(n), hiss = new Float32Array(n); let y = 0;
    for (let i = 0; i < n; i++) { y = y * 0.97 + rnd() * 0.2; blow[i] = y; hiss[i] = rnd() * 0.2; voice[i] = [1, 2, 3, 4, 5].reduce((a, h) => a + Math.sin((2 * Math.PI * 180 * h * i) / rate) / h, 0) * 0.3; }
    return { title: document.title, spots: document.querySelectorAll("#print .spot").length, areas: k.areas.length, slow, fast, made, left, settled: document.getElementById("top")?.dataset.settled ?? "",
      prize: k.ticket.prize, seed: document.querySelector('#print [data-k="seed"]')?.textContent ?? "", said: document.getElementById("say")?.textContent ?? "", flakes: k.flakes.length,
      tick: document.querySelectorAll(".cel-overlay .cel-char").length, ears: [blow, voice, hiss].map((b) => k.fingerprint(b, rate).blow).join(" "),
      wide: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
  ok(sk.title === "ScratchKit" && sk.spots === 9 && sk.areas === 11 && sk.slow > 0.15 && sk.fast < 0.05 && sk.made > 0 && sk.left < 0.12 && sk.settled === "lose" && sk.prize === 0
     && sk.seed === "001C BE99 1A14" && /No three alike/.test(sk.said) && sk.flakes === 0 && sk.tick >= 1 && sk.ears === "true false false" && !sk.wide,
     `extensions/scratchkit: ${sk.spots} spots under ${sk.areas} coatings, a slow pass clears ${(sk.slow * 100).toFixed(0)}% of a spot and a rushed one ${(sk.fast * 100).toFixed(1)}%, ${sk.made} flakes made, the wand leaves ${(sk.left * 100).toFixed(0)}% and the ticket settles "${sk.settled}" on seed ${sk.seed}, a tilt leaves ${sk.flakes} flakes, Tick is on the page, breath/voice/hiss read ${sk.ears}, fits a phone`);
  // themekit/ (tinykit #5, the areas of a theme): Tide applies with all five areas in force and its pool held; a pool
  // asked for at 50% is refused and drawn at the floor the pictures set (87%); every row of words reads; the mark's
  // three icons and the two small pictures are drawn; nothing scrolls sideways
  await page.goto(`${origin}/extensions/themekit/`, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready]", { timeout: 15000 }); await sleep(600);
  const read = () => page.evaluate(() => ({ title: document.title, areas: (document.documentElement.dataset.tk ?? "").split(" ").filter(Boolean).length, verdict: document.getElementById("verdict")?.textContent ?? "",
    pool: getComputedStyle(document.documentElement).getPropertyValue("--tk-pool").trim(), rows: document.querySelectorAll("#rows tr").length, faint: [...document.querySelectorAll("#rows td.ok")].filter((c) => c.textContent === "Too faint").length,
    icons: document.querySelectorAll("#icons canvas").length, minis: document.querySelectorAll("#minis canvas").length, wide: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  const tk0 = await read();
  await page.evaluate(() => { const p = document.getElementById("pool") as HTMLInputElement; p.value = "0.5"; p.dispatchEvent(new Event("input")); }); await sleep(900);
  const tk1 = await read();
  ok(tk0.title === "ThemeKit Bench" && tk0.areas === 5 && /^Held/.test(tk0.verdict) && tk0.rows === 5 && tk0.faint === 0 && tk0.icons === 3 && tk0.minis === 2 && !tk0.wide
     && /^Refused/.test(tk1.verdict) && Number(tk1.pool) === 0.87 && tk1.faint === 0 && !tk1.wide,
     `extensions/themekit: ${tk0.areas} areas in force, "${tk0.verdict.slice(0, 16)}", ${tk0.rows} rows of words all read, ${tk0.icons} icons and ${tk0.minis} small pictures; a pool asked at 50% is "${tk1.verdict.slice(0, 7)}" and drawn at ${tk1.pool}, fits a phone`);
}
// diagrams/ (tinykit #15, the diagram cells from mathematics): every answer in fixture.json, taken from mathematics' API,
// is read again in the page and held, every number and every refusal's words, to mathematics' answer or, where TinyKit
// changed the reading first, to ahead.json's (the extension's README); every starter of the five kinds draws legal; a
// no-photon step shows its energy alone, on the arrow and in the list; a broken text is refused in words with its
// line; the bench's phase slider rewrites its line and moves the shares with the slider still in hand; the sphere
// steps back, and reads on a simulator handed to it (.sim) and on its own again; the orbital's canvas is painted;
// Spanish is spoken on asking; nothing scrolls sideways
{
  await page.goto(`${origin}/extensions/diagrams/`, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready]", { timeout: 15000 }); await sleep(400);
  type Cell = HTMLElement & { source: string | null; result: { ok: boolean; problems: { line: number; code: string }[] } | null; step?: number };
  const dg = await page.evaluate(async () => {
    const pause = () => new Promise((r) => setTimeout(r, 30));
    const held = (window as unknown as { diagrams: { held: number; ahead: number; entries: number; failed: unknown[]; changes: string[] } }).diagrams;
    const drawn: string[] = [], bad: string[] = [];
    for (const kind of ["levels", "bloch", "bench", "orbital", "spacetime"]) {
      const sec = document.getElementById(kind)!, el = sec.querySelector(`tc-${kind}`) as Cell;
      for (const b of sec.querySelectorAll<HTMLButtonElement>(".starters button")) {
        b.click(); await pause();
        const marks = el.shadowRoot!.querySelectorAll("svg, canvas").length;
        if (el.result?.ok && marks > 0 && b.getAttribute("aria-pressed") === "true") drawn.push(`${kind}/${b.dataset.starter}`);
        else bad.push(`${kind}/${b.dataset.starter}`);
      }
    }
    // the neutron starter: two steps not made by light, each with its energy alone on the arrow and in the list
    const lvEl = document.querySelector("tc-levels") as Cell;
    document.querySelector<HTMLButtonElement>('#levels [data-starter="nucleus"]')!.click(); await pause();
    const np = { arrows: [...lvEl.shadowRoot!.querySelectorAll(".dg-tlabel")].map((x) => x.textContent ?? ""),
      list: [...lvEl.shadowRoot!.querySelectorAll(".dg-list .dg-num")].map((x) => x.textContent ?? ""),
      flags: ((lvEl.result as unknown as { transitions: { no_photon: boolean; wavelength_m: number | null }[] }).transitions).map((t) => t.no_photon && t.wavelength_m === null) };
    // a broken text, refused in words with its line
    const lv = document.querySelector("#levels textarea") as HTMLTextAreaElement;
    lv.value = "A decay that goes up\nA  0     ground\nB  2 eV  upper\nfall  A ~> B"; lv.dispatchEvent(new Event("input")); await pause();
    const refused = [...lvEl.shadowRoot!.querySelectorAll(".dg-problems li")].map((li) => li.textContent ?? "");
    // the bench's slider: Mach-Zehnder, the plate's phase moved to a half
    const bench = document.getElementById("bench")!, bEl = bench.querySelector("tc-bench") as Cell;
    bench.querySelector<HTMLButtonElement>('[data-starter="mach-zehnder"]')!.click(); await pause();
    const shares = () => [...bEl.shadowRoot!.querySelectorAll(".dg-list li .dg-num")].map((x) => x.textContent).join(" ");
    const before = shares(), slider = bEl.shadowRoot!.querySelector<HTMLInputElement>('input[type="range"]')!;
    slider.value = "0.5"; slider.dispatchEvent(new Event("input", { bubbles: true })); await pause();
    const after = shares(), text = (bench.querySelector("textarea") as HTMLTextAreaElement).value, slid = slider.isConnected;
    // the sphere: the spin echo, one step back
    const bl = document.getElementById("bloch")!, blEl = bl.querySelector("tc-bloch") as Cell;
    bl.querySelector<HTMLButtonElement>('[data-starter="echo"]')?.click(); await pause();
    const last = blEl.step ?? -1;
    blEl.shadowRoot!.querySelector<HTMLButtonElement>('[data-go="back"]')!.click(); await pause();
    const back = blEl.step ?? -1;
    const canvas = document.querySelector("tc-orbital")!.shadowRoot!.querySelector("canvas") as HTMLCanvasElement | null;
    // Spanish, on asking
    document.querySelector<HTMLButtonElement>('[data-lang="es"]')!.click(); await pause();
    const es = { h: document.querySelector("#levels h2")?.textContent ?? "", said: lvEl.shadowRoot!.querySelector(".dg-problems li")?.textContent ?? "", lang: document.documentElement.lang };
    document.querySelector<HTMLButtonElement>('[data-lang="en"]')!.click(); await pause();
    const kept = blEl.step ?? -1;   // the words changed language and the sphere kept its step
    // the type (tinykit #16): the picture names Plex itself, the words around it take the page's family
    await document.fonts.ready;
    const lr = lvEl.shadowRoot!, fam = (el: Element | null) => (el ? getComputedStyle(el).fontFamily : "");
    const type = { name: fam(lr.querySelector(".dg-name")), tlabel: fam(lr.querySelector(".dg-tlabel")), title: fam(lr.querySelector(".dg-title")),
      around: fam(lvEl.parentElement), num: fam(lr.querySelector(".dg-num")), sans: document.fonts.check('600 15px "IBM Plex Sans"'), mono: document.fonts.check('12px "IBM Plex Mono"') };
    // a simulator handed in: the sphere reads on it, keeps its step, and gives the same numbers as its own
    type Sim = (t: string) => unknown;
    const bs = blEl as Cell & { sim: Sim | null }, own = JSON.stringify(blEl.result);
    const { simulate } = await import(`${location.origin}/extensions/diagrams/read/qubit.js`) as { simulate: Sim };
    let calls = 0;
    bs.sim = (t) => { calls++; return simulate(t); };
    const sim = { calls, same: JSON.stringify(blEl.result) === own, step: blEl.step ?? -1, refused: false, after: 0 };
    bs.sim = null; sim.after = calls - sim.calls;
    try { (bs as unknown as { sim: unknown }).sim = "engine"; } catch (e) { sim.refused = e instanceof TypeError; }
    // the step buttons take .btn's type (an invalid font shorthand once dropped it to the browser's 13.3 px, weight 400)
    const bf = getComputedStyle(blEl.shadowRoot!.querySelector('[data-go="next"]')!), btn = `${bf.fontSize} ${bf.fontWeight}`;
    return { held, np, sim, btn, type, drawn: drawn.length, bad, refused, before, after, slid, phase: /phase 0\.5\b/.test(text), last, back, kept,
      painted: canvas?.dataset.painted === "1", es, title: document.title, wide: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
  ok(dg.held.entries === 45 && dg.held.held + dg.held.ahead === dg.held.entries && dg.held.failed.length === 0,
     `extensions/diagrams: ${dg.held.held} of ${dg.held.entries} answers read in the page hold to mathematics' API, every number and every refusal's words; ${dg.held.ahead ? `${dg.held.ahead} changed here first hold to TinyKit's own (ahead.json: ${dg.held.changes.join(", ")})` : "ahead.json is empty, nothing is ahead of mathematics"}${dg.held.failed.length ? ` (not: ${JSON.stringify(dg.held.failed[0])})` : ""}`);
  ok(dg.np.arrows.join(" | ") === "beta · 782.0 keV | inside · 17.34 MeV" && dg.np.list.join(" | ") === "782.0 keV | 17.34 MeV" && dg.np.flags.join() === "true,true",
     `extensions/diagrams: the neutron's two no-photon steps show their energy alone, on the arrows "${dg.np.arrows.join(" | ")}" and in the list "${dg.np.list.join(" | ")}"`);
  ok(dg.sim.calls > 0 && dg.sim.same && dg.sim.step === dg.kept && dg.sim.after === 0 && dg.sim.refused && dg.btn === "15px 600",
     `extensions/diagrams: <tc-bloch> reads on a simulator handed to it (${dg.sim.calls} calls, the same numbers, step ${dg.sim.step} kept), on its own again when it is taken away, and refuses one that is not a function; its step buttons are ${dg.btn}`);
  ok(/^"?IBM Plex Sans"?,/.test(dg.type.name) && /^"?IBM Plex Mono"?,/.test(dg.type.tlabel) && /^"?IBM Plex Mono"?,/.test(dg.type.num) && dg.type.title === dg.type.around && dg.type.sans && dg.type.mono,
     `extensions/diagrams: the picture names IBM Plex itself (a level's name ${dg.type.name.split(",")[0]}, an arrow's number ${dg.type.tlabel.split(",")[0]}, both loaded); the words around it take the page's family (${dg.type.title.split(",")[0]})`);
  {
    // every name a reading (and cell.js, starters.js, words.js) exports is declared in the .d.ts beside it (tinykit #16)
    const names = (f: string) => [...readFileSync(f, "utf8").matchAll(/^export (?:const|function|class|type|interface|let) (\w+)|^export \{ ([\w, ]+) \}|^export default/gm)]
      .flatMap((m) => m[1] ? [m[1]] : m[2] ? m[2].split(",").map((x) => x.trim()) : ["default"]);
    const dir = new URL("../extensions/diagrams/", import.meta.url).pathname, mods = ["read/levels", "read/bloch", "read/bench", "read/orbital", "read/spacetime", "read/qubit", "cell", "starters", "words", "say", "styles", "pictures", "pictures-hold", "scene/all", "scene/levels", "scene/spacetime", "scene/bench", "scene/bloch", "scene/orbital", "../vector/scene", "../vector/same", "../vector/metrics"];
    const missing = mods.flatMap((m) => { const typed = new Set([...names(`${dir}${m}.d.ts`), ...[...readFileSync(`${dir}${m}.d.ts`, "utf8").matchAll(/export \{ default as (\w+) \}/g)].map((x) => x[1])]); return names(`${dir}${m}.js`).filter((n) => !typed.has(n)).map((n) => `${m}.${n}`); });
    ok(missing.length === 0, `extensions/diagrams: every name the readings, cell.js, starters.js, words.js, the scenes, the picture fixture's modules and the vector layer export is declared in the .d.ts beside it (${mods.length} modules)${missing.length ? `; not: ${missing.join(", ")}` : ""}`);
  }
  ok(dg.drawn === 31 && dg.bad.length === 0 && dg.refused.length === 1 && /^Line 4: fall is a decay, and a decay goes down/.test(dg.refused[0]),
     `extensions/diagrams: all ${dg.drawn} starters of the five kinds draw legal${dg.bad.length ? ` (not: ${dg.bad.join(", ")})` : ""}; a decay that goes up is refused: "${(dg.refused[0] ?? "").slice(0, 60)}"`);
  ok(dg.phase && dg.slid && dg.before !== dg.after && dg.last > 0 && dg.back === dg.last - 1 && dg.kept === dg.back && dg.painted && /^Niveles/.test(dg.es.h) && /^Línea 4/.test(dg.es.said) && dg.es.lang === "es" && /^Diagrams/.test(dg.title) && !dg.wide,
     `extensions/diagrams: the bench's slider writes "phase 0.5" into the text and the shares go from ${dg.before} to ${dg.after}, the slider still in hand; the sphere steps back from ${dg.last} to ${dg.back} and keeps step ${dg.kept} through a change of language; the orbital's canvas is painted; in Spanish "${dg.es.h}"; fits a phone`);
}
// vector/ (tinykit #17, the vector layer) and the diagrams' picture fixture: the layer's own tests pass under bun; the
// layer is the pinned kit's widgets/vector and the sheet's font files are the kit's, byte for byte; in Chrome, toNodes and
// toSVG give the same picture and measure() gives Chrome's width for the Mono labels it places; every text in the
// fixture, drawn by the page's elements, gives the pictures in pictures.json (or pictures-ahead.json, where a change
// made on purpose lists it), and every text of a kind that has moved onto the layer gives them again from toSVG under
// bun, with no browser
{
  const root = new URL("..", import.meta.url).pathname;
  const t = spawnSync("bun", ["test", "./test/vector.test.ts"], { cwd: root, encoding: "utf8" });
  const passed = /(\d+) pass/.exec(`${t.stdout}${t.stderr}`)?.[1] ?? "0", failedN = /(\d+) fail/.exec(`${t.stdout}${t.stderr}`)?.[1] ?? "?";
  ok(t.status === 0 && failedN === "0", `vector: the layer's own tests pass under bun (${passed} pass, ${failedN} fail: what each item writes, the transforms, the coordinates, the measures, the placing, the raster and its PNG, the canonical form)`);
  // the layer is the kit's (widgets/vector, since v0.3.207): this copy is the pinned kit's byte for byte, and the kit's
  // own check holds its metrics.js to its fonts
  const kitVector = `${root}node_modules/@tinymachines/kit/src/widgets/vector/`, myVector = `${root}extensions/vector/`;
  const layerFiles = ["scene.js", "scene.d.ts", "metrics.js", "metrics.d.ts", "same.js", "same.d.ts"];
  const layerOff = layerFiles.filter((f) => !existsSync(`${kitVector}${f}`) || !readFileSync(`${myVector}${f}`).equals(readFileSync(`${kitVector}${f}`)));
  const kitFonts = `${root}node_modules/@tinymachines/kit/src/fonts/plex/`, mine = `${root}extensions/diagrams/fonts/`;
  const woff = readdirSync(mine).filter((f) => f.endsWith(".woff2")), unlike = woff.filter((f) => !readFileSync(`${mine}${f}`).equals(readFileSync(`${kitFonts}${f}`)));
  ok(layerOff.length === 0 && woff.includes("IBMPlexMath-Regular.woff2") && unlike.length === 0,
     `vector: extensions/vector is the pinned kit's widgets/vector byte for byte (${layerFiles.join(", ")})${layerOff.length ? `; not: ${layerOff.join(", ")}` : ""}; the sheet's ${woff.length} font files are the kit's byte for byte, Plex Math among them${unlike.length ? `; not: ${unlike.join(", ")}` : ""}`);
  // the pictures, drawn by the page's elements in Chrome
  await page.goto(`${origin}/extensions/diagrams/?lang=en`, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready]", { timeout: 15000 });
  const pic = await page.evaluate(async () => {
    const at = (p: string) => `${location.origin}/extensions/${p}`;
    const { draw } = await import(at("diagrams/pictures.js"));
    const { holdPictures } = await import(at("diagrams/pictures-hold.js"));
    const { toNodes, toSVG, measure } = await import(at("vector/scene.js"));
    const { differ } = await import(at("vector/same.js"));
    const get = async (p: string, none: unknown) => { const r = await fetch(at(p)); return r.ok ? r.json() : none; };
    const [pictures, ahead, fixture] = await Promise.all([get("diagrams/pictures.json", null), get("diagrams/pictures-ahead.json", { changes: [] }), get("diagrams/fixture.json", { entries: [] })]);
    const taken = [];
    for (const e of fixture.entries as { kind: string; id: string; text: string }[]) taken.push({ kind: e.kind, id: e.id, ...(await draw(document.querySelector(`#${e.kind} tc-${e.kind}`), e.text)) });
    const held = holdPictures(pictures, ahead, taken);
    // one scene with every kind of item, drawn both ways
    const scene = { w: 120, h: 60, class: "dg-panel", label: "a & b", size: true, items: [
      { defs: [{ marker: [{ path: "M0,0L10,5L0,10z" }], id: "t", class: "drive", box: "0 0 10 10", ref: ["9", "5"], units: "userSpaceOnUse", mark: ["12", "12"], orient: "auto-start-reverse" }, { clip: [{ rect: [null, null, 120, 60] }], id: "c" }] },
      { g: [{ line: [1.25, 2, 3, 4], class: "dg-level", data: { line: 3 } }, { path: "M0,0L10,10", end: "t", style: { strokeWidth: 3.5, opacity: 0.873333 } }], clipTo: "c" },
      { circle: [5, 6, 7] }, { ellipse: [0.5, 0.5, 0.2, 0.3], class: "dg-node" }, { rect: [0, 2, 10, 20], r: 3 }, { polyline: [[0, 0], [1.5, 2]] },
      { text: ["n", { t: "<2>", class: "dg-given" }, { t: "e", shift: "sub" }], class: "dg-tlabel", at: [30, 40], turn: -84.9, nudge: [0, -7], anchor: "middle" },
    ] };
    const live = toNodes(scene, document).outerHTML, file = toSVG(scene);
    // measure() against Chrome's own width, the Mono labels the layer places and a sign from Plex Math
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); document.body.append(svg);
    const off: [string, number][] = [];
    for (const [t, face, font] of [["486.3 nm", "mono", '400 12px "IBM Plex Mono", "IBM Plex Math"'], ["Lyman-α · 121.6 nm", "mono", '400 12px "IBM Plex Mono", "IBM Plex Math"'], ["|0⟩", "mono", '400 14px "IBM Plex Mono", "IBM Plex Math"'], ["rocket · τ 4.58", "mono-600", '600 13px "IBM Plex Mono", "IBM Plex Math"']]) {
      await document.fonts.load(font, t);
      const el = document.createElementNS("http://www.w3.org/2000/svg", "text"); el.textContent = t; el.style.font = font; svg.append(el);
      off.push([t, Math.abs(measure(t, { face, size: Number(/(\d+)px/.exec(font)![1]) }).width - el.getComputedTextLength())]);
    }
    svg.remove();
    // poles A B (tinykit #17): the sphere's axes and the numbers around it take the names
    const bl = document.querySelector("tc-bloch") as HTMLElement & { source: string | null };
    bl.source = "Two states of an atom\npoles A B\nstart 0\nry pi/2\nrz pi/3";
    await new Promise((r) => setTimeout(r, 50));
    const poles = { axes: [...bl.shadowRoot!.querySelectorAll(".dg-axis text")].map((x) => x.textContent).slice(0, 2).join(" "), state: bl.shadowRoot!.querySelector(".dg-state")?.textContent ?? "" };
    return { held, same: differ(live, file), off, poles, math: document.fonts.check('14px "IBM Plex Math"', "⟩") };
  });
  ok(pic.held.entries === 45 && pic.held.held + pic.held.ahead === 45 && pic.held.failed.length === 0,
     `extensions/diagrams: all ${pic.held.entries} texts drawn by the page's elements give the picture fixture's pictures, element for element (${pic.held.held} as taken before any move${pic.held.ahead ? `, ${pic.held.ahead} as pictures-ahead.json has them: ${pic.held.changes.join(", ")}` : ""})${pic.held.failed.length ? `; not: ${pic.held.failed.slice(0, 3).map((f: { kind: string; id: string; why: string }) => `${f.kind}/${f.id}: ${f.why}`).join("; ")}` : ""}`);
  ok(pic.poles.axes === "|A⟩ |B⟩" && /\|A⟩ 0\.\d+/.test(pic.poles.state) && /P\(A\) 50\.00% · P\(B\) 50\.00%/.test(pic.poles.state),
     `extensions/diagrams: poles A B names the sphere's two poles (${pic.poles.axes}) and the amplitudes and probabilities under it ("${pic.poles.state.replace(/\s+/g, " ").slice(0, 90)}")`);
  ok(pic.same === null && pic.off.every(([, d]) => d < 0.05) && pic.math,
     `vector: toNodes and toSVG give the same picture (${pic.same ? `not: line ${pic.same.line}, ${pic.same.was} / ${pic.same.now}` : "every kind of item"}); measure() is Chrome's width within ${Math.max(...pic.off.map(([, d]) => d)).toFixed(3)} px for ${pic.off.map(([t]) => `"${t}"`).join(", ")}, Plex Math loaded for the bracket`);
  // the kinds on the layer, drawn by toSVG under bun with no browser
  const { MOVED, drawn } = await import("../extensions/diagrams/scene/all.js");
  const { holdPictures } = await import("../extensions/diagrams/pictures-hold.js");
  const pj = JSON.parse(readFileSync(`${root}extensions/diagrams/pictures.json`, "utf8"));
  const aheadFile = `${root}extensions/diagrams/pictures-ahead.json`;
  const pa = existsSync(aheadFile) ? JSON.parse(readFileSync(aheadFile, "utf8")) : { changes: [] };
  const fx = JSON.parse(readFileSync(`${root}extensions/diagrams/fixture.json`, "utf8")) as { entries: { kind: string; id: string; text: string }[] };
  const here = await Promise.all(fx.entries.filter((e) => MOVED.includes(e.kind)).map(async (e) => ({ kind: e.kind, id: e.id, ...(await drawn(e.kind, e.text, pj.colours)) })));
  const bunHeld = holdPictures(pj, pa, here);
  ok(bunHeld.failed.length === 0 && bunHeld.held + bunHeld.ahead === here.length,
     MOVED.length ? `extensions/diagrams: ${MOVED.join(", ")} on the vector layer: all ${here.length} texts drawn by toSVG under bun, no browser, give the same pictures (${bunHeld.held} as the fixture, ${bunHeld.ahead} as pictures-ahead.json)${bunHeld.failed.length ? `; not: ${bunHeld.failed.slice(0, 3).map((f: { kind: string; id: string; why: string }) => `${f.kind}/${f.id}: ${f.why}`).join("; ")}` : ""}`
       : "extensions/diagrams: no kind has moved onto the vector layer yet; the fixture holds all five as drawn today");
}
// 6. /screens (kit #68; cards since kit v0.3.193): the kit's six families and the seven extensions, one a card each. An
// extension's card shows its page small: a frame a phone wide, scaled to the card, that takes no touch, inside a link
// to the page. The world card's page loads in its preview, and nothing scrolls sideways
{
  await page.goto(`${origin}/screens`, { waitUntil: "networkidle0" }); await sleep(600);
  await page.evaluate(() => document.getElementById("world")?.scrollIntoView({ block: "start" })); await sleep(400);
  for (let i = 0; i < 30; i++) { const t = await page.evaluate(() => document.querySelector<HTMLIFrameElement>('#world [data-k="preview"] iframe')?.contentDocument?.title ?? ""); if (t) break; await sleep(300); }
  const sc = await page.evaluate(() => {
    const cards = [...document.querySelectorAll<HTMLElement>('[data-k="screens"] [data-k="cards"] > [data-k="screen"]')], pre = [...document.querySelectorAll<HTMLAnchorElement>('[data-k="preview"]')];
    const w = document.querySelector<HTMLAnchorElement>('#world [data-k="preview"]'), f = w?.querySelector("iframe");
    return { cards: cards.length, first: cards[0]?.id ?? "", kicker: cards[11]?.querySelector(".kicker")?.textContent ?? "", links: pre.map((a) => a.getAttribute("href")).join(" "),
      frames: pre.map((a) => a.querySelector("iframe")?.getAttribute("src") ?? "").join(" "), grid: document.querySelectorAll('[data-k="screens"] [data-k="grid"], [data-k="minimap"]').length,
      laid: f?.clientWidth ?? 0, shown: Math.round(f?.getBoundingClientRect().width ?? 0), box: Math.round(w?.getBoundingClientRect().width ?? 0), touch: f ? getComputedStyle(f).pointerEvents : "", inert: f?.hasAttribute("inert") ?? false,
      title: f?.contentDocument?.title ?? "", stations: f?.contentDocument?.querySelectorAll(".cell").length ?? 0, door: document.querySelector("#world a.btn")?.getAttribute("href") ?? "",
      wide: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
  const all = "/extensions/world/ /extensions/canvas/ /extensions/gamekit/ /extensions/bench/ /extensions/scratchkit/ /extensions/themekit/ /extensions/diagrams/";
  ok(sc.cards === 13 && sc.first === "foundations" && /^12 of 13/.test(sc.kicker) && sc.links === all && sc.frames === all && sc.grid === 0 && sc.laid === 390 && Math.abs(sc.shown - sc.box) <= 2 && sc.touch === "none" && sc.inert
     && sc.title === "World Grid" && sc.stations === 5 && sc.door === "/extensions/world/" && !sc.wide,
     `screens: ${sc.cards} cards, the seven extensions each shown small in a link to its page (${sc.frames}); the world's is laid out ${sc.laid}px wide and shown at ${sc.shown}px, takes no touch, and shows "${sc.title}" with ${sc.stations} stations; its door opens ${sc.door}`);
}

await page.goto(`${origin}/theme`, { waitUntil: "networkidle0" });
ok(await clickText(".theme-pick", "Night"), "the theme page offers Night"); await sleep(200);
await page.goto(`${origin}/zoo`, { waitUntil: "domcontentloaded" });
const early = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
ok(early === "rgb(15, 22, 32)", `a theme pick survives a reload with no light flash (${early})`);
// Common English (src/copy/en-plain.json, 2026-11-14): the Menu offers it by name, and with it picked Home's links, the
// Menu's doors and <html lang> follow; a page it does not rewrite (Start an app) stays in English; then back to English
{
  const pickLang = (l: string) => page.evaluate(async (l) => {
    document.querySelector<HTMLElement>(".tc-head .menu-btn")?.click(); await new Promise((r) => setTimeout(r, 300));
    const r = document.getElementById("tc-menu")!.shadowRoot!;
    const tile = r.querySelector<HTMLElement & { value: string }>(".look tc-params.lang tc-param");
    const opts = tile?.getAttribute("options") ?? "";
    if (tile) { tile.value = l; tile.dispatchEvent(new Event("change", { bubbles: true })); }
    await new Promise((r) => setTimeout(r, 300));
    const doors = [...r.querySelectorAll(".door b")].map((b) => b.textContent ?? "").join("|");
    document.querySelector<HTMLElement>(".tc-head .menu-btn")?.click(); await new Promise((r) => setTimeout(r, 200));
    return { opts, doors };
  }, l);
  await page.goto(`${origin}/`, { waitUntil: "networkidle0" }); await sleep(300);
  const links = () => page.evaluate(() => [...document.querySelectorAll("main a.btn")].map((a) => a.textContent?.trim() ?? ""));
  const enLinks = await links();
  const plain = await pickLang("en-plain"); await sleep(300);
  const plainLinks = await links(), plainLang = await page.evaluate(() => document.documentElement.lang);
  await page.goto(`${origin}/start`, { waitUntil: "networkidle0" }); await sleep(300);
  const startH1 = await text("main h1");
  await page.goto(`${origin}/`, { waitUntil: "networkidle0" }); await sleep(300);
  await pickLang("en"); await sleep(300);
  const backLinks = await links();
  ok(plain.opts.includes("Common English") && plainLang === "en-plain" && plainLinks.includes("Try the parts") && plainLinks.includes("The parts zoo") && !enLinks.includes("Try the parts")
     && enLinks.includes("Try the widgets") && startH1 === "Start an app" && backLinks.includes("Try the widgets"),
     `Common English: the Menu offers it, Home's links read ${plainLinks.slice(0, 3).join(", ")} (English: ${enLinks.slice(0, 3).join(", ")}), <html lang="${plainLang}">, Start an app stays "${startH1}", and English comes back`);
}
await page.goto(`${origin}/app`, { waitUntil: "networkidle0" }); await sleep(1500);
await page.reload({ waitUntil: "networkidle0" }); await sleep(1000);
offline = true; await page.setOfflineMode(true);
await page.goto(`${origin}/zoo/widgets`, { waitUntil: "domcontentloaded" }).catch(() => null); await sleep(500);
ok((await text("main h1")) === "Try the widgets", `offline: the bench opens from the cache ("${await text("main h1")}")`);
await page.setOfflineMode(false); offline = false;
// with the worker installed, an extension's address is still its own page (the worker passes /extensions), not the shell
await page.goto(`${origin}/extensions/world/`, { waitUntil: "networkidle0" });
ok((await page.title()) === "World Grid", `with the worker on, /extensions/world/ is still its own page ("${await page.title()}")`);

// 7. the mesh (kit v0.3.186, kit #70): /mesh opens a line to the kit's gateway as a guest and listens to TinyKit's
// pulse topic. On the live site TinyKit's server is on the mesh too, so a pulse arrives saying how many of TinyKit's
// pages are on it (this one at least); a check of a local build has no server with the site key, so only the line is held to
await page.goto(`${origin}/mesh`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-k="line"][data-status="live"]', { timeout: 15_000 }).catch(() => null);
const meshLine = await page.evaluate(() => ({ status: document.querySelector('[data-k="line"]')?.getAttribute("data-status") ?? "", address: document.querySelector('[data-k="address"]')?.textContent ?? "",
  topics: [...document.querySelectorAll(".mesh-topics code")].map((c) => c.textContent) }));
ok(meshLine.status === "live" && /^guest:/.test(meshLine.address) && ["tinykit.pulse", "app.pulse"].includes(meshLine.topics.join()), `/mesh: the line is ${meshLine.status}, as ${meshLine.address}, listening to ${meshLine.topics.join()}`);
// kit #94: TinyKit asks for the boot line, and the account service names the gateway (boot.tinymachines.ai). A plain
// WebSocket here means the line could not carry the mesh (is boot-gateway up?): /mesh still works, and this says so.
{
  await page.waitForSelector('[data-k="carried"][data-line="boot"]:not([data-rung=""])', { timeout: 8000 }).catch(() => null);
  const by = await page.evaluate(() => { const d = document.querySelector<HTMLElement>('[data-k="carried"]'); return { line: d?.dataset.line ?? "", rung: d?.dataset.rung ?? "", text: d?.textContent?.trim() ?? "" }; });
  ok(by.line === "boot" && by.rung !== "", `/mesh is carried by the boot line: "${by.text}" (${by.line || "nothing"}${by.rung ? `, ${by.rung}` : ""})`);
}
if (origin.startsWith("https://")) {
  // the newest pulse that counts this page: an older one (from before this visit, caught up on arrival) may say 0
  const counted = () => page.evaluate(() => [...document.querySelectorAll('.mesh-heard li[data-kind="pulse"]')].map((li) => li.textContent ?? "").find((x) => Number(x.match(/"pages":(\d+)/)?.[1] ?? 0) >= 1) ?? "");
  let pulse = "";
  for (let i = 0; i < 80 && !pulse; i++) { pulse = await counted(); if (!pulse) await sleep(500); }
  const pages = Number(pulse.match(/"pages":(\d+)/)?.[1] ?? -1);
  ok(/from server:tinykit to topic:tinykit\.pulse/.test(pulse) && pages >= 1, `TinyKit's server says how many pages are on the mesh: ${pages} ("${pulse.slice(0, 70)}")`);
}
await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });

ok(errors.length === 0, errors.length ? `page errors: ${errors.join(" | ").slice(0, 600)}` : "no page errors anywhere");
await browser.close();
console.log(fails ? `check-site: ${fails} FAILED` : "check-site: ALL OK");
process.exit(fails ? 1 : 0);
