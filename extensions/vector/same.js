// The same picture? (tinykit #17) An SVG as a page writes it back (an element's outerHTML) and as toSVG writes it are
// compared by their canonical form: one line an element or a run of text, its attributes in name order, every number
// in an attribute to a tenth of a pixel (so 12, 12.0 and 12.04 are one number, and a browser's six digits in a style
// are the same as JavaScript's seventeen), a style's declarations in order, the namespace dropped. A rect's or a
// text's x or y of 0 is the same as none, as SVG says. Nothing else is forgiven: an element, an attribute, a word or a
// number that moves by more than a twentieth of a pixel is a different picture. A <style> inside is left out: what is
// compared is the picture, not the sheet a file carries.

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const unescape = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m));
const num = (s) => s.replace(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi, (m) => { const r = Math.round(Number(m) * 10) / 10; return String(Object.is(r, -0) ? 0 : r); });

/** the elements of an SVG's text, as [tag, attrs, children] with text as strings */
export function parse(svg) {
  const root = { tag: "#root", attrs: [], kids: [] }, stack = [root];
  const re = /<!--[\s\S]*?-->|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(svg))) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) { if (top.tag !== m[1]) throw new Error(`same: </${m[1]}> closes <${top.tag}>`); stack.pop(); continue; }
    if (m[2]) {
      const attrs = [...m[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g)].map((a) => [a[1], unescape(a[2] ?? a[3] ?? "")]);
      const el = { tag: m[2], attrs, kids: [] };
      top.kids.push(el);
      if (!m[4]) stack.push(el);
      continue;
    }
    top.kids.push(unescape(m[5]));
  }
  if (stack.length !== 1) throw new Error(`same: <${stack[stack.length - 1].tag}> is never closed`);
  return root.kids;
}

/** an attribute's canonical value */
function canon(tag, name, v) {
  if (name === "style") return v.split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(":"); return `${d.slice(0, i).trim()}: ${num(d.slice(i + 1).trim())}`; }).sort().join("; ");
  return num(v);
}
/** The canonical lines of an SVG's picture: one an element (indented by its depth) or a run of text. */
export function normal(svg) {
  const lines = [];
  const walk = (kids, depth) => {
    let text = "";
    const flush = () => { if (text !== "") lines.push(`${"  ".repeat(depth)}${JSON.stringify(text)}`); text = ""; };
    for (const k of kids) {
      if (typeof k === "string") { text += k; continue; }
      flush();
      if (k.tag === "style") continue;
      const attrs = k.attrs.filter(([n, v]) => n !== "xmlns" && !(/^(rect|text|image)$/.test(k.tag) && (n === "x" || n === "y") && Number(v) === 0))
        .map(([n, v]) => [n, canon(k.tag, n, v)]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      lines.push(`${"  ".repeat(depth)}<${k.tag}${attrs.map(([n, v]) => ` ${n}="${v}"`).join("")}>`);
      walk(k.kids, depth + 1);
    }
    flush();
  };
  walk(parse(svg), 0);
  return lines.join("\n");
}

/** Where two pictures differ: null when they are the same, else the first line that is not, both ways, and its number. */
export function differ(a, b) {
  const x = normal(a).split("\n"), y = normal(b).split("\n");
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return { line: i + 1, was: x[i] ?? "(nothing)", now: y[i] ?? "(nothing)" };
  return null;
}
