<?php
require __DIR__ . '/includes/layout.php';

$q = trim((string)($_GET['q'] ?? ''));
$series = trim((string)($_GET['rada'] ?? ''));
$sort = (string)($_GET['razeni'] ?? '');
$katSlug = (string)($_GET['kat'] ?? '');
$cat = category_slugs()[$katSlug] ?? '';
if ($cat === '') $katSlug = '';
$order = ['cena-asc' => 'min_price ASC', 'cena-desc' => 'min_price DESC'][$sort] ?? "CASE p.category WHEN 'phone' THEN 0 WHEN 'used' THEN 1 ELSE 2 END, p.sort_order ASC, p.id ASC";
$filtered = ($q !== '' || $series !== '' || $sort !== '' || $cat !== '');

$where = ['p.is_active = 1']; $params = [];
if ($cat !== '') { $where[] = 'p.category = ?'; $params[] = $cat; }
if ($series !== '') { $where[] = 'p.series = ?'; $params[] = $series; }
if ($q !== '') {
    $like = '%' . addcslashes($q, '%_\\') . '%';
    $where[] = '(p.name LIKE ? OR p.tagline LIKE ? OR p.brand LIKE ? OR p.series LIKE ? OR EXISTS (SELECT 1 FROM variants vq WHERE vq.product_id = p.id AND vq.storage LIKE ?))';
    array_push($params, $like, $like, $like, $like, $like);
}

