// The specimen sheet (tinykit #15): every kind with every starter, the text beside the drawing to edit, in English,
// Spanish or Japanese and in a light or a dark theme. At load it reads every answer in fixture.json again with the
// extension's readings and says whether they all held to mathematics' API, or to ahead.json's answer where TinyKit has
// changed a reading first (README, "A reading changed here first").
import "./all.js";
import { STARTERS, words } from "./cell.js";
import { hold } from "./hold.js";
import { readLevels } from "./read/levels.js";
import { readBloch } from "./read/bloch.js";
import { readBench } from "./read/bench.js";
import { readOrbital } from "./read/orbital.js";
import { readSpacetime } from "./read/spacetime.js";

const KINDS = ["levels", "bloch", "bench", "orbital", "spacetime"];
const READERS = { levels: readLevels, bloch: readBloch, bench: readBench, orbital: readOrbital, spacetime: readSpacetime };
/** the page's own few words; the rest are the diagrams' (words.js) */
const OWN = {
  en: { blochHere: "On this page the gates run on a one-qubit port of mathematics' api/quantum.py, not on its engine; the line at the top holds its numbers to mathematics' API.",
    eyebrow: "TinyKit extension · diagram cells", language: "language", theme: "theme", paper: "paper", night: "night",
    held: "{held} of {n} answers read here match mathematics' API, every number and every refusal's words (taken {taken}).",
    ahead: "{held} of {n} answers read here match mathematics' API, every number and every refusal's words (taken {taken}); {ahead} changed here first match TinyKit's own answers until mathematics follows ({what}).",
    failed: "{bad} of {n} answers read here differ from mathematics' API or from TinyKit's own (taken {taken}). The first: {first}.",
    source: "Ported from tinymachines/mathematics at 043fb4f: its readings, drawings, starters and words. Mathematics now imports this copy (20 Nov); its API answers the same from Python, and the line above holds the two together." },
  es: { blochHere: "En esta página las puertas corren en una versión de un qubit de api/quantum.py de mathematics, no en su motor; la línea de arriba sujeta sus números a la API de mathematics.",
    eyebrow: "Extensión de TinyKit · celdas de diagramas", language: "idioma", theme: "tema", paper: "papel", night: "noche",
    held: "{held} de {n} respuestas leídas aquí coinciden con la API de mathematics, cada número y las palabras de cada rechazo (tomadas el {taken}).",
    ahead: "{held} de {n} respuestas leídas aquí coinciden con la API de mathematics, cada número y las palabras de cada rechazo (tomadas el {taken}); {ahead} cambiadas aquí primero coinciden con las respuestas propias de TinyKit hasta que mathematics las siga ({what}).",
    failed: "{bad} de {n} respuestas leídas aquí difieren de la API de mathematics o de las propias de TinyKit (tomadas el {taken}). La primera: {first}.",
    source: "Traído de tinymachines/mathematics en 043fb4f: sus lecturas, dibujos, ejemplos y palabras. Mathematics importa ahora esta copia (20 de nov.); su API responde lo mismo desde Python, y la línea de arriba sujeta las dos." },
  ja: { blochHere: "このページでは、ゲートは mathematics のエンジンではなく、その api/quantum.py を 1 量子ビット分移植したもので計算します。上の行がその数値を mathematics の API に合わせています。",
    eyebrow: "TinyKit 拡張 · 図のセル", language: "言語", theme: "テーマ", paper: "紙", night: "夜",
    held: "ここで読んだ答え {n} 件中 {held} 件が mathematics の API と一致しました。すべての数値と、拒否の文言も同じです({taken} 取得)。",
    ahead: "ここで読んだ答え {n} 件中 {held} 件が mathematics の API と一致しました。すべての数値と、拒否の文言も同じです({taken} 取得)。ここで先に変えた {ahead} 件は、mathematics が追いつくまで TinyKit 自身の答えと一致しています({what})。",
    failed: "ここで読んだ答え {n} 件中 {bad} 件が mathematics の API か TinyKit 自身の答えと異なります({taken} 取得)。最初のもの: {first}。",
    source: "tinymachines/mathematics の 043fb4f から移植しました。読み取り、描画、例、文言を含みます。mathematics は今このコピーを読み込んでいます(11 月 20 日から)。その API は Python で同じ答えを返し、上の行が両者を合わせています。" },
};
const own = (lang, key, data = {}) => (OWN[lang]?.[key] ?? OWN.en[key]).replace(/\{(\w+)\}/g, (m, k) => String(data[k] ?? ""));
const $ = (s, el = document) => el.querySelector(s);
const read = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const keep = (key, v) => { try { localStorage.setItem(key, v); } catch { /* a private window keeps nothing */ } };

let lang = new URLSearchParams(location.search).get("lang") ?? read("dg-lang", "en");
if (!OWN[lang]) lang = "en";

