// ScratchKit: a scratch-off ticket modelled as a material, not as an eraser.
//
//   print   an SVG: the ticket and what is under the coating (ticket.js)
//   coat    the one raster: a thickness for every point of coating, drawn as foil that thins, scuffs and lets go
//   top     an SVG: the flakes, the win's ring and banner, and the areas a finger can scratch
//   Tick    a cel engine character, with the coins of a win; the tilt and the breath are sources on the engine's bus
//
// A pass of the coin removes `bite` of the coating: pressure x grip / hardness / thickness. Grip falls with speed, so a
// fast pass skips and leaves chatter marks, and a slow or firm one clears in one go. What comes off becomes flakes,
// which the coin plows, a tilt slides and a breath blows away.
import CelEngine from "./cel-engine.js";
import { W, H, PRICE, AREAS, inside, deal, art, fmt } from "./ticket.js";
import { TICK, COIN, install } from "./tick.cel.js";

const $ = (s, el = document) => el.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const S = 2, FW = W * S, FH = H * S;                 // the coating's grid: two points a ticket unit
const G0 = 900;                                      // gravity, ticket units a second squared, at a full tilt

// ---- the dials --------------------------------------------------------------------------------------------------
const DEFAULTS = { thick: 1, hard: 1, grain: 0.6, fsize: 3, yield: 0.055, width: 1, edge: 1.2, hand: 1, skip: 520, chatter: 0.7,
  cling: 0.35, gravity: 1, wind: 1, ear: 0.6, tease: 1 };
const PRESETS = {
  fresh: {},
  hotcar: { thick: 1.7, hard: 2.3, grain: 0.9, fsize: 5.5, yield: 0.07 },
  cheap: { thick: 0.6, hard: 0.6, grain: 0.25, fsize: 1.6, yield: 0.1 },
  stubborn: { thick: 3.2, hard: 1.4, grain: 0.5, fsize: 2.4, yield: 0.04 },
};
const TOOLS = { coin: { half: 13, thick: 4.5, bite: 1 }, nail: { half: 6.5, thick: 3.2, bite: 0.85 }, key: { half: 3.2, thick: 2.4, bite: 1.5 } };
const D = { ...DEFAULTS, tool: "coin", force: "", sound: true, buzz: true };

// ---- state ------------------------------------------------------------------------------------------------------
let T, grain, owner, cleared, tex;                    // thickness 0..1, grain 0..255, which area + 1, let go yet, the foil
let areas = [];                                       // AREAS with { total, clear, seen }
let ticket = null, source = "browser", settled = false, sawWin = false;
let seeds = [], wallet = 100, fallen = 0;
const live = { v: 0, p: 0, src: "none", bite: 0, grip: 1, at: 0 };
const sense = { tilt: { x: 0, y: 0 }, deg: { x: 0, y: 0 }, tiltOn: false, pad: { x: 0, y: 0 }, wind: 0, blowHeld: 0, micOn: false, spec: new Float32Array(24), share: 0, flat: 0, db: -90 };
const flakes = [];
let dirty = null, bank = 0;

const printEl = $("#print"), coatEl = $("#coat"), topEl = $("#top"), flakesEl = $("#flakes"), fxEl = $("#fx"), hitsEl = $("#hits");
const ctx = coatEl.getContext("2d", { willReadFrequently: false });
const say = (text) => { $("#say").textContent = text; };

// ---- the coating: foil drawn once, then shown through the thickness ------------------------------------------------
function noise(seed) {
  // value noise in three octaves over a small lattice: where the coating grips the paper well and where it does not
  const N = 64, lat = new Float32Array(N * N); let s = seed >>> 0;
  for (let i = 0; i < lat.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; lat[i] = s / 4294967296; }
  const at = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = lat[(yi & 63) * N + (xi & 63)], b = lat[(yi & 63) * N + ((xi + 1) & 63)], c = lat[((yi + 1) & 63) * N + (xi & 63)], d = lat[((yi + 1) & 63) * N + ((xi + 1) & 63)];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  return (x, y) => at(x / 23, y / 23) * 0.5 + at(x / 9, y / 9) * 0.3 + at(x / 3.1, y / 3.1) * 0.2;
}
const shape = (c, a) => { c.beginPath(); if (a.rad) c.arc(a.cx, a.cy, a.rad, 0, 7); else { const { x, y, w, h, r } = a; c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); } c.closePath(); };
const FOIL = { gold: ["#fff0b0", "#e9b93a", "#b8811a", "#5a3a00"], violet: ["#e6dcff", "#a58bf0", "#6a4bc4", "#22124f"], pink: ["#ffd3ea", "#ff7fc0", "#d6408f", "#4a0a2c"], steel: ["#c9ced6", "#8a919c", "#5b626d", "#16181d"] };
const foilOf = (a) => (a.kind === "mult" ? "pink" : a.kind === "proof" ? "steel" : a.n % 2 ? "violet" : "gold");

