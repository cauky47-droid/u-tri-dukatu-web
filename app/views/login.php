<div class="wrap auth"><h1>Přihlášení</h1>
<?php if ($err): ?><p class="flash flash-error" role="alert"><?= e($err) ?></p><?php endif; ?>
<form method="post" class="card-form"><?= csrf_field() ?><input type="hidden" name="next" value="<?= e($_GET['next'] ?? $_POST['next'] ?? '') ?>">
<?= field('email', 'E-mail', post('email'), [], ['type' => 'email', 'required' => true, 'autocomplete' => 'username', 'autofocus' => true]) ?>
<?= field('password', 'Heslo', '', [], ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password']) ?>
<button class="btn btn-block btn-lg">Přihlásit se</button>
<p class="small muted">Zapomenuté heslo? Napište na <a href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a>, obnovíme ho.</p></form>
<p class="center">Nemáte účet? <a href="<?= url('registrace' . (!empty($_GET['next']) ? '?next=' . rawurlencode($_GET['next']) : '')) ?>">Zaregistrujte se</a></p></div>
