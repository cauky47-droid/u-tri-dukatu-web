<?php $paid = in_array($o['status'], ['zaplacena', 'odeslana', 'vyrizena', 'pripravena'], true); ?>
<div class="wrap narrow">
<?php if ($isNew): ?><?= steps(4) ?><div class="thanks"><h1>Děkujeme, objednávka č. <?= e($o['code']) ?> je dokončená</h1><p>Platební údaje a všechny další informace vám obratem pošleme na e-mail <b><?= e($o['email']) ?></b>.</p><p class="muted small">S dotazy nám klidně <?= setting('phone') ? 'zavolejte na ' . e(setting('phone')) . ' nebo ' : '' ?>napište na <a href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a>.</p><p><a class="btn btn-ghost" href="<?= url('obchod') ?>">Pokračovat v nákupu</a></p></div>
<?php else: ?><h1>Objednávka č. <?= e($o['code']) ?></h1><?php endif; ?>
<?php if (!$isNew): ?>
<p class="status-line">Stav: <span class="tag tag-<?= $o['status'] === 'stornovana' ? 'warn' : 'ok' ?>"><?= e(status_label($o['status'])) ?></span> · vytvořena <?= dt($o['created_at']) ?><?= $o['tracking'] ? ' · sledování zásilky: <b>' . e($o['tracking']) . '</b>' : '' ?></p>
<?php $esc = $o['payment_code'] === 'uschova'; if (in_array($o['payment_code'], ['prevod', 'uschova'], true) && $o['status'] === 'nova'): ?>
<section class="paybox"><div><h2><?= $esc ? 'Platba do úschovy' : 'Platba převodem' ?></h2><?php if ($esc): ?><p class="small">Peníze posíláte na oddělený účet úschovy, který vede <b><?= e(setting('escrow_name')) ?></b><?= setting('escrow_ico') ? ' (IČO ' . e(setting('escrow_ico')) . ')' : '' ?>. Prodávajícímu je uvolní až po potvrzení převzetí zásilky. <a href="<?= url('stranka/uschova') ?>">Podmínky úschovy</a></p><?php endif; ?><dl class="kv"><dt>Číslo účtu</dt><dd><?= e(setting($esc ? 'escrow_account' : 'bank_account') ?: 'zašleme vám e-mailem') ?></dd><dt>Variabilní symbol</dt><dd><?= e($o['code']) ?></dd><dt>Částka</dt><dd><b><?= czk($o['total']) ?></b></dd><dt>Splatnost</dt><dd><?= dt(date('Y-m-d', strtotime($o['created_at']) + (int)setting('payment_days') * 86400), 'j. n. Y') ?></dd></dl><p class="muted small">Zboží rezervujeme do data splatnosti a odešleme po připsání platby.</p></div>
<?php if (setting($esc ? 'escrow_iban' : 'iban')): ?><figure class="qr"><canvas data-qr="<?= e(spd_string($o)) ?>" width="200" height="200" aria-label="QR platba"></canvas><figcaption>QR Platba – naskenujte v bankovní aplikaci</figcaption></figure><?php endif; ?></section>
<?php endif; ?>
<?php if ($esc && in_array($o['status'], ['uschova', 'odeslana'], true)): ?>
<section class="paybox escrow-box"><div><h2>Úschova kupní ceny</h2>
<ol class="esc-steps"><li class="done">Objednávka vytvořena</li><li class="done">Platba přijata do úschovy</li><li class="<?= $o['status'] === 'odeslana' ? 'done' : '' ?>">Zásilka odeslána<?= $o['tracking'] ? ' (' . e($o['tracking']) . ')' : '' ?></li><li>Potvrzení převzetí → uvolnění platby</li></ol>
<?php if ($o['status'] === 'odeslana'): ?><form method="post"><?= csrf_field() ?><p class="small">Zkontrolujte zásilku. Pokud vše odpovídá popisu, potvrďte převzetí. Nepotvrdíte-li ani nenahlásíte problém do <?= (int)setting('escrow_days') ?> dnů od doručení, úschova se uvolní automaticky.</p><button class="btn btn-gold" name="release" value="1" onclick="return confirm('Potvrdit převzetí a uvolnit platbu prodávajícímu?')">Potvrzuji převzetí v pořádku</button></form><?php endif; ?>
<details class="dispute"><summary>Nahlásit problém se zásilkou</summary><form method="post"><?= csrf_field() ?><div class="field"><label for="reason">Popište problém</label><textarea id="reason" name="reason" rows="3" required maxlength="1000"></textarea></div><button class="btn btn-ghost btn-sm" name="dispute" value="1">Odeslat a pozastavit úschovu</button></form></details>
</div></section>
<?php endif; ?>
<table class="cart-table compact"><tbody>
<?php foreach ($items as $i): ?><tr><td class="c-img"><img src="<?= img_url($i['image']) ?>" alt="" width="56" height="56"></td><td><?= e($i['name']) ?></td><td><?= (int)$i['qty'] ?> ks</td><td class="r"><?= czk($i['unit_price'] * $i['qty']) ?></td></tr><?php endforeach; ?>
<tr><td></td><td><?= e($o['shipping_name']) ?><?= $o['pickup_point'] ? '<small class="muted">' . e($o['pickup_point']) . '</small>' : '' ?></td><td></td><td class="r"><?= $o['shipping_price'] ? czk($o['shipping_price']) : 'zdarma' ?></td></tr>
<tr><td></td><td><?= e($o['payment_name']) ?></td><td></td><td class="r"><?= $o['payment_price'] ? czk($o['payment_price']) : 'zdarma' ?></td></tr>
<tr class="grand"><td></td><td>Celkem</td><td></td><td class="r"><?= czk($o['total']) ?></td></tr></tbody></table>
<div class="row2 addr"><div><h3>Fakturační údaje</h3><p><?= e($o['name']) ?><br><?= $o['company'] ? e($o['company']) . ', IČO ' . e($o['ico']) . '<br>' : '' ?><?= e($o['street']) ?><br><?= e($o['zip'] . ' ' . $o['city']) ?><br><?= e($o['email']) ?> · <?= e($o['phone']) ?></p></div>
<?php if ($o['d_street']): ?><div><h3>Doručovací adresa</h3><p><?= e($o['d_name']) ?><br><?= e($o['d_street']) ?><br><?= e($o['d_zip'] . ' ' . $o['d_city']) ?></p></div><?php endif; ?></div>
<p><a class="btn btn-ghost" href="<?= url('obchod') ?>">Pokračovat v nákupu</a></p>
<?php endif; ?>
</div>
<script src="<?= asset('assets/js/qrcode-lib.js') ?>" defer></script>
<?php $nf = $_SESSION['notify_owner'] ?? null; if ($nf && ($nf['code'] ?? '') === $o['code']): unset($_SESSION['notify_owner']); ?>
<script>
(function () {
  var n = <?= json_encode(['url' => 'https://formsubmit.co/ajax/' . rawurlencode($nf['to']), 'data' => ['_subject' => $nf['subject'], '_template' => 'basic', '_captcha' => 'false', 'Objednávka' => $nf['text']]], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
  if (window.fetch) fetch(n.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(n.data), keepalive: true }).catch(function () {});
})();
</script>
<?php endif; ?>
