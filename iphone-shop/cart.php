<?php
require __DIR__ . '/includes/layout.php';

if (is_post()) {
    csrf_check();
    $action = (string)($_POST['action'] ?? '');
    $cart = cart_get();

    if ($action === 'add') {
        $v = q('SELECT v.* FROM variants v JOIN products p ON p.id = v.product_id
                WHERE v.product_id = ? AND v.storage = ? AND v.color = ? AND p.is_active = 1',
               [(int)($_POST['product_id'] ?? 0), (string)($_POST['storage'] ?? ''), (string)($_POST['color'] ?? '')])->fetch();
        if (!$v) {
            flash('Tuto kombinaci úložiště a barvy nevedeme. Vyberte prosím jinou.', 'err');
            redirect($_SERVER['HTTP_REFERER'] ?? '/');
        }
        $qty = max(1, min(5, (int)($_POST['qty'] ?? 1)));
        $have = (int)($cart[$v['id']] ?? 0);
        $new = min($have + $qty, (int)$v['stock'], 10);
        if ($new <= 0) {
            flash('Tato varianta je momentálně vyprodaná.', 'err');
            redirect($_SERVER['HTTP_REFERER'] ?? '/');
        }
        $cart[$v['id']] = $new;
        $_SESSION['cart'] = $cart;
        flash($new < $have + $qty ? 'Přidáno do košíku – víc kusů momentálně nemáme.' : 'Přidáno do košíku.');
    } elseif ($action === 'update') {
        foreach ((array)($_POST['qty'] ?? []) as $id => $n) {
            $id = (int)$id; $n = (int)$n;
            if (!isset($cart[$id])) continue;
            if ($n <= 0) unset($cart[$id]); else $cart[$id] = min($n, 10);
        }
        $_SESSION['cart'] = $cart;
        flash('Košík upraven.');
    } elseif ($action === 'remove') {
        unset($cart[(int)($_POST['id'] ?? 0)]);
        $_SESSION['cart'] = $cart;
        flash('Položka odebrána.');
    }
    redirect('cart.php');
}

$lines = cart_lines();
// vyčistit z košíku položky, které už neexistují
$clean = [];
foreach ($lines as $l) { $clean[$l['id']] = cart_get()[$l['id']]; }
$_SESSION['cart'] = $clean;

$subtotal = 0; $blocked = false;
foreach ($lines as $l) { $subtotal += $l['sum']; if ($l['qty'] <= 0) $blocked = true; }

render_header('Košík', 'Váš nákupní košík.', ['noindex' => true]);
?>
<div class="wrap narrow">
  <h1>Košík</h1>
  <?php if (!$lines): ?>
    <div class="empty">
      <h2>Košík je prázdný</h2>
      <p>Vyberte si iPhone a vraťte se sem.</p>
      <p><a class="btn" href="<?= e(url('/#katalog')) ?>">Prohlédnout nabídku</a></p>
    </div>
  <?php else: ?>
  <form method="post" action="<?= e(url('cart.php')) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="update">
    <ul class="lines">
      <?php foreach ($lines as $l): ?>
      <li class="line<?= $l['qty'] <= 0 ? ' is-out' : '' ?>">
        <div class="line-art"><?= product_art($l, $l['color_hex'], $l['pname']) ?></div>
        <div class="line-info">
          <a href="<?= e(url('product.php?p=' . $l['slug'])) ?>"><strong><?= e($l['pname']) ?></strong></a>
          <span class="muted"><?= e($l['storage']) ?> · <?= e($l['color']) ?></span>
          <?php if ($l['qty'] <= 0): ?><span class="stock out">Vyprodáno – odeberte z košíku</span>
          <?php elseif ((int)$l['stock'] <= 2): ?><span class="stock low">Poslední <?= (int)$l['stock'] ?> ks</span><?php endif; ?>
        </div>
        <div class="line-qty">
          <label class="sr" for="q<?= (int)$l['id'] ?>">Počet kusů – <?= e($l['pname']) ?></label>
          <input id="q<?= (int)$l['id'] ?>" type="number" name="qty[<?= (int)$l['id'] ?>]" value="<?= (int)$l['qty'] ?>" min="0" max="<?= max(0, min(10, (int)$l['stock'])) ?>" inputmode="numeric">
        </div>
        <div class="line-sum"><?= e(money($l['sum'])) ?><?php if (!empty($l['price_orig']) && $l['price_orig'] > $l['price'] && $l['qty'] > 0): ?><s class="was"><?= e(money($l['price_orig'] * $l['qty'])) ?></s><?php endif; ?></div>
        <button class="link-btn" type="submit" form="rm-<?= (int)$l['id'] ?>" aria-label="Odebrat <?= e($l['pname']) ?>">Odebrat</button>
      </li>
      <?php endforeach; ?>
    </ul>
    <div class="cart-actions">
      <button class="btn btn-ghost btn-small" type="submit">Přepočítat</button>
    </div>
  </form>
  <?php foreach ($lines as $l): ?>
  <form id="rm-<?= (int)$l['id'] ?>" method="post" action="<?= e(url('cart.php')) ?>" hidden><?= csrf_field() ?><input type="hidden" name="action" value="remove"><input type="hidden" name="id" value="<?= (int)$l['id'] ?>"></form>
  <?php endforeach; ?>

  <div class="summary">
    <?php $savedC = 0; foreach ($lines as $l) { $savedC += ((int)($l['price_orig'] ?? $l['price']) - (int)$l['price']) * (int)$l['qty']; } ?>
    <p><span>Mezisoučet</span><strong><?= e(money($subtotal)) ?></strong></p>
    <?php if ($savedC > 0): ?><p class="row-save"><span><?= e(sale_cfg()['name']) ?> −<?= sale_percent() ?> %</span><strong>ušetříte <?= e(money($savedC)) ?></strong></p><?php endif; ?>
    <?php if (sale_active()): ?><p class="xmas-box">Doručení do Vánoc garantujeme při objednávce do <?= e(sale_cfg()['xmas_by']) ?>. V objednávce si zvolíte vánoční balení zdarma.</p><?php endif; ?>
    <p class="muted"><?= $subtotal >= (int)cfg('free_shipping_from') ? 'Doprava je zdarma.' : 'Dopravu a platbu vyberete v dalším kroku. Zdarma od ' . e(money(cfg('free_shipping_from'))) . '.' ?></p>
    <?php if ($blocked): ?>
      <p class="stock out" role="alert">V košíku je vyprodaná položka. Odeberte ji a pokračujte.</p>
      <span class="btn btn-wide" aria-disabled="true">Pokračovat k objednávce</span>
    <?php else: ?>
      <a class="btn btn-wide" href="<?= e(url('checkout.php')) ?>">Pokračovat k objednávce</a>
    <?php endif; ?>
  </div>
  <?php endif; ?>
</div>
<?php render_footer();