function drawFoil(seed) {
  const off = document.createElement("canvas"); off.width = FW; off.height = FH;
  const c = off.getContext("2d"); c.scale(S, S);
  let s = (seed ^ 0x1234567) >>> 0; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const a of AREAS) {
    const [hi, mid, low, ink] = FOIL[foilOf(a)];
    c.save(); shape(c, a); c.clip();
    const g = c.createLinearGradient(a.x, a.y, a.x + a.w, a.y + a.h); g.addColorStop(0, hi); g.addColorStop(0.45, mid); g.addColorStop(1, low);
    c.fillStyle = g; c.fillRect(a.x, a.y, a.w, a.h);
    c.globalAlpha = 0.22; c.fillStyle = "#fff";                                   // the sheen: bands across the foil
    for (let k = -a.h; k < a.w + a.h; k += 17) { c.beginPath(); c.moveTo(a.x + k, a.y); c.lineTo(a.x + k + 6, a.y); c.lineTo(a.x + k + 6 - a.h, a.y + a.h); c.lineTo(a.x + k - a.h, a.y + a.h); c.fill(); }
    c.globalAlpha = 0.5;
    for (let k = 0; k < a.w * a.h * 0.05; k++) { c.fillStyle = rnd() > 0.5 ? "#fff" : ink; c.globalAlpha = 0.08 + rnd() * 0.2; c.fillRect(a.x + rnd() * a.w, a.y + rnd() * a.h, 0.7, 0.7); }
    c.globalAlpha = 1; c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.6; c.textAlign = "center";
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    if (a.kind === "spot") {
      for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(cx, cy - 8, 23, 9, (k * Math.PI) / 3, 0, 7); c.stroke(); }
      c.beginPath(); c.arc(cx, cy - 8, 5, 0, 7); c.fill();
      c.font = "600 10px 'IBM Plex Mono', monospace"; c.fillText("SCRATCH", cx, a.y + a.h - 9);
    } else if (a.kind === "mult") {
      c.font = "600 30px 'IBM Plex Sans', sans-serif"; c.fillText("?X", cx, cy + 10);
    } else {
      c.globalAlpha = 0.28; for (let k = -a.h; k < a.w + a.h; k += 12) { c.beginPath(); c.moveTo(a.x + k, a.y + a.h); c.lineTo(a.x + k + 6, a.y + a.h); c.lineTo(a.x + k + 6 + a.h, a.y); c.lineTo(a.x + k + a.h, a.y); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = "#fff"; c.font = "600 11px 'IBM Plex Mono', monospace"; c.fillText("SCRATCH TO VERIFY", cx, cy + 4);
    }
    c.lineWidth = 1; c.strokeStyle = ink; c.globalAlpha = 0.6; shape(c, a); c.stroke();
    c.restore();
  }
  return c.getImageData(0, 0, FW, FH).data;
}

function coat(seed) {
  T = new Float32Array(FW * FH); grain = new Uint8Array(FW * FH); owner = new Uint8Array(FW * FH); cleared = new Uint8Array(FW * FH);
  const n = noise(seed ^ 0x9e3779b9);
  areas = AREAS.map((a) => ({ ...a, total: 0, clear: 0, seen: false }));
  areas.forEach((a, k) => {
    for (let y = Math.floor(a.y * S); y < Math.ceil((a.y + a.h) * S); y++) for (let x = Math.floor(a.x * S); x < Math.ceil((a.x + a.w) * S); x++) {
      if (!inside(a, (x + 0.5) / S, (y + 0.5) / S)) continue;
      const i = y * FW + x; owner[i] = k + 1; T[i] = 1; grain[i] = Math.round(clamp(n(x, y), 0, 1) * 255); a.total++;
    }
  });
  tex = drawFoil(seed);
  ctx.clearRect(0, 0, FW, FH);
  paint(0, 0, FW, FH);
}

/** Draw a rectangle of the coating from its thickness: thin coating scuffs pale, and lets go first where it grips least. */
function paint(x0, y0, x1, y1) {
  x0 = clamp(Math.floor(x0), 0, FW); y0 = clamp(Math.floor(y0), 0, FH); x1 = clamp(Math.ceil(x1), 0, FW); y1 = clamp(Math.ceil(y1), 0, FH);
  const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  const img = ctx.createImageData(w, h), d = img.data, gr = D.grain * 0.5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y0 + y) * FW + x0 + x; if (!owner[i]) continue;
    const t = T[i], a = clamp((t - (grain[i] / 255) * gr) / 0.22, 0, 1); if (a <= 0) continue;
    const j = i * 4, k = (y * w + x) * 4, sc = (1 - t) * 0.6;
    d[k] = tex[j] + (238 - tex[j]) * sc; d[k + 1] = tex[j + 1] + (238 - tex[j + 1]) * sc; d[k + 2] = tex[j + 2] + (240 - tex[j + 2]) * sc; d[k + 3] = tex[j + 3] * a;
  }
  ctx.putImageData(img, x0, y0);
}
const smudge = (x0, y0, x1, y1) => { dirty = dirty ? [Math.min(dirty[0], x0), Math.min(dirty[1], y0), Math.max(dirty[2], x1), Math.max(dirty[3], y1)] : [x0, y0, x1, y1]; };

