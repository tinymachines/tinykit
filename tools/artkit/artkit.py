"""artkit: cut drawings out of the sketchbook boards and turn them into small, flat SVGs.

    uv run artkit.py build [name ...]     # every cut in cuts/, or the ones named
    uv run artkit.py grid 05 450 230 450 280   # a board region with page coordinates, for picking a rect
    uv run artkit.py sheet                # sheet.html: every picture beside its source, and the characters
    uv run artkit.py cel oriole           # a Cel Engine character from cels/oriole.json (cel.py)
    uv run artkit.py install AMY_IO       # copy out/svg into amy-io/public/art and mark src/art.json

Somebody else's pictures, with nothing changed here: --palette FILE (their colours; the file's folder is their
project, with cuts/, cels/ and what is written beside it), --pages DIR (where their pages are, whatever the palette
says) and --out DIR (write out/ and prints/ there instead), before or after the command:

    uv run artkit.py --palette ~/island/palette.json cel iguana

One cut a picture, cuts/<name>.json (the name is the picture's in amy-io's src/art.json). The stages, each a
function below, each writing a preview into out/preview/<name>/ so a bad result can be traced to its stage:

  1 cut       the rect from the board page, rotated if asked, the erase boxes painted paper
  2 separate  pixels into the cut's few colours (k-means on the crop, each cluster named by its nearest brand
              colour); the board's paper is the background
  3 simplify  a vote over a neighbourhood (`detail`, px) turns hatching into flat areas; islands and pinholes
              under `speck` go; only the subject is kept (the parts touching the biggest, or inside `focus`)
  4 trace     each colour's edges, at 4x, as contours; fills tucked under the ink so no seam shows
  5 fit       every contour as lines and circular arcs (fit.py), placed in the picture's canvas
  6 write     whole numbers, relative, shortest form (write.py); a -night print with the colours lifted
  7 check     under the weight budget, renders, and how close it is to stage 3 (IoU)
"""
import json
import math
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np

import fit
import write

HERE = Path(__file__).resolve().parent
ROOT = HERE                  # the project: where the palette is, and what its `pages` and `art` are relative to
CUTS = HERE / "cuts"
CELS = HERE / "cels"
OUT = HERE / "out"
PRINTS = HERE / "prints"     # the SVGs as they ship (out/ is scratch, ignored)
PAL = json.loads((HERE / "palette.json").read_text())
BUDGET = 30_000          # bytes, an SVG's ceiling (amy-io docs/art.md)
UP = 4                   # tracing scale

DEFAULTS = {
    "rotate": 0,         # degrees, counter-clockwise, applied to the crop
    "flip": False,
    "erase": [],         # [x, y, w, h] in page px: lettering, neighbours
    "colors": ["ink"],   # the brand colours this picture may use (palette.json); paper is always the ground
    "k": 0,              # k-means clusters; 0 = len(colors) + 3
    "detail": 1.6,       # px of the source over which the colours vote: higher, simpler
    "inkWeight": 1.25,   # ink's vote counts this much more, so thin outlines survive the vote
    "speck": 10,         # px^2 of the source: islands and pinholes smaller than this go
    "keep": 0.08,        # keep parts at least this fraction of the biggest part's area (or touching `focus`)
    "focus": None,       # [x, y, w, h] page px: anything touching it is the subject
    "holes": "clear",    # paper inside the subject: "clear" (the ground shows through) or a palette colour
    "pad": 0.06,         # of the canvas, kept clear around the subject
    "align": "center",   # center | bottom
    "tol": 0.9,          # canvas units a fitted edge may stray (at the deliver size)
    "frame": None,       # "circle": the subject inside a filled circle (the avatar)
    "frameFill": "blush",
    "extras": [],        # procedural marks in canvas units, drawn before (z<0) or after the subject
    "box": None,         # [x, y, w, h] canvas units the subject is fitted into (default: the canvas less pad)
}


# ---------------------------------------------------------------- helpers
def use(palette=None, pages=None, out=None):
    """Work on somebody else's pictures (--palette, --pages, --out). A palette brings its folder with it: cuts/ and
    cels/ are read there, its `pages` and `art` are relative to it, and out/ and prints/ are written there unless
    `out` names another folder."""
    global PAL, ROOT, CUTS, CELS, OUT, PRINTS
    if palette:
        f = Path(palette).expanduser().resolve()
        if not f.exists():
            raise SystemExit(f"no palette at {f}")
        PAL, ROOT = json.loads(f.read_text()), f.parent
        CUTS, CELS, OUT, PRINTS = ROOT / "cuts", ROOT / "cels", ROOT / "out", ROOT / "prints"
    if pages:
        PAL["pages"] = str(Path(pages).expanduser().resolve())
    if out:
        d = Path(out).expanduser().resolve()
        OUT, PRINTS = d / "out", d / "prints"


