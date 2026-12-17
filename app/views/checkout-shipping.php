<?php $c = checkout(); $key = setting('packeta_api_key'); $hasLot = lines_have_lot($lines); ?>
<div class="wrap">
<?= steps(2) ?>
<h1>Doprava a platba</h1>
<form method="post" class="cart-layout" id="shipform" data-total="<?= $total ?>"><?= csrf_field() ?>
<div>
  <fieldset class="opts"><legend>Způsob dopravy</legend>
  <?php foreach (shipping_methods() as $m): $ok = shipping_available($m, $total); $pr = shipping_price($m, $total); ?>
    <label class="opt<?= $ok ? '' : ' disabled' ?>"><input type="radio" name="shipping" value="<?= e($m['code']) ?>" data-price="<?= $pr ?>" data-label="<?= e($m['name']) ?>"<?= $ok ? '' : ' disabled' ?><?= ($c['shipping'] ?? '') === $m['code'] && $ok ? ' checked' : '' ?> required>
      <span class="opt-main"><b><?= e($m['name']) ?></b><small><?= e($ok ? $m['desc'] : 'Nelze použít pro zásilku nad ' . czk($m['max']) . '.') ?></small>
      <?php if ($m['pickup']): ?><span class="pickup" data-pickup-for="<?= e($m['code']) ?>">
        <?php if ($key): ?><button type="button" class="btn btn-sm btn-ghost" data-packeta="<?= e($key) ?>">Vybrat výdejní místo</button><?php endif; ?>
        <input name="pickup" value="<?= e($c['pickup'] ?? '') ?>" placeholder="Výdejní místo (název a adresa)" aria-label="Výdejní místo Zásilkovny"<?= $key ? ' readonly' : '' ?>><small><?= $key ? '' : 'Najdete na zasilkovna.cz/pobocky – vložte název a adresu.' ?></small></span><?php endif; ?></span>
      <span class="opt-price"><?= $pr ? czk($pr) : 'zdarma' ?></span></label>
  <?php endforeach; ?>
  </fieldset>
  <fieldset class="opts"><legend>Způsob platby</legend>
  <?php foreach (payment_methods() as $p): if ($p['code'] === 'uschova' && (!escrow_ready() || !$hasLot)) continue; $okMax = empty($p['max']) || $total <= (int)$p['max']; ?>
    <label class="opt"><input type="radio" name="payment" value="<?= e($p['code']) ?>" data-price="<?= (int)$p['price'] ?>" data-label="<?= e($p['name']) ?>" data-only="<?= e($p['only']) ?>" data-okmax="<?= $okMax ? 1 : 0 ?>"<?= ($c['payment'] ?? '') === $p['code'] ? ' checked' : '' ?> required>
      <span class="opt-main"><b><?= e($p['name']) ?></b><small data-desc="<?= e($p['desc']) ?>"><?= e($okMax ? $p['desc'] : 'Pro objednávky nad ' . czk($p['max']) . ' nelze použít.') ?></small><?php if ($p['code'] === 'uschova'): ?><small>Správce: <?= e(setting('escrow_name')) ?> · <a href="<?= url('stranka/uschova') ?>" target="_blank">Jak úschova funguje</a></small><?php endif; ?></span>
      <span class="opt-price"><?= $p['price'] ? czk($p['price']) : 'zdarma' ?></span></label>
  <?php endforeach; ?>
  </fieldset>
  <p class="cart-actions"><a href="<?= url('kosik') ?>">← Zpět do košíku</a></p>
</div>
<div class="summary-wrap"><?= summary_box($lines, $total, find_method(shipping_methods(), $c['shipping'] ?? ''), find_method(payment_methods(), $c['payment'] ?? '')) ?>
<button class="btn btn-gold btn-lg btn-block">Pokračovat k údajům</button></div>
</form>
</div>
<?php if ($key): ?><script src="https://widget.packeta.com/v6/www/js/library.js" defer></script><?php endif; ?>
