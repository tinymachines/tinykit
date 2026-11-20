// The pictures an element has drawn (tinykit #17), for the picture fixture (pictures.json) and the check that holds
// every kind to it: each <svg> in its shadow as the page writes it back, in the order drawn, and each canvas's pixels
// as a SHA-256 of their RGBA bytes. Runs in a page; the comparison (../vector/same.js) runs anywhere.

/** the hex SHA-256 of some bytes */
export async function sha256(bytes) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...d].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** What an element has drawn: { svgs: [outerHTML], pixels: [sha256 of each canvas's RGBA] }. A canvas not yet painted
 *  gives null. */
export async function picturesOf(el) {
  const root = el.shadowRoot;
  const svgs = [...root.querySelectorAll("svg")].filter((s) => !s.parentElement?.closest("svg")).map((s) => s.outerHTML);
  const pixels = [];
  for (const cv of root.querySelectorAll("canvas")) {
    if (cv.dataset.painted !== "1") { pixels.push(null); continue; }
    const img = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height);
    pixels.push(await sha256(img.data));
  }
  return { svgs, pixels };
}

/** The colours a canvas is painted with where el is: its tokens as the page resolves them, [r, g, b]. */
export function colours(el, tokens = { "--brand": "#2f55a4", "--c2": "#b8741a", "--ground": "#f6f7f9" }) {
  const out = {};
  for (const [name, fb] of Object.entries(tokens)) {
    const probe = document.createElement("span");
    probe.style.color = `var(${name}, ${fb})`;
    el.shadowRoot.append(probe);
    const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(probe).color);
    probe.remove();
    out[name] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }
  return out;
}

/** Draw a text with an element and give back its pictures, once its canvases are painted (they paint as soon as the
 *  drawing is on the page). */
export async function draw(el, text) {
  el.source = text;
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 10));
    const cvs = [...el.shadowRoot.querySelectorAll("canvas")];
    if (cvs.every((c) => c.dataset.painted === "1")) break;
  }
  return picturesOf(el);
}
