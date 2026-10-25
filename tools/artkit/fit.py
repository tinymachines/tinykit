"""fit.py: a closed contour (an N x 2 array of points) as straight lines and circular arcs.

Corners are found first (sharp turns). Between corners the longest run that fits a line, or else a single circular
arc, within `tol` is taken, and the next run starts where it ended. A run that fits neither gets one cubic Bezier.
Segments come back as tuples, so the writer can round them to whole numbers and write them relative:

    ("L", x, y)                      straight line to x, y
    ("A", r, large, sweep, x, y)     circular arc of radius r to x, y
    ("C", x1, y1, x2, y2, x, y)      cubic, only where neither of the above fits
"""
import math

import numpy as np

CORNER_DEG = 52     # a turn sharper than this, over WIN points either side, is a corner


def resample(c: np.ndarray, step: float) -> np.ndarray:
    """Evenly spaced points along a closed contour."""
    c2 = np.vstack([c, c[:1]])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c2, axis=0), axis=1))]
    if d[-1] < step * 4:
        return c
    t = np.arange(0, d[-1], step)
    return np.stack([np.interp(t, d, c2[:, 0]), np.interp(t, d, c2[:, 1])], 1)


def smooth(c: np.ndarray, k: int) -> np.ndarray:
    """A small circular moving average: takes the pixel staircase out of a traced edge."""
    if k < 2 or len(c) < 3 * k:
        return c
    ker = np.ones(k) / k
    out = []
    for i in (0, 1):
        v = np.r_[c[-k:, i], c[:, i], c[:k, i]]
        out.append(np.convolve(v, ker, "same")[k:-k])
    return np.stack(out, 1)


def corners(c: np.ndarray, win: int) -> list[int]:
    n = len(c)
    idx = np.arange(n)
    a = c[(idx + win) % n] - c
    b = c - c[(idx - win) % n]
    ang = np.degrees(np.arctan2(a[:, 1], a[:, 0]) - np.arctan2(b[:, 1], b[:, 0]))
    ang = np.abs((ang + 180) % 360 - 180)
    out: list[int] = []
    for i in range(n):
        if ang[i] > CORNER_DEG and ang[i] >= ang[(np.arange(i - win, i + win + 1)) % n].max():
            if not out or i - out[-1] > win:
                out.append(i)
    if len(out) > 1 and out[0] + n - out[-1] <= win:
        out.pop()
    return out


def _line(P, tol):
    a, b = P[0], P[-1]
    d = b - a
    L = float(np.hypot(*d))
    if L < 1e-6:
        return None
    nrm = np.array([-d[1], d[0]]) / L
    if np.abs((P - a) @ nrm).max() > tol:
        return None
    return ("L", b[0], b[1])


def _arc(P, tol):
    if len(P) < 5:
        return None
    x, y = P[:, 0], P[:, 1]
    A = np.c_[2 * x, 2 * y, np.ones(len(x))]
    try:
        cx, cy, k = np.linalg.lstsq(A, x * x + y * y, rcond=None)[0]
    except np.linalg.LinAlgError:
        return None
    R = math.sqrt(max(k + cx * cx + cy * cy, 1e-9))
    if R > 5000:
        return None
    if np.abs(np.linalg.norm(P - np.array([cx, cy]), axis=1) - R).max() > tol:
        return None
    a, b = P[0], P[-1]
    chord = float(np.hypot(*(b - a)))
    if chord < 1e-6 or chord > 2 * R:
        return None
    mid = P[len(P) // 2]
    v, w = b - a, mid - a
    sweep = 0 if v[0] * w[1] - v[1] * w[0] > 0 else 1
    large = 1 if np.linalg.norm(mid - (a + b) / 2) > R else 0
    return ("A", R, large, sweep, b[0], b[1])


def _cubic(P, tol):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    if d[-1] < 1e-6:
        return None
    t = d / d[-1]
    B0, B1, B2, B3 = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
    p0, p3 = P[0], P[-1]
    rhs = P - np.outer(B0, p0) - np.outer(B3, p3)
    c1, c2 = np.linalg.lstsq(np.c_[B1, B2], rhs, rcond=None)[0]
    fit = np.outer(B0, p0) + np.outer(B1, c1) + np.outer(B2, c2) + np.outer(B3, p3)
    if np.linalg.norm(fit - P, axis=1).max() > tol * 1.5:
        return None
    return ("C", c1[0], c1[1], c2[0], c2[1], p3[0], p3[1])


def _longest(P, i, fitter, tol):
    """The largest j such that P[i..j] fits, by binary search (fits shrink monotonically, near enough)."""
    n = len(P)
    seg = fitter(P[i:], tol)
    if seg:
        return n - 1, seg
    lo, hi, best = i + 1, n - 2, None
    while lo <= hi:
        m = (lo + hi) // 2
        seg = fitter(P[i:m + 1], tol)
        if seg:
            best, lo = (m, seg), m + 1
        else:
            hi = m - 1
    return best


def run(P: np.ndarray, tol: float, stats: dict) -> list[tuple]:
    out: list[tuple] = []
    i, n = 0, len(P)
    while i < n - 1:
        best = None
        for kind, fitter in (("L", _line), ("A", _arc)):
            got = _longest(P, i, fitter, tol)
            if got and (best is None or got[0] > best[0]):
                best = got
        if best is None or best[0] - i < 3:
            got = _longest(P, i, _cubic, tol)
            if got and (best is None or got[0] > best[0]):
                best = got
        if best is None:
            j = min(i + 2, n - 1)
            best = (j, ("L", P[j][0], P[j][1]))
        out.append(best[1])
        stats[best[1][0]] = stats.get(best[1][0], 0) + 1
        i = best[0]
    return out


def contour(c: np.ndarray, tol: float, step: float, stats: dict) -> tuple[tuple, list[tuple]] | None:
    """One closed contour as (start point, segments)."""
    P = resample(c, step)
    if len(P) < 6:
        return None
    win = max(2, int(round(2.5 / step)))
    cs = corners(P, win) or [0]
    P = np.roll(P, -cs[0], axis=0)
    cs = sorted((c_ - cs[0]) % len(P) for c_ in cs)
    bounds = cs + [len(P)]
    Pc = np.vstack([P, P[:1]])
    segs: list[tuple] = []
    for k in range(len(cs)):
        segs += run(Pc[bounds[k]:bounds[k + 1] + 1], tol, stats)
    return (P[0][0], P[0][1]), segs
