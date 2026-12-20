"""Fotky mincí: odstranění pozadí → bílý podklad, jemný stín, šikmý vodoznak (styl militarií).
Vstup: verze souborů z commitu REV (před šikmým vodoznakem), aby se do výřezu nedostal vodoznak.
Použití: REV=fcb6ee6 python mince_bez_pozadi.py [jména bez -1200.webp]   (bez jmen = všechny mince)
Fotky, které už mají bílé pozadí, se jen opatří vodoznakem."""
import os, sys, io, subprocess, glob, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from vodoznak_sikmy import layer, GRAY
from rembg import new_session, remove

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); P = os.path.join(ROOT, 'images', 'p')
REV = os.environ.get('REV', 'fcb6ee6'); W = 1200

def load(name):
    b = subprocess.run(['git', '-C', ROOT, 'show', f'{REV}:images/p/{name}-1200.webp'], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(b)).convert('RGB')

def white_bg(im):
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; b = max(4, int(min(h, w) * .03))
    e = np.concatenate([a[:b].reshape(-1, 3), a[-b:].reshape(-1, 3), a[:, :b].reshape(-1, 3), a[:, -b:].reshape(-1, 3)])
    return np.percentile(e.min(1), 10) > 232

def clean_mask(m):
    """Ponechá jen velké souvislé objekty (mince, slab); vrátí None, pokud výřez nevypadá spolehlivě."""
    import cv2
    a = np.asarray(m); b = (a > 127).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(b)
    if n < 2: return None
    big = st[1:, cv2.CC_STAT_AREA].max(); keep = [k for k in range(1, n) if st[k, cv2.CC_STAT_AREA] >= big * .05]
    if len(keep) > 2 or big < b.size * .04: return None
    out = np.zeros_like(a)
    for k in keep:
        comp = (lab == k).astype(np.uint8); cs, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        c = max(cs, key=cv2.contourArea); hull = cv2.contourArea(cv2.convexHull(c))
        if hull <= 0 or cv2.contourArea(c) / hull < .93: return None   # tvar bez ohledu na díry (průhledný slab)
        out = np.where(lab == k, a, out)
    # vyplnit díry uvnitř objektů (lesk na minci model občas vyřízne)
    filled = (out > 127).astype(np.uint8); cs, _ = cv2.findContours(filled, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, cs, -1, 1, -1); out = np.maximum(out, filled * 255)
    return Image.fromarray(out.astype(np.uint8))

def slab_mask(m):
    """Slab NGC/PCGS je konvexní: maska = konvexní obálka velkých částí výstupu modelu."""
    import cv2
    b = (np.asarray(m) > 100).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(b)
    pts = [np.column_stack(np.nonzero(lab == k)[::-1]) for k in range(1, n) if st[k, cv2.CC_STAT_AREA] > b.size * .01]
    if not pts: return None
    hull = cv2.convexHull(np.concatenate(pts).astype(np.int32)); out = np.zeros_like(b)
    cv2.fillPoly(out, [hull], 255)
    return Image.fromarray(cv2.erode(out, np.ones((3, 3), np.uint8)))

def slab_geom(src):
    """Slab na jednobarevném pozadí: odlišné pixely → uzavření obrysu → největší objekt → konvexní obálka."""
    import cv2
    a = np.asarray(src).astype(np.float32); h, w = a.shape[:2]; bw = max(4, int(min(h, w) * .02))
    e = np.concatenate([a[:bw].reshape(-1, 3), a[-bw:].reshape(-1, 3), a[:, :bw].reshape(-1, 3), a[:, -bw:].reshape(-1, 3)])
    bg = np.median(e, 0); tol = max(14.0, float(np.percentile(np.linalg.norm(e - bg, axis=1), 95)) * 1.6)
    d = (np.linalg.norm(a - bg, axis=2) > tol).astype(np.uint8)
    d = cv2.morphologyEx(d, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(d)
    if n < 2: return None
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); pts = np.column_stack(np.nonzero(lab == k)[::-1]).astype(np.int32)
    out = np.zeros((h, w), np.uint8); cv2.fillPoly(out, [cv2.convexHull(pts)], 255)
    return Image.fromarray(cv2.erode(out, np.ones((3, 3), np.uint8)))

def cutout(src, sess):
    if os.environ.get('SLAB') == 'geom': m = slab_geom(src)
    elif os.environ.get('SLAB'): m = slab_mask(remove(src, session=sess, only_mask=True, post_process_mask=True))
    else: m = clean_mask(remove(src, session=sess, only_mask=True, post_process_mask=True))
    if m is None: return None
    al = m.filter(ImageFilter.GaussianBlur(0.7)); obj = src.copy(); obj.putalpha(al)
    bb = al.point(lambda v: 255 if v > 30 else 0).getbbox() or (0, 0, *src.size)
    obj = obj.crop(bb); mx = int(W * .07); s = min((W - 2 * mx) / obj.width, (W - 2 * mx) / obj.height)
    obj = obj.resize((max(1, round(obj.width * s)), max(1, round(obj.height * s))), Image.LANCZOS)
    ox, oy = (W - obj.width) // 2, (W - obj.height) // 2 - 8
    c = Image.new('RGB', (W, W), (255, 255, 255))
    sh = Image.new('L', (W, W), 0); sh.paste(obj.getchannel('A'), (ox, oy + 10))
    sh = sh.filter(ImageFilter.GaussianBlur(12)).point(lambda v: int(v * .22))
    c.paste(Image.new('RGB', (W, W), (60, 52, 44)), (0, 0), sh); c.paste(obj, (ox, oy), obj)
    return c

def finish(im, name):
    im = im.copy(); im.paste(Image.new('RGB', im.size, (GRAY,) * 3), (0, 0), layer(*im.size))
    im.save(os.path.join(P, name + '-1200.webp'), quality=88, method=6)
    im.resize((480, round(480 * im.height / im.width)), Image.LANCZOS).save(os.path.join(P, name + '-480.webp'), quality=86, method=6)

if __name__ == '__main__':
    keep = set(os.environ.get('KEEP_ORIG', '').split())   # jména, u kterých výřez nevyšel – jen vodoznak
    names = sys.argv[1:] or sorted(os.path.basename(f)[:-10] for f in glob.glob(P + '/*-1200.webp') if not os.path.basename(f).startswith('ebay-'))
    sess = new_session(os.environ.get('MODEL', 'isnet-general-use'))
    for n in names:
        src = load(n)
        if n in keep: finish(src, n); print('PONECHÁNO', n, flush=True); continue
        if os.environ.get('WHITEN'):   # světlé pozadí (slab na bílém): jen vybělit podklad úrovněmi
            a = np.asarray(src).astype(np.float32); bw = max(4, int(min(a.shape[:2]) * .03))
            e = np.concatenate([a[:bw].reshape(-1, 3), a[-bw:].reshape(-1, 3), a[:, :bw].reshape(-1, 3), a[:, -bw:].reshape(-1, 3)])
            wp = np.percentile(e, 60, axis=0); a = np.clip(a * (255 / np.maximum(wp, 80)), 0, 255)
            finish(Image.fromarray(a.astype(np.uint8)), n); print('vybělení', n, flush=True); continue
        if white_bg(src): finish(src, n); print('bílé', n, flush=True)
        else:
            c = cutout(src, sess)
            if c is None: finish(src, n); print('PONECHÁNO', n, flush=True)   # složitá scéna – původní fotka
            else: finish(c, n); print('výřez', n, flush=True)