def paper_day():
    """The paper's colour by day: the palette's `cream` when it has one (amy-io's), else its ground. A palette need
    not have a colour called cream (sprites' lamp, 2026-11-25: its first build stopped on KeyError 'cream')."""
    return PAL["colors"].get("cream", PAL["ground"])["day"]


def hex2rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def lab(rgb):
    a = np.asarray(rgb, np.uint8).reshape(-1, 1, 3)
    return cv2.cvtColor(a, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)


def art_list():
    p = Path(PAL["art"]).expanduser()
    p = p if p.is_absolute() else (ROOT / p).resolve()
    return json.loads(p.read_text()) if p.exists() else {}


def load_cut(name):
    """A cut: the defaults, then what amy-io's src/art.json says of the picture (its shape, the widest it is shown,
    what it shows), then the cut file. Delivered at twice the widest shown."""
    c = dict(DEFAULTS)
    rec = art_list().get(name, {})
    c.update({"shape": rec.get("shape", "1/1"), "deliver": 2 * rec.get("max", 160), "shows": rec.get("shows", "")})
    c.update(json.loads((CUTS / f"{name}.json").read_text()))
    c["name"] = name
    return c


def page_path(page):
    src = Path(PAL["pages"]).expanduser()
    if not src.is_absolute():
        src = (ROOT / src).resolve()
    hits = sorted(src.glob(f"{page}-*.jpg")) or sorted(src.glob(f"{page}-*.png"))
    if not hits and (src / page).is_file():             # or the file by its own name
        hits = [src / page]
    if not hits:
        raise SystemExit(f"no board page {page} in {src}")
    return hits[0]


def read_page(page):
    """A page as RGB, and its paper when the page says what that is. A PNG with alpha (a generated picture, cut out
    already) is laid on the palette's ground, so the ground is the paper exactly and nothing has to be guessed from
    the page's edges. `pageScale` in the palette shrinks every page first: the knobs (`detail`, `speck`, a part's
    `underlap`) are in px of a drawing a few hundred px wide, and every number in a cut is in px of the page as
    shrunk."""
    f = page_path(page)
    img = cv2.imread(str(f), cv2.IMREAD_UNCHANGED if f.suffix.lower() == ".png" else cv2.IMREAD_COLOR)
    if img.dtype != np.uint8:
        img = (img / 257).astype(np.uint8)
    paper = None
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    elif img.shape[2] == 4:
        paper = hex2rgb(PAL["ground"]["day"])
        a = img[..., 3:].astype(np.float32) / 255
        img = (img[..., :3] * a + paper[::-1] * (1 - a)).round().astype(np.uint8)
    k = PAL.get("pageScale", 1)
    if k != 1:
        img = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB), paper


def deliver_size(c):
    w, h = (float(v) for v in c["shape"].split("/"))
    W = c["deliver"]
    return W, round(W * h / w)


def save(img, name, stage):
    d = OUT / "preview" / name
    d.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(d / f"{stage}.png"), img)


# ---------------------------------------------------------------- 1 cut
def stage_cut(c):
    """The crop, with the erase marks painted in, and the focus as a mask that turns and flips with it."""
    page, paper = read_page(c["page"])
    if paper is None:
        paper = np.median(np.concatenate([page[:12].reshape(-1, 3), page[-12:].reshape(-1, 3),
                                          page[:, :12].reshape(-1, 3), page[:, -12:].reshape(-1, 3)]), 0)
    page = page.copy()
    for e in c["erase"]:
        paint(page, e, paper, c)
    x, y, w, h = c["rect"]
    x0, y0 = max(0, x), max(0, y)
    crop = page[y0:y + h, x0:x + w].copy()
    focus = None
    if c["focus"]:
        focus = np.zeros(crop.shape[:2], np.uint8)
        fx, fy, fw, fh = c["focus"]
        focus[max(0, fy - y0):fy - y0 + fh, max(0, fx - x0):fx - x0 + fw] = 255
    if c["rotate"]:
        hh, ww = crop.shape[:2]
        M = cv2.getRotationMatrix2D((ww / 2, hh / 2), c["rotate"], 1)
        cos, sin = abs(M[0, 0]), abs(M[0, 1])
        nw, nh = int(hh * sin + ww * cos), int(hh * cos + ww * sin)
        M[0, 2] += nw / 2 - ww / 2
        M[1, 2] += nh / 2 - hh / 2
        crop = cv2.warpAffine(crop, M, (nw, nh), flags=cv2.INTER_CUBIC, borderValue=paper.tolist())
        if focus is not None:
            focus = cv2.warpAffine(focus, M, (nw, nh), flags=cv2.INTER_NEAREST)
    if c["flip"]:
        axis = 0 if c["flip"] == "vertical" else 1
        crop = np.flip(crop, axis).copy()
        if focus is not None:
            focus = np.flip(focus, axis).copy()
    save(cv2.cvtColor(crop, cv2.COLOR_RGB2BGR), c["name"], "1-cut")
    return crop, paper, focus


