// The ticket: its game, its art (one SVG) and where its coating lies. No DOM state lives here; scratchkit.js owns that.
// Ticket units: 360 wide, 600 tall. Everything printed is SVG; only the coating is a raster (see scratchkit.js).

export const W = 360, H = 600;
export const PRICE = 5;                       // glint a ticket
/** The prize table: amount in glint, how many tickets in 1,000 carry it. 300 of 1,000 win: 1 in 3.33. */
export const PRIZES = [[5, 150], [10, 80], [20, 40], [50, 18], [100, 8], [500, 3], [10000, 1]];
export const MULTS = [[1, 80], [2, 15], [5, 5]];
const AMOUNTS = PRIZES.map((p) => p[0]);
const WORDS = { 5: "FIVE", 10: "TEN", 20: "TWENTY", 50: "FIFTY", 100: "ONE HUN", 500: "FIV HUN", 10000: "TEN THOU" };
export const fmt = (n) => n.toLocaleString("en-US");

/** A small generator fed by one seed (48 bits of decay from HotBits, or the browser's when it did not answer). */
export function rng(seed) {
  let a = (seed >>> 0) ^ 0x9e3779b9, b = Math.floor(seed / 4294967296) ^ 0x85ebca6b;
  const next = () => { a |= 0; b |= 0; const t = (a + b) | 0; a = b ^ (b >>> 9); b = (b + (b << 3)) | 0; b = (b << 21) | (b >>> 11); a = (a + 0x6d2b79f5) | 0; b = (b + t) | 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14) ^ t) >>> 0) / 4294967296; };
  for (let i = 0; i < 12; i++) next();
  return next;
}
const pick = (r, table) => { const total = table.reduce((s, t) => s + t[1], 0); let x = r() * total; for (const [v, w] of table) { if ((x -= w) < 0) return v; } return table[table.length - 1][0]; };
const shuffle = (r, xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };

/**
 * Deal a ticket from a seed. `force`: "" (as the seed decides), "win", "top" or "lose". `tease`: how many pairs of
 * big prizes a losing ticket shows (0 to 2): the near miss real tickets are built around.
 * Returns { seed, prize (0 when it loses), mult, pays, spots: 9 amounts, winners: indexes of the matching three }.
 */
export function deal(seed, { force = "", tease = 1 } = {}) {
  const r = rng(seed);
  const drawn = r() * 1000 < 300 ? pick(r, PRIZES) : 0;       // drawn first, always, so a forced ticket keeps its layout stream
  const mult = pick(r, MULTS);
  const prize = force === "win" ? (drawn || 20) : force === "top" ? 10000 : force === "lose" ? 0 : drawn;
  const spots = [];
  if (prize) spots.push(prize, prize, prize);
  const count = (v) => spots.filter((s) => s === v).length;
  const pairs = prize ? 0 : tease;
  const big = shuffle(r, [10000, 500, 100]);
  for (let i = 0; i < pairs && spots.length <= 7; i++) spots.push(big[i], big[i]);
  let guard = 0;
  while (spots.length < 9 && guard++ < 500) { const v = AMOUNTS[Math.floor(r() * AMOUNTS.length)]; if (count(v) < 2 && v !== prize) spots.push(v); }
  shuffle(r, spots);
  const winners = prize ? spots.map((v, i) => (v === prize ? i : -1)).filter((i) => i >= 0) : [];
  return { seed, prize, mult, pays: prize * mult, spots, winners };
}

