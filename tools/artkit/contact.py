"""contact.py: every print in out/svg on one PNG, day above night, labelled. python3 contact.py [out.png]"""
import sys, json, cv2, numpy as np, cairosvg
from pathlib import Path
OUT = Path(__file__).parent / "out"
PRINTS = Path(__file__).parent / "prints"
names = sorted(p.stem for p in (PRINTS).glob("*.svg") if not p.stem.endswith("-night"))
cell, cols = 200, 6
rows = (len(names) + cols - 1) // cols
sheet = np.full((rows * (cell * 2 + 26), cols * cell, 3), 255, np.uint8)
for i, n in enumerate(names):
    r, c = divmod(i, cols)
    for k, (suffix, bg) in enumerate((("", "#F4EDE1"), ("-night", "#1E1C19"))):
        png = cairosvg.svg2png(url=str(PRINTS / f"{n}{suffix}.svg"), output_width=cell - 8, background_color=bg)
        im = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
        if im.shape[0] > cell - 8:
            s = (cell - 8) / im.shape[0]
            im = cv2.resize(im, (int(im.shape[1] * s), cell - 8), interpolation=cv2.INTER_AREA)
        y = r * (cell * 2 + 26) + k * cell + 4
        x = c * cell + (cell - im.shape[1]) // 2
        sheet[y:y + im.shape[0], x:x + im.shape[1]] = im
    cv2.putText(sheet, n, (c * cell + 4, r * (cell * 2 + 26) + cell * 2 + 16), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (40, 40, 40), 1)
out = sys.argv[1] if len(sys.argv) > 1 else str(PRINTS / "contact.png")
cv2.imwrite(out, sheet)
print(out, len(names))
