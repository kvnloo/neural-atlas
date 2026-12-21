"""Clipped-white share (any RGB channel >= 250 on all three) per PNG. usage: clip.py dir"""
import sys, pathlib
import numpy as np
from PIL import Image

worst = 0.0
for f in sorted(pathlib.Path(sys.argv[1]).glob("*.png")):
    a = np.asarray(Image.open(f).convert("RGB"))
    pct = float((a.min(axis=2) >= 250).mean() * 100)
    worst = max(worst, pct)
    print(f"{pct:.3f}% {f.name}")
print(f"WORST {worst:.3f}% (gate <= 0.05%)", "PASS" if worst <= 0.05 else "FAIL")
