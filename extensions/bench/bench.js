/* bench.js: the instrument look's behaviour, written once. Plain script, no build: it sets window.Bench.
   README.md beside this file says when each helper is used. */
(function () {
  "use strict";
  var B = {};
  var root = document.documentElement;

  /* motion: animation stops, every control stays. A play button then steps to the end instead of animating. */
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  B.reduced = function () { return !!(mq && mq.matches); };

  /* a token's value as drawn now, for canvas code: Bench.tok("signal") */
  B.tok = function (name) { return getComputedStyle(root).getPropertyValue("--" + name).trim(); };

  /* the canvas well: size the backing store to the box and the device, hand back a context in CSS pixels */
  B.fit = function (cv) {
    var dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, parseFloat(getComputedStyle(cv).height) || r.height);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = "11px " + B.tok("mono"); ctx.lineWidth = 1;
    return { ctx: ctx, W: w, H: h };
  };
  /* redraw when the box changes, so no exhibit wires resize by hand; returns the draw so it can be called again */
  B.watch = function (cv, draw) {
    var raf = 0, go = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    if (window.ResizeObserver) new ResizeObserver(go).observe(cv); else window.addEventListener("resize", go);
    return go;
  };

  /* numbers: 1.2M, 340k, 9,592 */
  B.fmt = function (x) { var a = Math.abs(x); return a >= 1e6 ? (x / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "M" : a >= 1e4 ? Math.round(x / 1e3) + "k" : Math.round(x).toLocaleString("en-US"); };
  B.int = function (x) { return Math.round(x).toLocaleString("en-US"); };

  /* a button group where one is chosen: state is aria-pressed, the value is data-v. Returns a setter. */
  B.group = function (box, fn) {
    var btns = [].slice.call(box.querySelectorAll("button[data-v]"));
    var set = function (v, quiet) { btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === String(v))); }); if (!quiet) fn(v); };
    btns.forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.v); }); });
    return set;
  };
  /* a toggle chip: flips its own aria-pressed and reports */
  B.toggle = function (btn, fn) { btn.addEventListener("click", function () { var on = btn.getAttribute("aria-pressed") !== "true"; btn.setAttribute("aria-pressed", String(on)); fn(on); }); };

  /* a lamp and its verdict: state is "", "live", "kill" or "zero"; the word always stands beside the lamp */
  B.lamp = function (lamp, verdict, state, word, why) {
    lamp.className = "lamp" + (state ? " " + state : "");
    var tone = { live: "is-live", kill: "is-kill", zero: "is-guard" }[state] || "";
    verdict.innerHTML = ""; var b = document.createElement("b"); b.className = tone; b.textContent = word; verdict.appendChild(b);
    if (why) verdict.appendChild(document.createTextNode(": " + why));
  };

  /* a dragged point gets a keyboard path: arrows step it, Shift steps ten times as far, Home and End go to the ends.
     fn(dx, dy, key) receives steps in units of one; the element must be focusable (tabindex 0). */
  B.keys = function (el, fn) {
    el.addEventListener("keydown", function (e) {
      var k = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, k], ArrowDown: [0, -k], Home: [-Infinity, 0], End: [Infinity, 0] }[e.key];
      if (!d) return; e.preventDefault(); fn(d[0], d[1], e.key);
    });
  };
  /* and the pointer half: fn(x, y) in CSS pixels inside the element, while pressed; one code path for mouse, pen and touch */
  B.drag = function (el, fn) {
    var on = false, at = function (e) { var r = el.getBoundingClientRect(); fn(e.clientX - r.left, e.clientY - r.top, r.width, r.height); };
    el.addEventListener("pointerdown", function (e) { on = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
    el.addEventListener("pointermove", function (e) { if (on) at(e); });
    ["pointerup", "pointercancel"].forEach(function (t) { el.addEventListener(t, function () { on = false; }); });
  };

  /* a play button: a verb label, a held state, stops at the end. step(t) takes 0..1; with reduced motion it gets 1 at once. */
  B.play = function (btn, ms, step) {
    var raf = 0, label = btn.textContent;
    var stop = function () { cancelAnimationFrame(raf); raf = 0; btn.textContent = label; btn.setAttribute("aria-pressed", "false"); };
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      if (raf) return stop();
      if (B.reduced()) return step(1);
      var t0 = performance.now(); btn.textContent = "❚❚ hold"; btn.setAttribute("aria-pressed", "true");
      (function tick(now) { var t = Math.min(1, (now - t0) / ms); step(t); if (t < 1) raf = requestAnimationFrame(tick); else stop(); })(t0);
    });
    return stop;
  };

  /* the lab log: numbered lines, newest last, the box kept scrolled to it */
  B.log = function (box) {
    var n = 0;
    return function (text, tone) {
      var row = document.createElement("div"), it = document.createElement("span"), msg = document.createElement("span");
      it.className = "it"; it.textContent = String(++n); msg.className = "msg" + (tone ? " is-" + tone : ""); msg.textContent = text;
      row.appendChild(it); row.appendChild(msg); box.appendChild(row); box.scrollTop = box.scrollHeight;
    };
  };

  /* the theme: "bench" (dark, the default) or "paper" (light). Kept in the URL hash so a link carries it. */
  B.theme = function (onchange) {
    var apply = function () { var light = location.hash === "#paper"; if (light) root.dataset.theme = "light"; else delete root.dataset.theme; if (onchange) onchange(light ? "paper" : "bench"); };
    window.addEventListener("hashchange", apply); apply();
    return function (name) { history.replaceState(null, "", name === "paper" ? "#paper" : location.pathname + location.search); apply(); };
  };

  /* inside a frame, tell the parent how tall the page is ({t: "po-h", h}); a host sizes the frame by it */
  B.report = function () {
    var say = function () { try { parent.postMessage({ t: "po-h", h: Math.ceil(root.getBoundingClientRect().height) }, "*"); } catch (e) {} };
    window.addEventListener("load", say); window.addEventListener("resize", say);
    if (window.ResizeObserver) { try { new ResizeObserver(say).observe(document.body); } catch (e) {} }
    say();
  };

  window.Bench = B;
})();
