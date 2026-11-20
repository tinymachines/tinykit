#!/usr/bin/env python3
# Makes extensions/vector/metrics.js (tinykit #17): every character's advance width in each of the kit's seven IBM Plex
# faces, read from the kit's own font files (the TTFs beside the woff2 in @tinymachines/kit/fonts/plex/, cut by the
# kit's scripts/plex-fonts.sh), so the vector layer measures a label with no browser and gets what a page would. Run it
# by hand when the kit's faces change (a new tag that changes src/fonts/plex/); the check holds the file to the pinned
# kit's fonts. Needs fontTools.
#   python3 scripts/vector-metrics.py [--check] [fonts dir]   default node_modules/@tinymachines/kit/src/fonts/plex;
#                                                             --check writes nothing and fails if the file differs
import json, os, sys
from fontTools.ttLib import TTFont

FACES = {  # the kit's names for its faces (lib/plex's FACES) and their files
    "serif": "IBMPlexSerif-Regular", "serif-italic": "IBMPlexSerif-Italic", "sans": "IBMPlexSans-Regular",
    "sans-600": "IBMPlexSans-SemiBold", "mono": "IBMPlexMono-Regular", "mono-600": "IBMPlexMono-SemiBold",
    "math": "IBMPlexMath-Regular",
}
root = os.path.join(os.path.dirname(__file__), "..")
args = [a for a in sys.argv[1:] if a != "--check"]
check = "--check" in sys.argv
src = args[0] if args else os.path.join(root, "node_modules/@tinymachines/kit/src/fonts/plex")
out, upm = {}, None
for k, f in FACES.items():
    t = TTFont(os.path.join(src, f + ".ttf"))
    u = t["head"].unitsPerEm
    if upm is None: upm = u
    if u != upm: raise SystemExit(f"{f}: {u} units to the em, the others {upm}")
    cmap, hmtx, os2 = t.getBestCmap(), t["hmtx"], t["OS/2"]
    # what the face draws: a control character or a mark of zero width is left out
    w = {chr(c): hmtx[g][0] for c, g in sorted(cmap.items()) if c >= 0x20 and hmtx[g][0] > 0}
    face = {"asc": round(os2.sTypoAscender / upm, 4), "desc": round(-os2.sTypoDescender / upm, 4)}
    widths = set(w.values())
    if len(widths) == 1:   # a monospaced face: one width, and the characters it has
        face["fixed"], face["has"] = widths.pop(), "".join(w)
    else:
        face["w"] = w
    out[k] = face
with open(os.path.join(src, "OFL.txt"), encoding="utf8") as lic: assert "Open Font License" in lic.read()
body = json.dumps({"upm": upm, "faces": out}, ensure_ascii=False, separators=(",", ":"))
head = ("// Made by scripts/vector-metrics.py from the kit's IBM Plex files (OFL): each face's advance widths in font units,\n"
        "// its ascent and descent in em. Not edited by hand.\n")
text = head + f"export default {body};\n"
dest = os.path.join(root, "extensions/vector/metrics.js")
if check:
    same = os.path.exists(dest) and open(dest, encoding="utf8").read() == text
    print(f"metrics.js {'matches' if same else 'DIFFERS FROM'} the fonts in {os.path.relpath(src, root)}")
    sys.exit(0 if same else 1)
with open(dest, "w", encoding="utf8") as o:
    o.write(text)
print(f"metrics.js: {len(out)} faces, {sum(len(f.get('w', f.get('has', ''))) for f in out.values())} characters, {len(body)} bytes")
