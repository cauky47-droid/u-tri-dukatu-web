<?php
require __DIR__ . '/_auth.php';
require_admin();

$id = (int)($_GET['id'] ?? 0);
$o = q('SELECT * FROM orders WHERE id = ?', [$id])->fetch();
if (!$o) fail(404, 'Objednávka neexistuje.');
$labels = status_labels();

if (is_post()) {
    csrf_check();
    $new = (string)($_POST['status'] ?? '');
    if (!isset($labels[$new])) { flash('Neplatný stav.', 'err'); redirect('admin/order.php?id=' . $id); }
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $cur = q('SELECT status FROM orders WHERE id = ?' . for_update(), [$id])->fetchColumn();
        if ($cur === $new) {
            $pdo->rollBack();
            redirect('admin/order.php?id=' . $id);
        }
        if ($cur === 'cancelled') {
            $pdo->rollBack();
            flash('Stornovanou objednávku už nelze obnovit. Vytvořte novou.', 'err');
            redirect('admin/order.php?id=' . $id);
        }
        if ($new === 'cancelled') {
            // vrátit kusy na sklad (pokud varianta ještě existuje)
            foreach (q('SELECT variant_id, qty FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL', [$id])->fetchAll() as $it) {
                q('UPDATE variants SET stock = stock + ? WHERE id = ?', [(int)$it['qty'], (int)$it['variant_id']]);
            }
        }
        q('UPDATE orders SET status = ? WHERE id = ?', [$new, $id]);
        $pdo->commit();
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $ex;
    }
    if (!empty($_POST['notify'])) {
        $body = "Dobrý den,\n\nstav vaší objednávky č. {$o['number']} se změnil na: {$labels[$new]}.\n\n"
              . 'Podrobnosti: ' . abs_url('thanks.php?t=' . $o['token']) . "\n\n" . cfg('site_name') . "\n";
        $ok = mail_utf8($o['email'], 'Objednávka č. ' . $o['number'] . ' – ' . $labels[$new], $body, cfg('site_email'));
        flash('Stav změněn na „' . $labels[$new] . '“.' . ($ok ? ' Zákazník dostal e-mail.' : ' E-mail se nepodařilo odeslat (hosting).'), $ok ? 'ok' : 'err');
    } else {
        flash('Stav změněn na „' . $labels[$new] . '“.' . ($new === 'cancelled' ? ' Kusy se vrátily na sklad.' : ''));
    }
    redirect('admin/order.php?id=' . $id);
}

$items = q('SELECT oi.*, v.product_id FROM order_items oi LEFT JOIN variants v ON v.id = oi.variant_id WHERE oi.order_id = ?', [$id])->fetchAll();
$ship = cfg('shipping'); $pay = cfg('payment');
$sub = 0; foreach ($items as $it) $sub += $it['price'] * $it['qty'];

admin_header('Objednávka ' . $o['number'], 'orders.php');
?>
<p class="crumb"><a href="<?= e(url('admin/orders.php')) ?>">← Objednávky</a></p>
<div class="page-h">
  <h1>Objednávka <?= e($o['number']) ?> <?= status_badge($o['status']) ?></h1>
  <a class="b b-ghost" href="<?= e(url('thanks.php?t=' . $o['token'])) ?>" target="_blank" rel="noopener">Stránka zákazníka ↗</a>
</div>

<div class="cols cols-edit">
  <section class="panel p0">
    <table class="t">
      <thead><tr><th>Položka</th><th class="r">Cena</th><th class="r">Ks</th><th class="r">Celkem</th></tr></thead>
      <tbody>
      <?php foreach ($items as $it): ?>
        <tr><td><?php if ($it['product_id']): ?><a href="<?= e(url('admin/product.php?id=' . $it['product_id'])) ?>"><?= e($it['name']) ?></a><?php else: ?><?= e($it['name']) ?><?php endif; ?>
            <br><span class="muted small"><?= e($it['variant_label']) ?></span></td>
          <td class="r nowrap"><?= e(money($it['price'])) ?></td><td class="r"><?= (int)$it['qty'] ?></td><td class="r nowrap"><?= e(money($it['price'] * $it['qty'])) ?></td></tr>
      <?php endforeach; ?>
      </tbody>
      <tfoot>
        <tr><td colspan="3">Zboží</td><td class="r nowrap"><?= e(money($sub)) ?></td></tr>
        <tr><td colspan="3"><?= e($ship[$o['shipping_method']][0] ?? $o['shipping_method']) ?></td><td class="r nowrap"><?= e(money($o['shipping_price'])) ?></td></tr>
        <tr><td colspan="3"><?= e($pay[$o['payment_method']][0] ?? $o['payment_method']) ?></td><td class="r nowrap"><?= e(money($o['payment_price'])) ?></td></tr>
        <tr class="tot"><td colspan="3">Celkem</td><td class="r nowrap"><?= e(money($o['total'])) ?></td></tr>
      </tfoot>
    </table>
    <?php if ($o['note'] !== null && $o['note'] !== ''): ?>
      <div class="pad"><h2>Poznámka zákazníka</h2><p class="note"><?= nl2br(e($o['note'])) ?></p></div>
    <?php endif; ?>
  </section>

  <aside>
    <section class="panel">
      <h2>Změna stavu</h2>
      <?php if ($o['status'] === 'cancelled'): ?>
        <p class="muted">Objednávka je stornovaná, kusy byly vráceny na sklad. Stav už nelze měnit.</p>
      <?php else: ?>
      <form method="post" action="<?= e(url('admin/order.php?id=' . $id)) ?>">
        <?= csrf_field() ?>
        <label class="f"><span>Nový stav</span>
          <select name="status">
            <?php foreach ($labels as $k => $l): ?><option value="<?= e($k) ?>"<?= $k === $o['status'] ? ' selected' : '' ?>><?= e($l) ?></option><?php endforeach; ?>
          </select></label>
        <label class="c"><input type="checkbox" name="notify" value="1" checked> Poslat zákazníkovi e-mail</label>
        <button class="b b-wide" type="submit" onclick="return this.form.status.value !== 'cancelled' || confirm('Stornovat objednávku? Kusy se vrátí na sklad a storno nejde vrátit.')">Uložit stav</button>
      </form>
      <?php endif; ?>
    </section>
    <section class="panel">
      <h2>Zákazník</h2>
      <dl class="dl">
        <dt>Jméno</dt><dd><?= e($o['name']) ?></dd>
        <dt>E-mail</dt><dd><a href="mailto:<?= e($o['email']) ?>"><?= e($o['email']) ?></a></dd>
        <dt>Telefon</dt><dd><a href="tel:<?= e(preg_replace('~\s+~', '', $o['phone'])) ?>"><?= e($o['phone']) ?></a></dd>
        <?php if ($o['shipping_method'] !== 'osobne'): ?>
        <dt>Adresa</dt><dd><?= e($o['street']) ?><br><?= e($o['zip']) ?> <?= e($o['city']) ?></dd>
        <?php endif; ?>
        <dt>Vytvořena</dt><dd><?= e(date('j. n. Y H:i', strtotime($o['created_at']))) ?></dd>
        <?php if ($o['payment_method'] === 'prevod'): ?><dt>VS</dt><dd class="mono"><?= e($o['number']) ?></dd><?php endif; ?>
      </dl>
    </section>
  </aside>
</div>
<?php admin_footer();
