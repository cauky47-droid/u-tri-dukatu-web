<?php
require __DIR__ . '/includes/layout.php';

$slug = (string)($_GET['p'] ?? '');
$p = q('SELECT * FROM products WHERE slug = ? AND is_active = 1', [$slug])->fetch();
if (!$p) { require __DIR__ . '/404.php'; exit; }
$isAcc = $p['category'] === 'accessory';
$isUsed = $p['category'] === 'used';
$gallery = $isUsed ? gallery_images($p['image']) : [];

$variants = array_map(function ($v) use ($p) { return apply_sale($v, 'price', $p['category']); }, q('SELECT * FROM variants WHERE product_id = ? ORDER BY sort_order, id', [$p['id']])->fetchAll());
$storages = []; $colors = []; $thumbs = [];
foreach ($variants as $v) {
    $storages[$v['storage']] = true;
    if (!isset($colors[$v['color']])) $colors[$v['color']] = $v['color_hex'];
    $src = image_url($v['image'] ?: $p['image']);
    if ($src !== '' && !isset($thumbs[$v['color']]) && !in_array($src, $thumbs, true)) $thumbs[$v['color']] = $src;
}
$default = $variants[0] ?? null;
foreach ($variants as $v) { if ($v['stock'] > 0) { $default = $v; break; } }

$json = [];
foreach ($variants as $v) {
    $json[] = ['id' => (int)$v['id'], 's' => $v['storage'], 'c' => $v['color'], 'hex' => $v['color_hex'],
               'pd' => shade_hex($v['color_hex'], -0.28), 'pl' => shade_hex($v['color_hex'], 0.16),
               'price' => (int)$v['price'], 'orig' => (int)$v['price_orig'], 'stock' => (int)$v['stock'], 'img' => image_url($v['image'] ?: $p['image'])];
}
$prices = array_column($variants, 'price');
$totalStock = array_sum(array_column($variants, 'stock'));
$specs = parse_specs($p['specs']);
$info = $isAcc ? null : phone_content($p['slug']);
$infoBox = 'iPhone, kabel USB-C (1 m), dokumentace. Nabíjecí adaptér není součástí balení.';

