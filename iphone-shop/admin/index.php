<?php
require __DIR__ . '/_auth.php';
require_admin();

$stats = q("SELECT
    SUM(status = 'new') AS n_new,
    SUM(status = 'paid') AS n_paid,
    SUM(status = 'shipped') AS n_shipped,
    COALESCE(SUM(CASE WHEN status <> 'cancelled' AND created_at > ? THEN total END), 0) AS revenue,
    SUM(status <> 'cancelled' AND created_at > ?) AS n_30
  FROM orders", [ago(30 * 86400), ago(30 * 86400)])->fetch();
$low = q('SELECT v.*, p.name AS pname, p.id AS pid FROM variants v JOIN products p ON p.id = v.product_id
          WHERE v.stock <= 2 AND p.is_active = 1 ORDER BY v.stock ASC, p.sort_order, v.sort_order LIMIT 20')->fetchAll();
$latest = q('SELECT * FROM orders ORDER BY id DESC LIMIT 8')->fetchAll();

admin_header('Přehled', 'index.php');
?>
<h1>Přehled</h1>
<?php if (notify_target() === ''): ?><p class="ferr" style="padding:12px 14px;border:1px solid currentColor;border-radius:8px"><strong>Upozornění na nové objednávky se neodesílají.</strong> Doplňte e-mail v <a href="<?= e(url('admin/settings.php')) ?>">Nastavení obchodu</a>.</p><?php endif; ?>
<div class="kpis">
  <a class="kpi" href="<?= e(url('admin/orders.php?stav=new')) ?>"><span>Nové objednávky</span><strong><?= (int)$stats['n_new'] ?></strong></a>
  <a class="kpi" href="<?= e(url('admin/orders.php?stav=paid')) ?>"><span>Zaplacené k odeslání</span><strong><?= (int)$stats['n_paid'] ?></strong></a>
  <div class="kpi"><span>Tržby za 30 dní</span><strong><?= e(money($stats['revenue'])) ?></strong><em><?= (int)$stats['n_30'] ?> objednávek</em></div>
  <a class="kpi<?= $low ? ' kpi-warn' : '' ?>" href="#sklad"><span>Docházející varianty</span><strong><?= count($low) ?></strong></a>
</div>

<div class="cols">
  <section class="panel">
    <div class="panel-h"><h2>Poslední objednávky</h2><a href="<?= e(url('admin/orders.php')) ?>">Všechny →</a></div>
    <?php if (!$latest): ?>
      <p class="empty-s">Zatím žádné objednávky. Jakmile někdo nakoupí, uvidíte ji tady.</p>
    <?php else: ?>
    <table class="t">
      <thead><tr><th>Číslo</th><th>Zákazník</th><th>Stav</th><th class="r">Částka</th></tr></thead>
      <tbody>
      <?php foreach ($latest as $o): ?>
        <tr><td><a href="<?= e(url('admin/order.php?id=' . $o['id'])) ?>"><?= e($o['number']) ?></a><br><span class="muted small"><?= e(date('j. n. H:i', strtotime($o['created_at']))) ?></span></td>
          <td class="trunc"><?= e($o['name']) ?></td><td><?= status_badge($o['status']) ?></td><td class="r"><?= e(money($o['total'])) ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <?php endif; ?>
  </section>

  <section class="panel" id="sklad">
    <div class="panel-h"><h2>Nízký sklad <span class="muted">(≤ 2 ks)</span></h2></div>
    <?php if (!$low): ?>
      <p class="empty-s">Všechny varianty mají dost kusů.</p>
    <?php else: ?>
    <table class="t">
      <thead><tr><th>Model</th><th>Varianta</th><th class="r">Ks</th></tr></thead>
      <tbody>
      <?php foreach ($low as $v): ?>
        <tr><td><a href="<?= e(url('admin/product.php?id=' . $v['pid'])) ?>"><?= e($v['pname']) ?></a></td>
          <td><?= e($v['storage']) ?> · <?= e($v['color']) ?></td>
          <td class="r"><span class="qty<?= (int)$v['stock'] <= 0 ? ' qty-0' : '' ?>"><?= (int)$v['stock'] ?></span></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <?php endif; ?>
  </section>
</div>
<?php admin_footer();