/** One press of the tool at (x, y), ticket units, moving along (dx, dy): the coating under its edge loses `bite`. */
function stamp(x, y, dx, dy, bite, tool) {
  const a = tool.half * D.width * S, b = tool.thick * S, R = Math.ceil(Math.max(a, b)) + 1, px = x * S, py = y * S, gr = D.grain * 0.5;
  let removed = 0, hit = 0;
  const x0 = Math.max(0, Math.floor(px - R)), x1 = Math.min(FW - 1, Math.ceil(px + R)), y0 = Math.max(0, Math.floor(py - R)), y1 = Math.min(FH - 1, Math.ceil(py + R));
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
    const i = yy * FW + xx, o = owner[i]; if (!o) continue;
    const ex = xx - px, ey = yy - py, u = ex * dx + ey * dy, v = ey * dx - ex * dy, q = (u * u) / (b * b) + (v * v) / (a * a);
    if (q >= 1) continue;
    const t = T[i]; if (t <= 0) continue;
    const g = grain[i] / 255, nt = Math.max(0, t - (bite * (1 - Math.pow(q, 1 + D.edge * 1.5))) / (1.25 - 0.5 * g));   // a sharp edge cuts to its full width
    T[i] = nt; removed += t - nt; hit = o;
    if (!cleared[i] && nt < g * gr + 0.08) { cleared[i] = 1; areas[o - 1].clear++; }
  }
  if (removed > 0) smudge(x0, y0, x1 + 1, y1 + 1);
  return { removed: removed / (S * S), hit };
}

// ---- the hand: what a stroke is worth -------------------------------------------------------------------------------
const strokes = new Map();
let contactRef = 0;                                    // the smallest touch seen: what a light touch looks like on this device
/** Pressure from what the device gives: a real reading (a pen, some phones), else the size of the contact and the motion. */
function pressure(e, st) {
  const real = e.pointerType === "pen" || (e.pressure > 0 && e.pressure !== 0.5 && e.pressure !== 1);
  if (real) return { p: 0.3 + 1.2 * e.pressure, src: "device" };
  const scrub = st.turns.filter((t) => st.t - t < 600).length;
  let p = 0.45 + 0.55 / (1 + st.v / 700) + 0.1 * Math.min(scrub, 3), src = "motion";      // slow and scrubbing reads as firm
  const area = (e.width || 0) * (e.height || 0);
  if (e.pointerType === "touch" && area > 9) {                                             // a fingertip flattens as it presses
    contactRef = contactRef ? Math.min(contactRef * 1.002, Math.max(area, contactRef * 0.6)) : area;
    p *= clamp(Math.sqrt(area / contactRef), 0.7, 1.7); src = "contact + motion";
  }
  return { p: clamp(p, 0.25, 1.6), src };
}

function begin(id, x, y, e) { strokes.set(id, { x, y, t: performance.now(), v: 0, dx: 1, dy: 0, dist: 0, turns: [], e }); audio.wake(); }
function end(id) { strokes.delete(id); }
/** Move a stroke to (x, y) at time `now` (ms): scratch the segment between. `fixed` gives a pressure outright (Tick's wand). */
function move(id, x, y, now, e, fixed) {
  const st = strokes.get(id); if (!st) return;
  const ddx = x - st.x, ddy = y - st.y, L = Math.hypot(ddx, ddy), dt = Math.max(0.004, (now - st.t) / 1000);
  if (L < 0.05) return;
  const dx = ddx / L, dy = ddy / L;
  if (dx * st.dx + dy * st.dy < -0.3) st.turns.push(now);
  if (st.turns.length > 8) st.turns.shift();
  st.v = lerp(st.v, L / dt, 0.4); st.t = now;
  const tool = TOOLS[D.tool], { p, src } = fixed ? { p: fixed, src: "wand" } : pressure(e || st.e, st);
  const grip = 1 / (1 + (st.v / D.skip) ** 2);                                  // a fast edge rides over the coating
  const bite = clamp((p * D.hand * grip * tool.bite) / D.hard / D.thick, 0, 1.3);
  const step = Math.max(0.6, tool.thick * 0.5), n = Math.max(1, Math.ceil(L / step)), each = (bite * (L / n)) / (2 * tool.thick) * 1.9;
  const wave = Math.max(4, st.v * 0.013), chat = D.chatter * clamp(st.v / D.skip - 0.6, 0, 1);   // stick and slip, further apart the faster
  let removed = 0, hit = 0;
  for (let k = 1; k <= n; k++) {
    const u = k / n, sx = st.x + ddx * u, sy = st.y + ddy * u; st.dist += L / n;
    const slip = chat ? 1 - chat * (Math.sin((st.dist / wave) * 6.283) > 0.2 ? 0.85 : 0) : 1;
    const r = stamp(sx, sy, dx, dy, each * slip, tool); removed += r.removed; hit = r.hit || hit;
  }
  st.x = x; st.y = y; st.dx = dx; st.dy = dy;
  Object.assign(live, { v: st.v, p: p * D.hand, src, bite, grip, at: now });
  plow(x, y, dx, dy, st.v, tool.half * D.width);
  if (removed > 0) {
    shed(removed, x, y, dx, dy, st.v, hit); audio.scratch(st.v, p, true); buzz();
    if (now - tickSaw > 400) { tickSaw = now; engine.inputs.emit("bite"); }
    if (!fixed && grip < 0.45 && now - hinted > 6000) { hinted = now; say("Too fast: the edge is skipping. Slow down or press harder, and it bites."); }
  } else audio.scratch(st.v, p, false);
}
let tickSaw = 0, hinted = -1e9;

