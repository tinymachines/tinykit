"""cel.py: a character for the Cel Engine (docs/cel-engine), cut from the boards like any other picture.

    python3 artkit.py cel oriole          # cels/oriole.json -> the engine's oriole.cel.json, and a preview

A character spec (cels/<name>.json) has one entry a rig. A rig is a cut (the same fields as cuts/*.json) plus:

  parts   [{id, poly, pivot, parent, z}]: page px. Every pixel of the drawing goes to the first part whose polygon
          holds it (list order is priority; the last part, with no poly, takes the rest). Then each part grows
          `underlap` px (default 3) under its neighbours, so a joint that turns never opens a gap. A part with
          `skip` takes its pixels and is not drawn (the head, where another layer draws it).
  layers  {name: {erase, ...}}: copies of the page, for what one picture cannot show. A leg that turns shows what
          is under it, and in one picture nothing is: so the body is cut from a copy where the leg is painted out.
          A layer is the rig's cut with its own `erase` marks added and any knob changed (not page, rect, rotate or
          flip: every copy is the same place). A part names its copy (`layer`); the parts of one copy share its
          pixels as above, and what none of them takes is left out. All the copies are fitted to one canvas.
  eye     {id, parent, at, r}: drawn as geometry (a cream disc and an ink pupil), so `blink` can squash it.
  poses   [{from, id, frames: {name: {rotate, sx, sy}}}]: copies of a part turned and squashed about its pivot,
          one node a frame (the engine's mask cycles them).
  copies  [{from, rename: {id: id}, shift: [dx, dy], parent, z}]: a part and the parts under it drawn a second
          time, renamed and moved (canvas units): the far leg of a picture that shows only the near one. Every
          part copied is in `rename`; `parent` and `z` place the copy's top part (no parent: on the root).
  width   canvas units the drawing is fitted across; `scale` at the top turns units into screen px.

Everything else in the character file (links, cels, paths, states, masks, initial) is behaviour, kept in the spec or
read from `behaviour` (another .cel.json), and copied through untouched.
"""
import json
import cv2
import numpy as np

import artkit as K
import write

UNDERLAP = 3      # page px


def page_to_lab(c, pts, shape):
    """Page px to the label map's px (UP x the crop), mirrored when the cut is flipped."""
    x0, y0 = max(0, c["rect"][0]), max(0, c["rect"][1])
    H, W = shape
    out = []
    for x, y in pts:
        lx, ly = (x - x0) * K.UP, (y - y0) * K.UP
        if c.get("flip"):
            lx = W - lx
        out.append((lx, ly))
    return out


