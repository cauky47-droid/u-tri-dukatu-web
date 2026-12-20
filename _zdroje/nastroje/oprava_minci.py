"""Opravy fotek mincí v images/p/.

1) pruhy: odřízne jednobarevné (nebílé) pruhy výplně, ořízne snímek na čtverec kolem mince
   a znovu vloží vodoznak U TŘÍ DUKÁTŮ vpravo dole.
2) pulka: ze snímku dvou mincí vedle sebe vyřízne jednu celou minci (místo rozpůlených mincí).
Použití: python oprava_minci.py
"""
import os, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
P = os.path.join(ROOT, 'images', 'p')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'

def band_runs(a, thr=1.0):
    h, w = a.shape[:2]
    rs = a[:, :int(w * 0.6)].std(axis=1).mean(1)   # bez vodoznaku vpravo dole
    cs = a[:int(h * 0.85)].std(axis=0).mean(1)
    run = lambda v: next((i for i, x in enumerate(v) if x >= thr), len(v))
    return run(rs), run(rs[::-1]), run(cs), run(cs[::-1])

def watermark(im):
    s = im.width / 1200; f = ImageFont.truetype(FONT, max(12, round(30 * s)))
    t = 'U TŘÍ DUKÁTŮ'; tw = f.getlength(t); x = im.width - tw - 30 * s; y = im.height - 75 * s
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((x + 2 * s, y + 2 * s), t, font=f, fill=(0, 0, 0, 70))
    d.text((x, y), t, font=f, fill=(255, 255, 255, 185))
    return Image.alpha_composite(im.convert('RGBA'), lay).convert('RGB')

def save(im, name):
    side = im.width
    if side > 1200: im = im.resize((1200, 1200), Image.LANCZOS)
    im.save(os.path.join(P, name + '-1200.webp'), quality=86, method=6)
    im.resize((480, 480), Image.LANCZOS).save(os.path.join(P, name + '-480.webp'), quality=86, method=6)

def fix_bands(name):
    im = Image.open(os.path.join(P, name + '-1200.webp')).convert('RGB')
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]
    t, b, l, r = band_runs(a)
    inner = 4  # odstranit i přechodový okraj
    box = (l + inner if l else 0, t + inner if t else 0, w - (r + inner if r else 0), h - (b + inner if b else 0))
    c = a[box[1]:box[3], box[0]:box[2]]; ch, cw = c.shape[:2]; side = min(ch, cw)
    # těžiště předmětu = pixely odlišné od barvy okrajů snímku
    edge = np.concatenate([c[:8].reshape(-1, 3), c[-8:].reshape(-1, 3), c[:, :8].reshape(-1, 3), c[:, -8:].reshape(-1, 3)])
    d = np.linalg.norm(c - np.median(edge, 0), axis=2); m = d > max(25, np.percentile(d, 75))
    ys, xs = np.nonzero(m)
    cy, cx = (ys.mean(), xs.mean()) if len(xs) > 100 else (ch / 2, cw / 2)
    x0 = int(np.clip(cx - side / 2, 0, cw - side)); y0 = int(np.clip(cy - side / 2, 0, ch - side))
    out = Image.fromarray(c[y0:y0 + side, x0:x0 + side].astype(np.uint8))
    if side < 1200: out = out.resize((1200, 1200), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 40, 3))
    save(watermark(out), name)
    return (t, b, l, r), side

def fix_half(src, name, which):
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]
    half = a[:, :w // 2] if which == 'L' else a[:, w // 2:]; off = 0 if which == 'L' else w // 2
    bg = np.median(np.concatenate([half[:6].reshape(-1, 3), half[-6:].reshape(-1, 3)]), 0)
    m = np.linalg.norm(half - bg, axis=2) > 45
    ys, xs = np.nonzero(m)
    x0, x1 = np.percentile(xs, (0.5, 99.5)); y0, y1 = np.percentile(ys, (0.5, 99.5))
    cx, cy = off + (x0 + x1) / 2, (y0 + y1) / 2; side = int(max(x1 - x0, y1 - y0) * 1.08)
    canvas = Image.new('RGB', (side, side), tuple(int(v) for v in bg))
    canvas.paste(im, (int(side / 2 - cx), int(side / 2 - cy)))
    # okolí mimo zdrojový snímek a sousední minci zakryje barva pozadí
    mk = Image.new('L', (side, side), 0); ImageDraw.Draw(mk).ellipse((side * .02, side * .02, side * .98, side * .98), fill=255)
    out = Image.composite(canvas, Image.new('RGB', (side, side), tuple(int(v) for v in bg)), mk.filter(ImageFilter.GaussianBlur(side * .01)))
    save(out, name)

if __name__ == '__main__':
    A = os.path.join(ROOT, '_zdroje', 'aukro')
    fix_half(glob.glob(A + '/*7059003885/foto-3.jpg')[0], 'historie-7059003885-2', 'L')   # líc s portrétem Leopolda
    fix_half(glob.glob(A + '/*7063393463/foto-2.jpg')[0], 'historie-7063393463-2', 'R')   # rub se lvem
    names = ['aukro-6979500629-%d' % i for i in (1, 2, 3)] + ['aukro-7020367104-%d' % i for i in range(1, 5)] \
        + ['aukro-7048893638-1', 'aukro-7048893638-2', 'aukro-7143495033-4', 'aukro-7009436117-3', 'aukro-7018996498-3'] \
        + ['aukro-7144122861-%d' % i for i in range(1, 5)] \
        + ['aukro-%s-%d' % (k, i) for k in ('7144930263', '7144930341', '7144930414', '7144930428', '7144989736') for i in range(1, 5)]
    for n in names: print(n, fix_bands(n), flush=True)