$products = q("SELECT p.*, MIN(v.price) AS min_price, COALESCE(SUM(v.stock),0) AS stock
               FROM products p LEFT JOIN variants v ON v.product_id = p.id
               WHERE " . implode(' AND ', $where) . " GROUP BY p.id ORDER BY $order", $params)->fetchAll();
$products = apply_sale_all($products, 'min_price');
$seriesList = q("SELECT series FROM products WHERE is_active = 1 AND series <> ''" . ($cat !== '' ? ' AND category = ?' : '') . " GROUP BY series ORDER BY MIN(category) DESC, MIN(sort_order)", $cat !== '' ? [$cat] : [])->fetchAll(PDO::FETCH_COLUMN);
$catCounts = q('SELECT category, COUNT(*) FROM products WHERE is_active = 1 GROUP BY category')->fetchAll(PDO::FETCH_KEY_PAIR);

$phones = [];
if (!$filtered) {
    $phones = q("SELECT p.*, MIN(v.price) AS min_price, COALESCE(SUM(v.stock),0) AS stock FROM products p JOIN variants v ON v.product_id = p.id
                 WHERE p.is_active = 1 AND p.category = 'phone' GROUP BY p.id ORDER BY p.sort_order, p.id")->fetchAll();
    $phones = apply_sale_all($phones, 'min_price');
}
$allIds = array_values(array_unique(array_merge(array_column($products, 'id'), array_column($phones, 'id'))));
$colors = [];
if ($allIds) {
    $in = implode(',', array_fill(0, count($allIds), '?'));
    foreach (q("SELECT product_id, color, color_hex, SUM(stock) AS s, MAX(image) AS image FROM variants WHERE product_id IN ($in)
                GROUP BY product_id, color, color_hex ORDER BY MIN(sort_order)", $allIds) as $r) {
        $colors[$r['product_id']][] = $r;
    }
}
function art_of($p, $colors, $lazy = true) {
    $c = $colors[$p['id']][0] ?? ['color_hex' => '#888888', 'image' => ''];
    return product_art(['image' => $p['image'] ?: ($c['image'] ?? ''), 'body_type' => $p['body_type']], $c['color_hex'], $p['name'], $lazy);
}

$hero = null;
foreach ($phones as $p) { if ($p['is_featured']) { $hero = $p; break; } }
if (!$hero && $phones) $hero = $phones[0];
$accTeaser = [];
if (!$filtered) {
    $seenSeries = [];
    foreach ($products as $p) {
        if ($p['category'] !== 'accessory' || isset($seenSeries[$p['series']]) || (int)$p['stock'] <= 0) continue;
        $seenSeries[$p['series']] = true; $accTeaser[] = $p;
        if (count($accTeaser) === 4) break;
    }
}
$tabUrl = function ($slug) { return url('/' . ($slug !== '' ? '?kat=' . $slug : '')) . '#katalog'; };
$n = count($products);
$word = $n === 1 ? 'produkt' : (($n > 1 && $n < 5) ? 'produkty' : 'produktů');
$heroColor = $hero ? ($colors[$hero['id']][0] ?? ['color_hex' => '#c86a3b']) : null;

render_header('', '', ['canonical' => '/', 'body_class' => $hero ? 'has-hero' : '']);
?>
<?php if ($hero): ?>
<section class="hero" style="--glow:<?= e($heroColor['color_hex']) ?>">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <?php if (sale_active()): ?>
      <p class="eyebrow eyebrow-sale"><span class="live" aria-hidden="true"></span><?= e(sale_cfg()['name']) ?> · −<?= sale_percent() ?> % na všechno</p>
      <h1>Nejlepší iPhony.<br><span>O <?= sale_percent() ?> % levněji pod stromeček.</span></h1>
      <p class="lead">Sleva <?= sale_percent() ?> % na všechny iPhony i příslušenství platí pro objednávky do <?= e(sale_cfg()['xmas_by']) ?> – stejně jako garance doručení do Vánoc. Dárek vám zdarma vánočně zabalíme.</p>
      <?php else: ?>
      <p class="eyebrow"><span class="live" aria-hidden="true"></span><?= e($hero['name']) ?> · skladem</p>
      <h1>Nejlepší iPhony.<br><span>Doma do dvou dnů.</span></h1>
      <p class="lead">Nové, zapečetěné telefony s českou zárukou 24 měsíců. Ověřené příslušenství, férové ceny a lidé, kteří vám poradí.</p>
      <?php endif; ?>
      <div class="hero-cta">
        <a class="btn btn-light" href="<?= e(url('product.php?p=' . $hero['slug'])) ?>">Koupit od <?= e(money($hero['min_price'])) ?></a>
        <a class="btn btn-outline-light" href="#srovnani">Porovnat modely</a>
      </div>
    </div>
    <div class="hero-art"><?= art_of($hero, $colors, false) ?></div>
  </div>

  <div class="wrap">
    <h2 class="sr">Modely iPhone</h2>
    <ul class="lineup">
      <?php foreach ($phones as $p): ?>
      <li>
        <a href="<?= e(url('product.php?p=' . $p['slug'])) ?>">
          <span class="lineup-art"><?= art_of($p, $colors) ?></span>
          <span class="lineup-name"><?= e($p['name']) ?></span>
          <span class="lineup-price"><?= price_html($p['min_price'], $p['min_price_orig'] ?? null, true) ?></span>
          <span class="dots" aria-hidden="true"><?php foreach (($colors[$p['id']] ?? []) as $c): ?><i style="--c:<?= e($c['color_hex']) ?>"></i><?php endforeach; ?></span>
        </a>
      </li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>

<section class="perks-band" aria-label="Výhody nákupu">
  <ul class="wrap perk-list">
    <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg><div><strong>Záruka 24 měsíců</strong><span>Reklamace vyřizujeme sami</span></div></li>
    <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg><div><strong>Doprava zdarma</strong><span>Při nákupu nad <?= e(money(cfg('free_shipping_from'))) ?></span></div></li>
    <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/></svg><div><strong>Vrácení do 14 dnů</strong><span>Bez udání důvodu</span></div></li>
    <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg><div><strong>Originální zboží</strong><span>Česká distribuce, faktura s DPH</span></div></li>
  </ul>
</section>

<?php if (count($phones) > 1): ?>
<section class="compare" id="srovnani" aria-labelledby="cmp-h">
  <div class="wrap">
    <div class="section-head">
      <div><p class="kicker">Srovnání</p><h2 id="cmp-h">Který iPhone je pro vás?</h2></div>
    </div>
    <div class="cmp-scroll" tabindex="0" aria-label="Srovnávací tabulka, posouvejte do stran">
      <table class="cmp">
        <thead>
          <tr><th scope="col"><span class="sr">Parametr</span></th>
          <?php foreach ($phones as $p): ?>
            <th scope="col"><a href="<?= e(url('product.php?p=' . $p['slug'])) ?>"><span class="cmp-art"><?= art_of($p, $colors) ?></span><?= e($p['name']) ?></a></th>
          <?php endforeach; ?></tr>
        </thead>
        <tbody>
          <?php foreach (['Displej', 'Čip', 'Fotoaparát', 'Odolnost'] as $r): ?>
          <tr><th scope="row"><?= e($r) ?></th><?php foreach ($phones as $p): $sp = compare_specs($p); ?><td><?= e($sp[$r] ?? '–') ?></td><?php endforeach; ?></tr>
          <?php endforeach; ?>
          <tr><th scope="row">Barvy</th><?php foreach ($phones as $p): ?><td><span class="dots"><?php foreach (($colors[$p['id']] ?? []) as $c): ?><i style="--c:<?= e($c['color_hex']) ?>" title="<?= e($c['color']) ?>"></i><?php endforeach; ?></span></td><?php endforeach; ?></tr>
          <tr class="cmp-price"><th scope="row">Cena</th><?php foreach ($phones as $p): ?><td><span class="cmp-pr"><?= price_html($p['min_price'], $p['min_price_orig'] ?? null, true) ?></span><a class="btn btn-small" href="<?= e(url('product.php?p=' . $p['slug'])) ?>">Vybrat<span class="sr"> <?= e($p['name']) ?></span></a></td><?php endforeach; ?></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>
<?php endif; ?>

<?php if ($accTeaser): ?>
<section class="acc-band" aria-labelledby="acc-h">
  <div class="wrap">
    <div class="section-head">
      <div><p class="kicker">Příslušenství</p><h2 id="acc-h">Doplňky, které dávají smysl</h2></div>
      <a class="more" href="<?= e($tabUrl('prislusenstvi')) ?>">Všechno příslušenství</a>
    </div>
    <ul class="acc-grid">
      <?php foreach ($accTeaser as $a): ?>
      <li><a href="<?= e(url('product.php?p=' . $a['slug'])) ?>">
        <span class="acc-art"><?= art_of($a, $colors) ?></span>
        <span class="acc-meta"><span class="kicker"><?= e($a['series']) ?></span><strong><?= e($a['name']) ?></strong><span class="acc-pr"><?= price_html($a['min_price'], $a['min_price_orig'] ?? null, true) ?></span></span>
      </a></li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
<?php endif; ?>
<?php endif; ?>

<section class="catalog" id="katalog">
  <div class="wrap">
    <div class="section-head">
      <div>
        <p class="kicker"><?= $n ?> <?= $word ?></p>
        <h2><?= $q !== '' ? 'Výsledky pro „' . e($q) . '“' : ($cat !== '' ? e(categories()[$cat]) : 'Celá nabídka') ?></h2>
      </div>
    </div>

    <div class="toolbar">
      <nav class="tabs" aria-label="Kategorie">
        <a href="<?= e($tabUrl('')) ?>"<?= $cat === '' ? ' aria-current="page"' : '' ?>>Vše</a>
        <?php foreach (category_slugs() as $slug => $c): ?>
        <a href="<?= e($tabUrl($slug)) ?>"<?= $cat === $c ? ' aria-current="page"' : '' ?>><?= e(categories()[$c]) ?> <span><?= (int)($catCounts[$c] ?? 0) ?></span></a>
        <?php endforeach; ?>
      </nav>
      <form class="filters" method="get" action="<?= e(url('/')) ?>#katalog" role="search">
        <?php if ($katSlug !== ''): ?><input type="hidden" name="kat" value="<?= e($katSlug) ?>"><?php endif; ?>
        <label class="search">
          <span class="sr">Hledat</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
          <input name="q" type="search" placeholder="Hledat, např. 17 Pro nebo kryt" value="<?= e($q) ?>">
        </label>
        <label class="sr" for="rada">Řada</label>
        <select id="rada" name="rada" data-autosubmit>
          <option value="">Všechny řady</option>
          <?php foreach ($seriesList as $s): ?><option value="<?= e($s) ?>"<?= $s === $series ? ' selected' : '' ?>><?= e($s) ?></option><?php endforeach; ?>
        </select>
        <label class="sr" for="razeni">Řazení</label>
        <select id="razeni" name="razeni" data-autosubmit>
          <option value="">Doporučené</option>
          <option value="cena-asc"<?= $sort === 'cena-asc' ? ' selected' : '' ?>>Od nejlevnějšího</option>
          <option value="cena-desc"<?= $sort === 'cena-desc' ? ' selected' : '' ?>>Od nejdražšího</option>
        </select>
        <button class="btn btn-small btn-search" type="submit">Hledat</button>
      </form>
    </div>

    <?php if (!$products): ?>
      <div class="empty">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <h3>Nic jsme nenašli</h3>
        <p>Zkuste kratší dotaz nebo zrušte filtry.</p>
        <p><a class="btn" href="<?= e(url('/')) ?>#katalog">Zobrazit celou nabídku</a></p>
      </div>
    <?php else: ?>
    <ul class="grid">
      <?php foreach ($products as $p): $cl = $colors[$p['id']] ?? []; $soldout = ((int)$p['stock'] <= 0); ?>
      <li class="card card-<?= e($p['category']) ?><?= $soldout ? ' is-out' : '' ?>">
        <a class="card-link" href="<?= e(url('product.php?p=' . $p['slug'])) ?>">
          <span class="art"><?= art_of($p, $colors) ?>
            <?php if ($soldout): ?><span class="tag">Prodáno</span><?php elseif ($p['category'] === 'used'): ?><span class="tag tag-used">Použitý<?= has_discount('used') ? ' · −' . sale_percent('used') . ' %' : '' ?></span><?php elseif (sale_active()): ?><span class="tag tag-sale">−<?= sale_percent() ?> %</span><?php elseif ($p['is_featured']): ?><span class="tag tag-accent">Novinka</span><?php endif; ?></span>
          <span class="card-body">
            <span class="kicker"><?= $p['category'] === 'accessory' ? e($p['brand']) . ' · ' . e($p['series']) : ($p['category'] === 'used' ? 'Bazar · 1 kus' : 'iPhone · ' . e($p['series'])) ?></span>
            <span class="card-title"><?= e($p['name']) ?></span>
            <span class="card-sub"><?= e($p['tagline']) ?></span>
          </span>
        </a>
        <div class="card-foot">
          <p class="price"><?= $p['min_price'] !== null ? price_html($p['min_price'], $p['min_price_orig'] ?? null, true) : 'Cena na dotaz' ?></p>
          <ul class="dots" aria-label="Dostupné barvy">
            <?php foreach (array_slice($cl, 0, 6) as $c): ?><li style="--c:<?= e($c['color_hex']) ?>" title="<?= e($c['color']) ?>"><span class="sr"><?= e($c['color']) ?></span></li><?php endforeach; ?>
            <?php if (count($cl) > 6): ?><li class="more-dots">+<?= count($cl) - 6 ?></li><?php endif; ?>
          </ul>
        </div>
      </li>
      <?php endforeach; ?>
    </ul>
    <?php endif; ?>
  </div>
</section>
<?php render_footer();