def paint(page, e, paper, c):
    """One erase mark, in page px: [x, y, w, h] or [x, y, w, h, colour], or {"circle": [cx, cy, r]},
    {"poly": [[x, y], ...]}, {"line": [x0, y0, x1, y1], "width": 3}, each with an optional "color". The colour is
    a palette name (painted as it is on the boards, so the vote reads it as that colour) or the paper."""
    if isinstance(e, list):
        e = {"rect": e[:4], "color": e[4] if len(e) > 4 else None}
    col = paper if not e.get("color") else hex2rgb(PAL["colors"][e["color"]]["board"])
    col = tuple(int(v) for v in col)
    if "rect" in e:
        x, y, w, h = e["rect"]
        page[max(0, y):y + h, max(0, x):x + w] = col
    elif "circle" in e:
        cx, cy, r = e["circle"]
        cv2.circle(page, (int(cx), int(cy)), int(r), col, -1, lineType=cv2.LINE_AA)
    elif "poly" in e:
        cv2.fillPoly(page, [np.array(e["poly"], np.int32)], col, lineType=cv2.LINE_AA)
    elif "line" in e:
        x0, y0, x1, y1 = e["line"]
        cv2.line(page, (int(x0), int(y0)), (int(x1), int(y1)), col, int(e.get("width", 3)), lineType=cv2.LINE_AA)


