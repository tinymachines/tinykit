// ThemeKit: a theme that is more than its colours. A theme names areas beside its colours (a backdrop behind the
// page, a pool the words sit on, a hero over the pool, the app's mark, how a panel is edged, where the page meets
// the footer), and this script turns them into the layers themekit.css draws. Plain script, no build: window.ThemeKit.
//
//   ThemeKit.apply(theme, { areas: ["backdrop", "pool"] })   -> Promise of a report (what was set, what was refused)
//   ThemeKit.check(theme, tones, areas)                        -> the same report, from colours you hand it
//   ThemeKit.sample(src)                                       -> Promise of the colours in a picture
//   ThemeKit.picture(theme, canvas)                            -> Promise: the theme drawn small, areas and all
//   ThemeKit.icons(theme)                                      -> Promise of the icons made from the one drawing
//
// The rule it keeps: words are checked against what is really behind them. The pool is the ground colour at some
// opacity over a picture, so every colour in the picture is tried under it, and a pool too thin to hold 4.5:1 is
// raised to the thinnest one that does. A backdrop with no pool over it is shown only if the words pass on the
// picture itself; otherwise it is withheld and the page stays its ground colour.
(function () {
  "use strict";

  var AREAS = ["backdrop", "pool", "hero", "panel", "edge"];
  var NEED = 4.5;
  var WORDS = [
    ["ink", "Text"], ["ink2", "Body text"], ["mute", "Quiet text"], ["brand", "Brand and links"], ["alert", "Warnings"],
  ];
  var TOKENS = ["ground", "sheet", "ink", "ink2", "mute", "line", "tint", "brand", "brandBg", "onInk", "onInkMute", "alert"];

  function rgb(c) {
    c = String(c).replace("#", "");
    if (c.length === 3) c = c.replace(/./g, "$&$&");
    return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16); });
  }
  function hex(v) { return "#" + v.map(function (x) { return ("0" + Math.round(x).toString(16)).slice(-2); }).join(""); }
  function lum(v) {
    var a = v.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return x > y ? (x + 0.05) / (y + 0.05) : (y + 0.05) / (x + 0.05); }
  function over(top, alpha, under) { return top.map(function (v, i) { return v * alpha + under[i] * (1 - alpha); }); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

  var pictures = {};
  function load(src) {
    if (!pictures[src]) {
      pictures[src] = new Promise(function (done, fail) {
        var im = new Image();
        im.onload = function () { done(im); };
        im.onerror = function () { fail(new Error("no picture at " + src)); };
        im.src = src;
      });
    }
    return pictures[src];
  }

  // The colours in a picture: it is drawn 32 by 32 and each cell read. Rejects where the browser will not let a
  // page read a picture back (opened from disk); the caller then falls back on the theme's own tones.
  function sample(src, ground) {
    return load(src).then(function (im) {
      var n = 32, c = document.createElement("canvas"); c.width = c.height = n;
      var g = c.getContext("2d");
      g.fillStyle = ground || "#808080"; g.fillRect(0, 0, n, n);
      g.drawImage(im, 0, 0, n, n);
      var d = g.getImageData(0, 0, n, n).data, seen = {}, out = [];
      for (var i = 0; i < d.length; i += 4) {
        var k = (d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3);
        if (!seen[k]) { seen[k] = 1; out.push([d[i], d[i + 1], d[i + 2]]); }
      }
      return out;
    });
  }

  function on(theme, areas) {
    var a = theme.areas || {};
    return (areas || AREAS).filter(function (k) { return k === "edge" ? !!theme.edge : !!a[k]; });
  }

  // What the words would read at over these tones, and what the pool has to be.
  function check(theme, tones, areas) {
    var k = theme.colors, a = theme.areas || {}, live = on(theme, areas);
    var ground = rgb(k.ground);
    var picture = live.indexOf("backdrop") >= 0, pooled = live.indexOf("pool") >= 0;
    var veil = picture ? clamp((a.backdrop && a.backdrop.veil) || 0, 0, 1) : 0;
    var asked = pooled ? clamp(a.pool.opacity == null ? 0.95 : a.pool.opacity, 0, 1) : 0;
    var under = (picture ? tones : [ground]).map(function (t) { return over(ground, veil, t); });

    function worst(word, alpha) {
      var w = rgb(k[word]), low = Infinity;
      for (var i = 0; i < under.length; i++) low = Math.min(low, contrast(w, over(ground, alpha, under[i])));
      return low;
    }
    function holds(alpha) { return WORDS.every(function (x) { return worst(x[0], alpha) >= NEED; }); }

    var floor = 0;
    while (floor < 1 && !holds(floor)) floor = Math.round((floor + 0.01) * 100) / 100;
    var plain = holds(1);                      // the theme on its plain ground: the kit's own check
    var used = asked, raised = false, withheld = false;
    if (picture && pooled && asked < floor) { used = floor; raised = true; }
    if (picture && !pooled && floor > 0) withheld = true;   // words straight on the picture would not read
    var at = picture && !withheld ? used : 1;
    return {
      ok: plain, areas: live.filter(function (x) { return !(withheld && x === "backdrop"); }),
      pool: { asked: asked, floor: floor, used: used, raised: raised }, backdrop: { veil: veil, withheld: withheld },
      tones: picture ? tones.length : 0, need: NEED,
      rows: WORDS.map(function (x) {
        var r = worst(x[0], at);
        return { id: x[0], what: x[1], ratio: Math.round(r * 100) / 100, need: NEED, ok: r >= NEED };
      }),
    };
  }

  // The colours to try under the pool: read from both pictures, else the theme's own tones, else black and white.
  function tonesOf(theme) {
    var b = (theme.areas || {}).backdrop;
    if (!b) return Promise.resolve({ tones: [], from: "none" });
    var srcs = [b.tall, b.wide].filter(Boolean);
    return Promise.all(srcs.map(function (s) { return sample(s, theme.colors.ground); })).then(
      function (sets) { return { tones: [].concat.apply([], sets), from: "picture" }; },
      function () {
        return b.tones && b.tones.length
          ? { tones: b.tones.map(rgb), from: "theme" }
          : { tones: [[0, 0, 0], [255, 255, 255]], from: "worst case" };
      });
  }

  function wave(fill, crest) {
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='14' viewBox='0 0 120 14'>" +
      "<path d='M0 8C20 2 40 2 60 8S100 14 120 8V14H0Z' fill='" + fill + "'/>" +
      "<path d='M0 8C20 2 40 2 60 8S100 14 120 8' fill='none' stroke='" + crest + "' stroke-width='2'/></svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  function apply(theme, opts) {
    opts = opts || {};
    var root = opts.root || document.documentElement, body = root.ownerDocument.body, s = root.style;
    var k = theme.colors, a = theme.areas || {};
    TOKENS.forEach(function (t) { if (k[t]) s.setProperty("--" + t, k[t]); });
    root.dataset.theme = theme.id;

    return tonesOf(theme).then(function (got) {
      var r = check(theme, got.tones, opts.areas);
      r.from = got.from;
      var live = r.areas;
      function has(x) { return live.indexOf(x) >= 0; }

      if (!body.querySelector(":scope > .tk-backdrop")) {
        var back = root.ownerDocument.createElement("div");
        back.className = "tk-backdrop"; back.setAttribute("aria-hidden", "true");
        body.insertBefore(back, body.firstChild);
      }
      ["--tk-backdrop-tall", "--tk-backdrop-wide", "--tk-hero", "--tk-edge"].forEach(function (p) { s.removeProperty(p); });
      if (has("backdrop")) {
        s.setProperty("--tk-backdrop-tall", 'url("' + (a.backdrop.tall || a.backdrop.wide) + '")');
        if (a.backdrop.wide) s.setProperty("--tk-backdrop-wide", 'url("' + a.backdrop.wide + '")');
        s.setProperty("--tk-veil", String(r.backdrop.veil));
      }
      if (has("pool")) {
        s.setProperty("--tk-pool", String(has("backdrop") ? r.pool.used : 1));
        s.setProperty("--tk-pool-radius", (a.pool.radius == null ? 30 : a.pool.radius) + "px");
        s.setProperty("--tk-feather", (a.pool.feather == null ? 16 : a.pool.feather) + "px");
      }
      if (has("hero")) {
        var h = a.hero.height || [150, 230];
        s.setProperty("--tk-hero", 'url("' + a.hero.src + '")');
        s.setProperty("--tk-hero-lo", h[0] + "px"); s.setProperty("--tk-hero-hi", h[1] + "px");
      }
      if (has("panel")) {
        s.setProperty("--tk-panel-border", (a.panel.border == null ? 1.5 : a.panel.border) + "px");
        s.setProperty("--tk-panel-radius", (a.panel.radius == null ? 12 : a.panel.radius) + "px");
        s.setProperty("--tk-panel-drop", (a.panel.drop == null ? 2 : a.panel.drop) + "px");
      }
      var kind = has("edge") ? (theme.edge.kind || "line") : "none";
      if (kind === "wave") { s.setProperty("--tk-edge", wave(k.brandBg, theme.edge.color || "#F9C310")); s.setProperty("--tk-edge-h", "14px"); }
      else if (kind === "line") { var c = theme.edge.color || k.line; s.setProperty("--tk-edge", "linear-gradient(" + c + "," + c + ")"); s.setProperty("--tk-edge-h", "2px"); }
      else s.setProperty("--tk-edge-h", "0px");

      root.dataset.tk = live.join(" ");
      return r;
    });
  }

  function round(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function cover(g, im, W, H) {
    var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
    g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }

  // The theme as a small picture: the backdrop under its veil, the pool, the hero over it, two panels with their
  // edge, lines of text in the theme's own colours, the footer and its crest. The canvas keeps its own size.
  function picture(theme, canvas, areas) {
    var k = theme.colors, a = theme.areas || {};
    var want = on(theme, areas), W = canvas.width, H = canvas.height, u = W / 160, g = canvas.getContext("2d");
    var wide = W >= H, src = a.backdrop && ((wide ? a.backdrop.wide : a.backdrop.tall) || a.backdrop.tall || a.backdrop.wide);
    function has(x) { return want.indexOf(x) >= 0; }
    return Promise.all([
      has("backdrop") && src ? load(src).catch(function () { return null; }) : null,
      has("hero") ? load(a.hero.src).catch(function () { return null; }) : null,
      tonesOf(theme),
    ]).then(function (got) {
      var r = check(theme, got[2].tones, areas), back = r.backdrop.withheld ? null : got[0];
      g.clearRect(0, 0, W, H);
      g.fillStyle = k.ground; g.fillRect(0, 0, W, H);
      if (back) { cover(g, back, W, H); g.globalAlpha = r.backdrop.veil; g.fillStyle = k.ground; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      var foot = 12 * u, top = (got[1] ? 30 : 12) * u, px = 16 * u, pw = W - 2 * px, ph = H - foot - top - 10 * u;
      if (has("pool")) {
        g.save(); g.globalAlpha = back ? r.pool.used : 1; g.fillStyle = k.ground;
        g.shadowColor = k.ground; g.shadowBlur = ((a.pool.feather == null ? 16 : a.pool.feather) / 2) * u;
        round(g, px, top, pw, ph, Math.min((a.pool.radius == null ? 30 : a.pool.radius) / 3, 14) * u); g.fill(); g.restore();
      }
      if (got[1]) { var hh = 30 * u, hw = hh * got[1].width / got[1].height; g.drawImage(got[1], (W - hw) / 2, top - hh * 0.72, hw, hh); }
      var x = px + 8 * u, y = top + (got[1] ? 16 : 10) * u, w = pw - 16 * u;
      g.fillStyle = k.brand; g.fillRect(x, y, w * 0.5, 5 * u);
      g.fillStyle = k.ink; g.fillRect(x, y + 10 * u, w, 2.5 * u); g.fillRect(x, y + 15 * u, w * 0.8, 2.5 * u);
      var py = y + 23 * u, pH = Math.max(10 * u, top + ph - py - 8 * u), cw = (w - 6 * u) / 2;
      [0, 1].forEach(function (i) {
        var cx = x + i * (cw + 6 * u), rad = (has("panel") ? Math.min((a.panel.radius == null ? 12 : a.panel.radius) / 3, 6) : 2) * u;
        if (has("panel")) { g.fillStyle = k.ink; g.globalAlpha = 0.16; round(g, cx, py + u, cw, pH, rad); g.fill(); g.globalAlpha = 1; }
        g.fillStyle = k.sheet; round(g, cx, py, cw, pH, rad); g.fill();
        g.strokeStyle = k.line; g.lineWidth = (has("panel") ? 1.2 : 0.7) * u; g.stroke();
        g.fillStyle = k.ink2; g.fillRect(cx + 5 * u, py + 5 * u, cw * 0.6, 2.5 * u);
        g.fillStyle = k.mute; g.fillRect(cx + 5 * u, py + 10 * u, cw * 0.45, 2 * u);
      });
      g.fillStyle = k.brandBg; g.fillRect(0, H - foot, W, foot);
      if (has("edge") && theme.edge.kind !== "none") {
        g.strokeStyle = theme.edge.color || k.line; g.lineWidth = 1.5 * u; g.beginPath();
        for (var t = 0; t <= W; t += 2) {
          var yy = H - foot + (theme.edge.kind === "wave" ? Math.sin(t / (7 * u)) * 1.6 * u : 0);
          if (t) g.lineTo(t, yy); else g.moveTo(t, yy);
        }
        g.stroke();
      }
      return r;
    });
  }

  // Mark: the icons an app needs, all from the one drawing. The tab icon is the drawing alone; the home-screen icon
  // fills its square with the plate; the maskable one keeps the drawing inside the middle 60% a launcher never crops.
  function icons(theme) {
    var m = (theme.areas || {}).mark;
    if (!m) return Promise.resolve([]);
    var plate = m.plate || theme.colors.brandBg;
    var kinds = [
      { name: "Tab icon", size: 32, fill: 0.94, plate: null },
      { name: "Home screen", size: 180, fill: 0.76, plate: plate },
      { name: "Maskable", size: 512, fill: 0.6, plate: plate },
    ];
    return load(m.src).then(function (im) {
      return kinds.map(function (q) {
        var c = document.createElement("canvas"); c.width = c.height = q.size;
        var g = c.getContext("2d");
        if (q.plate) { g.fillStyle = q.plate; g.fillRect(0, 0, q.size, q.size); }
        var s = (q.size * q.fill) / Math.max(im.width, im.height), w = im.width * s, h = im.height * s;
        g.drawImage(im, (q.size - w) / 2, (q.size - h) / 2, w, h);
        return { name: q.name, size: q.size, canvas: c };
      });
    });
  }

  window.ThemeKit = {
    AREAS: AREAS, NEED: NEED, apply: apply, check: check, sample: sample, picture: picture, icons: icons,
    contrast: function (a, b) { return contrast(rgb(a), rgb(b)); }, hex: hex,
  };
})();
