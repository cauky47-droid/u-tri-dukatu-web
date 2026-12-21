#!/usr/bin/env python3
"""Krátké odkazy pro iPhone e-shop na GitHub Pages: https://utridukatu.github.io/i/<kód>
Stránka má náhled (Open Graph) pro Bazoš, WhatsApp a Facebook a hned přesměruje do e-shopu.
Použití: python3 .github/share-iphone/build.py <výstupní složka>   (vytvoří <výstup>/i/)"""
import html, json, os, shutil, sys

PAGES = 'https://utridukatu.github.io/i'
SHOP = 'http://ads-site.byethost7.com/iphone/'
HERE = os.path.dirname(os.path.abspath(__file__))
# kód: (slug v e-shopu, název, popis)
LINKS = {
    'index': ('', 'Fenix Mobile – nové iPhony skladem', 'Nové, zapečetěné iPhony s českou zárukou 24 měsíců a ověřené příslušenství.'),
    '18pm': ('iphone-18-pro-max', 'iPhone 18 Pro Max', 'Nový, nerozbalený. Čip A20 Pro, fotoaparát s variabilní clonou, 6,9" ProMotion. Záruka 24 měsíců.'),
    '18p':  ('iphone-18-pro', 'iPhone 18 Pro', 'Nový, nerozbalený. Čip A20 Pro, fotoaparát s variabilní clonou, 6,3" ProMotion. Záruka 24 měsíců.'),
    '17pm': ('iphone-17-pro-max', 'iPhone 17 Pro Max', 'Nový, nerozbalený. Čip A19 Pro, zoom až 8×, 6,9" ProMotion. Záruka 24 měsíců.'),
    '17p':  ('iphone-17-pro', 'iPhone 17 Pro', 'Nový, nerozbalený. Čip A19 Pro, zoom až 8×, 6,3" ProMotion. Záruka 24 měsíců.'),
    'air':  ('iphone-air', 'iPhone Air', 'Nový, nerozbalený. Nejtenčí iPhone, čip A19 Pro, 6,5" 120 Hz. Záruka 24 měsíců.'),
    '17':   ('iphone-17', 'iPhone 17', 'Nový, nerozbalený. Čip A19, 6,3" 120 Hz, dva 48 Mpx fotoaparáty. Záruka 24 měsíců.'),
    '16':   ('iphone-16', 'iPhone 16', 'Nový, nerozbalený. Čip A18, 48 Mpx Fusion, USB-C. Záruka 24 měsíců.'),
}

def page(code, slug, title, desc):
    target = SHOP + ('product.php?p=' + slug if slug else '')
    self_url = PAGES + ('/' if code == 'index' else '/' + code)
    h = lambda s: html.escape(s, quote=True)
    return ('<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        f'<title>{h(title)} | Fenix Mobile</title><meta name="robots" content="noindex">'
        '<meta property="og:site_name" content="Fenix Mobile"><meta property="og:locale" content="cs_CZ">'
        f'<meta property="og:type" content="{"product" if slug else "website"}"><meta property="og:url" content="{h(self_url)}">'
        f'<meta property="og:title" content="{h(title)}"><meta property="og:description" content="{h(desc)}">'
        f'<meta property="og:image" content="{PAGES}/og/{code}.jpg"><meta property="og:image:type" content="image/jpeg">'
        f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{h(title)}">'
        f'<meta name="twitter:card" content="summary_large_image"><meta name="description" content="{h(desc)}">'
        f'<meta http-equiv="refresh" content="0;url={h(target)}"><link rel="canonical" href="{h(target)}">'
        '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101011;color:#f5f5f7;font:16px/1.5 system-ui,sans-serif;text-align:center}a{color:#fff}</style>'
        f'</head><body><p>Přesměrování na <a href="{h(target)}">{h(title)}</a>…</p>'
        f'<script>location.replace({json.dumps(target)})</script></body></html>')

out = os.path.join(sys.argv[1] if len(sys.argv) > 1 else '_site', 'i')
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(os.path.join(HERE, 'og'), os.path.join(out, 'og'))
for code, (slug, title, desc) in LINKS.items():
    with open(os.path.join(out, 'index.html' if code == 'index' else code + '.html'), 'w', encoding='utf-8') as f:
        f.write(page(code, slug, title, desc))
print('Krátké odkazy:', ', '.join(PAGES + '/' + ('' if c == 'index' else c) for c in LINKS))
