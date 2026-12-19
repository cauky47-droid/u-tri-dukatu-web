<?php
require __DIR__ . '/includes/layout.php';

$lines = cart_lines();
if (!$lines) { flash('Košík je prázdný.', 'err'); redirect('cart.php'); }
$subtotal = 0; $saved = 0;
foreach ($lines as $l) {
    $saved += ((int)($l['price_orig'] ?? $l['price']) - (int)$l['price']) * (int)$l['qty'];
    if ($l['qty'] <= 0) { flash('V košíku je vyprodaná položka.', 'err'); redirect('cart.php'); }
    $subtotal += $l['sum'];
}
$shipOpts = cfg('shipping'); $payOpts = cfg('payment');
$f = ['name' => '', 'email' => '', 'phone' => '', 'street' => '', 'city' => '', 'zip' => '', 'shipping' => 'zasilkovna', 'payment' => 'prevod', 'note' => ''];
$err = [];
$giftOn = sale_active() && !empty(sale_cfg()['gift_wrap']);
$gift = is_post() ? !empty($_POST['gift']) : $giftOn;

if (is_post()) {
    csrf_check();
    foreach ($f as $k => $_) { $f[$k] = trim((string)($_POST[$k] ?? '')); }
    $f['name'] = mb_substr($f['name'], 0, 120); $f['note'] = mb_substr($f['note'], 0, 1000);
    $noteDb = ($giftOn && $gift ? "[DÁRKOVÉ BALENÍ] Zabalit vánočně.\n" : '') . $f['note'];

    if (!empty($_POST['website'])) { fail(400, 'Odeslání se nezdařilo.'); } // honeypot
    if (mb_strlen($f['name']) < 3) $err['name'] = 'Zadejte jméno a příjmení.';
    if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) $err['email'] = 'Zadejte platný e-mail.';
    if (!preg_match('~^[+0-9 ()\-]{9,20}$~', $f['phone'])) $err['phone'] = 'Zadejte telefon, např. +420 777 000 000.';
    if (!isset($shipOpts[$f['shipping']])) $err['shipping'] = 'Vyberte dopravu.';
    if (!isset($payOpts[$f['payment']])) $err['payment'] = 'Vyberte platbu.';
    if (!isset($err['shipping']) && !isset($err['payment'])) {
        $pickup = ($f['shipping'] === 'osobne');
        if ($pickup !== ($f['payment'] === 'osobne')) $err['payment'] = 'Tato platba se nedá s vybranou dopravou kombinovat.';
    }
    if (($f['shipping'] ?? '') !== 'osobne') {
        if (mb_strlen($f['street']) < 3) $err['street'] = 'Zadejte ulici a číslo (u Zásilkovny název výdejního místa).';
        if (mb_strlen($f['city']) < 2) $err['city'] = 'Zadejte město.';
        if (!preg_match('~^\d{3} ?\d{2}$~', $f['zip'])) $err['zip'] = 'PSČ ve tvaru 110 00.';
    }
    if (empty($_POST['consent'])) $err['consent'] = 'Pro odeslání je potřeba souhlas s podmínkami.';

    if (!$err) {
        $pdo = db();
        try {
            $pdo->beginTransaction();
            $ids = array_column($lines, 'id');
            $in = implode(',', array_fill(0, count($ids), '?'));
            $locked = [];
            foreach (q("SELECT v.*, p.name AS pname, p.category FROM variants v JOIN products p ON p.id = v.product_id
                        WHERE v.id IN ($in) AND p.is_active = 1" . for_update(), $ids) as $r) { $locked[$r['id']] = apply_sale($r); }
            $cart = cart_get(); $total = 0; $items = [];
            foreach ($cart as $vid => $qty) {
                $r = $locked[$vid] ?? null;
                if (!$r || (int)$r['stock'] < $qty) { throw new RuntimeException('stock'); }
                $items[] = [$r, (int)$qty];
                $total += (int)$r['price'] * (int)$qty;
            }
            $ship = shipping_cost($f['shipping'], $total);
            $pay = (int)$payOpts[$f['payment']][1];
            $grand = $total + $ship + $pay;
            $token = bin2hex(random_bytes(16));
            q('INSERT INTO orders (created_at, token, name, email, phone, street, city, zip, shipping_method, payment_method, shipping_price, payment_price, total, note)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [now(), $token, $f['name'], $f['email'], $f['phone'], $f['street'], $f['city'], $f['zip'], $f['shipping'], $f['payment'], $ship, $pay, $grand, $noteDb]);
            $oid = (int)$pdo->lastInsertId();
            $number = date('y') . str_pad((string)$oid, 6, '0', STR_PAD_LEFT);
            q('UPDATE orders SET number = ? WHERE id = ?', [$number, $oid]);
            foreach ($items as [$r, $qty]) {
                q('INSERT INTO order_items (order_id, variant_id, name, variant_label, price, qty) VALUES (?,?,?,?,?,?)',
                  [$oid, $r['id'], $r['pname'], $r['storage'] . ' · ' . $r['color'], $r['price'], $qty]);
                q('UPDATE variants SET stock = stock - ? WHERE id = ?', [$qty, $r['id']]);
            }
            $pdo->commit();
        } catch (RuntimeException $ex) {
            $pdo->rollBack();
            flash('Některá položka mezitím došla. Zkontrolujte prosím košík.', 'err');
            redirect('cart.php');
        } catch (Throwable $ex) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $ex;
        }

        // e-maily (best effort – objednávka je uložená v DB i když mail() na hostingu nefunguje)
        $body = "Dobrý den,\n\nděkujeme za objednávku č. $number v obchodě " . cfg('site_name') . ".\n\n";
        foreach ($items as [$r, $qty]) { $body .= "- {$r['pname']} ({$r['storage']}, {$r['color']}) × $qty – " . money($r['price'] * $qty) . "\n"; }
        $body .= "\nDoprava: {$shipOpts[$f['shipping']][0]} – " . money($ship) . "\nPlatba: {$payOpts[$f['payment']][0]} – " . money($pay) . "\nCelkem: " . money($grand) . "\n";
        if ($f['payment'] === 'prevod') $body .= "\nÚčet: " . (cfg('bank_account') ?: 'zatím nevyplněný – zákazníkovi pošlete ručně') . ", variabilní symbol: $number, částka: " . money($grand) . "\n";
        $body .= "\nStav objednávky: " . abs_url('thanks.php?t=' . $token) . "\n";
        // zákazníkovi se automaticky nic neposílá – platební údaje posílá obchod ručně po upozornění
        mail_utf8(cfg('site_email'), 'Nová objednávka č. ' . $number, $body . "\nZákazník: {$f['name']}, {$f['phone']}, {$f['email']}\n" . abs_url('admin/order.php?id=' . $oid), $f['email']);

        $_SESSION['cart'] = [];
        $_SESSION['notify_order'] = $token; // thanks.php jednou odešle upozornění majiteli
        redirect('thanks.php?t=' . $token . '&nova=1'); // nova=1: jen potvrzení, platební údaje jsou v e-mailu
    }
}

render_header('Objednávka', 'Dokončení objednávky.', ['noindex' => true]);
$val = function ($k) use ($f) { return e($f[$k]); };
$errTxt = function ($k) use ($err) { return isset($err[$k]) ? '<span class="err" id="e-' . $k . '">' . e($err[$k]) . '</span>' : ''; };
$aria = function ($k) use ($err) { return isset($err[$k]) ? ' aria-invalid="true" aria-describedby="e-' . $k . '"' : ''; };
?>
<div class="wrap">
  <h1>Dokončení objednávky</h1>
  <?php if ($err): ?><p class="flash flash-err" role="alert">Zkontrolujte prosím označená pole.</p><?php endif; ?>
  <form class="checkout" method="post" action="<?= e(url('checkout.php')) ?>" novalidate data-checkout data-subtotal="<?= (int)$subtotal ?>" data-free="<?= (int)cfg('free_shipping_from') ?>">
    <?= csrf_field() ?>
    <div class="co-main">
      <fieldset>
        <legend>Kontakt</legend>
        <div class="field"><label for="name">Jméno a příjmení</label><input id="name" name="name" autocomplete="name" required value="<?= $val('name') ?>"<?= $aria('name') ?>><?= $errTxt('name') ?></div>
        <div class="two">
          <div class="field"><label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="email" required value="<?= $val('email') ?>"<?= $aria('email') ?>><?= $errTxt('email') ?></div>
          <div class="field"><label for="phone">Telefon</label><input id="phone" name="phone" type="tel" autocomplete="tel" required value="<?= $val('phone') ?>"<?= $aria('phone') ?>><?= $errTxt('phone') ?></div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Doprava</legend>
        <?php foreach ($shipOpts as $k => $o): $pr = shipping_cost($k, $subtotal); ?>
        <label class="choice"><input type="radio" name="shipping" value="<?= e($k) ?>" data-price="<?= (int)$o[1] ?>" <?= $f['shipping'] === $k ? 'checked' : '' ?>><span><?= e($o[0]) ?></span><em><?= $pr ? e(money($pr)) : 'zdarma' ?></em></label>
        <?php endforeach; ?><?= $errTxt('shipping') ?>
      </fieldset>

      <fieldset data-address>
        <legend>Adresa doručení <span class="muted">(u Zásilkovny výdejní místo)</span></legend>
        <div class="field"><label for="street">Ulice a číslo</label><input id="street" name="street" autocomplete="street-address" value="<?= $val('street') ?>"<?= $aria('street') ?>><?= $errTxt('street') ?></div>
        <div class="two">
          <div class="field"><label for="city">Město</label><input id="city" name="city" autocomplete="address-level2" value="<?= $val('city') ?>"<?= $aria('city') ?>><?= $errTxt('city') ?></div>
          <div class="field"><label for="zip">PSČ</label><input id="zip" name="zip" autocomplete="postal-code" inputmode="numeric" value="<?= $val('zip') ?>"<?= $aria('zip') ?>><?= $errTxt('zip') ?></div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Platba</legend>
        <?php foreach ($payOpts as $k => $o): ?>
        <label class="choice"><input type="radio" name="payment" value="<?= e($k) ?>" data-price="<?= (int)$o[1] ?>" <?= $f['payment'] === $k ? 'checked' : '' ?>><span><?= e($o[0]) ?></span><em><?= $o[1] ? '+ ' . e(money($o[1])) : 'zdarma' ?></em></label>
        <?php endforeach; ?><?= $errTxt('payment') ?>
      </fieldset>

      <?php if ($giftOn): ?>
      <label class="gift"><input type="checkbox" name="gift" value="1" <?= $gift ? 'checked' : '' ?>><span><strong>Zabalit jako vánoční dárek – zdarma</strong><span>Zboží hezky vánočně zabalíme a přiložíme přáníčko. Fakturu pošleme jen e-mailem, aby obdarovaný neviděl cenu.</span></span></label>
      <?php endif; ?>
      <div class="field"><label for="note">Poznámka k objednávce <span class="muted">(volitelné)</span></label><textarea id="note" name="note" rows="3"><?= $val('note') ?></textarea></div>
      <div class="hp" aria-hidden="true"><label>Web <input name="website" tabindex="-1" autocomplete="off"></label></div>
      <label class="check"><input type="checkbox" name="consent" value="1" <?= !empty($_POST['consent']) ? 'checked' : '' ?><?= $aria('consent') ?>><span>Souhlasím s <a href="<?= e(url('podminky.php')) ?>" target="_blank">obchodními podmínkami</a> a beru na vědomí <a href="<?= e(url('podminky.php#osobni-udaje')) ?>" target="_blank">zpracování osobních údajů</a> pro vyřízení objednávky.</span></label><?= $errTxt('consent') ?>
    </div>

    <aside class="co-side" aria-label="Shrnutí objednávky">
      <h2>Vaše objednávka</h2>
      <ul class="mini">
        <?php foreach ($lines as $l): ?><li><span><?= e($l['pname']) ?> <span class="muted"><?= e($l['storage']) ?>, <?= e($l['color']) ?> × <?= (int)$l['qty'] ?></span></span><strong><?= e(money($l['sum'])) ?></strong></li><?php endforeach; ?>
      </ul>
      <p class="row"><span>Zboží</span><span><?= e(money($subtotal)) ?></span></p>
      <?php if ($saved > 0): ?><p class="row row-save"><span>Sleva</span><span>ušetříte <?= e(money($saved)) ?></span></p><?php endif; ?>
      <?php if ($giftOn): ?><p class="row"><span>Vánoční balení</span><span>zdarma</span></p><?php endif; ?>
      <p class="row"><span>Doprava</span><span data-ship-total>–</span></p>
      <p class="row"><span>Platba</span><span data-pay-total>–</span></p>
      <p class="row grand"><span>Celkem</span><strong data-grand><?= e(money($subtotal)) ?></strong></p>
      <button class="btn btn-wide" type="submit">Odeslat objednávku</button>
      <p class="muted small">Objednávka je závazná. Odesláním nevzniká povinnost platit předem.</p>
    </aside>
  </form>
</div>
<?php render_footer();
