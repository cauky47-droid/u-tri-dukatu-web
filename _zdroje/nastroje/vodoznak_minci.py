"""Doplní vodoznak U TŘÍ DUKÁTŮ vpravo dole (styl ostatních fotek mincí) do images/p/<jméno>-1200/-480.webp.
Použití: python vodoznak_minci.py jméno1 jméno2 ...   (jméno bez -1200.webp)"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
P = os.path.join(ROOT, 'images', 'p'); FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
T = 'U TŘÍ DUKÁTŮ'

def mark(im):
    w, h = im.size; size = 100; f = ImageFont.truetype(FONT, size)
    size = max(11, int(size * 0.30 * w / f.getlength(T))); f = ImageFont.truetype(FONT, size)
    tw = f.getlength(T); x = w - tw - 0.03 * w; y = h - size * 1.25 - 0.035 * h
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).text((x + size * .05, y + size * .06), T, font=f, fill=110)
    sh = sh.filter(ImageFilter.GaussianBlur(size * .04))
    tx = Image.new('L', im.size, 0); ImageDraw.Draw(tx).text((x, y), T, font=f, fill=165)
    out = Image.composite(Image.new('RGB', im.size, (40, 34, 28)), im.convert('RGB'), sh)
    return Image.composite(Image.new('RGB', im.size, (255, 255, 255)), out, tx)

for n in sys.argv[1:]:
    big = os.path.join(P, n + '-1200.webp'); im = mark(Image.open(big))
    im.save(big, quality=88, method=6)
    sm = im.resize((480, round(480 * im.height / im.width)), Image.LANCZOS) if im.width > 480 else im
    sm.save(os.path.join(P, n + '-480.webp'), quality=86, method=6); print(n, im.size)