// ---- flakes -----------------------------------------------------------------------------------------------------
const SHAPES = ["M-1 -.6L.2-1 1-.3 .7.8-.4 1-1 .3Z", "M-1-.2L-.3-.9 .9-.6 1 .4 .1 1-.8.6Z", "M-.9-.7L.5-1 1 0 .4.9-.7.7-1 0Z", "M-1 0C-.6-.9.5-1 1-.2 .8.7-.3 1-1 0Z", "M-.8-.8L.9-.5 .6.6-.2.9-1 .2Z"];
function shed(mass, x, y, dx, dy, v, hit) {
  bank += mass * D.yield;
  const a = areas[hit - 1], pal = FOIL[a ? foilOf(a) : "steel"];
  let made = 0;
  while (made < 6) {
    const s = D.fsize * (0.55 + Math.random() * 0.95); if (bank < s * s) break;
    bank -= s * s; made++;
    const side = (Math.random() - 0.5) * 2, throwV = v * (0.08 + Math.random() * 0.22), el = document.createElementNS(NS, "path");
    el.setAttribute("d", SHAPES[(Math.random() * SHAPES.length) | 0]);
    el.setAttribute("fill", Math.random() < 0.3 ? pal[3] : Math.random() < 0.5 ? pal[1] : pal[0]);   // some land face down
    flakesEl.appendChild(el);
    flakes.push({ el, x: x + dx * 3 - dy * side * 9, y: y + dy * 3 + dx * side * 9, vx: dx * throwV - dy * side * 60, vy: dy * throwV + dx * side * 60, r: Math.random() * 360, vr: (Math.random() - 0.5) * 900, s, rest: false });
  }
  bank = Math.min(bank, 200);
  while (flakes.length > 380) { const k = flakes.findIndex((f) => f.rest); const [f] = flakes.splice(k < 0 ? 0 : k, 1); f.el.remove(); }
}
/** The tool pushes the flakes in its way. */
function plow(x, y, dx, dy, v, reach) {
  for (const f of flakes) { const ex = f.x - x, ey = f.y - y; if (ex * ex + ey * ey > (reach + 3) ** 2) continue; const k = 0.5 + Math.random() * 0.4; f.vx += dx * v * k * 0.4 + ex * 4; f.vy += dy * v * k * 0.4 + ey * 4; f.vr += (Math.random() - 0.5) * 600; f.rest = false; }
}
function stepFlakes(dt) {
  const gx = sense.tilt.x * G0 * D.gravity, gy = sense.tilt.y * G0 * D.gravity, gmag = Math.hypot(gx, gy), wind = sense.wind * D.wind;
  const hold = D.cling * G0, drag = (0.15 + 0.7 * D.cling) * G0;
  for (let k = flakes.length - 1; k >= 0; k--) {
    const f = flakes[k];
    let ax = gx, ay = gy;
    if (wind > 0.03) {                                                          // a breath from the bottom edge, where a phone's microphone is
      const ex = f.x - W / 2, ey = f.y - (H + 60), d = Math.hypot(ex, ey) || 1, push = (wind * 5200) / f.s;
      ax += (ex / d) * push + (Math.random() - 0.5) * push * 0.6; ay += (ey / d) * push; f.rest = false; f.vr += (Math.random() - 0.5) * 900 * wind;
    }
    if (f.rest) { if (gmag <= hold) continue; f.rest = false; }
    const sp = Math.hypot(f.vx, f.vy);
    if (sp < drag * dt && Math.hypot(ax, ay) <= hold) { f.vx = f.vy = 0; f.vr = 0; f.rest = true; }
    else { if (sp > 0) { const cut = Math.min(sp, drag * dt); f.vx -= (f.vx / sp) * cut; f.vy -= (f.vy / sp) * cut; } f.vx += ax * dt; f.vy += ay * dt; }
    f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; f.vr *= Math.pow(0.05, dt);
    if (f.x < -14 || f.x > W + 14 || f.y < -14 || f.y > H + 14) { f.el.remove(); flakes.splice(k, 1); fallen++; continue; }
    f.el.setAttribute("transform", `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.r.toFixed(0)}) scale(${f.s.toFixed(2)})`);
  }
}
function jolt(m = 1) { for (const f of flakes) { f.vx += (Math.random() - 0.5) * 500 * m; f.vy += (Math.random() - 0.5) * 500 * m; f.vr += (Math.random() - 0.5) * 1200; f.rest = false; } }

// ---- sound and buzz ---------------------------------------------------------------------------------------------
const audio = {
  ctx: null, gain: null, band: null, target: 0, freq: 2200,
  wake() {
    if (!D.sound && !sense.micOn) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      this.band = this.ctx.createBiquadFilter(); this.band.type = "bandpass"; this.band.Q.value = 0.7;
      this.gain = this.ctx.createGain(); this.gain.gain.value = 0;
      src.connect(this.band).connect(this.gain).connect(this.ctx.destination); src.start();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  },
  scratch(v, p, biting) { this.target = D.sound ? clamp(v / 900, 0, 1) * clamp(p, 0.3, 1.4) * (biting ? 0.22 : 0.06) : 0; this.freq = (biting ? 2400 : 4200) + v * 1.6; },
  step() { if (!this.gain) return; const now = this.ctx.currentTime; this.gain.gain.setTargetAtTime(this.target, now, 0.02); this.band.frequency.setTargetAtTime(this.freq, now, 0.03); this.target *= 0.6; },
};
let buzzed = 0;
const buzz = () => { if (!D.buzz || !navigator.vibrate) return; const now = performance.now(); if (now - buzzed > 55) { buzzed = now; try { navigator.vibrate(4); } catch { /* not allowed here */ } } };

