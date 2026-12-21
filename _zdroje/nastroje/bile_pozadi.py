"""Produktové foto na bílém pozadí + šikmý vodoznak U TŘÍ DUKÁTŮ.

Použití:  python bile_pozadi.py <výstupní-prefix> foto1.png foto2.jpg ...
Výstup:   images/p/<prefix>-01-480.webp, -01-1200.webp, ... (pořadí podle argumentů)
          + _zdroje/nahledy/<prefix>.jpg (kontaktní arch pro kontrolu)
Maska: existuje-li vedle fotky soubor <jméno>.mask.png (bílá = předmět), použije se místo rembg.
Volby (proměnné prostředí): SR=<složka s FSRCNN_x2/3/4.pb> AI zvětšení malých zdrojů, Q=kvalita WebP (výchozí 86), NEUTRAL=0..1 neutralizace barevného nádechu předmětu (ocel, roh).
Závislosti: rembg (model birefnet-general), opencv-python-headless, pillow, numpy.
"""
import sys, math, os
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from rembg import remove, new_session

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
W, H = 1200, 900
WM_TEXT, WM_GRAY, WM_ALPHA = 'U TŘÍ DUKÁTŮ', 120, 0.20

def watermark(w, h):
    diag = math.hypot(w, h); ang = math.degrees(math.atan2(h, w))
    target = diag * 0.72
    f = ImageFont.truetype(FONT, 100)
    tw = f.getlength(WM_TEXT) + 0.18 * 100 * (len(WM_TEXT) - 1)
    size = int(100 * target / tw); f = ImageFont.truetype(FONT, size)
    sp = 0.18 * size
    tw = int(f.getlength(WM_TEXT) + sp * (len(WM_TEXT) - 1)) + 20
    th = int(size * 1.4)
    layer = Image.new('L', (tw, th), 0); d = ImageDraw.Draw(layer); x = 10
    for ch in WM_TEXT:
        d.text((x, size * 0.15), ch, font=f, fill=255); x += f.getlength(ch) + sp
    layer = layer.rotate(ang, resample=Image.BICUBIC, expand=True)
    out = Image.new('L', (w, h), 0)
    out.paste(layer, ((w - layer.width) // 2, (h - layer.height) // 2))
    return out.point(lambda v: int(v * WM_ALPHA))

def process(path, sess):
    src = Image.open(path).convert('RGB')
    orig = src
    if os.environ.get('SR'):  # malé zdroje (eBay 1200 px): odstranit JPEG artefakty a AI zvětšit (FSRCNN) → výsledek se jen zmenšuje
        f = 4 if max(src.size) * 3 < 2400 else (3 if max(src.size) * 2 < 2400 else 2)
        a = cv2.fastNlMeansDenoisingColored(np.array(src), None, 3, 3, 7, 21)
        sr = cv2.dnn_superres.DnnSuperResImpl_create(); sr.readModel(os.path.join(os.environ['SR'], f'FSRCNN_x{f}.pb')); sr.setModel('fsrcnn', f)
        src = Image.fromarray(cv2.cvtColor(sr.upsample(cv2.cvtColor(a, cv2.COLOR_RGB2BGR)), cv2.COLOR_BGR2RGB))
    elif src.width > 1600: src = src.resize((1600, round(src.height * 1600 / src.width)), Image.LANCZOS)
    if os.environ.get('KEEP'):  # makro detail: ponechat původní záběr i podklad, jen vylepšit
        a = np.array(src, np.float32); cut = np.dstack([a, np.full(a.shape[:2], 255, np.float32)])
    elif os.environ.get('NOCUT'):  # fotka už je na světlém pozadí: jen vybělit podklad a srovnat barvu
        a = np.array(src, np.float32); h, w = a.shape[:2]; b = max(4, int(min(h, w) * 0.04))
        border = np.concatenate([a[:b].reshape(-1, 3), a[-b:].reshape(-1, 3), a[:, :b].reshape(-1, 3), a[:, -b:].reshape(-1, 3)])
        wp = np.percentile(border, 70, axis=0)
        a = np.clip(a * (float(os.environ.get('WP', 245)) / np.maximum(wp, 60)), 0, 255)
        cut = np.dstack([a, np.full((h, w), 255, np.float32)])
    elif os.path.exists(os.path.splitext(path)[0] + '.mask.png'):  # ručně připravená maska (foto-NN.mask.png)
        m = Image.open(os.path.splitext(path)[0] + '.mask.png').convert('L').resize(src.size, Image.LANCZOS)
        cut = np.dstack([np.array(src, np.float32), np.array(m, np.float32)])
    else:
        if orig is not src:  # maska z originálu (model je na něm spolehlivější), zvětšená na rozměr AI zvětšené fotky
            m = Image.fromarray(np.array(remove(orig, session=sess, post_process_mask=True))[..., 3]).resize(src.size, Image.LANCZOS)
            cut = np.dstack([np.array(src, np.float32), np.array(m, np.float32)])
        else:
            cut = np.array(remove(src, session=sess, post_process_mask=True)).astype(np.float32)
    rgb, al = cut[..., :3], cut[..., 3]
    if os.environ.get('DARK_UNION'):  # doplnit tmavé části (např. kůže) na světlém podkladu, které model vynechal
        g = cv2.cvtColor(np.array(src), cv2.COLOR_RGB2GRAY)
        dm = cv2.morphologyEx((g < int(os.environ['DARK_UNION'])).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        n, lab_, st, _ = cv2.connectedComponentsWithStats(dm)
        keep = np.zeros_like(dm)
        for k in range(1, n):
            if st[k, cv2.CC_STAT_AREA] > dm.size * 0.02: keep[lab_ == k] = 1
        keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
        keep = cv2.medianBlur(keep * 255, 15) // 255
        rgb = np.where(keep[..., None] > 0, np.array(src, np.float32), rgb)
        al = np.maximum(al, cv2.GaussianBlur(keep.astype(np.float32) * 255, (5, 5), 0))
    # odstranění barevného nádechu podkladu na okrajích
    m = (al > 8).astype(np.uint8); band = (m > 0) & (cv2.erode(m, np.ones((7, 7), np.uint8)) == 0)
    bgc = np.array(src, np.float32)[al < 5].mean(0) if (al < 5).sum() > 100 else np.array([128., 128., 128.])
    u = bgc - bgc.mean(); n = np.linalg.norm(u)
    if n > 12:  # barevný podklad → odečíst jeho odstín z okrajů
        u /= n; pc = rgb - rgb.mean(-1, keepdims=True); proj = np.clip((pc * u).sum(-1), 0, None)
        rgb = np.where(band[..., None], rgb - 0.85 * proj[..., None] * u, rgb)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    # vylepšení kvality (jemné)
    x = rgb if os.environ.get('SR') else cv2.fastNlMeansDenoisingColored(rgb, None, 5, 7, 7, 21)
    lab = cv2.cvtColor(x, cv2.COLOR_RGB2LAB).astype(np.float32); L = lab[..., 0]
    sel = al > 128
    if sel.sum() > 500:
        lo, hi = np.percentile(L[sel], (0.3, 99.8)); lab[..., 0] = np.clip((L - lo) / max(hi - lo, 1), 0, 1) ** 0.95 * 255
    if os.environ.get('NEUTRAL') and sel.sum() > 500:  # ocel/roh: posunout průměrný odstín předmětu k neutrální šedé (bez modrého nádechu)
        k = float(os.environ['NEUTRAL'])
        for c_ in (1, 2): lab[..., c_] -= k * (lab[..., c_][sel].mean() - 128)
        lab[..., 1:] = 128 + (lab[..., 1:] - 128) * 0.85
    lab = np.clip(lab, 0, 255)
    x = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2RGB)
    obj = Image.fromarray(x).filter(ImageFilter.UnsharpMask(radius=1.0, percent=35, threshold=4))
    alpha = Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)); obj.putalpha(alpha)
    bb = alpha.point(lambda v: 255 if v > 20 else 0).getbbox() or (0, 0, src.width, src.height)
    touches = bb[0] <= 3 or bb[1] <= 3 or bb[2] >= src.width - 3 or bb[3] >= src.height - 3
    canvas = Image.new('RGB', (W, H), (255, 255, 255))
    if touches:  # předmět přesahuje záběr → zachovat původní kompozici
        s = (max if (os.environ.get('KEEP') or os.environ.get('COVER')) else min)(W / src.width, H / src.height)  # makro: vyplnit; jinak celé na bílé
        obj = obj.resize((round(src.width * s), round(src.height * s)), Image.LANCZOS)
        ox, oy = (W - obj.width) // 2, (H - obj.height) // 2
    else:
        obj = obj.crop(bb); mx = int(W * 0.07)
        s = min((W - 2 * mx) / obj.width, (H - 2 * mx) / obj.height)
        obj = obj.resize((round(obj.width * s), round(obj.height * s)), Image.LANCZOS)
        ox, oy = (W - obj.width) // 2, (H - obj.height) // 2 - 10
    if os.environ.get('SR'):  # doostření až po zmenšení na výslednou velikost
        a_ = obj.getchannel('A'); obj = obj.convert('RGB').filter(ImageFilter.UnsharpMask(radius=0.9, percent=70, threshold=2)); obj.putalpha(a_)
    sh = Image.new('L', (W, H), 0); sh.paste(obj.getchannel('A'), (ox, oy + 9))
    sh = sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * 0.24))
    canvas.paste(Image.new('RGB', (W, H), (60, 52, 44)), (0, 0), sh)
    canvas.paste(obj, (ox, oy), obj)
    canvas.paste(Image.new('RGB', (W, H), (WM_GRAY,) * 3), (0, 0), watermark(W, H))
    return canvas

