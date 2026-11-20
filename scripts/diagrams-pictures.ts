// The picture fixture (tinykit #17): extensions/diagrams/pictures.json, every text in fixture.json (the starters and
// the broken texts, 43) drawn by the five elements in headless Chrome at a phone's width (390 px), in English and the
// sheet's paper theme; each <svg> kept in its canonical form (extensions/vector/same.js) and each canvas as a SHA-256
// of its pixels, with the colours it was painted in. It was taken once, from the elements before any kind moved onto
// the vector layer. After a move the element (toNodes, in Chrome) and toSVG (under bun, no browser) must each give
// the same pictures, or the difference is in pictures-ahead.json with what and why (the extension's README,
// "Pictures, held"). The check (scripts/check-site.ts) holds both; this script is for taking and looking.
//   bun run scripts/diagrams-pictures.ts --check     draws every text in Chrome and every moved kind under bun, and
//                                                    says what holds; writes nothing
//   bun run scripts/diagrams-pictures.ts --ahead     fills pictures-ahead.json's entries (named there by hand, each
//                                                    under a change that says what and why) from Chrome's drawing
//   bun run scripts/diagrams-pictures.ts --again     takes pictures.json again: only for a drawing that is to be the
//                                                    standard, never to make a moved kind pass
import puppeteer from "puppeteer-core";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { normal } from "../extensions/vector/same.js";
import { holdPictures } from "../extensions/diagrams/pictures-hold.js";
import { MOVED, drawn } from "../extensions/diagrams/scene/all.js";

type Taken = { kind: string; id: string; svgs: string[]; pixels: (string | null)[] };
type Ahead = { rule?: string; changes: { kind: string; name: string; what: string; why: string; entries: { id: string; svgs: string[]; pixels: string[] }[] }[] };
const ROOT = new URL("..", import.meta.url).pathname, DIR = `${ROOT}extensions/diagrams/`;
const mode = process.argv[2] ?? "";
if (!["--check", "--ahead", "--again", ""].includes(mode)) throw new Error(`no such mode: ${mode}`);
if (mode === "" && existsSync(`${DIR}pictures.json`)) throw new Error("pictures.json is taken already: --check to look, --again to take it again (read the header first)");
const fixture = JSON.parse(readFileSync(`${DIR}fixture.json`, "utf8")) as { entries: { kind: string; id: string; text: string }[] };

/** every text drawn by the elements in headless Chrome, over a server of this repository */
async function inChrome(): Promise<{ out: Taken[]; colours: Record<string, number[]> }> {
  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", async fetch(req) {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.endsWith("/")) p += "index.html";
    if (p.includes("..")) return new Response("no", { status: 400 });
    const f = Bun.file(ROOT + p.slice(1));
    return (await f.exists()) ? new Response(f) : new Response("not found", { status: 404 });
  } });
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--disable-gpu"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${server.port}/extensions/diagrams/?lang=en`, { waitUntil: "networkidle0" });
    await page.waitForSelector("html[data-ready]", { timeout: 15000 });
    return await page.evaluate(async (entries) => {
      const { draw, colours } = await import(`${location.origin}/extensions/diagrams/pictures.js`);
      const out = [];
      for (const e of entries) out.push({ kind: e.kind, id: e.id, ...(await draw(document.querySelector(`#${e.kind} tc-${e.kind}`), e.text)) });
      return { out, colours: colours(document.querySelector("tc-orbital")) };
    }, fixture.entries);
  } finally { await browser.close(); server.stop(); }
}

const shot = await inChrome();
const unpainted = shot.out.filter((e) => e.pixels.includes(null));
if (unpainted.length) throw new Error(`a canvas was not painted: ${unpainted.map((e) => `${e.kind}/${e.id}`).join(", ")}`);

if (mode === "" || mode === "--again") {
  const commit = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).stdout.trim();
  const entries = shot.out.map((e) => ({ kind: e.kind, id: e.id, svgs: e.svgs.map(normal), pixels: e.pixels }));
  const doc = { from: `the five elements at ${commit}, before any kind moved onto the vector layer`, taken: new Date().toLocaleDateString("en-CA"), width: 390, lang: "en", theme: "paper", colours: shot.colours, entries };
  writeFileSync(`${DIR}pictures.json`, `${JSON.stringify(doc, null, 1)}\n`);
  console.log(`${entries.length} texts, ${entries.reduce((s, e) => s + e.svgs.length, 0)} pictures and ${entries.reduce((s, e) => s + e.pixels.length, 0)} canvases, from ${commit}`);
  process.exit(0);
}

const pictures = JSON.parse(readFileSync(`${DIR}pictures.json`, "utf8"));
const ahead = (existsSync(`${DIR}pictures-ahead.json`) ? JSON.parse(readFileSync(`${DIR}pictures-ahead.json`, "utf8")) : { changes: [] }) as Ahead;

if (mode === "--ahead") {
  for (const c of ahead.changes) for (const e of c.entries) {
    const t = shot.out.find((x) => x.kind === c.kind && x.id === e.id);
    if (!t) throw new Error(`pictures-ahead.json: ${c.kind}/${e.id} is not a text in fixture.json`);
    e.svgs = t.svgs.map(normal);
    e.pixels = t.pixels as string[];
    console.log(`${c.kind}/${e.id}: the page's pictures written under ${c.name}`);
  }
  writeFileSync(`${DIR}pictures-ahead.json`, `${JSON.stringify(ahead, null, 1)}\n`);
  process.exit(0);
}

// --check
const page = holdPictures(pictures, ahead, shot.out);
const here = await Promise.all(fixture.entries.filter((e) => MOVED.includes(e.kind)).map(async (e) => ({ kind: e.kind, id: e.id, ...(await drawn(e.kind, e.text, pictures.colours)) })));
const bun = holdPictures(pictures, ahead, here);
const say = (what: string, r: ReturnType<typeof holdPictures>) => console.log(`${what}: ${r.held} of ${r.entries} hold to the fixture, ${r.ahead} to pictures-ahead.json${r.changes.length ? ` (${r.changes.join(", ")})` : ""}${r.failed.length ? `; ${r.failed.length} do not:\n${r.failed.map((f) => `  ${f.kind}/${f.id}: ${f.why}`).join("\n")}` : ""}`);
say("the page's elements, in Chrome", page);
say(`toSVG under bun (${MOVED.join(", ") || "no kind moved yet"})`, bun);
process.exit(page.failed.length || bun.failed.length ? 1 : 0);
