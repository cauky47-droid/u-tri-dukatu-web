<?php $imgs = product_images($p); [$sc, $sl] = product_state($p); $c = categories()[$p['category']] ?? null;
$coin = $p['category'] !== 'militaria';
$params = array_filter([($coin ? 'Emitent' : 'Původ') => $p['issuer'], 'Ročník' => $p['yr'], 'Provedení' => $p['grade'], 'Kov' => $p['fineness'] ? 'zlato' : '', 'Ryzost' => $p['fineness'], 'Hmotnost' => grams($p['weight_g']), ($coin ? 'Průměr' : 'Rozměry') => $p['diameter'], 'Náklad' => $p['mintage'], ($coin ? 'Mincovna' : 'Značení a materiál') => $p['mint']]);
$ld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $p['name'], 'image' => img_url($imgs[0] ?? null, 1200), 'description' => $p['description'], 'sku' => 'UTD-' . $p['id'],
  'offers' => ['@type' => 'Offer', 'priceCurrency' => 'CZK'] + ((int)$p['price_czk'] > 0 ? ['price' => $p['price_czk']] : []) + ['availability' => 'https://schema.org/' . ($sc === 'in' || $sc === 'last' || $sc === 'inquiry' ? 'InStock' : ($sc === 'preorder' ? 'PreOrder' : 'OutOfStock'))]]; ?>
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<div class="wrap">
<nav class="crumbs" aria-label="Drobečková navigace"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('obchod') ?>">Obchod</a><?php if ($c): ?><a href="<?= url('obchod/' . $c['slug']) ?>"><?= e($c['name']) ?></a><?php endif; ?><span><?= e($p['name']) ?></span></nav>
<div class="detail">
  <div class="gallery" data-gallery>
    <div class="g-main"><?php if ($p['badge']): ?><span class="badge"><?= e($p['badge']) ?></span><?php endif; ?><?php if ($imgs): ?><a href="<?= img_url($imgs[0], 1200) ?>" data-zoom><img src="<?= img_url($imgs[0], 1200) ?>" alt="<?= e($p['name']) ?>" width="600" height="600"></a><?php else: ?><div class="noimg"><img src="<?= img_url(null) ?>" alt="" width="600" height="600"><p>Fotografie právě doplňujeme. Na vyžádání je pošleme e-mailem.</p></div><?php endif; ?></div>
    <?php if (count($imgs) > 1): ?><div class="g-thumbs"><?php foreach ($imgs as $i => $im): ?><button type="button" data-src="<?= img_url($im, 1200) ?>" aria-label="Fotografie <?= $i + 1 ?>"<?= $i ? '' : ' aria-current="true"' ?>><img src="<?= img_url($im) ?>" alt="" width="80" height="80" loading="lazy"></button><?php endforeach; ?></div><?php endif; ?>
  </div>
  <div class="d-info">
    <p class="eyebrow"><?= e($c['name'] ?? '') ?></p>
    <h1><?= e($p['name']) ?></h1>
    <ul class="d-facts"><?php foreach (['Ročník' => $p['yr'], 'Provedení' => $p['grade'], 'Hmotnost' => grams($p['weight_g'])] as $k => $v) if ($v) echo '<li><span>' . $k . '</span>' . e($v) . '</li>'; ?></ul>
    <div class="buybox">
      <?php $sale = product_sale($p); ?>
      <p class="d-price-row"><?= price_html($p, 'd-price') ?></p>
      <?php if ($sale): ?><p class="sale-note"><strong><?= e(setting('sale_label') ?: 'Akce') ?> −<?= $sale[1] ?> %</strong><?= setting('sale_until') ? ' · platí pro objednávky do ' . e(dt(setting('sale_until'), 'j. n. Y')) . ', při objednávce do tohoto data doručíme do Vánoc' : '' ?>. Přeškrtnutá cena je nejnižší cena za posledních 30 dní před slevou.</p><?php endif; ?>
      <p class="stock stock-<?= $sc ?>"><?= e($sl) ?><?= $sc === 'in' || $sc === 'last' ? ' · odesíláme do 24 hodin' : '' ?></p>
      <?php if ($sc === 'in' || $sc === 'last'): ?>
      <form class="add-form d-add" method="post" action="<?= url('ajax/kosik') ?>"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
        <div class="qty"><button type="button" data-step="-1" aria-label="Méně">−</button><input name="qty" type="number" value="1" min="1" max="<?= (int)$p['stock'] ?>" aria-label="Počet kusů"><button type="button" data-step="1" aria-label="Více">+</button></div>
        <button class="btn btn-gold btn-lg">Přidat do košíku</button></form>
      <?php elseif ($sc === 'inquiry'): ?><p class="muted">Cenu sdělíme obratem e-mailem, obvykle do 24 hodin. Rádi pošleme i další fotografie a detaily stavu.</p>
      <a class="btn btn-lg btn-gold" href="mailto:<?= e(setting('email')) ?>?subject=<?= rawurlencode('Dotaz na cenu: ' . $p['name'] . ' (UTD-' . $p['id'] . ')') ?>">Poptat cenu e-mailem</a>
      <?php elseif ($sc === 'preorder'): ?><a class="btn btn-lg btn-ghost" href="mailto:<?= e(setting('email')) ?>?subject=<?= rawurlencode('Rezervace: ' . $p['name']) ?>">Nezávazně rezervovat e-mailem</a>
      <?php else: ?><p class="muted">Položka je vyprodaná. Napište nám – podobné kusy často nabízíme v aukci.</p><a class="btn btn-ghost" href="mailto:<?= e(setting('email')) ?>?subject=<?= rawurlencode('Poptávka: ' . $p['name']) ?>">Poptat položku</a><?php endif; ?>
      <ul class="d-ship"><li>Doprava zdarma od <?= czk(setting('free_shipping_from')) ?></li><?php if ($coin): ?><li>Výdejní místa Zásilkovny po celé ČR</li><li>Pojištěná zásilka, diskrétní balení</li><?php else: ?><li>Pojištěná zásilka v pevném obalu na míru</li><li>Možnost osobního odběru</li><?php endif; ?></ul>
      <?= share_box(product_url($p), $p['name'], 'p/' . $p['slug']) ?>
    </div>
  </div>
</div>
<div class="d-tabs">
  <section><h2>Popis</h2><p><?= nl2br(e($p['description'])) ?></p><?php if ($sc === 'reserved'): ?><p class="reserved">Rezervováno</p><?php endif; ?></section>
  <section><h2>Parametry</h2><table class="params"><?php foreach ($params as $k => $v): ?><tr><th scope="row"><?= $k ?></th><td><?= e($v) ?></td></tr><?php endforeach; ?></table></section>
</div>
<?php if ($related): ?><section class="section"><div class="sec-head"><h2>Mohlo by vás zajímat</h2></div><div class="grid"><?php foreach ($related as $r) echo product_card($r); ?></div></section><?php endif; ?>
</div>
