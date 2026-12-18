<?php
require __DIR__ . '/_auth.php';
require_admin();

$err = [];
if (is_post()) {
    csrf_check();
    $cur = (string)($_POST['current'] ?? '');
    $new = (string)($_POST['new'] ?? '');
    $again = (string)($_POST['again'] ?? '');
    $row = q('SELECT * FROM admin_users WHERE id = ?', [admin_user()['id']])->fetch();
    if (!$row || !password_verify($cur, $row['pass_hash'])) $err['current'] = 'Současné heslo nesouhlasí.';
    if (mb_strlen($new) < 10) $err['new'] = 'Nové heslo musí mít aspoň 10 znaků.';
    elseif ($new === $cur) $err['new'] = 'Nové heslo musí být jiné než současné.';
    if ($new !== $again) $err['again'] = 'Hesla se neshodují.';
    if (!$err) {
        q('UPDATE admin_users SET pass_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $row['id']]);
        session_regenerate_id(true);
        flash('Heslo bylo změněno.');
        redirect('admin/account.php');
    }
}
$hash = (string)q('SELECT pass_hash FROM admin_users WHERE id = ?', [admin_user()['id']])->fetchColumn();
$isDefault = $hash !== '' && password_verify('ZmenMe-2026!', $hash);

admin_header('Účet', 'account.php');
$fe = function ($k) use ($err) { return isset($err[$k]) ? '<span class="ferr">' . e($err[$k]) . '</span>' : ''; };
?>
<h1>Účet</h1>
<?php if ($isDefault): ?><p class="adm-flash adm-flash-err" role="alert">Používáte výchozí heslo z instalace. Změňte ho prosím hned.</p><?php endif; ?>
<section class="panel narrow">
  <h2>Změna hesla – <?= e(admin_user()['username']) ?></h2>
  <form method="post" action="<?= e(url('admin/account.php')) ?>">
    <?= csrf_field() ?>
    <input type="text" name="username" value="<?= e(admin_user()['username']) ?>" autocomplete="username" hidden>
    <label class="f"><span>Současné heslo</span><input type="password" name="current" autocomplete="current-password" required<?= isset($err['current']) ? ' aria-invalid="true"' : '' ?>><?= $fe('current') ?></label>
    <label class="f"><span>Nové heslo <em>min. 10 znaků</em></span><input type="password" name="new" autocomplete="new-password" minlength="10" required<?= isset($err['new']) ? ' aria-invalid="true"' : '' ?>><?= $fe('new') ?></label>
    <label class="f"><span>Nové heslo znovu</span><input type="password" name="again" autocomplete="new-password" required<?= isset($err['again']) ? ' aria-invalid="true"' : '' ?>><?= $fe('again') ?></label>
    <button class="b" type="submit">Změnit heslo</button>
  </form>
</section>
<?php admin_footer();