def main():
    prefix, files = sys.argv[1], sys.argv[2:]
    sess = None if (os.environ.get('NOCUT') or os.environ.get('KEEP')) else new_session(os.environ.get('MODEL', 'birefnet-general')); outs = []
    start = int(os.environ.get('START', '1'))  # pro zpracování po jednom souboru (úspora paměti)
    for i, f in enumerate(files, start):
        c = process(f, sess); base = os.path.join(ROOT, 'images', 'p', f'{prefix}-{i:02d}')
        q = int(os.environ.get('Q', 86))
        c.save(base + '-1200.webp', quality=q, method=6)
        c.resize((480, 360), Image.LANCZOS).save(base + '-480.webp', quality=q, method=6)
        outs.append(c.resize((400, 300), Image.LANCZOS)); print(base, flush=True)
    if os.environ.get('START'): return
    cols = 4; rows = math.ceil(len(outs) / cols)
    sheet = Image.new('RGB', (cols * 410 + 10, rows * 310 + 10), (200, 200, 200))
    for i, o in enumerate(outs): sheet.paste(o, (10 + (i % cols) * 410, 10 + (i // cols) * 310))
    os.makedirs(os.path.join(ROOT, '_zdroje', 'nahledy'), exist_ok=True)
    sheet.save(os.path.join(ROOT, '_zdroje', 'nahledy', prefix + '.jpg'), quality=85)

if __name__ == '__main__':
    main()
