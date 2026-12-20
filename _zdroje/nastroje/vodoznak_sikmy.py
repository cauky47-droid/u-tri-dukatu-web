"""Šikmý vodoznak U TŘÍ DUKÁTŮ přes celý obrázek (stejný styl jako u militarií, viz bile_pozadi.py).
Použití: python vodoznak_sikmy.py soubor1.webp soubor2.webp ...   (každý soubor se upraví na místě;
POZOR: nespouštět na stejný soubor dvakrát)."""
import math, sys
from PIL import Image, ImageDraw, ImageFont
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
TEXT, GRAY, ALPHA = 'U TŘÍ DUKÁTŮ', 120, 0.20

def layer(w, h):
    ang = math.degrees(math.atan2(h, w)); target = math.hypot(w, h) * 0.72
    f = ImageFont.truetype(FONT, 100); tw = f.getlength(TEXT) + 18 * (len(TEXT) - 1)
    size = max(8, int(100 * target / tw)); f = ImageFont.truetype(FONT, size); sp = 0.18 * size
    lw = int(f.getlength(TEXT) + sp * (len(TEXT) - 1)) + 20; lh = int(size * 1.4)
    l = Image.new('L', (lw, lh), 0); d = ImageDraw.Draw(l); x = 10
    for ch in TEXT: d.text((x, size * 0.15), ch, font=f, fill=255); x += f.getlength(ch) + sp
    l = l.rotate(ang, resample=Image.BICUBIC, expand=True)
    out = Image.new('L', (w, h), 0); out.paste(l, ((w - l.width) // 2, (h - l.height) // 2))
    return out.point(lambda v: int(v * ALPHA))

if __name__ == '__main__':
    for fn in sys.argv[1:]:
        im = Image.open(fn).convert('RGB')
        im.paste(Image.new('RGB', im.size, (GRAY,) * 3), (0, 0), layer(*im.size))
        im.save(fn, quality=88 if '-1200' in fn else 86, method=6)