// ---- the breath: a Fourier transform of the microphone, and the fingerprint of blowing ---------------------------------
const NFFT = 1024, re = new Float32Array(NFFT), im = new Float32Array(NFFT), hann = Float32Array.from({ length: NFFT }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (NFFT - 1)));
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
/**
 * What 1,024 samples of sound say. Blowing on a microphone is turbulence: loud, low and shapeless. So its power sits
 * under 600 Hz (`share`) and is spread flat with no harmonics standing out (`flat`); a voice is low too, but peaked.
 * Returns { db (the low band's level), share, flat, spec (24 bars to 6 kHz), blow (does it look like breath) }.
 */
export function fingerprint(samples, rate) {
  for (let i = 0; i < NFFT; i++) { re[i] = (samples[i] || 0) * hann[i]; im[i] = 0; }
  fft(re, im);
  const hz = rate / NFFT, pw = (i) => re[i] * re[i] + im[i] * im[i];
  let low = 0, all = 0, logs = 0, sum = 0, n = 0;
  for (let i = Math.ceil(80 / hz); i < NFFT / 2; i++) { const f = i * hz, p = pw(i); if (f > 8000) break; all += p; if (f < 600) low += p; if (f < 1500) { logs += Math.log(p + 1e-12); sum += p; n++; } }
  const spec = new Float32Array(24), top = Math.min(NFFT / 2, Math.floor(6000 / hz));
  for (let b = 0; b < 24; b++) { const i0 = Math.max(1, Math.floor((top * b * b) / 576)), i1 = Math.max(i0 + 1, Math.floor((top * (b + 1) * (b + 1)) / 576)); let m = 0; for (let i = i0; i < i1; i++) m += pw(i); spec[b] = clamp((10 * Math.log10(m / (i1 - i0) + 1e-12) + 50) / 60, 0, 1); }
  const share = all ? low / all : 0, flat = n && sum ? Math.exp(logs / n) / (sum / n) : 0, db = 10 * Math.log10(low + 1e-12);
  return { db, share, flat, spec, blow: share > 0.55 && flat > 0.12 };
}
const breath = {
  name: "breath", analyser: null, buf: new Float32Array(NFFT), floor: -40, was: false,
  attach() {}, detach() {},
  async enable() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      sense.micOn = true; audio.wake(); if (!audio.ctx) return false;
      this.analyser = audio.ctx.createAnalyser(); this.analyser.fftSize = NFFT;
      audio.ctx.createMediaStreamSource(stream).connect(this.analyser);
      return true;
    } catch { sense.micOn = false; return false; }
  },
  update(env) {
    let level = sense.blowHeld;
    if (this.analyser) {
      this.analyser.getFloatTimeDomainData(this.buf);
      const f = fingerprint(this.buf, audio.ctx.sampleRate);
      this.floor = f.db < this.floor ? f.db : this.floor + 0.02;                 // the room's quiet, followed slowly upward
      const over = f.db - this.floor - (6 + (1 - D.ear) * 18);
      if (f.blow && over > 0) level = Math.max(level, clamp(over / 18, 0, 1));
      Object.assign(sense, { spec: f.spec, share: f.share, flat: f.flat, db: f.db });
    }
    sense.wind = level > sense.wind ? lerp(sense.wind, level, 0.5) : sense.wind * 0.86;
    env.wind = sense.wind;
    const is = sense.wind > 0.15; if (is && !this.was) this.engine?.inputs.emit("blow"); this.was = is;
  },
};
// the tilt, from where the ticket was held when it was turned on; without it, the pad
const tilt = {
  name: "tilt", zero: null, raw: null, on: false,
  attach() {}, detach() {},
  async enable() {
    try { if (typeof DeviceOrientationEvent === "undefined") return false; if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return false; } catch { return false; }
    if (!this.on) {
      addEventListener("deviceorientation", (e) => { if (e.beta == null || e.gamma == null) return; const turn = (screen.orientation?.angle ?? 0) % 360; this.raw = turn === 90 ? { x: e.beta, y: -e.gamma } : turn === 270 ? { x: -e.beta, y: e.gamma } : { x: e.gamma, y: e.beta }; if (!this.zero) this.zero = { ...this.raw }; sense.tiltOn = true; });
      addEventListener("devicemotion", (e) => { const a = e.acceleration || {}, m = Math.hypot(a.x || 0, a.y || 0, a.z || 0); if (m > 16 && performance.now() - this.shook > 500) { this.shook = performance.now(); jolt(m / 16); this.engine?.inputs.emit("shake", { m }); } });
      this.on = true;
    }
    return true;
  },
  shook: 0,
  level() { if (this.raw) this.zero = { ...this.raw }; },
  update(env) {
    if (sense.tiltOn && this.raw) { sense.deg = { x: this.raw.x - this.zero.x, y: this.raw.y - this.zero.y }; sense.tilt = { x: Math.sin((clamp(sense.deg.x, -90, 90) * Math.PI) / 180), y: Math.sin((clamp(sense.deg.y, -90, 90) * Math.PI) / 180) }; }
    else { sense.tilt = { ...sense.pad }; sense.deg = { x: (Math.asin(sense.pad.x) * 180) / Math.PI, y: (Math.asin(sense.pad.y) * 180) / Math.PI }; }
    env.gravity = { x: sense.tilt.x * 0.03 * D.gravity, y: sense.tilt.y * 0.03 * D.gravity };
  },
};

