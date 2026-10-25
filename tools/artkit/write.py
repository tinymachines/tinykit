"""write.py: fitted contours as one SVG path string, in whole numbers, in its shortest plain form.

Every point is rounded to a whole number in the picture's own canvas first (so nothing drifts), then each subpath
keeps an absolute M and the rest goes relative. A segment that rounds to nothing is dropped. The separators are the
fewest the grammar allows, except inside an arc, where every number keeps its space (some parsers trip on packed
arc flags).
"""


def _num(v: int, prev: str) -> str:
    s = str(v)
    if prev and (prev[-1].isdigit()) and not s.startswith("-"):
        return " " + s
    return s


def path(contours: list, scale: float = 1.0, dx: float = 0.0, dy: float = 0.0) -> str:
    out: list[str] = []
    for start, segs in contours:
        X = lambda v: int(round(v * scale + dx))
        Y = lambda v: int(round(v * scale + dy))
        x0, y0 = X(start[0]), Y(start[1])
        s = f"M{x0}" + _num(y0, f"M{x0}")
        x, y = x0, y0
        last = "M"
        body = 0
        for seg in segs:
            k = seg[0]
            if k == "L":
                nx, ny = X(seg[1]), Y(seg[2])
                if (nx, ny) == (x, y):
                    continue
                vals = [nx - x, ny - y]
                letter = "l"
            elif k == "A":
                nx, ny = X(seg[4]), Y(seg[5])
                if (nx, ny) == (x, y):
                    continue
                r = max(1, int(round(seg[1] * scale)))
                chord = ((nx - x) ** 2 + (ny - y) ** 2) ** 0.5
                if r > 40 * chord and chord < 3:     # a huge arc over a hair: a line says the same
                    vals, letter = [nx - x, ny - y], "l"
                else:
                    tok = f"a{r} {r} 0 {seg[2]} {seg[3]} {nx - x} {ny - y}"
                    s += tok
                    last = "a"
                    x, y = nx, ny
                    body += 1
                    continue
            else:  # C
                pts = [X(seg[1]), Y(seg[2]), X(seg[3]), Y(seg[4]), X(seg[5]), Y(seg[6])]
                nx, ny = pts[4], pts[5]
                if (nx, ny) == (x, y) and pts[:2] == [x, y]:
                    continue
                vals = [pts[0] - x, pts[1] - y, pts[2] - x, pts[3] - y, nx - x, ny - y]
                letter = "c"
            tok = "" if letter == last else letter
            for v in vals:
                tok += _num(v, s + tok if not tok else tok)
            s += tok
            last = letter
            x, y = nx, ny
            body += 1
        if body >= 2:
            out.append(s + "z")
    return "".join(out)