# ---------------------------------------------------------------- 2 separate
def stage_separate(c, crop, paper):
    """Labels: 0 = paper (ground), 1.. = c['colors'] in order."""
    names = c["colors"]
    smooth = cv2.bilateralFilter(crop, 5, 30, 5)
    px = lab(smooth.reshape(-1, 3))
    k = c["k"] or len(names) + 3
    cv2.setRNGSeed(0)   # the same picture every build, whatever was built before it
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5)
    _, lbl, cen = cv2.kmeans(px, k, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    board = {n: c.get("protos", {}).get(n, PAL["colors"][n]["board"]) for n in names}
    protos = lab(np.stack([paper] + [hex2rgb(board[n]) for n in names]))
    # a cluster goes to the nearest named colour; lightness counts for less than hue (the boards are washed)
    wgt = np.array([0.6, 1.0, 1.0], np.float32)
    dist = np.linalg.norm((cen[:, None, :] - protos[None]) * wgt, axis=2)
    to = dist.argmin(1)
    labels = to[lbl.ravel()].reshape(crop.shape[:2])
    return labels


# ---------------------------------------------------------------- 3 simplify
def vote(labels, n, sigma, ink_idx, ink_w):
    """Each pixel takes the colour most of its neighbourhood has (a Gaussian-weighted vote), at UP x."""
    H, W = labels.shape
    votes = []
    for i in range(n):
        m = (labels == i).astype(np.float32)
        m = cv2.resize(m, (W * UP, H * UP), interpolation=cv2.INTER_CUBIC)
        if sigma > 0:
            m = cv2.GaussianBlur(m, (0, 0), sigma * UP)
        if i == ink_idx:
            m *= ink_w
        votes.append(m)
    return np.argmax(np.stack(votes), 0).astype(np.int32)


def despeck(lab_, n, area):
    """Islands and pinholes under `area` (UP x px) take the colour around them."""
    out = lab_.copy()
    for _ in range(2):
        for i in range(n):
            m = (out == i).astype(np.uint8)
            cnt, comp, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
            for j in range(1, cnt):
                if st[j, 4] >= area:
                    continue
                x, y, w, h = st[j, :4]
                sl = (slice(max(0, y - 2), y + h + 2), slice(max(0, x - 2), x + w + 2))
                blob = comp[sl] == j
                ring = cv2.dilate(blob.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~blob
                vals = out[sl][ring]
                vals = vals[vals != i]
                if len(vals):
                    out[sl][blob] = np.bincount(vals).argmax()
    return out


def stage_simplify(c, labels, focus):
    n = len(c["colors"]) + 1
    ink_idx = c["colors"].index("ink") + 1 if "ink" in c["colors"] else -1
    lab_ = vote(labels, n, c["detail"], ink_idx, c["inkWeight"])
    lab_ = despeck(lab_, n, c["speck"] * UP * UP)
    # the subject: everything not paper; keep the parts that matter
    subj = (lab_ > 0).astype(np.uint8)
    cnt, comp, st, _ = cv2.connectedComponentsWithStats(subj, connectivity=8)
    if cnt > 1:
        big = st[1:, 4].max()
        keep = np.zeros(cnt, bool)
        for j in range(1, cnt):
            if st[j, 4] >= c["keep"] * big:
                keep[j] = True
        if focus is not None:
            fm = cv2.resize(focus, (comp.shape[1], comp.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
            ids = np.unique(comp[fm])
            keep[:] = False
            keep[ids[ids > 0]] = True
        lab_[~keep[comp]] = 0
    # paper inside the subject (holes) is not the ground
    ground = np.zeros_like(lab_, np.uint8)
    paper = (lab_ == 0).astype(np.uint8)
    cnt, comp, st, _ = cv2.connectedComponentsWithStats(paper, connectivity=4)
    H, W = lab_.shape
    edge = set(np.unique(np.r_[comp[0], comp[-1], comp[:, 0], comp[:, -1]]).tolist())
    for j in range(1, cnt):
        if j in edge:
            ground[comp == j] = 1
    holes = (lab_ == 0) & (ground == 0)
    c["_clipped"] = [side for side, v in (("top", lab_[:UP * 2]), ("bottom", lab_[-UP * 2:]),
                                         ("left", lab_[:, :UP * 2]), ("right", lab_[:, -UP * 2:])) if (v > 0).mean() > 0.02]
    # preview
    rgb = np.zeros((H, W, 3), np.uint8)
    rgb[:] = hex2rgb(paper_day())
    for i, nm in enumerate(c["colors"], 1):
        rgb[lab_ == i] = hex2rgb(PAL["colors"][nm]["day"])
    if c["holes"] != "clear":
        rgb[holes] = hex2rgb(PAL["colors"][c["holes"]]["day"])
    small = cv2.resize(rgb, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    save(cv2.cvtColor(small, cv2.COLOR_RGB2BGR), c["name"], "3-simple")
    return lab_, holes


# ---------------------------------------------------------------- 4 trace
def contours_of(mask):
    """Outer edges and holes of a mask, as point arrays (UP x px). Holes come back too: paths use even-odd."""
    m = (mask > 0).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    return [cc[:, 0, :].astype(np.float64) + 0.5 for cc in cs if len(cc) >= 8]


def stage_trace(c, lab_, holes):
    """One mask a colour, in paint order (lightest fill first, ink last). A fill reaches a little under any darker
    colour drawn over it, so no ground shows along the seams."""
    order = sorted(range(1, len(c["colors"]) + 1), key=lambda i: PAL["colors"][c["colors"][i - 1]]["z"])
    layers = []
    over = np.zeros(lab_.shape, bool)
    tuck = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * UP + 1, 2 * UP + 1))
    later = {}
    for pos, i in enumerate(order):
        later[i] = np.isin(lab_, order[pos + 1:])
    for i in order:
        m = lab_ == i
        grown = cv2.dilate(m.astype(np.uint8), tuck).astype(bool) & later[i]
        layers.append((c["colors"][i - 1], m | grown))
    if c["holes"] != "clear" and holes.any():
        layers.insert(0, (c["holes"], cv2.dilate(holes.astype(np.uint8), tuck).astype(bool) & (lab_ > 0) | holes))
    return layers


# ---------------------------------------------------------------- 5 fit + 6 write
def placement(c, layers, W, H):
    ys, xs = np.where(np.any([m for _, m in layers], axis=0))
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    if c["box"]:
        bx, by, bw, bh = c["box"]
    else:
        p = c["pad"] * min(W, H)
        bx, by, bw, bh = p, p, W - 2 * p, H - 2 * p
    s = min(bw / (x1 - x0), bh / (y1 - y0))
    dx = bx + (bw - (x1 - x0) * s) / 2 - x0 * s
    if c["align"] == "bottom":
        dy = by + bh - (y1 - y0) * s - y0 * s
    else:
        dy = by + (bh - (y1 - y0) * s) / 2 - y0 * s
    return s, dx, dy


def fit_layers(c, layers, s, dx, dy):
    """Smooth and fit each colour's contours in the canvas, where the tolerance is measured."""
    out = []
    stats: dict = {}
    k = max(2, int(round(1.2 * UP)))     # a little over a source pixel of smoothing
    for name, m in layers:
        cs = []
        for pts in contours_of(m):
            pts = fit.smooth(pts, k)
            pts = pts * s + np.array([dx, dy])          # into the canvas
            area = abs(cv2.contourArea(pts.astype(np.float32)))
            if area < 2.0:
                continue
            got = fit.contour(pts, c["tol"], step=0.5, stats=stats)
            if got:
                cs.append(got)
        out.append((name, cs))
    return out, stats


def extras_svg(c, night, W, H, z):
    """Procedural marks: a hand-drawn rule, a tapered pencil line. Seeded, so a rebuild draws the same line."""
    parts = []
    for e in c["extras"]:
        if (e.get("z", 1) < 0) != (z < 0):
            continue
        col = PAL["colors"][e.get("color", "ink")]["night" if night else "day"]
        if e["type"] == "rule":
            parts.append(f'<path fill="{col}" d="{taper(e, rng=np.random.default_rng(e.get("seed", 7)))}"/>')
        elif e["type"] == "circle":
            parts.append(f'<circle cx="{e["cx"]}" cy="{e["cy"]}" r="{e["r"]}" fill="{col}"/>')
    return "".join(parts)


def taper(e, rng):
    """A filled stroke from (x0, y0) to (x1, y1): wavering a little, `w0` thick at its start, `w1` at its end."""
    x0, y0, x1, y1 = e["x0"], e["y0"], e["x1"], e["y1"]
    w0, w1 = e.get("w0", 4), e.get("w1", 2)
    wob = e.get("wobble", 1.5)
    n = max(6, int(math.hypot(x1 - x0, y1 - y0) / 24))
    t = np.linspace(0, 1, n + 1)
    phase = rng.uniform(0, 6.28, 3)
    off = wob * (np.sin(t * 6.1 + phase[0]) * 0.6 + np.sin(t * 13.7 + phase[1]) * 0.3 + np.sin(t * 2.3 + phase[2]) * 0.4)
    L = math.hypot(x1 - x0, y1 - y0) or 1
    nx, ny = -(y1 - y0) / L, (x1 - x0) / L        # the normal: the wobble and the width go across the line
    xs = x0 + (x1 - x0) * t + nx * off
    ys = y0 + (y1 - y0) * t + ny * off
    ws = (w0 + (w1 - w0) * t) / 2
    ws[0] *= 0.55
    ws[-1] *= 0.45            # the pencil lifts at the end
    top = [(xs[i] + nx * ws[i], ys[i] + ny * ws[i]) for i in range(n + 1)]
    bot = [(xs[i] - nx * ws[i], ys[i] - ny * ws[i]) for i in range(n, -1, -1)]
    pts = np.array(top + bot)
    got = fit.contour(pts, 0.6, step=1.0, stats={})
    return write.path([got])


def stage_write(c, fitted, W, H, night):
    key = "night" if night else "day"
    body = []
    if c["frame"] == "circle":
        r = min(W, H) / 2 - 1
        body.append(f'<circle cx="{W / 2:g}" cy="{H / 2:g}" r="{r:g}" fill="{PAL["colors"][c["frameFill"]][key]}"/>')
    body.append(extras_svg(c, night, W, H, -1))
    for name, cs in fitted:
        d = write.path(cs)
        if d:
            body.append(f'<path fill="{PAL["colors"][name][key]}" fill-rule="evenodd" d="{d}"/>')
    body.append(extras_svg(c, night, W, H, 1))
    inner = "".join(body)
    if c["frame"] == "circle":
        r = min(W, H) / 2 - 1
        inner = (f'<clipPath id="f"><circle cx="{W / 2:g}" cy="{H / 2:g}" r="{r:g}"/></clipPath>'
                 f'<g clip-path="url(#f)">{inner}</g>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{inner}</svg>\n'


# ---------------------------------------------------------------- 7 check
def render(svg, W, bg):
    import cairosvg
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=int(W), background_color=bg)
    return cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)


def build(name):
    c = load_cut(name)
    W, H = deliver_size(c)
    if c.get("page"):
        crop, paper, focus = stage_cut(c)
        labels = stage_separate(c, crop, paper)
        lab_, holes = stage_simplify(c, labels, focus)
        layers = stage_trace(c, lab_, holes)
        s, dx, dy = placement(c, layers, W, H)
        fitted, stats = fit_layers(c, layers, s, dx, dy)
    else:
        fitted, stats, lab_ = [], {}, None
    day = stage_write(c, fitted, W, H, night=False)
    night = stage_write(c, fitted, W, H, night=True)
    # grow the tolerance until the print fits the budget
    while len(day.encode()) > BUDGET and c["tol"] < 6:
        c["tol"] = round(c["tol"] * 1.4, 2)
        fitted, stats = fit_layers(c, layers, s, dx, dy)
        day = stage_write(c, fitted, W, H, night=False)
        night = stage_write(c, fitted, W, H, night=True)
    (PRINTS).mkdir(parents=True, exist_ok=True)
    (PRINTS / f"{name}.svg").write_text(day)
    (PRINTS / f"{name}-night.svg").write_text(night)
    d_img = render(day, W, paper_day())
    n_img = render(night, W, PAL["ground"]["night"])
    save(d_img, name, "6-day")
    save(n_img, name, "6-night")
    info = dict(name=name, bytes=len(day.encode()), night_bytes=len(night.encode()), size=[W, H], tol=c["tol"],
                segments=stats, colors=c["colors"], source=f'p{c.get("page")} {c.get("rect")}')
    # how close is the print to the simplified stage (the subject's silhouette)
    if lab_ is not None:
        sil_svg = stage_write({**c, "frame": None, "extras": []}, [(n_, cs) for n_, cs in fitted], W, H, night=False)
        a = render(sil_svg, W, "#ffffff")
        printed = (cv2.cvtColor(a, cv2.COLOR_BGR2GRAY) < 245)
        ref = np.zeros((H, W), np.uint8)
        sub = ((lab_ > 0) | (holes if c["holes"] != "clear" else False)).astype(np.uint8) * 255
        Hs, Ws = sub.shape
        Mx = np.float32([[s, 0, dx], [0, s, dy]])
        ref = cv2.warpAffine(sub, Mx, (W, H), flags=cv2.INTER_AREA) > 127
        inter = (printed & ref).sum()
        uni = (printed | ref).sum()
        info["iou"] = round(float(inter / max(1, uni)), 3)
    (OUT / "preview" / name / "info.json").write_text(json.dumps(info, indent=1))
    info["clipped"] = c.get("_clipped", [])
    flag = "" if info["bytes"] <= BUDGET else "  OVER BUDGET"
    if info["clipped"]:
        flag += "  subject runs off the crop: " + ",".join(info["clipped"])
    review(name)
    print(f'{name:22s} {info["bytes"]:6d} B  tol {c["tol"]:<4}  iou {info.get("iou", "-")}  {stats}{flag}')
    return info


# ---------------------------------------------------------------- review, grid
def review(name):
    """out/preview/<name>/review.png: the stages side by side, one image to look at."""
    p = OUT / "preview" / name
    ims = [cv2.imread(str(p / f)) for f in ("1-cut.png", "3-simple.png", "6-day.png", "6-night.png") if (p / f).exists()]
    h = 260
    ims = [cv2.resize(i, (max(1, int(i.shape[1] * h / i.shape[0])), h), interpolation=cv2.INTER_AREA) for i in ims]
    gap = np.full((h, 8, 3), 255, np.uint8)
    row = ims[0]
    for i in ims[1:]:
        row = np.hstack([row, gap, i])
    cv2.imwrite(str(p / "review.png"), row)


def grid(page, x, y, w, h, step=20):
    """out/grid-<page>-<x>-<y>.png: a region of a board page, doubled, with page coordinates every `step` px."""
    img = cv2.cvtColor(read_page(page)[0], cv2.COLOR_RGB2BGR)
    H, W = img.shape[:2]
    x, y = max(0, x), max(0, y)
    w, h = min(w, W - x), min(h, H - y)
    sub = cv2.resize(img[y:y + h, x:x + w], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    for gx in range((x // step + 1) * step, x + w, step):
        major = gx % 100 == 0
        cv2.line(sub, ((gx - x) * 2, 0), ((gx - x) * 2, h * 2), (255, 0, 255) if major else (230, 170, 230), 1)
        cv2.putText(sub, str(gx), ((gx - x) * 2 + 2, 11), cv2.FONT_HERSHEY_SIMPLEX, 0.33, (200, 0, 200), 1)
    for gy in range((y // step + 1) * step, y + h, step):
        major = gy % 100 == 0
        cv2.line(sub, (0, (gy - y) * 2), (w * 2, (gy - y) * 2), (255, 0, 255) if major else (230, 170, 230), 1)
        cv2.putText(sub, str(gy), (2, (gy - y) * 2 - 2), cv2.FONT_HERSHEY_SIMPLEX, 0.33, (200, 0, 200), 1)
    out = OUT / f"grid-{page}-{x}-{y}.png"
    out.parent.mkdir(parents=True, exist_ok=True)      # cv2.imwrite writes nothing, and says nothing, with no folder
    cv2.imwrite(str(out), sub)
    print(out)


# ---------------------------------------------------------------- sheet
def sheet():
    """sheet.html (kept in the repo): every picture's board cut, its flat colours and the two prints, then the Cel
    Engine characters. The stage images are small JPEGs in sheet/, the prints are linked from prints/."""
    SH = HERE / "sheet"
    SH.mkdir(exist_ok=True)
    for old in SH.glob("*.jpg"):
        old.unlink()

    def jpg(src, dst, width=360):
        if not src.exists():
            return None
        im = cv2.imread(str(src))
        if im.shape[1] > width:
            im = cv2.resize(im, (width, int(im.shape[0] * width / im.shape[1])), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(SH / dst), im, [cv2.IMWRITE_JPEG_QUALITY, 80])
        return f"sheet/{dst}"

    fig = lambda src, cap, cls="": (f'<figure class="{cls}"><img src="{src}" alt="" loading="lazy"><figcaption>{cap}</figcaption></figure>'
                                    if src else f'<figure class="{cls}"><div class="none">drawn by code</div><figcaption>{cap}</figcaption></figure>')
    rows, total, n = [], 0, 0
    for f in sorted(CUTS.glob("*.json")):
        name = f.stem
        c = load_cut(name)
        p = OUT / "preview" / name
        if not (p / "info.json").exists():
            continue
        info = json.loads((p / "info.json").read_text())
        total += info["bytes"] + info["night_bytes"]
        n += 1
        cut = jpg(p / "1-cut.png", f"{name}-cut.jpg")
        flat = jpg(p / "3-simple.png", f"{name}-flat.jpg")
        rows.append(f'''<section id="{name}"><h2>{name}</h2><p class="what">{c.get("shows", "")}</p>
<div class="row">{fig(cut, "1 the cut")}{fig(flat, "3 flat colours")}{fig(f"prints/{name}.svg", f"day, {info['bytes']:,} B", "day")}{fig(f"prints/{name}-night.svg", f"night, {info['night_bytes']:,} B", "night")}</div>
<p class="meta">{info["size"][0]}&times;{info["size"][1]} &middot; {", ".join(info["colors"])} &middot; IoU {info.get("iou", "-")} &middot; {info["segments"]} &middot; {info["source"]}</p></section>''')
    cels = []
    for f in sorted(CELS.glob("*.json")):
        name = f.stem
        figs = []
        for p in sorted((OUT / "preview").glob(f"cel-{name}-*")):
            rig = p.name.split("-", 2)[2]
            figs.append(fig(jpg(p / "1-cut.png", f"cel-{name}-{rig}-cut.jpg"), f"{rig}: the cut"))
            figs.append(fig(jpg(p / "7-rig.png", f"cel-{name}-{rig}-rig.jpg"), f"{rig}: the rig, every node shown", "day"))
        cels.append(f'''<section id="cel-{name}"><h2>{name}.cel.json</h2><p class="what">{json.loads(f.read_text()).get("_", "")}</p>
<div class="row">{"".join(figs)}</div><p class="meta">See it move: <a href="../../docs/cel-engine/index.html">docs/cel-engine</a></p></section>''')
    html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Amy Art Sheet</title><style>
:root{{--bg:#f4ede1;--fg:#1e1c19;--muted:#625b52;--line:#d8cfbf;--link:#a9533a}}
@media (prefers-color-scheme:dark){{:root:not([data-theme=light]){{--bg:#1e1c19;--fg:#f4ede1;--muted:#ada498;--line:#3c3833;--link:#f0937a}}}}
:root[data-theme=dark]{{--bg:#1e1c19;--fg:#f4ede1;--muted:#ada498;--line:#3c3833;--link:#f0937a}}
*{{box-sizing:border-box}}body{{margin:0;padding:24px 16px;background:var(--bg);color:var(--fg);font:15px/1.5 Georgia,serif}}
main{{max-width:1100px;margin:auto}}h1{{font-size:26px;margin:0 0 6px}}h2{{font:600 15px ui-monospace,monospace;margin:0}}
a{{color:var(--link)}}nav{{font:13px ui-monospace,monospace;color:var(--muted);margin:10px 0 4px;line-height:1.9}}
nav a{{margin-right:10px;white-space:nowrap}}h1+p,.what{{color:var(--muted);margin:2px 0 10px}}
section{{border-top:1px solid var(--line);padding:18px 0}}
.row{{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;align-items:end}}
figure{{margin:0}}figure img,.none{{display:block;width:100%;height:auto;max-height:240px;object-fit:contain;border-radius:6px;background:#fff}}
.none{{height:80px;display:grid;place-items:center;font:12px ui-monospace,monospace;color:#625b52;background:#f4ede1}}
.day img{{background:#f4ede1}}.night img{{background:#1e1c19}}
figcaption{{font:12px ui-monospace,monospace;color:var(--muted);margin-top:4px}}
.meta{{font:12px ui-monospace,monospace;color:var(--muted);margin:8px 0 0;overflow-wrap:anywhere}}
h3{{font-size:20px;margin:28px 0 0}}
</style></head><body><main><h1>Amy.io art, from the boards</h1>
<p>{n} pictures cut from the seven sketchbook boards by <code>tools/artkit</code>, {total / 1024:.0f} KB for all {2 * n} prints. Each: the cut from its board, the flat colours, then the SVG as it ships on Cream and on Night. Where a brief and the drawing part, <a href="SOURCES.md">SOURCES.md</a> says so.</p>
<nav>{" ".join(f'<a href="#{f.stem}">{f.stem}</a>' for f in sorted(CUTS.glob("*.json")))} <a href="#characters">characters</a></nav>
{"".join(rows)}
<h3 id="characters">Characters for the Cel Engine</h3>
{"".join(cels)}
</main></body></html>'''
    (HERE / "sheet.html").write_text(html)
    print("wrote", HERE / "sheet.html", n, "pictures,", len(cels), "characters")


# ---------------------------------------------------------------- install
def install(amy):
    """Copy the prints into amy-io and mark them drawn in src/art.json; then run its placeholder script."""
    amy = Path(amy).expanduser()
    art_json = amy / "src" / "art.json"
    art = json.loads(art_json.read_text())
    dest = amy / "public" / "art"
    n = 0
    for f in sorted(CUTS.glob("*.json")):
        name = f.stem
        day, night = PRINTS / f"{name}.svg", PRINTS / f"{name}-night.svg"
        if name not in art or not day.exists():
            continue
        shutil.copy(day, dest / day.name)
        shutil.copy(night, dest / night.name)
        art[name]["file"] = f"/art/{day.name}"
        art[name]["night"] = f"/art/{night.name}"
        n += 1
    art_json.write_text(json.dumps(art, indent=1, ensure_ascii=False) + "\n")
    print(f"installed {n} pictures into {dest}; now run: python3 scripts/art-placeholders.py (in {amy})")


def main():
    args = sys.argv[1:]
    opts = {}
    for flag in ("--palette", "--pages", "--out"):      # anywhere on the line, each with its value
        if flag in args:
            i = args.index(flag)
            if i + 1 >= len(args):
                raise SystemExit(f"{flag} needs a value")
            opts[flag[2:]] = args[i + 1]
            del args[i:i + 2]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    use(**opts)
    cmd, rest = args[0], args[1:]
    if cmd == "build":
        names = rest or sorted(f.stem for f in CUTS.glob("*.json"))
        bad = [i for i in (build(n) for n in names) if i["bytes"] > BUDGET]
        if bad:
            raise SystemExit(f"{len(bad)} over the {BUDGET} B budget")
    elif cmd == "cel":
        import cel
        for n in rest or sorted(f.stem for f in CELS.glob("*.json")):
            print(n)
            cel.pack(n)
    elif cmd == "grid":
        grid(rest[0], *(int(v) for v in rest[1:5]), *(int(v) for v in rest[5:6]))
    elif cmd == "sheet":
        sheet()
    elif cmd == "install":
        install(rest[0] if rest else "~/projects/amy-io")
    else:
        raise SystemExit(f"unknown command {cmd}")


if __name__ == "__main__":
    # run as a script this file is `__main__`, and cel.py's `import artkit` would load a second copy with its own
    # palette and folders; so the one named `artkit` does the work, and the options reach everything
    import artkit
    artkit.main()
