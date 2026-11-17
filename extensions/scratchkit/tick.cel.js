// Tick, the atom in a top hat, and the glint coins: two cel engine characters as plain data, with the three small
// primitives they need. Tick watches the finger that scratches, cheers a win, droops at a loss and leans in a gust.

const INK = "#12072e";

export const TICK = {
  name: "tick", scale: 0.42, radius: 30, facing: "right", ink: INK, edgeWidth: 0,
  rigs: {
    atom: {
      origin: [100, 110],
      svg: `
      <g id="orbit-a" data-pivot="100 110"><ellipse cx="100" cy="110" rx="80" ry="27" fill="none" stroke="#ffd34d" stroke-width="3.5"/><circle cx="180" cy="110" r="8" fill="#6fe3ff" stroke="${INK}" stroke-width="2.5"/></g>
      <g id="orbit-b" data-pivot="100 110"><ellipse cx="100" cy="110" rx="80" ry="27" fill="none" stroke="#ff5fb4" stroke-width="3.5" transform="rotate(62 100 110)"/><circle cx="62.4" cy="39.4" r="8" fill="#b6ff6f" stroke="${INK}" stroke-width="2.5"/></g>
      <g id="arm" data-pivot="138 124"><path d="M138 124L164 104" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M160 108L188 62" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M186 66L190 58" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        <path transform="translate(191 52) scale(2.3)" fill="#ffd34d" stroke="${INK}" stroke-width=".8" d="M0-6C.7-2 2-.7 6 0 2 .7 .7 2 0 6-.7 2-2 .7-6 0-2-.7-.7-2 0-6Z"/></g>
      <g id="body" data-pivot="100 110"><circle cx="100" cy="110" r="45" fill="#ff9d2e" stroke="${INK}" stroke-width="4"/><circle cx="86" cy="94" r="20" fill="#ffc46b" opacity=".75"/>
        <circle cx="74" cy="124" r="7" fill="#ff5fb4" opacity=".7"/><circle cx="126" cy="124" r="7" fill="#ff5fb4" opacity=".7"/></g>
      <g id="eyes" data-pivot="100 106"><ellipse cx="84" cy="106" rx="11" ry="13" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="116" cy="106" rx="11" ry="13" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <g id="pupil-l" data-pivot="84 106"><circle cx="89" cy="106" r="5.5" fill="${INK}"/></g>
        <g id="pupil-r" data-pivot="116 106"><circle cx="121" cy="106" r="5.5" fill="${INK}"/></g></g>
      <g id="mouth-smile" data-pivot="100 130"><path d="M86 128Q100 142 114 128" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>
      <g id="mouth-o" data-pivot="100 130"><ellipse cx="100" cy="133" rx="9" ry="11" fill="${INK}"/><ellipse cx="100" cy="137" rx="5" ry="4" fill="#ff5fb4"/></g>
      <g id="mouth-flat" data-pivot="100 130"><path d="M88 136Q100 127 112 136" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>
      <g id="hat" data-pivot="100 72"><ellipse cx="100" cy="72" rx="40" ry="8" fill="${INK}" stroke="#fff" stroke-width="2"/><path d="M76 72L79 24Q100 16 121 24L124 72Z" fill="${INK}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M77.3 58Q100 66 122.7 58L123.3 68Q100 76 76.7 68Z" fill="#ff5fb4"/></g>`,
    },
  },
  masks: {
    calm: ["orbit-a", "orbit-b", "arm", "body", "eyes", "pupil-l", "pupil-r", "hat", "mouth-smile"],
    wow: ["orbit-a", "orbit-b", "arm", "body", "eyes", "pupil-l", "pupil-r", "hat", "mouth-o"],
    flat: ["orbit-a", "orbit-b", "arm", "body", "eyes", "pupil-l", "pupil-r", "hat", "mouth-flat"],
  },
  links: {
    "orbit-a": { fn: "spin", rate: 2.2 }, "orbit-b": { fn: "spin", rate: -1.5 },
    "pupil-l": { fn: "gaze" }, "pupil-r": { fn: "gaze" },
    eyes: { fn: "blink", period: 210, len: 7, closed: 0.12 },
    hat: { fn: "wag", amp: 3, rate: 0.045 }, arm: { fn: "sine", amp: 7, rate: 0.06 },
    body: { fn: "still" }, "mouth-smile": { fn: "still" }, "mouth-o": { fn: "still" }, "mouth-flat": { fn: "still" },
  },
  cels: {
    idle: { scale: [1, 1] },
    lean: { scale: [1.05, 0.97], hat: -7, arm: -18 },
    cheer: { scale: [1.2, 1.2], hat: 16, arm: -62 },
    droop: { scale: [0.95, 0.9], hat: -20, arm: 38 },
    gust: { scale: [0.88, 1.1], hat: 34, arm: 44 },
    dizzy: { scale: [1.08, 0.94], hat: -30, arm: 55 },
    wave: { scale: [1.1, 1.1], hat: 8, arm: -80 },
  },
  paths: { station: { fn: "station", mask: "calm" } },
  states: {
    idle: { cel: "idle", blend: 14, on: { bite: "watch", win: "cheer", lose: "sigh", blow: "gust", shake: "dizzy", tap: "wave" } },
    watch: { cel: "lean", mask: "wow", blend: 8, on: { win: "cheer", lose: "sigh", blow: "gust", shake: "dizzy", tap: "wave", after: [70, "idle"] } },
    cheer: { cel: "cheer", mask: "wow", blend: 7, ease: "back", on: { after: [200, "idle"] } },
    sigh: { cel: "droop", mask: "flat", blend: 16, on: { win: "cheer", after: [170, "idle"] } },
    gust: { cel: "gust", mask: "wow", blend: 5, ease: "back", on: { win: "cheer", after: [36, "idle"] } },
    dizzy: { cel: "dizzy", mask: "wow", blend: 5, ease: "back", on: { after: [60, "idle"] } },
    wave: { cel: "wave", mask: "calm", blend: 6, ease: "back", on: { after: [50, "idle"] } },
  },
  initial: { state: "idle", path: "station" },
};