// ---- where the coating lies -------------------------------------------------------------------------------------
const GX = 28, GY = 168, CW = 96, CH = 70, GAP = 8;
/** The scratch areas, in ticket units: nine spots, the multiplier's disc, the proof strip. */
export const AREAS = [
  ...Array.from({ length: 9 }, (_, i) => ({ id: `spot${i}`, kind: "spot", n: i, x: GX + (i % 3) * (CW + GAP), y: GY + Math.floor(i / 3) * (CH + GAP), w: CW, h: CH, r: 12 })),
  { id: "mult", kind: "mult", cx: 66, cy: 468, rad: 30, x: 36, y: 438, w: 60, h: 60 },
  { id: "proof", kind: "proof", x: 122, y: 452, w: 212, h: 36, r: 6 },
];
export const inside = (a, x, y) => {
  if (a.rad) return Math.hypot(x - a.cx, y - a.cy) <= a.rad;
  if (x < a.x || y < a.y || x > a.x + a.w || y > a.y + a.h) return false;
  const dx = Math.max(a.x + a.r - x, x - (a.x + a.w - a.r), 0), dy = Math.max(a.y + a.r - y, y - (a.y + a.h - a.r), 0);
  return dx * dx + dy * dy <= a.r * a.r;
};

// ---- the art --------------------------------------------------------------------------------------------------
/** The glint: the currency's mark, a four-point spark. Drawn, so no font has to carry it. */
export const glint = (x, y, s, fill = "currentColor") => `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0-6C.7-2 2-.7 6 0 2 .7 .7 2 0 6-.7 2-2 .7-6 0-2-.7-.7-2 0-6Z"/>`;
const atom = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="1.4"><ellipse rx="10" ry="4"/><ellipse rx="10" ry="4" transform="rotate(60)"/><ellipse rx="10" ry="4" transform="rotate(120)"/><circle r="2.2" fill="${c}" stroke="none"/></g>`;
const hex = (seed) => seed.toString(16).toUpperCase().padStart(12, "0").replace(/(....)(?=.)/g, "$1 ");

function stars(r) {
  let s = "";
  for (let i = 0; i < 70; i++) { const x = (r() * W).toFixed(1), y = (r() * H).toFixed(1), k = r(); s += k > 0.9 ? glint(x, y, 0.5 + r() * 0.5, "#ffe9a8") : `<circle cx="${x}" cy="${y}" r="${(0.3 + k * 0.7).toFixed(2)}" fill="#cfd6ff" opacity="${(0.25 + k * 0.6).toFixed(2)}"/>`; }
  return s;
}
function barcode(seed, x, y, w, h) {
  const r = rng(seed ^ 0x5bd1e995); let s = "", at = x;
  while (at < x + w - 3) { const bw = 0.8 + Math.floor(r() * 3) * 0.8; s += `<rect x="${at.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="${h}"/>`; at += bw + 0.8 + Math.floor(r() * 3) * 0.8; }
  return `<g fill="#151022">${s}</g>`;
}