// ---- Tick and the coins --------------------------------------------------------------------------------------------
install(CelEngine);
const engine = new CelEngine({ track: "[data-track]", zIndex: 30 });
tilt.engine = breath.engine = engine;
engine.inputs.register(tilt); engine.inputs.register(breath);
const perch = () => { const r = $("#perch").getBoundingClientRect(), z = engine.env.zoom || 1; return { x: (r.left + r.width / 2) / z, y: (r.top + r.height / 2) / z }; };
const tick = engine.spawn(TICK, perch());
tick.goal = perch();
tick.on("tap", () => wand());
function coins(n) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = topEl.getBoundingClientRect(), z = engine.env.zoom || 1, made = [];
  for (let i = 0; i < n; i++) { const a = ticket.winners[i % 3], A = AREAS[a]; made.push(engine.spawn(COIN, { x: (r.left + ((A.x + A.w / 2) / W) * r.width) / z, y: (r.top + ((A.y + A.h / 2) / H) * r.height) / z, vx: (Math.random() - 0.5) * 9, vy: -5 - Math.random() * 7 })); made[i].c.hp = Math.random() * 6; }
  setTimeout(() => made.forEach((c) => c.destroy()), 5200);
}

// ---- the game ---------------------------------------------------------------------------------------------------
async function nextSeed() {
  const given = new URLSearchParams(location.search).get("seed");
  if (given && !nextSeed.used) { nextSeed.used = true; source = "given"; return Number(given) || 1; }
  if (!seeds.length) {
    try { const r = await fetch("https://hotbits.tinymachines.ai/v1/seeds?n=8", { signal: AbortSignal.timeout(4000) }); seeds = (await r.json()).seeds || []; } catch { seeds = []; }
  }
  if (seeds.length) { source = "hotbits"; return seeds.shift(); }
  source = "browser"; const u = crypto.getRandomValues(new Uint32Array(2)); return u[0] + (u[1] & 0xffff) * 4294967296;
}
async function fresh(charge = true) {
  if (charge) { if (wallet < PRICE) { wallet = 100; say("Tick tipped his hat and 100 glint fell out. You are solvent again."); } wallet -= PRICE; }
  const seed = await nextSeed();
  ticket = deal(seed, { force: D.force, tease: Math.round(D.tease) });
  printEl.innerHTML = art(ticket, source);
  settled = sawWin = false; fxEl.replaceChildren(); flakes.splice(0).forEach((f) => f.el.remove()); bank = 0;
  coat(seed % 4294967296);
  hitsEl.innerHTML = AREAS.map((a) => (a.rad ? `<circle cx="${a.cx}" cy="${a.cy}" r="${a.rad + 4}"/>` : `<rect x="${a.x - 4}" y="${a.y - 4}" width="${a.w + 8}" height="${a.h + 8}" rx="${a.r + 4}"/>`)).join("");
  topEl.dataset.seed = String(seed); topEl.dataset.source = source; topEl.dataset.settled = "";
  save(); board();
  say(source === "hotbits" ? "A new ticket, drawn by a radioactive decay HotBits measured. Scratch it." : source === "given" ? "A ticket from the seed in the address. Scratch it." : "HotBits did not answer, so this ticket is drawn by your browser. Scratch it.");
}
function recoat() { if (!ticket) return; settled = sawWin = false; fxEl.replaceChildren(); printEl.querySelectorAll(".ring").forEach((r) => r.classList.remove("win")); coat(ticket.seed % 4294967296); topEl.dataset.settled = ""; say("Coated again: the same ticket, a new layer."); }

function judge() {
  let changed = false;
  for (const a of areas) { if (!a.seen && a.clear / a.total >= 0.6) { a.seen = changed = true; } }
  if (!changed || settled) return;
  const spots = areas.slice(0, 9), mult = areas[9];
  const won = ticket.prize && ticket.winners.every((i) => spots[i].seen), all = spots.every((a) => a.seen);
  if (won && !sawWin) { sawWin = true; ticket.winners.forEach((i) => printEl.querySelector(`[data-spot="${i}"] .ring`).classList.add("win")); if (!mult.seen) say(`Three alike: ${fmt(ticket.prize)} glint. Now scratch the multiplier.`); }
  if (won && mult.seen) {
    settled = true; wallet += ticket.pays; save(); board();
    banner(`WINNER`, `${fmt(ticket.prize)}${ticket.mult > 1 ? ` × ${ticket.mult} = ${fmt(ticket.pays)}` : ""} GLINT`, true);
    say(`A winner: ${fmt(ticket.pays)} glint${ticket.mult > 1 ? `, ${fmt(ticket.prize)} times ${ticket.mult}` : ""}. Tilt the phone and the coins roll.`);
    engine.inputs.emit("win"); coins(Math.min(28, 8 + Math.round(Math.log10(ticket.pays) * 5)));
  } else if (all && !ticket.prize) {
    settled = true; banner("NOT THIS TIME", "NO THREE ALIKE", false); say("No three alike. The atom has spoken. Another ticket is 5 glint."); engine.inputs.emit("lose");
  }
  topEl.dataset.settled = settled ? (ticket.prize ? "win" : "lose") : "";
}
function banner(head, line, win) {
  fxEl.innerHTML = `<g class="banner ${win ? "win" : "lose"}" transform="translate(180 112)"><rect x="-150" y="-36" width="300" height="72" rx="14"/><text y="-6" text-anchor="middle" class="head">${head}</text><text y="20" text-anchor="middle" class="line">${line}</text></g>`;
  setTimeout(() => fxEl.querySelector(".banner")?.classList.add("gone"), 2600);
}
const save = () => { try { localStorage.setItem("scratchkit:wallet", String(wallet)); } catch { /* a private window */ } };
try { const w = Number(localStorage.getItem("scratchkit:wallet")); if (Number.isFinite(w) && w > 0) wallet = w; } catch { /* a private window */ }

