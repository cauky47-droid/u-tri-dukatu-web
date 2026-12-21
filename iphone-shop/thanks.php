<?php
require __DIR__ . '/includes/layout.php';

$t = (string)($_GET['t'] ?? '');
$o = preg_match('~^[a-f0-9]{32}$~', $t) ? q('SELECT * FROM orders WHERE token = ?', [$t])->fetch() : false;
if (!$o) { require __DIR__ . '/404.php'; exit; }
$items = q('SELECT * FROM order_items WHERE order_id = ?', [$o['id']])->fetchAll();
$ship = cfg('shipping'); $pay = cfg('payment'); $st = status_labels();

// hned po odeslání objednávky jen potvrzení (platební údaje dostane zákazník e-mailem), při další návštěvě přes odkaz z e-mailu plný detail
$fresh = !empty($_GET['nova']);

// upozornění majiteli: jen jednou, hned po odeslání objednávky (odesílá prohlížeč, hosting nesmí ven)
$notify = null;
if (!empty($_SESSION['notify_order']) && hash_equals($_SESSION['notify_order'], $t) && notify_target() !== '') {
    unset($_SESSION['notify_order']);
    $lines = [];
    foreach ($items as $i) $lines[] = $i['name'] . ' (' . $i['variant_label'] . ') × ' . (int)$i['qty'] . ' – ' . money($i['price'] * $i['qty']);
    $notify = [
        'url'  => 'https://formsubmit.co/ajax/' . rawurlencode(notify_target()),
        'data' => [
            '_subject'  => '[' . cfg('site_name') . '] Nová objednávka č. ' . $o['number'] . ' – ' . money($o['total']),
            '_template' => 'table', '_captcha' => 'false', '_replyto' => $o['email'],
            'Objednávka' => $o['number'], 'Celkem' => money($o['total']), 'Variabilní symbol' => $o['number'],
            'Co udělat' => ($o['payment_method'] === 'prevod' ? 'Pošlete zákazníkovi e-mailem číslo účtu, VS ' . $o['number'] . ' a částku ' . money($o['total']) . '.' : 'Potvrďte zákazníkovi objednávku e-mailem.'),
            'Zboží' => implode("\n", $lines),
            'Zákazník' => $o['name'], 'Telefon' => $o['phone'], 'E-mail' => $o['email'],
            'Adresa' => trim($o['street'] . ', ' . $o['zip'] . ' ' . $o['city'], ' ,'),
            'Doprava' => $ship[$o['shipping_method']][0] ?? $o['shipping_method'],
            'Platba' => $pay[$o['payment_method']][0] ?? $o['payment_method'],
            'Poznámka' => (string)$o['note'],
            'Administrace' => abs_url('admin/order.php?id=' . $o['id']),
        ],
    ];
}

render_header('Objednávka č. ' . $o['number'], '', ['noindex' => true]);
?>
<div class="wrap narrow">
  <?php if ($fresh): ?>
  <div class="done-box">
    <span class="done-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
    <p class="eyebrow">Děkujeme za nákup</p>
    <h1>Objednávka č. <?= e($o['number']) ?> je dokončená</h1>
    <p class="lead">Platební údaje a všechny další informace vám obratem pošleme na e-mail <strong><?= e($o['email']) ?></strong>.</p>
    <p class="muted">S dotazy nám klidně <?= cfg('site_phone') ? 'zavolejte na ' . e(cfg('site_phone')) . ' nebo ' : '' ?>napište na <a href="mailto:<?= e(cfg('site_email')) ?>"><?= e(cfg('site_email')) ?></a>.</p>
    <?php if (strpos((string)$o['note'], '[DÁRKOVÉ BALENÍ]') === 0): ?><p class="xmas-box">Zboží vám vánočně zabalíme.</p><?php endif; ?>
    <p><a class="btn" href="<?= e(url('/')) ?>">Zpět do obchodu</a></p>
  </div>
  <?php else: ?>
  <p class="eyebrow">Děkujeme</p>
  <h1>Objednávka č. <?= e($o['number']) ?></h1>
  <?php if (strpos((string)$o['note'], '[DÁRKOVÉ BALENÍ]') === 0): ?><p class="xmas-box">Zboží vám vánočně zabalíme. Při objednávce do <?= e(sale_cfg()['xmas_by'] ?? '20. 12.') ?> garantujeme doručení do Vánoc.</p><?php endif; ?>
  <p class="lead">Přijali jsme ji <?= e(date('j. n. Y H:i', strtotime($o['created_at']))) ?>. Aktuální stav: <strong><?= e($st[$o['status']] ?? $o['status']) ?></strong>.</p>

  <?php if ($o['payment_method'] === 'prevod' && $o['status'] === 'new'): ?>
  <section class="notice" aria-labelledby="pl">
    <h2 id="pl">Platba převodem</h2>
    <dl class="specs">
      <?php if (cfg('bank_account')): ?><div><dt>Číslo účtu</dt><dd><?= e(cfg('bank_account')) ?></dd></div><?php else: ?><div><dt>Číslo účtu</dt><dd>pošleme vám e-mailem</dd></div><?php endif; ?>
      <?php if (cfg('iban')): ?><div><dt>IBAN</dt><dd><?= e(cfg('iban')) ?></dd></div><?php endif; ?>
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
  <p class="muted">Odkaz na tuto stránku si uložte – najdete na něm stav objednávky. Platební údaje a další informace vám pošleme na <?= e($o['email']) ?>.</p>
  <p><a class="btn btn-ghost" href="<?= e(url('/')) ?>">Zpět do obchodu</a></p>
  <?php endif; ?>
</div>
<?php if ($notify): ?>
<script>
(function () {
  var n = <?= json_encode($notify, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
  if (window.fetch) fetch(n.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(n.data), keepalive: true }).catch(function () {});
})();
</script>
<?php endif; ?>
<?php render_footer();