def rig(spec_name, rname, r):
    c = dict(K.DEFAULTS)
    c.update({k: v for k, v in r.items() if k in K.DEFAULTS or k in ("page", "rect", "protos")})
    c["name"] = f"cel-{spec_name}-{rname}"
    if c.get("rotate"):
        raise SystemExit("a rig cannot be rotated (its pivots are page px); turn it in the engine instead")
    parts = r["parts"]

    # the copies of the page the parts are cut from: the rig's own (None) and each named layer
    cuts = {None: c}
    for lname, over in r.get("layers", {}).items():
        bad = [k for k in over if k in ("page", "rect", "rotate", "flip") or k not in (*K.DEFAULTS, "protos")]
        if bad:
            raise SystemExit(f"layer {lname} of rig {rname} cannot set {', '.join(bad)}")
        cuts[lname] = {**c, **over, "erase": c["erase"] + over.get("erase", []), "name": f'{c["name"]}-{lname}'}
    lost = [p["id"] for p in parts if p.get("layer") not in cuts]
    if lost:
        raise SystemExit(f"rig {rname}: {', '.join(lost)} name a layer the rig has not got")
    maps = {}
    for lname, cl in cuts.items():
        if any(p.get("layer") == lname for p in parts):
            crop, paper, focus = K.stage_cut(cl)
            maps[lname] = K.stage_simplify(cl, K.stage_separate(cl, crop, paper), focus)    # (labels, holes)
    H, W = next(iter(maps.values()))[0].shape
    sil = np.zeros((H, W), bool)                # every copy's drawing together: what the canvas is fitted to
    for lab_, _ in maps.values():
        sil |= lab_ > 0

    # which part each pixel of its copy belongs to
    owner = {lname: np.full((H, W), -1, np.int32) for lname in maps}
    for i, p in enumerate(parts):
        m = np.zeros((H, W), np.uint8)
        if p.get("poly"):
            cv2.fillPoly(m, [np.array(page_to_lab(c, p["poly"], (H, W)), np.int32)], 1)
        else:
            m[:] = 1
        own = owner[p.get("layer")]
        own[(own < 0) & (m > 0) & (maps[p.get("layer")][0] > 0)] = i

    # the canvas: the whole drawing fitted across `width` units
    Wc = r.get("width", 600)
    ys, xs = np.where(sil)
    bw, bh = xs.max() + 1 - xs.min(), ys.max() + 1 - ys.min()
    pad = 0.04 * Wc
    s = (Wc - 2 * pad) / bw
    Hc = round(bh * s + 2 * pad)
    dx, dy = pad - xs.min() * s, pad - ys.min() * s
    to_canvas = lambda pt: (pt[0] * s + dx, pt[1] * s + dy)

    nodes = {}
    stats = {}
    for i, p in enumerate(parts):
        if p.get("skip"):
            continue
        cl, (lab_, holes) = cuts[p.get("layer")], maps[p.get("layer")]
        own = owner[p.get("layer")] == i
        u = p.get("underlap", UNDERLAP)
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * u * K.UP + 1,) * 2)
        grown = (cv2.dilate(own.astype(np.uint8), k) > 0) & (lab_ > 0)
        lab_p = np.where(grown, lab_, 0)
        traced = K.stage_trace(cl, lab_p, holes & grown)
        fitted, st = K.fit_layers(cl, traced, s, dx, dy)
        for kk, v in st.items():
            stats[kk] = stats.get(kk, 0) + v
        body = "".join(f'<path fill="{K.PAL["colors"][name]["day"]}" fill-rule="evenodd" d="{write.path(cs)}"/>'
                       for name, cs in fitted if cs)
        pv = to_canvas(page_to_lab(c, [p["pivot"]], (H, W))[0])
        nodes[p["id"]] = dict(body=body, pivot=pv, parent=p.get("parent"), z=p.get("z", i))

    if r.get("eye"):
        e = r["eye"]
        cx, cy = to_canvas(page_to_lab(c, [e["at"]], (H, W))[0])
        rr = e["r"] * K.UP * s
        ink = K.PAL["colors"]["ink"]["day"]
        nodes[e["id"]] = dict(body=f'<circle cx="{round(cx)}" cy="{round(cy)}" r="{round(rr)}" fill="{K.PAL["colors"]["cream"]["day"]}"/>'
                                   f'<circle cx="{round(cx + rr * 0.15)}" cy="{round(cy)}" r="{max(1, round(rr * 0.5))}" fill="{ink}"/>',
                              pivot=(cx, cy), parent=e.get("parent"), z=e.get("z", 99))

    for pose in r.get("poses", []):
        src = nodes.pop(pose["from"])
        px, py = src["pivot"]
        for frame, t in pose["frames"].items():
            tf = (f'translate({px:.0f} {py:.0f}) rotate({t.get("rotate", 0)}) '
                  f'scale({t.get("sx", 1)} {t.get("sy", 1)}) translate({-px:.0f} {-py:.0f})')
            nodes[pose["id"].format(frame=frame)] = dict(body=f'<g transform="{tf}">{src["body"]}</g>', pivot=src["pivot"],
                                                         parent=src["parent"], z=src["z"] + t.get("dz", 0))

    for cp in r.get("copies", []):
        ren, (mx, my) = cp["rename"], cp.get("shift", [0, 0])
        for old, new in ren.items():
            src, top = nodes[old], old == cp["from"]
            nodes[new] = dict(body=f'<g transform="translate({mx} {my})">{src["body"]}</g>',
                              pivot=(src["pivot"][0] + mx, src["pivot"][1] + my),
                              parent=cp.get("parent") if top else ren.get(src["parent"], src["parent"]),
                              z=cp.get("z", src["z"]) if top else src["z"])

    def emit(nid):
        n = nodes[nid]
        kids = sorted((k_ for k_, v in nodes.items() if v["parent"] == nid), key=lambda k_: nodes[k_]["z"])
        px, py = n["pivot"]
        return f'<g id="{nid}" data-pivot="{px:.0f} {py:.0f}">{n["body"]}{"".join(emit(k_) for k_ in kids)}</g>'

    roots = sorted((k_ for k_, v in nodes.items() if not v["parent"] or v["parent"] not in nodes), key=lambda k_: nodes[k_]["z"])
    svg = "\n".join(emit(k_) for k_ in roots)
    out = {"origin": [round(Wc / 2), round(Hc / 2)], "svg": svg}
    if r.get("feet") == "bottom":
        out["feet"] = round(Hc - pad)
    return out, (Wc, Hc), stats


def pack(name):
    spec = json.loads((K.CELS / f"{name}.json").read_text())
    beh = {}
    if spec.get("behaviour"):
        beh = json.loads((K.ROOT / spec["behaviour"]).read_text())
    out = {k: beh[k] for k in ("name", "version", "author", "scale", "radius", "facing", "edgeWidth", "links", "cels",
                                "paths", "states", "masks", "initial") if k in beh}
    out.update({k: v for k, v in spec.items() if k not in ("rigs", "behaviour", "out", "preview")})
    out["ink"] = K.PAL["colors"]["ink"]["day"]
    out["rigs"] = {}
    sizes = {}
    for rname, r in spec["rigs"].items():
        got, size, stats = rig(name, rname, r)
        out["rigs"][rname] = got
        sizes[rname] = size
        print(f"  rig {rname:7s} {size[0]}x{size[1]} units, {len(got['svg']):6d} chars, {stats}")
    # `out` in a spec is beside the spec's project, or under --out's folder when one was given
    dest = (K.PRINTS.parent / spec.get("out", f"prints/{name}.cel.json")).resolve()
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {dest} ({dest.stat().st_size:,} B)")
    # a still of every rig, all nodes shown, for review
    for rname, r in out["rigs"].items():
        W, H = sizes[rname]
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{r["svg"]}</svg>'
        K.save(K.render(svg, W, K.PAL["ground"]["day"]), f"cel-{name}-{rname}", "7-rig")
    return dest