export const COIN = {
  name: "coin", scale: 0.5, radius: 0, interactive: false,
  rigs: { coin: { origin: [0, 0], svg: `<g id="disc" data-pivot="0 0"><circle r="22" fill="#ffd34d" stroke="#8a4b00" stroke-width="3"/><circle r="16" fill="none" stroke="#fff3bf" stroke-width="2"/><path transform="scale(2)" fill="#8a4b00" d="M0-6C.7-2 2-.7 6 0 2 .7 .7 2 0 6-.7 2-2 .7-6 0-2-.7-.7-2 0-6Z"/></g>` } },
  masks: { all: ["disc"] }, links: { disc: { fn: "flip", rate: 0.22 } }, cels: { idle: { scale: [1, 1] } },
  paths: { rain: { fn: "rain", mask: "all" } }, states: { fall: { cel: "idle" } }, initial: { state: "fall", path: "rain" },
};

/** The primitives Tick and the coins need, added to the engine's registry. */
export function install(CelEngine) {
  // a node that turns for ever
  CelEngine.links.spin = (n, c, env, dt, p) => ({ th: (n.th + (p.rate ?? 1) * dt) % 360 });
  // a pupil: it sits off its pivot, so turning it toward the pointer makes the eye look there
  CelEngine.links.gaze = (n, c, env, dt) => {
    const pt = env.pointer; let want = 90;                                     // nothing to watch: look down at the ticket
    if (pt && pt.age < 240) want = (Math.atan2(pt.y - c.y, (pt.x - c.x) * c.face) * 180) / Math.PI;
    let d = want - (n.th ?? 90); d = ((d + 540) % 360) - 180;
    return { th: (n.th ?? 90) + d * (1 - Math.pow(0.8, dt)) };
  };
  // a coin turning on its upright axis
  CelEngine.links.flip = (n, c, env, dt, p) => { const s = Math.cos(c.t * (p.rate ?? 0.2) + (c.hp || 0)); return { sx: Math.abs(s) < 0.12 ? 0.12 : s }; };
  // Tick's root: eased to the page's goal for him, with a slow bob, leaning into whatever wind there is
  CelEngine.paths.station = (c, env, dt, p, ch) => {
    const g = ch.goal; if (!g) return c;
    const k = 1 - Math.pow(0.82, dt), wind = env.wind || 0;
    return { ...c, x: c.x + (g.x - c.x) * k, y: c.y + (g.y + Math.sin(c.t * 0.05) * 3 - c.y) * k, vx: 0, vy: 0, face: 1, th: Math.sin(c.t * 0.031) * 3 + wind * 14 };
  };
  // a coin's root: thrown, pulled by the tilt (or straight down), bouncing off the floor of the window
  CelEngine.paths.rain = (c, env, dt) => {
    const g = env.gravity && (env.gravity.x || env.gravity.y) ? { x: env.gravity.x * 14, y: env.gravity.y * 14 + 0.12 } : { x: 0, y: 0.45 };
    let vx = (c.vx + g.x * dt) * Math.pow(0.995, dt), vy = c.vy + g.y * dt, x = c.x + vx * dt, y = c.y + vy * dt;
    const b = env.bounds;
    if (y > b.bottom - 12 && vy > 0) { y = b.bottom - 12; vy = -vy * 0.55; vx *= 0.8; }
    if (x < b.left + 12) { x = b.left + 12; vx = Math.abs(vx) * 0.6; } if (x > b.right - 12) { x = b.right - 12; vx = -Math.abs(vx) * 0.6; }
    return { ...c, x, y, vx, vy, face: 1, th: 0 };
  };
}
