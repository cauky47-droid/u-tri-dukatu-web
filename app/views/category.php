<?php $qs = $_GET; unset($qs['route']); $active = array_filter([$f['grade'], $f['pmin'], $f['pmax'], $f['stock']]); ?>
<div class="wrap">
<nav class="crumbs" aria-label="Drobečková navigace"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('obchod') ?>">Obchod</a><?php if ($cat): ?><span><?= e($cat['name']) ?></span><?php endif; ?></nav>
<header class="page-head"><h1><?= e($title) ?></h1><?php if ($cat): ?><p class="lead"><?= e($cat['intro']) ?></p><?php endif; ?></header>
<div class="shop-layout">
<aside class="filters"><form method="get" id="filters">
  <?php if ($isSearch): ?><input type="hidden" name="q" value="<?= e($f['q']) ?>"><?php endif; ?>
  <details open><summary>Kategorie</summary><ul class="f-cats"><li><a href="<?= url('obchod') ?>"<?= !$cat ? ' aria-current="page"' : '' ?>>Vše</a></li><?php foreach (categories() as $c): ?><li><a href="<?= url('obchod/' . $c['slug']) ?>"<?= $cat && $cat['slug'] === $c['slug'] ? ' aria-current="page"' : '' ?>><?= e($c['name']) ?> <small class="muted">(<?= (int)val('SELECT COUNT(*) FROM products WHERE active=1 AND category=?', [$c['slug']]) ?>)</small></a></li><?php endforeach; ?></ul></details>
  <?php $gr = grades($cat['slug'] ?? null); if ($gr): ?><details open><summary>Provedení</summary><?php foreach ($gr as $g): ?><label class="check"><input type="checkbox" name="provedeni[]" value="<?= e($g) ?>"<?= in_array($g, $f['grade'], true) ? ' checked' : '' ?>> <?= e($g) ?></label><?php endforeach; ?></details><?php endif; ?>
  <details open><summary>Cena (Kč)</summary><div class="range"><input type="number" name="od" min="0" step="100" placeholder="od" value="<?= e($f['pmin']) ?>" aria-label="Cena od"><span>–</span><input type="number" name="do" min="0" step="100" placeholder="do" value="<?= e($f['pmax']) ?>" aria-label="Cena do"></div></details>
  <label class="check"><input type="checkbox" name="skladem" value="1"<?= $f['stock'] ? ' checked' : '' ?>> Jen skladem</label>
  <input type="hidden" name="razeni" value="<?= e($f['sort']) ?>">
  <button class="btn btn-sm btn-block">Filtrovat</button>
  <?php if ($active): ?><a class="reset" href="<?= $isSearch ? url('hledat?q=' . rawurlencode($f['q'])) : url('obchod' . ($cat ? '/' . $cat['slug'] : '')) ?>">Zrušit filtry</a><?php endif; ?>
</form></aside>
<section>
  <div class="toolbar"><p><?= count($products) ?> <?= plural(count($products), 'položka', 'položky', 'položek') ?></p>
    <div class="sort" role="group" aria-label="Řazení"><?php foreach (['doporucene' => 'Doporučené', 'nejlevnejsi' => 'Nejlevnější', 'nejdrazsi' => 'Nejdražší', 'nejnovejsi' => 'Nejnovější'] as $k => $l): $qs['razeni'] = $k; ?><a href="?<?= e(http_build_query($qs)) ?>"<?= ($f['sort'] ?: 'doporucene') === $k ? ' aria-current="true"' : '' ?>><?= $l ?></a><?php endforeach; ?></div></div>
  <?php if (!$products): ?>
    <div class="empty"><h2>Nic jsme nenašli</h2><p><?= $isSearch ? 'Zkuste jiný výraz, například ročník nebo motiv mince.' : 'Zadaným filtrům neodpovídá žádná položka.' ?></p><a class="btn btn-ghost" href="<?= url('obchod') ?>">Zobrazit celou nabídku</a></div>
  <?php else: ?><div class="grid grid-3"><?php foreach ($products as $p) echo product_card($p); ?></div><?php endif; ?>
</section>
</div></div>
