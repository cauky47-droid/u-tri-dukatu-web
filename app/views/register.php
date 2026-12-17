<div class="wrap auth"><h1>Registrace</h1><p class="center muted">Účet potřebujete k dražení. Nakupovat v obchodě můžete i bez něj.</p>
<form method="post" class="card-form" novalidate><?= csrf_field() ?><input type="hidden" name="next" value="<?= e($_GET['next'] ?? $_POST['next'] ?? '') ?>">
<?= field('name', 'Jméno a příjmení', $d['name'], $errors, ['required' => true, 'autocomplete' => 'name']) ?>
<?= field('email', 'E-mail', $d['email'], $errors, ['type' => 'email', 'required' => true, 'autocomplete' => 'email']) ?>
<?= field('phone', 'Telefon', $d['phone'], $errors, ['type' => 'tel', 'autocomplete' => 'tel']) ?>
<?= field('password', 'Heslo', '', $errors, ['type' => 'password', 'required' => true, 'autocomplete' => 'new-password', 'minlength' => 10, 'hint' => 'Alespoň 10 znaků.']) ?>
<div class="field<?= isset($errors['terms']) ? ' has-error' : '' ?>"><label class="check"><input type="checkbox" name="terms" value="1"> Souhlasím s <a href="<?= url('stranka/obchodni-podminky') ?>" target="_blank">obchodními podmínkami</a> a <a href="<?= url('stranka/aukcni-rad') ?>" target="_blank">aukčním řádem</a>.</label><?php if (isset($errors['terms'])): ?><small class="error"><?= e($errors['terms']) ?></small><?php endif; ?></div>
<label class="check"><input type="checkbox" name="newsletter" value="1"> Chci dostávat upozornění na nové aukce a novinky</label>
<button class="btn btn-block btn-lg">Vytvořit účet</button></form>
<p class="center">Už účet máte? <a href="<?= url('prihlaseni') ?>">Přihlaste se</a></p></div>
