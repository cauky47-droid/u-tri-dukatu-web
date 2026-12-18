<?php
require __DIR__ . '/includes/layout.php';

$t = (string)($_GET['t'] ?? '');
$o = preg_match('~^[a-f0-9]{32}$~', $t) ? q('SELECT * FROM orders WHERE token = ?', [$t])->fetch() : false;
if (!$o) { require __DIR__ . '/404.php'; exit; }
$items = q('SELECT * FROM order_items WHERE order_id = ?', [$o['id']])->fetchAll();
$ship = cfg('shipping'); $pay = cfg('payment'); $st = status_labels();

render_header('Objednávka č. ' . $o['number'], '', ['noindex' => true]);
?>
<div class="wrap narrow">
  <p class="eyebrow">Děkujeme</p>
  <h1>Objednávka č. <?= e($o['number']) ?></h1>
  <?php if (strpos((string)$o['note'], '[DÁRKOVÉ BALENÍ]') === 0): ?><p class="xmas-box">Zboží vám vánočně zabalíme. Při objednávce do <?= e(sale_cfg()['xmas_by'] ?? '21. 12.') ?> garantujeme doručení do Vánoc.</p><?php endif; ?>
  <p class="lead">Přijali jsme ji <?= e(date('j. n. Y H:i', strtotime($o['created_at']))) ?>. Aktuální stav: <strong><?= e($st[$o['status']] ?? $o['status']) ?></strong>.</p>

  <?php if ($o['payment_method'] === 'prevod' && $o['status'] === 'new'): ?>
  <section class="notice" aria-labelledby="pl">
    <h2 id="pl">Platba převodem</h2>
    <dl class="specs">
      <div><dt>Číslo účtu</dt><dd><?= e(cfg('bank_account')) ?></dd></div>
      <div><dt>IBAN</dt><dd><?= e(cfg('iban')) ?></dd></div>
      <div><dt>Variabilní symbol</dt><dd><?= e($o['number']) ?></dd></div>
      <div><dt>Částka</dt><dd><?= e(money($o['total'])) ?></dd></div>
    </dl>
    <p class="muted">Po připsání platby objednávku odešleme.</p>
  </section>
  <?php endif; ?>

  <ul class="lines compact">
    <?php foreach ($items as $i): ?>
    <li class="line"><div class="line-info"><strong><?= e($i['name']) ?></strong><span class="muted"><?= e($i['variant_label']) ?> × <?= (int)$i['qty'] ?></span></div><div class="line-sum"><?= e(money($i['price'] * $i['qty'])) ?></div></li>
    <?php endforeach; ?>
  </ul>
  <div class="summary">
    <p><span>Doprava – <?= e($ship[$o['shipping_method']][0] ?? $o['shipping_method']) ?></span><span><?= e(money($o['shipping_price'])) ?></span></p>
    <p><span>Platba – <?= e($pay[$o['payment_method']][0] ?? $o['payment_method']) ?></span><span><?= e(money($o['payment_price'])) ?></span></p>
    <p class="grand"><span>Celkem</span><strong><?= e(money($o['total'])) ?></strong></p>
  </div>
  <p class="muted">Odkaz na tuto stránku si uložte – najdete na něm stav objednávky. Potvrzení jsme poslali na <?= e($o['email']) ?>.</p>
  <p><a class="btn btn-ghost" href="<?= e(url('/')) ?>">Zpět do obchodu</a></p>
</div>
<?php render_footer();