/** one kind: its starters, its text and its element */
function kindSection(kind) {
  const list = STARTERS[kind], el = document.createElement(`tc-${kind}`), area = document.createElement("textarea");
  let first = list[0].lines.join("\n");
  const sec = document.createElement("section");
  sec.className = "kind";
  sec.id = kind;
  sec.innerHTML = `<h2 id="h-${kind}"></h2><p class="note" data-k="lede"></p><h3 data-k="starters"></h3><ol class="starters"></ol>
    <div class="work"><label class="text"><span data-k="text"></span></label><div class="out"></div></div>
    <p class="note" data-k="syntax"></p>`;
  sec.setAttribute("aria-labelledby", `h-${kind}`);
  const ol = $(".starters", sec), reset = document.createElement("button");
  const fit = () => { area.rows = Math.min(16, Math.max(6, area.value.split("\n").length + 1)); reset.hidden = area.value === first; };
  const pick = (s) => {
    first = s.lines.join("\n");
    area.value = first;
    el.source = first;
    for (const b of ol.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.starter === s.id));
    fit();
  };
  for (const s of list) {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "starter"; b.dataset.starter = s.id;
    b.addEventListener("click", () => pick(s));
    li.append(b); ol.append(li);
  }
  area.spellcheck = false; area.setAttribute("autocapitalize", "off"); area.setAttribute("autocorrect", "off");
  area.addEventListener("input", () => { el.source = area.value; fit(); });
  // a drawing that rewrites its own text (the bench's phase slider) brings the text along
  el.addEventListener("tc-source", (e) => { area.value = e.detail; fit(); });
  reset.type = "button"; reset.className = "btn";
  reset.addEventListener("click", () => { area.value = first; el.source = first; fit(); });
  $(".text", sec).append(area, reset);
  $(".out", sec).append(el);
  pick(list[0]);
  sec.say = () => {
    const w = (k, d) => words(lang, k, d);
    $("h2", sec).textContent = w(`${kind}.title`);
    $('[data-k="lede"]', sec).textContent = kind === "bloch" ? `${w("bloch.lede")} ${own(lang, "blochHere")}` : w(`${kind}.lede`);
    $('[data-k="starters"]', sec).textContent = w("starters");
    $('[data-k="text"]', sec).textContent = w("text");
    $('[data-k="syntax"]', sec).textContent = w(`${kind}.syntax`);
    reset.textContent = w("reset");
    for (const b of ol.querySelectorAll("button")) b.textContent = w(`${kind}.s.${b.dataset.starter}`);
  };
  return sec;
}

const sections = KINDS.map(kindSection);
$("#sheet").append(...sections);
let heldNote = null;

function say() {
  document.documentElement.lang = lang;
  for (const n of document.querySelectorAll("[data-say]")) {
    const k = n.dataset.say;
    n.textContent = OWN.en[k] !== undefined ? own(lang, k) : words(lang, k);
  }
  document.title = `${words(lang, "title")} · TinyKit`;
  $("#kinds").replaceChildren(...KINDS.map((k) => Object.assign(document.createElement("a"), { href: `#${k}`, textContent: words(lang, `${k}.title`) })));
  $("#kinds").setAttribute("aria-label", words(lang, "kinds"));
  for (const s of sections) s.say();
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  if (heldNote) heldNote();
}
for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", () => { lang = b.dataset.lang; keep("dg-lang", lang); say(); });

const theme = () => document.documentElement.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "paper");
const setTheme = (v) => {
  document.documentElement.dataset.theme = v;
  keep("dg-theme", v);
  for (const b of document.querySelectorAll("[data-theme]")) if (b !== document.documentElement) b.setAttribute("aria-pressed", String(b.dataset.theme === v));
  // the orbital's canvases take the theme's colours: draw them again
  for (const el of document.querySelectorAll("tc-orbital")) el.redraw();
};
for (const b of document.querySelectorAll("#themes [data-theme]")) b.addEventListener("click", () => setTheme(b.dataset.theme));
setTheme(read("dg-theme", theme()));
say();

// every answer in the fixture read again here, held to mathematics' API
try {
  const [fixture, ahead] = await Promise.all(["fixture.json", "ahead.json"].map(async (f) => (await fetch(f)).json()));
  const said = (kind, p) => words("en", `${kind}.p.${p.code}`, p.data);
  const r = hold(fixture, READERS, said, ahead, STARTERS), n = r.entries;
  // what is ahead, by kind: "levels no-photon" (the word the change adds, as its entry says it)
  const what = ahead.changes.map((c) => `${c.kind} ${c.name}`).join(", ");
  window.diagrams = { held: r.held, ahead: r.ahead, entries: n, failed: r.failed, taken: fixture.taken, changes: ahead.changes.map((c) => c.kind) };
  heldNote = () => {
    const box = $("#held");
    box.dataset.state = r.failed.length ? "failed" : "held";
    const f = r.failed[0];
    box.textContent = r.failed.length
      ? own(lang, "failed", { bad: n - r.held - r.ahead, n, taken: fixture.taken, first: `${f.kind} ${f.id} ${f.path}: ${f.want} / ${f.got}` })
      : own(lang, r.ahead ? "ahead" : "held", { held: r.held, ahead: r.ahead, n, taken: fixture.taken, what });
  };
  heldNote();
} catch (e) {
  window.diagrams = { held: 0, entries: 0, failed: [{ error: String(e) }] };
  $("#held").dataset.state = "failed";
  $("#held").textContent = String(e);
}
document.documentElement.dataset.ready = "";
