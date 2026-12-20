"""Generuje náhledy pro sdílení (Open Graph): images/og/<foto>.jpg 1200×630 z images/p/<foto>-1200.webp."""
import glob, os
import numpy as np
from PIL import Image

W, H, PAD = 1200, 630, 24
os.makedirs('images/og', exist_ok=True)
for src in sorted(glob.glob('images/p/*-1200.webp')):
    base = os.path.basename(src)[:-len('-1200.webp')]
    dst = f'images/og/{base}.jpg'
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        continue
    im = Image.open(src).convert('RGB')
    a = np.asarray(im)
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = tuple(int(v) for v in np.median(edge, axis=0))
    s = min((W - 2 * PAD) / im.width, (H - 2 * PAD) / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    card = Image.new('RGB', (W, H), bg)
    card.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    card.save(dst, 'JPEG', quality=84, optimize=True, progressive=True)
    print(dst)