/** Tick's wand: every area scratched by a steady hand, so the page can show itself. Resolves when the coating is gone. */
let wanding = false;
async function wand(speed = 320) {
  if (wanding || !ticket) return; wanding = true; say("Tick waves the wand. Watch how a steady hand does it.");
  const id = "wand"; let clock = performance.now();
  for (const a of areas) {
    for (let pass = 0; pass < 5 && a.clear / a.total < 0.93; pass++) {
      const rows = Math.ceil(a.h / 16);
      for (let k = 0; k < rows; k++) {
        const y = a.y + 6 + k * ((a.h - 12) / Math.max(1, rows - 1)), x0 = k % 2 ? a.x + a.w - 4 : a.x + 4, x1 = k % 2 ? a.x + 4 : a.x + a.w - 4;
        begin(id, x0, y, null); strokes.get(id).t = clock;
        const steps = Math.ceil(Math.abs(x1 - x0) / 6);
        for (let s = 1; s <= steps; s++) { clock += (6 / speed) * 1000; move(id, lerp(x0, x1, s / steps), y + Math.sin(s) * 1.5, clock, null, 1); if (s % 4 === 0) await new Promise((r) => requestAnimationFrame(r)); }
        end(id);
      }
    }
  }
  wanding = false;
}

// ---- the page: pointers, dials, read-outs ---------------------------------------------------------------------------
const at = (e) => { const r = topEl.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
hitsEl.addEventListener("pointerdown", (e) => { e.preventDefault(); hitsEl.setPointerCapture(e.pointerId); const [x, y] = at(e); begin(e.pointerId, x, y, e); const st = strokes.get(e.pointerId); stamp(x, y, 1, 0, clamp(0.12 * D.hand / D.hard / D.thick, 0, 1), TOOLS[D.tool]); st.t = performance.now(); });
hitsEl.addEventListener("pointermove", (e) => { if (!strokes.has(e.pointerId)) return; const list = e.getCoalescedEvents?.() ?? []; for (const c of list.length ? list : [e]) { const [x, y] = at(c); move(e.pointerId, x, y, c.timeStamp || performance.now(), c); } });
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) hitsEl.addEventListener(type, (e) => end(e.pointerId));
// a finger on the coating scratches and never scrolls the page, on browsers that ignore touch-action inside an SVG too
for (const type of ["touchstart", "touchmove"]) hitsEl.addEventListener(type, (e) => e.preventDefault(), { passive: false });

