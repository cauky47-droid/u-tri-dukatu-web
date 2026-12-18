"""Stáhne fotky pro stránku Výsledky trhu (app/market.json) do images/p/<img>-480.webp a -1200.webp.
Když položka nemá image_url, vezme og:image ze stránky zdroje. Existující soubory přeskočí."""
import io, json, re, sys, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'images' / 'p'
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
      'Accept-Language': 'cs,en;q=0.8'}

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        data = r.read()
    return data if binary else data.decode('utf-8', 'replace')

def og_image(page):
    html = get(page)
    for pat in (r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image'):
        m = re.search(pat, html, re.I)
        if m: return m.group(1).replace('&amp;', '&')
    return None

def save(img_bytes, base):
    im = Image.open(io.BytesIO(img_bytes)).convert('RGB')
    w, h = im.size
    side = max(w, h)  # čtvercové plátno s bílým okrajem, ať karty sedí v mřížce
    canvas = Image.new('RGB', (side, side), (255, 255, 255)); canvas.paste(im, ((side - w) // 2, (side - h) // 2))
    for s in (480, 1200):
        k = min(1.0, s / side); r = canvas.resize((max(1, int(side * k)), max(1, int(side * k))), Image.LANCZOS)
        r.save(OUT / f'{base}-{s}.webp', 'WEBP', quality=84)

OUT.mkdir(parents=True, exist_ok=True)
items = json.loads((ROOT / 'app' / 'market.json').read_text(encoding='utf-8'))
ok = fail = 0
for it in items:
    base = it['img']
    if (OUT / f'{base}-480.webp').exists() and (OUT / f'{base}-1200.webp').exists():
        continue
    try:
        url = it.get('image_url') or og_image(it['source'])
        if not url: raise RuntimeError('og:image nenalezen')
        if url.startswith('//'): url = 'https:' + url
        save(get(url, True), base); ok += 1; print('OK  ', base, url)
    except Exception as e:
        fail += 1; print('FAIL', base, it['source'], e, file=sys.stderr)
print(f'Staženo {ok}, selhalo {fail}')
