import sys
from PIL import Image, ImageDraw
d = sys.argv[1]
items = [('BASELINE', f'{d}/../baseline/layer3-desktop.png'), ('A  Bars & Sinks terrain', f'{d}/A.png'), ('B  Refined chassis + fibers', f'{d}/B.png'), ('C  Solar-system scale', f'{d}/C.png')]
s = Image.new('RGB', (1440, 900 * 2 // 1 // 2 * 2 + 0), (8, 10, 18))
s = Image.new('RGB', (1440, 900), (8, 10, 18))
for i, (t, p) in enumerate(items):
    im = Image.open(p).convert('RGB').resize((720, 450), Image.LANCZOS)
    ImageDraw.Draw(im).text((10, 436), t, fill=(120, 230, 210))
    s.paste(im, ((i % 2) * 720, (i // 2) * 450))
s.save(f'{d}/compare-2x2.png')
