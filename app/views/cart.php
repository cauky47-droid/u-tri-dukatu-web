<div class="wrap">
<?= steps(1) ?>
<h1>Košík</h1>
<?php if (!$lines): ?>
  <div class="empty"><h2>Košík je prázdný</h2><p>Vyberte si z nabídky zlatých mincí nebo se zapojte do aukce.</p><a class="btn" href="<?= url('obchod') ?>">Pokračovat v nákupu</a></div>
<?php else: $free = (int)setting('free_shipping_from'); ?>
<form method="post" class="cart-layout"><?= csrf_field() ?>
<div>
  <table class="cart-table"><thead><tr><th colspan="2">Položka</th><th>Množství</th><th class="r">Cena</th><th><span class="sr">Odebrat</span></th></tr></thead><tbody>
  <?php foreach ($lines as $l): ?><tr<?= $l['error'] ? ' class="row-error"' : '' ?>>
    <td class="c-img"><img src="<?= img_url($l['image']) ?>" alt="" width="72" height="72"></td>
    <td><a href="<?= e($l['url']) ?>"><?= e($l['name']) ?></a><small class="muted"><?= e($l['meta']) ?></small><small class="muted"><?= czk($l['unit']) ?> / ks</small><?php if ($l['error']): ?><small class="error"><?= e($l['error']) ?></small><?php endif; ?></td>
    <td><?php if ($l['kind'] === 'product'): ?><div class="qty"><button type="button" data-step="-1" aria-label="Méně">−</button><input name="qty[<?= e($l['key']) ?>]" type="number" value="<?= $l['qty'] ?>" min="0" max="<?= max(1, $l['max']) ?>" aria-label="Počet kusů" data-autosubmit><button type="button" data-step="1" aria-label="Více">+</button></div><?php else: ?>1 ks<?php endif; ?></td>
    <td class="r"><b><?= czk($l['unit'] * $l['qty']) ?></b></td>
    <td><button class="x" name="remove" value="<?= e($l['key']) ?>" aria-label="Odebrat <?= e($l['name']) ?>">×</button></td></tr><?php endforeach; ?>
  </tbody></table>
  <p class="cart-actions"><a href="<?= url('obchod') ?>">← Pokračovat v nákupu</a><button class="linkbtn" name="update" value="1">Přepočítat</button></p>
</div>
<aside class="summary">
  <?php if ($free > 0): $left = $free - $total; ?><div class="freebar"><p><?= $left > 0 ? 'Do dopravy zdarma zbývá <b>' . czk($left) . '</b>' : '<b>Doprava zdarma</b> (Zásilkovna, PPL)' ?></p><span style="--p:<?= min(100, (int)round($total / $free * 100)) ?>%"></span></div><?php endif; ?>
  <dl class="sum-tot"><dt class="grand">Cena za zboží</dt><dd class="grand"><?= czk($total) ?></dd></dl>
  <p class="muted small">Dopravu a platbu vyberete v dalším kroku.</p>
  <button class="btn btn-gold btn-lg btn-block" name="next" value="1"<?= lines_ok($lines) ? '' : ' disabled' ?>>Pokračovat k dopravě</button>
</aside>
</form>
<?php endif; ?>
</div>
