/*  Cel Engine — animated SVG characters as an overlay on a web page.
 *
 *  A character file (.cel.json) is data: rigs (SVG groups with data-pivot), named masks,
 *  cels (poses), link bindings (node → primitive + params), paths and a state graph.
 *  The engine owns a small registry of primitives and the loop:
 *      draw → collide → machine → root path → node links → transform
 *
 *  Usage:
 *      const engine = new CelEngine({ track: '[data-track]' });
 *      const def    = await engine.load('oriole.cel.json');
 *      const bird   = engine.spawn(def, { x: 60, y: 300 });
 *      engine.start();
 *
 *  Primitives live in CelEngine.paths / .links / .ease and can be extended:
 *      CelEngine.links.wobble = (n, c, env, dt, p) => ({ th: p.amp * Math.sin(c.t * p.rate) });
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CelEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEG = Math.PI / 180, SVGNS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const spd = (c) => Math.hypot(c.vx, c.vy);
  const decay = (k, dt) => 1 - Math.pow(k, dt);           // frame-rate independent ease toward a target

  // ───────────────────────── primitives ─────────────────────────

  const ease = {
    linear: u => u,
    out:    u => 1 - Math.pow(1 - u, 3),
    in:     u => u * u * u,
    back:   u => { const s = 1.9; return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); },
  };

  // Root paths: p(c, env, dt, params, character) -> partial root state.
  // c carries {x,y,th,vx,vy,face,t,air,ground,...}; env has vecs/nearest/under/bounds.
  const paths = {
    // confine to the viewport, flip facing to follow horizontal velocity
    edge(c, env, dt, p, ch) {
      const R = ch.radius, b = env.bounds;
      let { x, y, vx, vy, face } = c;
      if (x < b.left + R)   { x = b.left + R;   vx =  Math.abs(vx); }
      if (x > b.right - R)  { x = b.right - R;  vx = -Math.abs(vx); }
      if (y < b.top + R)    { y = b.top + R;    vy =  Math.abs(vy); }
      if (y > b.bottom - R) { y = b.bottom - R; vy = -Math.abs(vy); }
      if (Math.abs(vx) > 0.05) face = Math.sign(vx);
      return { ...c, x, y, vx, vy, face };
    },
    // ground locomotion along whatever is under the character (tracked element top, else a baseline)
    hop(c, env, dt, p, ch) {
      const period = p.period ?? 48, height = p.height ?? 34, dwell = p.dwell ?? 0.5;
      const hp = (c.hp + dt) % period;
      const u = clamp((hp - period * dwell) / (period * (1 - dwell) * 0.66), 0, 1);
      const air = 4 * u * (1 - u);
      const under = env.under(c.x, c.y - 60);
      const target = under ? under.r.top : env.bounds.bottom * (p.baseline ?? 0.72);
      const ground = c.ground ? lerp(c.ground, target, decay(0.75, dt)) : target;
      const x = c.x + c.vx * dt * ((p.crawl ?? 0.35) + (p.leap ?? 1.6) * air);
      const n = paths.edge({ ...c, x, y: ground - ch.feet - height * air, vy: 0 }, env, dt, p, ch);
      return { ...n, hp, air, ground, th: -(p.bank ?? 6) * air * n.face };
    },
    // free flight with a bank proportional to vertical velocity. env.gravity (from a tilt source,
    // or p.gravity) pulls on velocity; p.drag bleeds it off.
    fly(c, env, dt, p, ch) {
      const g = p.gravity ?? env.gravity ?? { x: 0, y: 0 }, drag = Math.pow(p.drag ?? 1, dt);
      const vx = (c.vx + g.x * dt) * drag, vy = (c.vy + g.y * dt) * drag;
      const n = paths.edge({ ...c, vx, vy, x: c.x + vx * dt, y: c.y + vy * dt }, env, dt, p, ch);
      return { ...n, air: 1, ground: 0, th: clamp(n.vy * (p.bank ?? 6), -18, 18) * n.face };
    },
    // steer toward a target (p.target: "nearest" | "pointer"), then fly. Negative gain flees.
    seek(c, env, dt, p, ch) {
      const t = env.target(p.target ?? 'nearest', c.x, c.y);
      let vx = c.vx, vy = c.vy;
      if (t && t.d > 1) { vx += (p.gain ?? 0.03) * t.dx / t.d; vy += (p.gain ?? 0.03) * t.dy / t.d; }
      const s = spd({ vx, vy }), max = p.max ?? 2.4;
      if (s > max) { vx *= max / s; vy *= max / s; }
      return paths.fly({ ...c, vx, vy }, env, dt, p, ch);
    },
    // ride the pointer (a grab). Velocity tracks the pointer's, so a release becomes a throw.
    pin(c, env, dt, p) {
      const pt = env.pointer;
      if (!pt) return c;
      const k = decay(p.lag ?? 0.5, dt);
      const x = lerp(c.x, pt.x + (p.dx ?? 0), k), y = lerp(c.y, pt.y + (p.dy ?? 0), k);
      const face = Math.abs(pt.vx) > 0.3 ? Math.sign(pt.vx) : c.face;
      return { ...c, x, y, vx: pt.vx, vy: pt.vy, face, air: 1, ground: 0, th: clamp(-pt.vx * 4 * face, -25, 25) };
    },
    // freeze translation; spin at p.spin if set
    hold(c, env, dt, p) { return { ...c, air: 0, th: c.th + (p.spin ?? 0) * dt }; },
  };

  // Node links: L(n, c, env, dt, params) -> partial node state {th, sx, sy, ...}.
  const links = {
    still() { return {}; },
    // generic sine about the pivot
    sine(n, c, env, dt, p) { return { th: (p.offset ?? 0) + (p.amp ?? 10) * Math.sin(c.t * (p.rate ?? 0.1) + (p.phase ?? 0)) }; },
    // flap whose rate/amp grow with airtime: [atRest, extraInAir]
    flap(n, c, env, dt, p) {
      const [r0, r1] = p.rate ?? [0.12, 0.25], [a0, a1] = p.amp ?? [7, 18];
      const rate = r0 + r1 * c.air, amp = a0 + a1 * c.air;
      return { th: -amp * (0.5 + 0.5 * Math.sin(c.t * rate)) };
    },
    // turn toward a target (p.target: "auto" prefers the pointer when it is near, else nearest element)
    look(n, c, env, dt, p) {
      const t = env.target(p.target ?? 'auto', c.x, c.y);
      let target = 0;
      if (t && t.d < (p.range ?? 320)) {
        const ang = Math.atan2(t.dy, t.dx * c.face) / DEG;
        target = clamp(ang * (p.gain ?? 0.35), p.clamp?.[0] ?? -22, p.clamp?.[1] ?? 14);
      }
      const look = lerp(n.look ?? 0, target, decay(p.lag ?? 0.9, dt));
      return { look, th: look + (p.idle ?? 2) * Math.sin(c.t * (p.idleRate ?? 0.05)) };
    },
    // wag plus a lift that follows airtime
    wag(n, c, env, dt, p) { return { th: (p.amp ?? 9) * Math.sin(c.t * (p.rate ?? 0.11)) + (p.air ?? 0) * c.air }; },
    // a joint that follows the hop phase (legs, feet)
    stride(n, c, env, dt, p) { return { th: (p.amp ?? -14) * c.air }; },
    // periodic vertical squint
    blink(n, c, env, dt, p) { return { sy: (c.t % (p.period ?? 240)) < (p.len ?? 7) ? (p.closed ?? 0.1) : 1 }; },
  };

  // ───────────────────────── environment ─────────────────────────

  class Environment {
    constructor(selector, viewport) {
      this.selector = selector; this.viewport = viewport;
      this.rects = []; this.vecs = [];
      this.measure = this.measure.bind(this);
      addEventListener('scroll', this.measure, { passive: true });
      addEventListener('resize', this.measure);
      this.ro = new ResizeObserver(this.measure); this.ro.observe(document.body);
      this.measure();
    }
    measure() {
      const els = [...document.querySelectorAll(this.selector)];
      this.rects = els.map(el => ({ el, r: el.getBoundingClientRect() }));
      this.bounds = this.viewport ? this.viewport.getBoundingClientRect()
                                  : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    }
    // vectors from a point to every tracked element (recomputed per frame; rects are cached)
    vectorsFrom(x, y) {
      return this.rects.map(({ el, r }) => {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return { el, r, dx: cx - x, dy: cy - y, d: Math.hypot(cx - x, cy - y) };
      });
    }
    nearest(x, y) { return this.vecs.reduce((a, b) => (a && a.d < b.d ? a : b), null); }
    // a named target as a vector from (x, y): nearest tracked element, the pointer, or auto
    target(kind, x, y) {
      const pt = this.pointer;
      const toPointer = () => pt ? { dx: pt.x - x, dy: pt.y - y, d: Math.hypot(pt.x - x, pt.y - y), pointer: true } : null;
      if (kind === 'pointer') return toPointer();
      if (kind === 'nearest') return this.nearest(x, y);
      const p = toPointer(), n = this.nearest(x, y);          // auto: pointer wins when it is close and recent
      return (p && pt.age < 90 && (!n || p.d < n.d * 1.5)) ? p : n;
    }
    // the highest tracked top edge below a point, within its horizontal span
    under(x, y) {
      return this.rects.filter(({ r }) => x > r.left - 10 && x < r.right + 10 && r.top > y)
                       .reduce((a, b) => (a && a.r.top < b.r.top ? a : b), null);
    }
    collide(x, y, R) {
      return this.rects.filter(({ r }) => Math.hypot(x - clamp(x, r.left, r.right), y - clamp(y, r.top, r.bottom)) < R);
    }
    destroy() { removeEventListener('scroll', this.measure); removeEventListener('resize', this.measure); this.ro.disconnect(); }
  }

  // ───────────────────────── inputs ─────────────────────────
  // Every input source writes into the same environment shape (a vector, a magnitude, events) and
  // never into a character. A source is { name, attach(engine), detach(), update?(env, dt) }.
  // Characters subscribe to events by name in their state graph: "on": { "grab": "carried" }.

  const sources = {
    // Pointer: env.pointer = {x, y, vx, vy, down, age}. Global events: none. Targeted events
    // (tap, grab, release, hover) come from each character's hit shape, which this source wires.
    pointer() {
      let engine, pt = null, last = null;
      const move = (e) => {
        const now = performance.now();
        if (!pt) pt = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, down: false, age: 0 };
        if (last) {
          const f = Math.max((now - last.t) / 16.67, 0.25);          // velocity in px per frame
          pt.vx = lerp(pt.vx, (e.clientX - last.x) / f, 0.5);
          pt.vy = lerp(pt.vy, (e.clientY - last.y) / f, 0.5);
        }
        pt.x = e.clientX; pt.y = e.clientY; pt.age = 0;
        last = { x: e.clientX, y: e.clientY, t: now };
      };
      const down = () => { if (pt) pt.down = true; };
      const up = () => { if (pt) pt.down = false; };
      return {
        name: 'pointer',
        attach(eng) { engine = eng; addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true }); addEventListener('pointerup', up, { passive: true }); },
        detach() { removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); },
        update(env, dt) { if (pt) { pt.age += dt; if (pt.age > 3) { pt.vx *= Math.pow(0.8, dt); pt.vy *= Math.pow(0.8, dt); } } env.pointer = pt; },
        // per-character hit shape: the only element in the overlay that takes pointer events
        bind(ch) {
          const hit = ch.hit;
          let press = null;
          hit.addEventListener('pointerdown', (e) => {
            e.preventDefault(); e.stopPropagation();           // only inside the circle; the page keeps the rest
            hit.setPointerCapture(e.pointerId);
            press = { x: e.clientX, y: e.clientY, t: performance.now() };
            move(e); down();
            ch.event('grab', { x: e.clientX, y: e.clientY });
          });
          hit.addEventListener('pointerup', (e) => {
            if (!press) return;
            up();
            const quick = performance.now() - press.t < 250 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8;
            if (quick) ch.event('tap', { x: e.clientX, y: e.clientY });
            ch.event('release', { vx: pt?.vx ?? 0, vy: pt?.vy ?? 0, quick });
            press = null;
          });
          hit.addEventListener('pointercancel', () => { if (press) { up(); ch.event('release', { vx: 0, vy: 0 }); press = null; } });
          hit.addEventListener('pointerenter', () => ch.event('hover'));
          hit.addEventListener('pointerleave', () => ch.event('unhover'));
        },
      };
    },

    // Tilt: env.gravity = {x, y} in px/frame² from device orientation; emits "shake" on a motion spike.
    // iOS needs a user gesture to grant access: call engine.inputs.get('tilt').enable() from a click.
    tilt(opts = {}) {
      let engine, g = { x: 0, y: 0 }, on = false, cooldown = 0;
      const G = opts.gain ?? 0.03, SHAKE = opts.shake ?? 18;
      const orient = (e) => {
        if (e.gamma == null || e.beta == null) return;
        const land = Math.abs(innerWidth > innerHeight ? 1 : 0);
        const gx = land ? e.beta : e.gamma, gy = land ? -e.gamma : e.beta;   // crude landscape swap
        g = { x: clamp(gx / 45, -1, 1) * G, y: clamp(gy / 45, -1, 1) * G };
      };
      const motion = (e) => {
        const a = e.acceleration || {}; const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
        if (m > SHAKE && cooldown <= 0) { cooldown = 30; engine.inputs.emit('shake', { m }); }
      };
      return {
        name: 'tilt',
        attach(eng) { engine = eng; if (typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) this.enable(); },
        async enable() {
          try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return false; } catch { return false; }
          if (!on) { addEventListener('deviceorientation', orient); addEventListener('devicemotion', motion); on = true; }
          return true;
        },
        detach() { removeEventListener('deviceorientation', orient); removeEventListener('devicemotion', motion); on = false; },
        update(env, dt) { cooldown -= dt; env.gravity = on ? g : null; env.tilt = on; },
      };
    },
  };

  class Inputs {
    constructor(engine) { this.engine = engine; this.sources = {}; this.queue = []; }
    register(src) { this.sources[src.name] = src; src.attach(this.engine); this.engine.characters.forEach(ch => src.bind?.(ch)); return src; }
    get(name) { return this.sources[name]; }
    remove(name) { const s = this.sources[name]; if (s) { s.detach(); delete this.sources[name]; } }
    emit(name, data) { this.queue.push({ name, data }); }                // global events, every character sees them
    update(env, dt) { for (const s of Object.values(this.sources)) s.update?.(env, dt); }
    drain() { const q = this.queue; this.queue = []; return q; }
  }

  // ───────────────────────── character ─────────────────────────

  let uid = 0;
  class Character {
    constructor(engine, def, opts = {}) {
      this.engine = engine; this.def = def; this.id = 'cel-' + (++uid);
      this.scale = def.scale ?? 0.3;
      this.radius = def.radius ?? 36;
      this.faceSign = def.facing === 'left' ? -1 : 1;

      // root state
      this.c = { x: opts.x ?? 60, y: opts.y ?? 200, th: 0, vx: opts.vx ?? 1.6, vy: opts.vy ?? 0, face: 1,
                 t: 0, hp: 0, fp: 0, air: 0, ground: 0, hits: 0 };

      // DOM: one <g> per character, one <g> per rig at its own origin
      this.el = document.createElementNS(SVGNS, 'g');
      this.el.id = this.id; this.el.setAttribute('class', 'cel-char');
      this.feet = 0;
      for (const [name, rig] of Object.entries(def.rigs)) {
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('data-rig', name);
        g.setAttribute('transform', `translate(${-rig.origin[0]} ${-rig.origin[1]})`);
        g.innerHTML = rig.svg;
        this.el.appendChild(g);
        if (rig.feet != null) this.feet = (rig.feet - rig.origin[1]) * this.scale;
      }

      // nodes + bits
      this.nodes = {}; this.BIT = {};
      this.el.querySelectorAll('g[data-pivot]').forEach((g, i) => {
        const [px, py] = g.dataset.pivot.split(' ').map(Number);
        this.nodes[g.id] = { el: g, px, py, th: 0, sx: 1, sy: 1, on: undefined };
        this.BIT[g.id] = 1 << i;
        if (engine.debug) {
          const pv = document.createElementNS(SVGNS, 'circle');
          pv.setAttribute('cx', px); pv.setAttribute('cy', py); pv.setAttribute('r', 7); pv.setAttribute('class', 'cel-pivot');
          g.appendChild(pv);
        }
      });
      this.bits = (ids) => ids.reduce((m, id) => { if (!(id in this.BIT)) console.warn(`[cel] ${def.name}: no node "${id}"`); return m | (this.BIT[id] || 0); }, 0);

      // masks: a list of node ids, or { base, cycle } for drawn frame cycles
      this.masks = {};
      for (const [name, m] of Object.entries(def.masks || {})) {
        this.masks[name] = Array.isArray(m) ? { bits: this.bits(m) }
          : { bits: this.bits(m.base || []), cycle: m.cycle };
      }
      // links: bind node -> primitive
      this.links = {};
      for (const [id, b] of Object.entries(def.links || {})) {
        const fn = links[b.fn];
        if (!fn) { console.warn(`[cel] ${def.name}: unknown link "${b.fn}"`); continue; }
        this.links[id] = { fn, p: b };
      }
      // outline style (ink separation on dark backgrounds)
      if (def.ink) {
        const st = document.createElementNS(SVGNS, 'style');
        st.textContent = `#${this.id} path[fill="${def.ink}"]{stroke:var(--cel-edge,transparent);stroke-width:${def.edgeWidth ?? 5};stroke-linejoin:round;paint-order:stroke fill}` +
                         `#${this.id} path[stroke="${def.ink}"]{stroke:var(--cel-edge,${def.ink})}`;
        this.el.prepend(st);
      }

      // machine
      const init = def.initial || {};
      this.pathName = opts.path ?? init.path ?? Object.keys(def.paths)[0];
      this.sm = { name: init.state ?? Object.keys(def.states)[0], age: 0, from: def.cels.idle || { scale: [1, 1] }, cur: null };
      this.sm.cur = this.sm.from;
      this.mask = 0;
      this.listeners = {};
      this.pending = [];                                  // input events waiting for the next frame's machine step

      // hit shape: the one thing in the overlay that takes pointer events. Lives outside the scaled
      // character group so its radius is in screen pixels.
      this.hit = document.createElementNS(SVGNS, 'circle');
      this.hit.setAttribute('class', 'cel-hit');
      this.hit.setAttribute('r', this.radius);
      Object.assign(this.hit.style, { pointerEvents: def.interactive === false ? 'none' : 'auto', touchAction: 'none', cursor: 'grab',
                                      fill: engine.debug ? 'var(--cel-vec,#2d6a8f)' : 'transparent', fillOpacity: engine.debug ? 0.15 : 0 });
    }

    on(evt, fn) { (this.listeners[evt] ||= []).push(fn); return this; }
    emit(evt, data) { (this.listeners[evt] || []).forEach(fn => fn(data, this)); }
    // an input event aimed at this character; the machine sees it on the next step, hosts see it now
    event(name, data) { this.pending.push({ name, data }); this.emit(name, data); }
    setPath(name) { if (this.def.paths[name]) this.pathName = name; return this; }
    transition(to) { if (!this.def.states[to]) return; this.sm.from = this.sm.cur; this.sm.name = to; this.sm.age = 0; this.emit('state', to); }

    // resolve the current mask: path's (or state's) named mask, advancing a frame cycle if it has one
    resolveMask(name, dt) {
      const m = this.masks[name];
      if (!m) return this.mask;
      if (!m.cycle) return m.bits;
      const cy = m.cycle;
      this.c.fp += dt * ((cy.fps ?? 9) / 60) * (1 + (cy.speedGain ?? 0) * spd(this.c));
      const frame = cy.frames[Math.floor(this.c.fp) % cy.frames.length];
      return m.bits | this.bits(cy.nodes.map(t => t.replace('{frame}', frame)));
    }

    resolvePose(state) {
      const target = this.def.cels[state.cel] || { scale: [1, 1] };
      const u = clamp(this.sm.age / (state.blend ?? 1), 0, 1);
      const e = ease[state.ease || 'out'](u), a = this.sm.from, b = target;
      const out = { scale: [lerp(a.scale?.[0] ?? 1, b.scale?.[0] ?? 1, e), lerp(a.scale?.[1] ?? 1, b.scale?.[1] ?? 1, e)] };
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'scale') out[k] = lerp(a[k] || 0, b[k] || 0, e);
      this.sm.cur = out;
      return out;
    }

    step(env, dt) {
      const c = this.c, def = this.def;
      c.t += dt;
      env.vecs = env.vectorsFrom(c.x, c.y);

      // collide (physical response) and raise events for the machine
      const st0 = def.states[this.sm.name] || {};
      const hits = env.collide(c.x, c.y, this.radius);
      const hitSet = new Set(hits.map(h => h.el));
      const fresh = hits.filter(h => !this.lit?.has(h.el));
      if (this.lit) for (const el of this.lit) if (!hitSet.has(el)) this.emit('leave', el);
      for (const h of fresh) { c.hits++; if (st0.bounce !== false) { c.vx = -c.vx; c.vy = -c.vy; } this.emit('contact', h.el); }
      this.lit = hitSet;

      // machine: declarative transitions. Events this frame: contact, then targeted input events
      // (tap, grab, release, hover…), then global ones (shake…). First matching key wins.
      this.sm.age += dt;
      const events = [...(fresh.length ? [{ name: 'contact' }] : []), ...this.pending, ...env.events];
      this.pending = [];
      const on = st0.on || {};
      let to = null;
      for (const e of events) if (on[e.name]) { to = on[e.name]; if (e.name === 'release' && e.data) { c.vx = e.data.vx; c.vy = e.data.vy; } break; }
      if (!to && on.after && this.sm.age > on.after[0]) to = on.after[1];
      if (to) this.transition(to);
      const state = def.states[this.sm.name] || {};
      const pose = this.resolvePose(state);

      // root path, then node links against the settled root
      const pdef = def.paths[state.path ?? this.pathName] || {};
      const pfn = paths[pdef.fn];
      if (pfn) Object.assign(c, pfn(c, env, dt, pdef, this));
      this.mask = this.resolveMask(state.mask ?? pdef.mask, dt);
      for (const id in this.links) {
        if (!(this.mask & this.BIT[id])) continue;
        const { fn, p } = this.links[id];
        Object.assign(this.nodes[id], fn(this.nodes[id], c, env, dt, p));
      }
      this.draw(pose);
    }

    draw(pose) {
      const c = this.c, S = this.scale;
      this.hit.setAttribute('cx', c.x.toFixed(1)); this.hit.setAttribute('cy', c.y.toFixed(1));
      this.el.setAttribute('transform',
        `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.th.toFixed(1)}) ` +
        `scale(${(c.face * this.faceSign * pose.scale[0] * S).toFixed(4)} ${(pose.scale[1] * S).toFixed(4)})`);
      for (const id in this.nodes) {
        const n = this.nodes[id], on = (this.mask & this.BIT[id]) !== 0;
        if (on !== n.on) { n.on = on; n.el.setAttribute('display', on ? 'inline' : 'none'); }
        if (!on) continue;
        const th = n.th + (pose[id] || 0);
        n.el.setAttribute('transform', `translate(${n.px} ${n.py}) rotate(${th.toFixed(2)}) scale(${n.sx} ${n.sy}) translate(${-n.px} ${-n.py})`);
      }
    }

    destroy() { this.el.remove(); this.hit.remove(); this.engine.characters = this.engine.characters.filter(ch => ch !== this); }
  }

  // ───────────────────────── engine ─────────────────────────

  class CelEngine {
    constructor(opts = {}) {
      this.debug = !!opts.debug;
      this.viewport = opts.viewport || null;           // an element to confine to, else the window
      this.env = new Environment(opts.track || '[data-track]', this.viewport);
      this.characters = [];
      this.svg = document.createElementNS(SVGNS, 'svg');
      this.svg.setAttribute('class', 'cel-overlay');
      this.svg.setAttribute('aria-hidden', 'true');
      Object.assign(this.svg.style, { position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible', zIndex: opts.zIndex ?? 5 });
      const st = document.createElementNS(SVGNS, 'style');
      st.textContent = `.cel-pivot{fill:var(--cel-pivot,#1d9e75);stroke:var(--cel-edge,#fff);stroke-width:4}`;
      this.svg.appendChild(st);
      this.vecG = document.createElementNS(SVGNS, 'g');
      this.vecG.setAttribute('class', 'cel-vectors');
      Object.assign(this.vecG.style, { stroke: 'var(--cel-vec,#2d6a8f)', strokeWidth: 1, strokeDasharray: '3 4', opacity: 0.6 });
      this.svg.appendChild(this.vecG);
      this.hitG = document.createElementNS(SVGNS, 'g');          // hit shapes sit above every character
      this.svg.appendChild(this.hitG);
      (opts.mount || document.body).appendChild(this.svg);
      this.showVectors = !!opts.vectors;
      this.running = false;
      this.loop = this.loop.bind(this);
      // inputs: pointer is on unless told otherwise; other sources are opt-in
      this.inputs = new Inputs(this);
      this.env.events = [];
      if (opts.pointer !== false) this.inputs.register(sources.pointer());
      for (const s of opts.sources || []) this.inputs.register(typeof s === 'string' ? sources[s]() : s);
    }

    async load(src) {
      const def = typeof src === 'string' ? await (await fetch(src)).json() : src;
      // a rig may point at an external svg: { src: "oriole.svg#rig-ground" } or carry inline markup in `svg`
      for (const rig of Object.values(def.rigs)) {
        if (rig.src && !rig.svg) {
          const [url, id] = rig.src.split('#');
          const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'image/svg+xml');
          const node = id ? doc.getElementById(id) : doc.documentElement;
          rig.svg = node ? node.innerHTML : '';
        }
      }
      return def;
    }

    spawn(def, opts) {
      const ch = new Character(this, def, opts);
      this.svg.insertBefore(ch.el, this.hitG);
      this.hitG.appendChild(ch.hit);
      this.characters.push(ch);
      for (const s of Object.values(this.inputs.sources)) s.bind?.(ch);
      return ch;
    }

    start() { if (this.running) return this; this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); return this; }
    stop() { this.running = false; return this; }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min((now - this.last) / 16.67, 3); this.last = now;
      this.inputs.update(this.env, dt);
      this.env.events = this.inputs.drain();
      for (const ch of this.characters) ch.step(this.env, dt);
      this.drawVectors();
      requestAnimationFrame(this.loop);
    }

    drawVectors() {
      if (!this.showVectors || !this.characters.length) { if (this.vecG.firstChild) this.vecG.replaceChildren(); return; }
      const ch = this.characters[0], c = ch.c;
      this.vecG.replaceChildren(...this.env.vectorsFrom(c.x, c.y).map(v => {
        const l = document.createElementNS(SVGNS, 'line');
        l.setAttribute('x1', c.x); l.setAttribute('y1', c.y); l.setAttribute('x2', c.x + v.dx); l.setAttribute('y2', c.y + v.dy);
        return l;
      }));
    }

    destroy() { this.stop(); this.env.destroy(); this.svg.remove(); }
  }

  CelEngine.paths = paths; CelEngine.links = links; CelEngine.ease = ease; CelEngine.sources = sources;
  CelEngine.Character = Character; CelEngine.Environment = Environment; CelEngine.Inputs = Inputs;
  return CelEngine;
});