// související produkty
if ($isAcc) {
    // telefony, ke kterým se příslušenství hodí (podle názvu modelu ve variantě)
    $names = array_keys($storages);
    $in = implode(',', array_fill(0, count($names), '?'));
    $related = $names ? q("SELECT p.*, MIN(v.price) AS min_price, MIN(v.image) AS vimg, MIN(v.color_hex) AS hex FROM products p JOIN variants v ON v.product_id = p.id
                           WHERE p.is_active = 1 AND p.category = 'phone' AND p.name IN ($in) GROUP BY p.id ORDER BY p.sort_order", $names)->fetchAll() : [];
    $related = apply_sale_all($related, 'min_price');
    $relTitle = 'Hodí se k';
    if (!$related) {
        $related = q("SELECT p.*, MIN(v.price) AS min_price, MIN(v.image) AS vimg, MIN(v.color_hex) AS hex FROM products p JOIN variants v ON v.product_id = p.id
                      WHERE p.is_active = 1 AND p.category = 'accessory' AND p.id <> ? GROUP BY p.id HAVING SUM(v.stock) > 0 ORDER BY p.series = ? DESC, p.sort_order LIMIT 4",
                     [$p['id'], $p['series']])->fetchAll();
        $related = apply_sale_all($related, 'min_price');
        $relTitle = 'Mohlo by se hodit';
    }
} else {
    // příslušenství přímo pro tento model + univerzální nabíjení
    $related = q("SELECT p.*, MIN(v.price) AS min_price, MIN(v.image) AS vimg, MIN(v.color_hex) AS hex,
                         MAX(CASE WHEN v.storage = ? THEN 1 ELSE 0 END) AS exact
                  FROM products p JOIN variants v ON v.product_id = p.id
                  WHERE p.is_active = 1 AND p.category = 'accessory' AND v.stock > 0
                  GROUP BY p.id
                  HAVING exact = 1 OR MAX(CASE WHEN v.storage LIKE 'iPhone%' THEN 1 ELSE 0 END) = 0
                  ORDER BY exact DESC, p.sort_order LIMIT 8", [$isUsed ? $p['series'] : $p['name']])->fetchAll();
    $related = apply_sale_all($related, 'min_price');
    $relTitle = 'Příslušenství pro ' . ($isUsed ? $p['series'] : $p['name']);
}

$ld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $p['name'], 'description' => $p['tagline'] . ' ' . $p['description'],
       'brand' => ['@type' => 'Brand', 'name' => $p['brand'] ?: 'Apple']];
if ($isUsed) $ld['itemCondition'] = 'https://schema.org/UsedCondition';
$ldImg = image_url($p['image']);
if ($ldImg !== '') $ld['image'] = abs_url($ldImg);
if ($prices) {
    $ld['offers'] = ['@type' => 'AggregateOffer', 'priceCurrency' => 'CZK', 'lowPrice' => min($prices), 'highPrice' => max($prices),
                     'offerCount' => count($variants), 'availability' => $totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'];
}
$head = '<script type="application/ld+json">' . json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
$catSlug = array_search($p['category'], category_slugs());

render_header($p['name'], $p['tagline'] . ' Skladem, česká záruka 24 měsíců.', ['canonical' => '/product.php?p=' . $p['slug'], 'head' => $head, 'body_class' => 'page-pdp']);
?>
<div class="wrap">
  <nav class="crumbs" aria-label="Drobečková navigace"><a href="<?= e(url('/')) ?>">Obchod</a><span aria-hidden="true">/</span><a href="<?= e(url('/?kat=' . $catSlug)) ?>#katalog"><?= e(categories()[$p['category']] ?? '') ?></a><span aria-hidden="true">/</span><span aria-current="page"><?= e($p['name']) ?></span></nav>
  <?php if (!$variants): ?>
    <div class="empty"><h1><?= e($p['name']) ?></h1><p>Tento produkt teď není v nabídce.</p><p><a class="btn" href="<?= e(url('/')) ?>#katalog">Zpět na nabídku</a></p></div>
  <?php else: ?>
  <div class="pdp<?= $isAcc ? ' pdp-acc' : '' ?><?= $isUsed ? ' pdp-used' : '' ?>">
    <header class="pdp-head">
      <p class="eyebrow"><?= $isAcc ? e($p['brand']) . ' · ' . e($p['series']) : ($isUsed ? 'Použitý iPhone · jediný kus' : 'iPhone · ' . e($p['series'])) ?></p>
      <h1><?= e($p['name']) ?></h1>
      <p class="lead"><?= e($p['tagline']) ?></p>
      <?php if ($info): ?>
      <ul class="pdp-chips"><?php foreach (array_slice($info['keyfacts'], 0, 4) as $kf): ?><li><strong><?= e($kf[0]) ?></strong> <?= e($kf[1]) ?></li><?php endforeach; ?></ul>
      <?php endif; ?>
      <?php if ($isUsed): ?>
      <ul class="pdp-chips"><?php foreach (['Stav', 'Kondice baterie', 'Balení'] as $k): if (!empty($specs[$k]) && $specs[$k] !== 'neuvedeno'): ?><li><strong><?= e($k) ?>:</strong> <?= e($specs[$k]) ?></li><?php endif; endforeach; ?></ul>
      <?php endif; ?>
    </header>

    <div class="stage" style="--tint:<?= e($default['color_hex']) ?>">
      <div class="art art-big" data-name="<?= e($p['name']) ?>"><?= product_art(['image' => $default['image'] ?: $p['image'], 'body_type' => $p['body_type']], $default['color_hex'], $p['name'] . ' – ' . $default['color'], false) ?></div>
      <?php if ($gallery): ?>
      <div class="thumbs" role="group" aria-label="Fotografie kusu">
        <?php foreach ($gallery as $gi => $src): ?>
        <button type="button" class="thumb<?= $src === image_url($p['image']) ? ' is-active' : '' ?>" data-thumb-src="<?= e($src) ?>" aria-label="Fotografie <?= $gi + 1 ?> z <?= count($gallery) ?>"><img src="<?= e($src) ?>" alt="" width="72" height="72" loading="lazy"></button>
        <?php endforeach; ?>
      </div>
      <?php elseif (count($thumbs) > 1): ?>
      <div class="thumbs" role="group" aria-label="Fotky podle barvy">
        <?php foreach ($thumbs as $cName => $src): ?>
        <button type="button" class="thumb<?= $cName === $default['color'] ? ' is-active' : '' ?>" data-thumb-color="<?= e($cName) ?>" aria-label="Zobrazit barvu <?= e($cName) ?>"><img src="<?= e($src) ?>" alt="" width="72" height="72" loading="lazy"></button>
        <?php endforeach; ?>
      </div>
      <?php endif; ?>
    </div>

    <div class="buy">
      <form method="post" action="<?= e(url('cart.php')) ?>" id="buy-form" data-variant-form>
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="add">
        <input type="hidden" name="product_id" value="<?= (int)$p['id'] ?>">

        <fieldset class="opt"<?= count($colors) < 2 ? ' hidden' : '' ?>>
          <legend><?= e($p['opt2_label']) ?> <span data-color-name><?= e($default['color']) ?></span></legend>
          <div class="swatches">
            <?php foreach ($colors as $name => $hex): ?>
            <label class="swatch" title="<?= e($name) ?>"><input type="radio" name="color" value="<?= e($name) ?>" <?= $name === $default['color'] ? 'checked' : '' ?>><span style="--c:<?= e($hex) ?>"></span><span class="sr"><?= e($name) ?></span></label>
            <?php endforeach; ?>
          </div>
        </fieldset>

        <fieldset class="opt"<?= count($storages) < 2 ? ' hidden' : '' ?>>
          <legend><?= e($p['opt1_label']) ?></legend>
          <div class="pills">
            <?php foreach (array_keys($storages) as $s): ?>
            <label class="pill"><input type="radio" name="storage" value="<?= e($s) ?>" <?= $s === $default['storage'] ? 'checked' : '' ?>><span><?= e($s) ?></span></label>
            <?php endforeach; ?>
          </div>
        </fieldset>

        <?php if (count($storages) < 2 || count($colors) < 2): ?>
        <dl class="opt-single">
          <?php if (count($storages) < 2): ?><div><dt><?= e($p['opt1_label']) ?></dt><dd><?= e($default['storage']) ?></dd></div><?php endif; ?>
          <?php if (count($colors) < 2): ?><div><dt><?= e($p['opt2_label']) ?></dt><dd><?= e($default['color']) ?></dd></div><?php endif; ?>
        </dl>
        <?php endif; ?>

        <div class="buy-box">
          <div class="buy-price">
            <p class="price-big"><span data-price><?= e(money($default['price'])) ?></span><?php if (has_discount($p['category'])): ?> <s class="was" data-price-orig><?= e(money($default['price_orig'])) ?></s><?php endif; ?></p>
            <p class="stock <?= $default['stock'] <= 0 ? 'out' : ($default['stock'] <= 2 ? 'low' : 'ok') ?>" data-stock role="status"><?= $default['stock'] <= 0 ? 'Vyprodáno' : ($default['stock'] <= 2 ? 'Poslední ' . (int)$default['stock'] . ' ks skladem' : 'Skladem') ?></p>
          </div>
          <?php if (has_discount($p['category'])): ?><p class="sale-note"><span class="tag-sale">−<?= sale_percent($p['category']) ?> %</span> <?= e($isUsed ? 'Bazarová cena oproti původní' : sale_cfg()['name']) ?> · ušetříte <strong data-save><?= e(money($default['price_orig'] - $default['price'])) ?></strong></p><?php endif; ?>
          <div class="buy-row" data-buy-row>
            <label class="sr" for="qty">Počet kusů</label>
            <select id="qty" name="qty"><?php for ($i = 1; $i <= max(1, min(5, (int)$default['stock'])); $i++): ?><option><?= $i ?></option><?php endfor; ?></select>
            <button class="btn btn-wide" type="submit" data-add <?= $default['stock'] <= 0 ? 'disabled' : '' ?>>Přidat do košíku</button>
          </div>
          
          <p class="muted small">Cena včetně DPH. <?= (int)$default['price'] >= (int)cfg('free_shipping_from') ? 'Doprava zdarma.' : 'Doprava zdarma od ' . e(money(cfg('free_shipping_from'))) . '.' ?></p>
        </div>
      </form>
      <script type="application/json" id="variants-json"><?= json_encode($json, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?></script>

      <ul class="assure">
        <?php if (sale_active()): ?>
        <li class="xmas"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19V6.5h-19zM12 6.5v14"/><path d="M12 6.5C10 3 6.5 3.5 7.5 5.5 8.2 6.6 12 6.5 12 6.5zM12 6.5c2-3.5 5.5-3 4.5-1-.7 1.1-4.5 1-4.5 1z"/></svg><span><strong>Doručení do Vánoc garantujeme</strong>Při objednávce do <?= e(sale_cfg()['xmas_by']) ?>, dárkové balení zdarma</span></li>
        <?php endif; ?>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg><span><strong>Doručení za 1–2 dny</strong>Zásilkovna, PPL nebo osobně</span></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/></svg><span><strong><?= $isUsed ? 'Záruka 12 měsíců' : 'Záruka 24 měsíců' ?></strong>Vrácení do 14 dnů bez udání důvodu</span></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/></svg><span><strong><?= $isAcc ? 'Originální balení' : ($isUsed ? 'Prověřený kus' : 'Nový a zapečetěný') ?></strong><?= $isAcc ? 'Ověřená kompatibilita' : ($isUsed ? 'Fotky přesně tohoto telefonu' : 'Česká distribuce a faktura') ?></span></li>
      </ul>
    </div>
  </div>
  <?php endif; ?>
</div>

<?php if ($variants && $info): ?>
<nav class="pdp-nav" aria-label="Sekce stránky">
  <div class="wrap pdp-nav-in">
    <strong><?= e($p['name']) ?></strong>
    <a href="#prehled">Přehled</a><a href="#co-umi">Co umí</a><a href="#parametry">Parametry</a><?php if ($related): ?><a href="#prislusenstvi">Příslušenství</a><?php endif; ?>
  </div>
</nav>

<section class="facts" id="prehled" aria-label="Klíčové parametry">
  <div class="wrap">
    <ul class="facts-list"><?php foreach ($info['keyfacts'] as $kf): ?><li><strong><?= e($kf[0]) ?></strong><span><?= e($kf[1]) ?></span></li><?php endforeach; ?></ul>
  </div>
</section>

<section class="pdp-sec" id="co-umi" aria-labelledby="cu-h">
  <div class="wrap">
    <div class="intro">
      <div><p class="kicker">Co umí</p><h2 id="cu-h"><?= e($p['tagline']) ?></h2></div>
      <div class="intro-text"><?php foreach ($info['intro'] as $para): ?><p><?= e($para) ?></p><?php endforeach; ?></div>
    </div>
    <ul class="features">
      <?php foreach ($info['features'] as $ft): ?>
      <li><span class="ft-ico"><?= feature_icon($ft[0]) ?></span><h3><?= e($ft[1]) ?></h3><p><?= e($ft[2]) ?></p></li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>

<section class="pdp-sec pdp-specs" id="parametry" aria-labelledby="par-h">
  <div class="wrap">
    <div class="section-head"><div><p class="kicker">Technické údaje</p><h2 id="par-h">Kompletní parametry</h2></div></div>
    <div class="spec-groups">
      <?php $gi = 0; foreach ($info['specs'] as $group => $rows): $gi++; ?>
      <details class="spec-group"<?= $gi <= 2 ? ' open' : '' ?> data-spec-group>
        <summary><h3><?= e($group) ?></h3><span class="chev" aria-hidden="true"></span></summary>
        <dl><?php foreach ($rows as $r): ?><div><dt><?= e($r[0]) ?></dt><dd><?= e($r[1]) ?></dd></div><?php endforeach; ?></dl>
      </details>
      <?php endforeach; ?>
      <details class="spec-group" data-spec-group>
        <summary><h3>Obsah balení</h3><span class="chev" aria-hidden="true"></span></summary>
        <p class="box-note"><?= e($infoBox) ?></p>
      </details>
    </div>
    <p class="muted small spec-foot">Údaje vycházejí z oficiálních informací výrobce. Výdrž baterie se liší podle nastavení a způsobu používání.</p>
  </div>
</section>
<?php elseif ($variants): ?>
<div class="wrap">
  <div class="detail">
    <section>
      <p class="kicker">Popis</p>
      <h2><?= $isAcc ? 'O produktu' : ($isUsed ? 'O tomto kusu' : 'O telefonu') ?></h2>
      <p class="prose-lg"><?= nl2br(e($p['description'])) ?></p>
    </section>
    <?php if ($specs): ?>
    <section>
      <p class="kicker">Specifikace</p>
      <h2>Parametry</h2>
      <dl class="specs"><?php foreach ($specs as $k => $val): ?><div><dt><?= e($k) ?></dt><dd><?= e($val) ?></dd></div><?php endforeach; ?></dl>
    </section>
    <?php endif; ?>
  </div>
</div>
<?php endif; ?>

<?php if ($variants && $related): ?>
<section class="related" id="prislusenstvi" aria-labelledby="rel-h">
  <div class="wrap">
    <div class="section-head"><div><p class="kicker"><?= $isAcc ? 'Kompatibilita' : 'Příslušenství' ?></p><h2 id="rel-h"><?= e($relTitle) ?></h2></div>
      <?php if (!$isAcc): ?><a class="more" href="<?= e(url('/?kat=prislusenstvi')) ?>#katalog">Všechno příslušenství</a><?php endif; ?></div>
    <ul class="acc-grid">
      <?php foreach ($related as $r): ?>
      <li><a href="<?= e(url('product.php?p=' . $r['slug'])) ?>">
        <span class="acc-art"><?= product_art(['image' => $r['image'] ?: $r['vimg'], 'body_type' => $r['body_type']], $r['hex'] ?: '#888888', $r['name']) ?></span>
        <span class="acc-meta"><span class="kicker"><?= e($r['series']) ?></span><strong><?= e($r['name']) ?></strong><span class="acc-pr"><?= price_html($r['min_price'], $r['min_price_orig'] ?? null, true) ?></span></span>
      </a></li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
<?php endif; ?>

<?php if ($variants): ?>
<div class="buybar" data-buybar aria-hidden="true">
  <div class="buybar-in">
    <div class="buybar-txt"><span><?= e($p['name']) ?></span><strong data-buybar-price><?= e(money($default['price'])) ?></strong></div>
    <button class="btn" type="submit" form="buy-form" data-buybar-btn tabindex="-1" <?= $default['stock'] <= 0 ? 'disabled' : '' ?>>Do košíku</button>
  </div>
</div>
<?php endif; ?>
<?php render_footer();
