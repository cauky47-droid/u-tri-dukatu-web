<?php
require __DIR__ . '/_auth.php';
require_admin();

$labels = status_labels();
$stav = (string)($_GET['stav'] ?? '');
if ($stav !== '' && !isset($labels[$stav])) $stav = '';
$hledat = trim((string)($_GET['q'] ?? ''));
$page = max(1, (int)($_GET['str'] ?? 1));
$per = 30;

$where = []; $params = [];
if ($stav !== '') { $where[] = 'status = ?'; $params[] = $stav; }
if ($hledat !== '') {
    $like = '%' . addcslashes($hledat, '%_\\') . '%';
    $where[] = '(number LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ?)';
    array_push($params, $like, $like, $like, $like);
}
$w = $where ? 'WHERE ' . implode(' AND ', $where) : '';
$total = (int)q("SELECT COUNT(*) FROM orders $w", $params)->fetchColumn();
$pages = max(1, (int)ceil($total / $per));
$page = min($page, $pages);
$orders = q("SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS pcs FROM orders o $w ORDER BY o.id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params)->fetchAll();
$counts = q('SELECT status, COUNT(*) c FROM orders GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
$ship = cfg('shipping'); $pay = cfg('payment');

$link = function ($s, $pg = 1) use ($hledat) {
    $qs = array_filter(['stav' => $s, 'q' => $hledat, 'str' => $pg > 1 ? $pg : '']);
    return url('admin/orders.php' . ($qs ? '?' . http_build_query($qs) : ''));
};

admin_header('Objednávky', 'orders.php');
?>
<div class="page-h"><h1>Objednávky</h1></div>
<nav class="tabs" aria-label="Filtr podle stavu">
  <a href="<?= e($link('')) ?>"<?= $stav === '' ? ' aria-current="page"' : '' ?>>Všechny <span><?= array_sum($counts) ?></span></a>
  <?php foreach ($labels as $k => $l): ?>
  <a href="<?= e($link($k)) ?>"<?= $stav === $k ? ' aria-current="page"' : '' ?>><?= e($l) ?> <span><?= (int)($counts[$k] ?? 0) ?></span></a>
  <?php endforeach; ?>
</nav>
<form class="search" method="get" action="<?= e(url('admin/orders.php')) ?>" role="search">
  <?php if ($stav !== ''): ?><input type="hidden" name="stav" value="<?= e($stav) ?>"><?php endif; ?>
  <label class="sr" for="oq">Hledat</label>
  <input id="oq" type="search" name="q" value="<?= e($hledat) ?>" placeholder="Číslo, jméno, e-mail, telefon">
  <button class="b b-ghost" type="submit">Hledat</button>
</form>

<?php if (!$orders): ?>
  <div class="panel empty-s"><p><?= $stav || $hledat ? 'Žádná objednávka neodpovídá filtru.' : 'Zatím žádné objednávky.' ?></p>
    <?php if ($stav || $hledat): ?><p><a href="<?= e(url('admin/orders.php')) ?>">Zrušit filtr</a></p><?php endif; ?></div>
<?php else: ?>
<div class="panel p0 t-scroll">
<table class="t">
  <thead><tr><th>Číslo</th><th>Datum</th><th>Zákazník</th><th>Doprava / platba</th><th class="r">Ks</th><th class="r">Celkem</th><th>Stav</th></tr></thead>
  <tbody>
  <?php foreach ($orders as $o): ?>
    <tr>
      <td><a href="<?= e(url('admin/order.php?id=' . $o['id'])) ?>"><strong><?= e($o['number']) ?></strong></a></td>
      <td class="nowrap"><?= e(date('j. n. Y H:i', strtotime($o['created_at']))) ?></td>
      <td class="trunc"><?= e($o['name']) ?><br><span class="muted small"><?= e($o['email']) ?></span></td>
      <td class="small"><?= e($ship[$o['shipping_method']][0] ?? $o['shipping_method']) ?><br><span class="muted"><?= e($pay[$o['payment_method']][0] ?? $o['payment_method']) ?></span></td>
      <td class="r"><?= (int)$o['pcs'] ?></td>
      <td class="r nowrap"><?= e(money($o['total'])) ?></td>
      <td><?= status_badge($o['status']) ?></td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
</div>
<?php if ($pages > 1): ?>
<nav class="pager" aria-label="Stránkování">
  <?php for ($i = 1; $i <= $pages; $i++): ?>
    <a href="<?= e($link($stav, $i)) ?>"<?= $i === $page ? ' aria-current="page"' : '' ?>><?= $i ?></a>
  <?php endfor; ?>
</nav>
<?php endif; ?>
<?php endif; ?>
<?php admin_footer();
