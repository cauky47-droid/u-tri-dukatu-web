<?php
/**
 * Sdílecí stránky pro GitHub Pages: náhled (Open Graph) pro WhatsApp/Facebook + okamžité přesměrování na web.
 * Free hosting blokuje roboty náhledů anti-bot kontrolou, GitHub Pages ne.
 * Cenu záměrně neuvádíme: data jsou z repozitáře, ne z ostré databáze, a cena se může lišit.
 * Použití: UTD_CONFIG=<sqlite cfg> php _zdroje/nastroje/sdileci_stranky.php <výstupní složka>
 */
$out = rtrim($argv[1] ?? '_site', '/');
$_SERVER['HTTP_HOST'] = 'localhost';
require __DIR__ . '/../../app/bootstrap.php';
db();
$web = rtrim(SITE_URL, '/');
$pages = rtrim(SHARE_BASE, '/');
@mkdir("$out/p", 0775, true); @mkdir("$out/a", 0775, true); @mkdir("$out/og", 0775, true);
copy(APP_ROOT . '/brand/og-default.jpg', "$out/og/og-default.jpg");

function share_page(string $file, string $self, string $target, string $title, string $desc, string $img, ?int $price): void {
  global $out, $pages;
  $og = 'og-default.jpg';
  if ($img && is_file(APP_ROOT . "/images/og/$img.jpg")) { $og = "$img.jpg"; @copy(APP_ROOT . "/images/og/$img.jpg", "$out/og/$og"); }
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $desc = trim(preg_replace('/\s+/u', ' ', $desc));
  if (mb_strlen($desc) > 180) $desc = rtrim(mb_substr($desc, 0, 177)) . '…';
  $html = '<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    . '<title>' . $h($title) . ' | U Tří dukátů</title><meta name="robots" content="noindex">'
    . '<meta property="og:site_name" content="U Tří dukátů"><meta property="og:locale" content="cs_CZ">'
    . '<meta property="og:type" content="' . ($price !== null ? 'product' : 'website') . '"><meta property="og:url" content="' . $h($self) . '">'
    . '<meta property="og:title" content="' . $h($title) . '"><meta property="og:description" content="' . $h($desc) . '">'
    . '<meta property="og:image" content="' . $h("$pages/og/$og") . '"><meta property="og:image:type" content="image/jpeg">'
    . '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' . $h($title) . '">'
    . '<meta name="twitter:card" content="summary_large_image"><meta name="description" content="' . $h($desc) . '">'
    . '<meta http-equiv="refresh" content="0;url=' . $h($target) . '"><link rel="canonical" href="' . $h($target) . '">'
    . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#172c24;color:#f4ecd8;font:16px/1.5 Georgia,serif;text-align:center}a{color:#cfb37a}</style>'
    . '</head><body><p>Přesměrování na <a href="' . $h($target) . '">' . $h($title) . '</a>…</p>'
    . '<script>location.replace(' . json_encode($target, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . ')</script></body></html>';
  file_put_contents("$out/$file", $html);
}

$n = 0;
foreach (rows('SELECT * FROM products WHERE active=1') as $p) {
  share_page("p/{$p['slug']}.html", "$pages/p/{$p['slug']}", "$web/produkt/{$p['slug']}", $p['name'], (string)$p['description'], product_images($p)[0] ?? '', (int)$p['price_czk'] ?: null);
  $n++;
}
foreach (rows('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id WHERE a.published=1') as $l) {
  $k = $l['auction_no'] . '-' . $l['lot_no'];
  share_page("a/$k.html", "$pages/a/$k", "$web/aukce/{$l['auction_no']}/{$l['lot_no']}-{$l['slug']}", 'Aukce · položka ' . $l['lot_no'] . ': ' . $l['title'], (string)$l['description'], lot_images($l)[0] ?? '', null);
  $n++;
}
share_page('index.html', "$pages/", "$web/", 'Zlaté mince, dukáty a numismatické aukce', 'Zlaté pamětní mince ČNB, dukáty a sběratelské ražby. Online aukce numismatiky a výkup mincí.', '', null);
/* Feed pro Zboží.cz: https://utridukatu.github.io/zbozi.xml (hosting robota Zboží nepustí, GitHub Pages ano) */
$x = fn($s) => htmlspecialchars(trim(preg_replace('/\s+/u', ' ', strip_tags((string)$s))), ENT_XML1 | ENT_QUOTES, 'UTF-8');
$cats = categories(); $free = (int)setting('free_shipping_from'); $ids = ['zasilkovna' => 'ZASILKOVNA', 'ppl' => 'PPL', 'cenne' => 'CESKA_POSTA'];
$xml = '<?xml version="1.0" encoding="utf-8"?>' . "\n" . '<SHOP xmlns="http://www.zbozi.cz/ns/offer/1.0">' . "\n"; $m = 0;
foreach (rows('SELECT * FROM products WHERE active=1') as $p) {
  $price = (int)$p['price_czk']; if ($price <= 0 || ((int)$p['stock'] <= 0 && !(int)$p['preorder'])) continue;
  $img = product_images($p)[0] ?? '';
  $xml .= '<SHOPITEM><ITEM_ID>' . $x($p['id']) . '</ITEM_ID><PRODUCTNAME>' . $x($p['name']) . '</PRODUCTNAME><PRODUCT>' . $x($p['name']) . '</PRODUCT>'
    . '<DESCRIPTION>' . $x(mb_substr(strip_tags((string)$p['description']), 0, 3000)) . '</DESCRIPTION><URL>' . $x("$web/produkt/{$p['slug']}") . '</URL>'
    . ($img && is_file("$out/og/$img.jpg") ? '<IMGURL>' . $x("$pages/og/$img.jpg") . '</IMGURL>' : '')
    . '<PRICE_VAT>' . $price . '</PRICE_VAT><DELIVERY_DATE>' . ((int)$p['stock'] > 0 ? 0 : 14) . '</DELIVERY_DATE>'
    . '<CATEGORYTEXT>' . $x('Sběratelství | Numismatika | ' . ($cats[$p['category']]['name'] ?? 'Mince')) . '</CATEGORYTEXT>';
  foreach (shipping_methods() as $d) {
    if (!isset($ids[$d['code']])) continue;
    $dp = (!empty($d['free']) && $free > 0 && $price >= $free) ? 0 : (int)$d['price'];
    $xml .= '<DELIVERY><DELIVERY_ID>' . $ids[$d['code']] . '</DELIVERY_ID><DELIVERY_PRICE>' . $dp . '</DELIVERY_PRICE>'
      . ($d['code'] !== 'cenne' && $price <= 50000 ? '<DELIVERY_PRICE_COD>' . ($dp + 49) . '</DELIVERY_PRICE_COD>' : '') . '</DELIVERY>';
  }
  foreach (['Rok' => 'yr', 'Ryzost' => 'fineness', 'Stav' => 'grade', 'Mincovna' => 'mint'] as $k => $c)
    if (trim((string)$p[$c]) !== '') $xml .= '<PARAM><PARAM_NAME>' . $k . '</PARAM_NAME><VAL>' . $x($p[$c]) . '</VAL></PARAM>';
  $xml .= "</SHOPITEM>\n"; $m++;
}
file_put_contents("$out/zbozi.xml", $xml . '</SHOP>');
echo "Zboží.cz feed: $m položek\n";
file_put_contents("$out/.nojekyll", '');
echo "Sdílecích stránek: $n\n";