/** The ticket as SVG markup (the inside of an <svg viewBox="0 0 360 600">). `source` says where the seed came from. */
export function art(t, source) {
  const r = rng(t.seed ^ 0x2545f491);
  const serial = `TK-${String(t.seed % 9973).padStart(4, "0")}-${String(Math.floor(t.seed / 9973) % 1000).padStart(3, "0")}-${String(t.seed % 97).padStart(3, "0")}`;
  const spot = (a) => {
    const v = t.spots[a.n], cx = a.x + a.w / 2, big = v >= 1000 ? 19 : 25;
    return `<g class="spot" data-spot="${a.n}" data-amount="${v}">
      <rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.r}" fill="url(#paper)" stroke="#2a2140" stroke-width="1"/>
      <path d="M${a.x + 8} ${a.y + a.h - 21}h${a.w - 16}" stroke="#b9a7e8" stroke-width=".6" stroke-dasharray="1 2"/>
      <g class="print">${glint(cx + 9 - String(fmt(v)).length * big * 0.3 - 11, a.y + 30, 1.4, "#7a3df0")}
      <text x="${cx + 9}" y="${a.y + 39}" text-anchor="middle" font-size="${big}" font-weight="600" fill="#1a1230" class="num">${fmt(v)}</text>
      <text x="${cx}" y="${a.y + a.h - 9}" text-anchor="middle" font-size="9.5" letter-spacing="1.2" fill="#3b2f5c" class="mono">${WORDS[v]}</text></g>
      <rect class="ring" x="${a.x - 2}" y="${a.y - 2}" width="${a.w + 4}" height="${a.h + 4}" rx="${a.r + 2}" fill="none" stroke="#ffd34d" stroke-width="3.5" opacity="0"/>
    </g>`;
  };
  const m = AREAS[9], p = AREAS[10];
  return `
  <defs>
    <linearGradient id="card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b1260"/><stop offset=".5" stop-color="#190b3d"/><stop offset="1" stop-color="#0b1740"/></linearGradient>
    <radialGradient id="burst" cx=".5" cy=".3" r=".75"><stop offset="0" stop-color="#ff5fb4" stop-opacity=".55"/><stop offset=".5" stop-color="#7a3df0" stop-opacity=".25"/><stop offset="1" stop-color="#7a3df0" stop-opacity="0"/></radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".45" stop-color="#ffd34d"/><stop offset=".55" stop-color="#f0a81e"/><stop offset="1" stop-color="#ffe58a"/></linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#efe9ff"/></linearGradient>
    <clipPath id="edge"><rect width="${W}" height="${H}" rx="16"/></clipPath>
  </defs>
  <g clip-path="url(#edge)" font-family="'IBM Plex Sans', system-ui, sans-serif">
    <rect width="${W}" height="${H}" fill="url(#card)"/>
    <g class="rays" transform="translate(180 82)" fill="#ffd34d" opacity=".09">${Array.from({ length: 18 }, (_, i) => `<path transform="rotate(${i * 20})" d="M0 0L-9 -330L9 -330Z"/>`).join("")}</g>
    <rect width="${W}" height="${H}" fill="url(#burst)"/>
    ${stars(r)}
    <rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="12" fill="none" stroke="url(#gold)" stroke-width="2.5"/>
    <rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="8" fill="none" stroke="#ffd34d" stroke-width=".6" opacity=".7"/>

    <g transform="translate(40 40)"><path fill="url(#gold)" stroke="#5a2a00" stroke-width="1" d="${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, q = i % 2 ? 19 : 25; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join("")}Z"/>
      ${glint(-8, 1, 1.25, "#3a1a00")}<text x="6" y="8" text-anchor="middle" font-size="21" font-weight="600" fill="#3a1a00">${PRICE}</text></g>
    <g transform="translate(322 36)">${atom(0, 0, 1.4, "#ffd34d")}<text y="25" text-anchor="middle" font-size="8" letter-spacing=".6" fill="#ffe9a8" class="mono">HOTBITS</text></g>

    <g text-anchor="middle" font-weight="600">
      <text x="176" y="62" font-size="40" letter-spacing="1" fill="#2a0a52" stroke="#2a0a52" stroke-width="7" stroke-linejoin="round" transform="translate(2.5 3)">HALF-LIFE</text>
      <text x="176" y="62" font-size="40" letter-spacing="1" fill="url(#gold)" stroke="#5a2a00" stroke-width="1.1" paint-order="stroke">HALF-LIFE</text>
      <text x="180" y="104" font-size="38" letter-spacing="7" fill="#12072e" stroke="#12072e" stroke-width="7" stroke-linejoin="round" transform="translate(2.5 3)">JACKPOT</text>
      <text x="180" y="104" font-size="38" letter-spacing="7" fill="#ff5fb4" stroke="#fff" stroke-width="1.3" paint-order="stroke">JACKPOT</text>
    </g>
    <text x="180" y="127" text-anchor="middle" font-size="11.5" letter-spacing="2.6" fill="#ffe9a8" class="mono">EVERY TICKET DRAWN BY A REAL ATOM</text>
    <text x="180" y="149" text-anchor="middle" font-size="12" fill="#fff">Reveal 3 like amounts, win that amount.</text>

    <rect x="18" y="158" width="324" height="${3 * CH + 2 * GAP + 20}" rx="16" fill="#0d0626" fill-opacity=".72" stroke="url(#gold)" stroke-width="1.6"/>
    <rect x="22" y="162" width="316" height="${3 * CH + 2 * GAP + 12}" rx="13" fill="none" stroke="#ff5fb4" stroke-width=".8"/>
    ${AREAS.slice(0, 9).map(spot).join("")}

    <g><rect x="18" y="410" width="324" height="20" rx="10" fill="url(#gold)"/>
      <text x="180" y="424.5" text-anchor="middle" font-size="12.5" font-weight="600" letter-spacing="1.5" fill="#3a1a00">${"WIN UP TO"} <tspan class="num">50,000</tspan> GLINT</text>${glint(80, 420, 0.9, "#3a1a00")}${glint(280, 420, 0.9, "#3a1a00")}</g>

    <g class="mult" data-mult="${t.mult}">
      <circle cx="${m.cx}" cy="${m.cy}" r="${m.rad + 3}" fill="none" stroke="url(#gold)" stroke-width="1.6"/>
      <circle cx="${m.cx}" cy="${m.cy}" r="${m.rad}" fill="url(#paper)"/>
      <g class="print"><text x="${m.cx}" y="${m.cy + 11}" text-anchor="middle" font-size="31" font-weight="600" fill="${t.mult > 1 ? "#c0186e" : "#1a1230"}" class="num">${t.mult}X</text></g>
      <text x="${m.cx}" y="${m.cy + 45}" text-anchor="middle" font-size="9" letter-spacing="1.2" fill="#ffe9a8" class="mono">MULTIPLIER</text>
    </g>
    <g class="proof">
      <text x="${p.x}" y="${p.y - 6}" font-size="9" letter-spacing=".8" fill="#ffe9a8" class="mono">DECAY PROOF: THE SEED OF THIS TICKET</text>
      <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.r}" fill="url(#paper)" stroke="#2a2140"/>
      <g class="print">${atom(p.x + 17, p.y + 18, 1, "#7a3df0")}
      <text x="${p.x + 34}" y="${p.y + 16}" font-size="13" font-weight="600" fill="#1a1230" class="mono" data-k="seed">${hex(t.seed)}</text>
      <text x="${p.x + 34}" y="${p.y + 29}" font-size="8.5" fill="#3b2f5c" class="mono">${source === "hotbits" ? "HOTBITS GEIGER ARCHIVE" : source === "given" ? "A SEED GIVEN IN THE ADDRESS" : "THIS BROWSER (HOTBITS SILENT)"}</text></g>
      <text x="${p.x}" y="${p.y + p.h + 12}" font-size="9" fill="#fff" opacity=".85">With 2X or 5X, a win pays that many times over.</text>
    </g>

    <g font-size="8.2" fill="#fff" opacity=".9" text-anchor="middle">
      <text x="180" y="526">A ScratchKit specimen. Not a lottery: glint is not money and nothing is for sale.</text>
      <text x="180" y="537">OVERALL ODDS 1 in 3.33 · TOP AMOUNT 1 in 1,000.00 · 5X on 1 ticket in 20</text>
    </g>
    <rect x="22" y="546" width="316" height="40" rx="5" fill="#fffdf5"/>
    ${barcode(t.seed, 30, 551, 190, 22)}
    <text x="30" y="582" font-size="8.5" fill="#151022" class="mono" data-k="serial">${serial}</text>
    <text x="330" y="566" text-anchor="end" font-size="8.5" fill="#151022" class="mono">TINYMACHINES</text>
    <text x="330" y="578" text-anchor="end" font-size="8.5" fill="#151022" class="mono">PACK ${String(t.seed % 1000).padStart(3, "0")}</text>
  </g>`;
}