function bind() {
  for (const el of document.querySelectorAll("[data-d]")) {
    const key = el.dataset.d, out = el.closest("label")?.querySelector("output");
    const show = () => { if (out) out.textContent = el.dataset.unit === "x" ? `${Number(el.value).toFixed(2)}×` : el.dataset.unit === "%" ? `${Math.round((el.value / el.max) * 100)}%` : el.dataset.unit ? `${Math.round(el.value)} ${el.dataset.unit}` : Number(el.value).toFixed(2); };
    el.value = D[key]; show();
    el.addEventListener("input", () => { D[key] = Number(el.value); show(); if (key === "grain") paint(0, 0, FW, FH); });
  }
  for (const b of document.querySelectorAll("[data-tool]")) b.addEventListener("click", () => { D.tool = b.dataset.tool; document.querySelectorAll("[data-tool]").forEach((o) => o.setAttribute("aria-pressed", String(o === b))); });
  for (const b of document.querySelectorAll("[data-flag]")) b.addEventListener("click", () => { const k = b.dataset.flag; D[k] = !D[k]; b.setAttribute("aria-pressed", String(D[k])); if (D[k]) audio.wake(); });
  $("#preset").addEventListener("change", (e) => { Object.assign(D, DEFAULTS, PRESETS[e.target.value]); for (const el of document.querySelectorAll("[data-d]")) { el.value = D[el.dataset.d]; el.dispatchEvent(new Event("input")); } recoat(); });
  $("#force").addEventListener("change", (e) => { D.force = e.target.value; });
  $("#new").addEventListener("click", () => fresh());
  $("#recoat").addEventListener("click", recoat);
  $("#wand").addEventListener("click", () => wand());
  $("#tilt").addEventListener("click", async (e) => { const ok = await tilt.enable(); tilt.level(); e.currentTarget.setAttribute("aria-pressed", String(ok)); $("#tiltSays").textContent = ok ? "On. Level is how you hold it now; press again to set level again." : "This device gives no tilt. Use the pad."; });
  $("#mic").addEventListener("click", async (e) => { const ok = await breath.enable(); e.currentTarget.setAttribute("aria-pressed", String(ok)); $("#micSays").textContent = ok ? "Listening. Blow across the bottom of the phone. Nothing is recorded or sent." : "No microphone here. Hold the Blow button."; });
  const blow = $("#blow"), on = (e) => { e.preventDefault(); sense.blowHeld = 1; }, offB = () => { sense.blowHeld = 0; };
  blow.addEventListener("pointerdown", on); for (const t of ["pointerup", "pointerleave", "pointercancel", "blur"]) blow.addEventListener(t, offB);
  blow.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") on(e); }); blow.addEventListener("keyup", offB);
  $("#shake").addEventListener("click", () => { jolt(1.5); engine.inputs.emit("shake"); });
  const pad = $("#pad"), knob = $("#knob");
  const aim = (e) => { const r = pad.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } sense.pad = { x: x * 0.9, y: y * 0.9 }; knob.setAttribute("cx", String(50 + x * 40)); knob.setAttribute("cy", String(50 + y * 40)); };
  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); aim(e); });
  pad.addEventListener("pointermove", (e) => { if (pad.hasPointerCapture(e.pointerId)) aim(e); });
  pad.addEventListener("dblclick", () => { sense.pad = { x: 0, y: 0 }; knob.setAttribute("cx", "50"); knob.setAttribute("cy", "50"); });
  pad.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (e.key === "Home" || e.key === "0") sense.pad = { x: 0, y: 0 }; else if (k) { e.preventDefault(); sense.pad = { x: clamp(sense.pad.x + k[0], -0.9, 0.9), y: clamp(sense.pad.y + k[1], -0.9, 0.9) }; } else return; knob.setAttribute("cx", String(50 + (sense.pad.x / 0.9) * 40)); knob.setAttribute("cy", String(50 + (sense.pad.y / 0.9) * 40)); });
}
const bars = $("#spec"); bars.innerHTML = Array.from({ length: 24 }, (_, i) => `<rect x="${i * 5 + 0.5}" width="4" y="30" height="0"/>`).join("");
const meter = (id, text, frac) => { const el = $(id); el.querySelector("b").textContent = text; el.style.setProperty("--f", String(clamp(frac, 0, 1))); };
function board() {
  $("#wallet").textContent = fmt(wallet);
  const now = performance.now(), idle = now - live.at > 250, left = areas.length ? areas.reduce((s, a) => s + (a.total - a.clear), 0) / areas.reduce((s, a) => s + a.total, 0) : 1;
  meter("#m-speed", idle ? "0" : String(Math.round(live.v)), idle ? 0 : live.v / 1500);
  meter("#m-press", idle ? "none" : `${live.p.toFixed(2)} (${live.src})`, idle ? 0 : live.p / 1.6);
  meter("#m-bite", idle ? "0%" : `${Math.round(Math.min(1, live.bite) * 100)}% a pass`, idle ? 0 : live.bite);
  meter("#m-coat", `${Math.round(left * 100)}% left`, left);
  meter("#m-flakes", `${flakes.length} on, ${fallen} off`, flakes.length / 380);
  meter("#m-tilt", `${sense.deg.x.toFixed(0)}°, ${sense.deg.y.toFixed(0)}°${sense.tiltOn ? "" : " (pad)"}`, Math.hypot(sense.tilt.x, sense.tilt.y));
  meter("#m-wind", sense.micOn ? `${Math.round(sense.wind * 100)}% · low ${Math.round(sense.share * 100)}%, flat ${sense.flat.toFixed(2)}` : `${Math.round(sense.wind * 100)}%`, sense.wind);
  if (sense.micOn) bars.childNodes.forEach((r, i) => { const h = sense.spec[i] * 30; r.setAttribute("y", String(30 - h)); r.setAttribute("height", String(h)); });
}

let last = performance.now(), frames = 0;
const ticketEl = $("#ticket"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (dirty) { paint(...dirty); dirty = null; judge(); }
  stepFlakes(dt); audio.step();
  tick.goal = perch();
  // the lamination's light follows the tilt; with none, it drifts a little so the foil is never dead
  const drift = still || Math.hypot(sense.tilt.x, sense.tilt.y) > 0.02 ? 0 : 1;
  ticketEl.style.setProperty("--tx", (clamp(sense.tilt.x, -1, 1) + drift * Math.sin(now / 2300) * 0.35).toFixed(3));
  ticketEl.style.setProperty("--ty", (clamp(sense.tilt.y, -1, 1) + drift * Math.cos(now / 3100) * 0.25).toFixed(3));
  if (frames++ % 4 === 0) board();
  requestAnimationFrame(frame);
}

// what a check, or a curious visitor's console, can reach
window.scratchkit = { D, sense, live, flakes, fingerprint, wand, fresh, recoat, jolt, get ticket() { return ticket; }, get areas() { return areas; }, get settled() { return settled; }, get wallet() { return wallet; },
  stroke(points, p) { const id = "test"; let t = performance.now(); begin(id, points[0][0], points[0][1], null); strokes.get(id).t = t; for (const [x, y, ms] of points.slice(1)) { t += ms; move(id, x, y, t, null, p); } end(id); if (dirty) { paint(...dirty); dirty = null; judge(); } } };

(async () => {
  bind();
  try { await Promise.all([document.fonts.load("600 12px 'IBM Plex Sans'"), document.fonts.load("600 12px 'IBM Plex Mono'")]); } catch { /* the fallback font draws the foil */ }
  await fresh(false);
  engine.start(); requestAnimationFrame(frame);
  document.documentElement.dataset.ready = "1";
  if (new URLSearchParams(location.search).has("wand")) wand();
})();
