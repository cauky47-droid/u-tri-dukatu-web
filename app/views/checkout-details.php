<?php $sh = find_method(shipping_methods(), $c['shipping']); $pa = find_method(payment_methods(), $c['payment']); $u = current_user(); ?>
<div class="wrap">
<?= steps(3) ?>
<h1>Dodací údaje</h1>
<?php if ($errors): ?><p class="flash flash-error" role="alert">Zkontrolujte prosím zvýrazněná pole.</p><?php endif; ?>
<form method="post" class="cart-layout" novalidate><?= csrf_field() ?>
<div class="form-col">
  <?php if (!$u): ?><p class="note">Máte účet? <a href="<?= url('prihlaseni?next=' . rawurlencode(url('kosik/udaje'))) ?>">Přihlaste se</a> a údaje vyplníme za vás.</p><?php endif; ?>
  <fieldset><legend>Kontakt</legend><div class="row2">
    <?= field('email', 'E-mail', $c['email'] ?? '', $errors, ['type' => 'email', 'required' => true, 'autocomplete' => 'email']) ?>
    <?= field('phone', 'Telefon', $c['phone'] ?? '', $errors, ['type' => 'tel', 'required' => true, 'autocomplete' => 'tel', 'placeholder' => '+420 777 123 456']) ?></div></fieldset>
  <fieldset><legend>Fakturační adresa</legend>
    <?= field('name', 'Jméno a příjmení', $c['name'] ?? '', $errors, ['required' => true, 'autocomplete' => 'name']) ?>
    <?= field('street', 'Ulice a číslo popisné', $c['street'] ?? '', $errors, ['required' => true, 'autocomplete' => 'street-address']) ?>
    <div class="row2 zipcity"><?= field('zip', 'PSČ', $c['zip'] ?? '', $errors, ['required' => true, 'autocomplete' => 'postal-code', 'inputmode' => 'numeric']) ?><?= field('city', 'Město', $c['city'] ?? '', $errors, ['required' => true, 'autocomplete' => 'address-level2']) ?></div>
    <label class="check"><input type="checkbox" name="is_company" value="1" data-toggle="#company"<?= !empty($c['is_company']) ? ' checked' : '' ?>> Nakupuji na firmu</label>
    <div id="company"<?= !empty($c['is_company']) ? '' : ' hidden' ?>><?= field('company', 'Název firmy', $c['company'] ?? '', $errors, ['autocomplete' => 'organization']) ?><div class="row2"><?= field('ico', 'IČO', $c['ico'] ?? '', $errors, ['inputmode' => 'numeric']) ?><?= field('dic', 'DIČ', $c['dic'] ?? '', $errors) ?></div></div>
    <?php if (!$sh['pickup'] && $sh['code'] !== 'osobne'): ?>
    <label class="check"><input type="checkbox" name="other_delivery" value="1" data-toggle="#delivery"<?= !empty($c['other_delivery']) ? ' checked' : '' ?>> Doručit na jinou adresu</label>
    <div id="delivery"<?= !empty($c['other_delivery']) ? '' : ' hidden' ?>><?= field('d_name', 'Jméno příjemce', $c['d_name'] ?? '', $errors) ?><?= field('d_street', 'Ulice a číslo', $c['d_street'] ?? '', $errors) ?><div class="row2 zipcity"><?= field('d_zip', 'PSČ', $c['d_zip'] ?? '', $errors) ?><?= field('d_city', 'Město', $c['d_city'] ?? '', $errors) ?></div></div>
    <?php endif; ?>
  </fieldset>
  <fieldset><legend>Poznámka</legend><?= field('note', 'Poznámka k objednávce', $c['note'] ?? '', $errors, ['tag' => 'textarea', 'rows' => 3, 'maxlength' => 1000]) ?></fieldset>
  <div class="recap"><p><b>Doprava:</b> <?= e($sh['name']) ?><?= $c['pickup'] && $sh['pickup'] ? ' – ' . e($c['pickup']) : '' ?> · <b>Platba:</b> <?= e($pa['name']) ?> <a href="<?= url('kosik/doprava') ?>">Změnit</a></p></div>
  <div class="field<?= isset($errors['terms']) ? ' has-error' : '' ?>"><label class="check"><input type="checkbox" name="terms" value="1" required> Souhlasím s <a href="<?= url('stranka/obchodni-podminky') ?>" target="_blank">obchodními podmínkami</a> a beru na vědomí <a href="<?= url('stranka/ochrana-osobnich-udaju') ?>" target="_blank">zpracování osobních údajů</a>.</label><?php if (isset($errors['terms'])): ?><small class="error"><?= e($errors['terms']) ?></small><?php endif; ?></div>
  <p class="cart-actions"><a href="<?= url('kosik/doprava') ?>">← Zpět na dopravu a platbu</a></p>
</div>
<div class="summary-wrap"><?= summary_box($lines, $total, $sh, $pa) ?><button class="btn btn-gold btn-lg btn-block" data-once>Objednat s povinností platby</button></div>
</form>
</div>
