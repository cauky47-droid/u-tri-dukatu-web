<?php
require __DIR__ . '/_auth.php';
require_admin();

$kat = (string)($_GET['kat'] ?? '');
if (!isset(categories()[$kat])) $kat = '';
$rows = q('SELECT p.*, COUNT(v.id) AS nvar, COALESCE(SUM(v.stock),0) AS stock, MIN(v.price) AS pmin, MAX(v.price) AS pmax,
                  (SELECT v2.image FROM variants v2 WHERE v2.product_id = p.id AND v2.image IS NOT NULL AND v2.image <> \'\' ORDER BY v2.sort_order LIMIT 1) AS vimg,
                  (SELECT v3.color_hex FROM variants v3 WHERE v3.product_id = p.id ORDER BY v3.sort_order LIMIT 1) AS hex
           FROM products p LEFT JOIN variants v ON v.product_id = p.id ' . ($kat !== '' ? 'WHERE p.category = ? ' : '') . '
           GROUP BY p.id ORDER BY p.category DESC, p.sort_order, p.id', $kat !== '' ? [$kat] : [])->fetchAll();

admin_header('Produkty', 'products.php');
?>
<div class="page-h">
  <h1>Produkty</h1>
  <a class="b" href="<?= e(url('admin/product.php' . ($kat === 'accessory' ? '?kat=accessory' : ''))) ?>">+ Nový produkt</a>
</div>
<nav class="tabs" aria-label="Kategorie">
  <a href="<?= e(url('admin/products.php')) ?>"<?= $kat === '' ? ' aria-current="page"' : '' ?>>Vše</a>
  <?php foreach (categories() as $k => $l): ?><a href="<?= e(url('admin/products.php?kat=' . $k)) ?>"<?= $kat === $k ? ' aria-current="page"' : '' ?>><?= e($l) ?></a><?php endforeach; ?>
</nav>
<?php if (!$rows): ?>
  <div class="panel empty-s"><p>Zatím tu nic není.</p><p><a class="b" href="<?= e(url('admin/product.php')) ?>">Přidat první produkt</a></p></div>
<?php else: ?>
<div class="panel p0">
<table class="t">
  <thead><tr><th class="w-img"></th><th>Název</th><th>Řada / typ</th><th class="r">Varianty</th><th class="r">Sklad</th><th class="r">Cena</th><th>Stav</th></tr></thead>
  <tbody>
  <?php foreach ($rows as $p): $src = image_url($p['image'] ?: $p['vimg']); ?>
    <tr>
      <td class="w-img"><?php if ($src): ?><img src="<?= e($src) ?>" alt="" width="40" height="40" loading="lazy"><?php else: ?><span class="sw" style="--c:<?= e($p['hex'] ?: '#999') ?>"></span><?php endif; ?></td>
      <td><a href="<?= e(url('admin/product.php?id=' . $p['id'])) ?>"><strong><?= e($p['name']) ?></strong></a><?php if ($p['is_featured']): ?> <span class="pill-s">doporučený</span><?php endif; ?></td>
      <td><?= e($p['series']) ?><?php if ($p['category'] === 'accessory'): ?><br><span class="muted small"><?= e($p['brand']) ?></span><?php endif; ?></td>
      <td class="r"><?= (int)$p['nvar'] ?></td>
      <td class="r"><span class="qty<?= (int)$p['stock'] <= 0 ? ' qty-0' : '' ?>"><?= (int)$p['stock'] ?></span></td>
      <td class="r nowrap"><?= $p['pmin'] === null ? '–' : e(money($p['pmin'])) . ($p['pmax'] != $p['pmin'] ? ' – ' . e(money($p['pmax'])) : '') ?></td>
      <td><?= $p['is_active'] ? '<span class="st st-done">Aktivní</span>' : '<span class="st st-cancelled">Skrytý</span>' ?></td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
</div>
<?php endif; ?>
<?php admin_footer();
