<?php
require __DIR__ . '/_auth.php';

$next = (string)($_GET['next'] ?? $_POST['next'] ?? 'index.php');
if (!preg_match('~^[a-z_]+\.php(\?[\w=&%\-]*)?$~', $next)) $next = 'index.php';
if (admin_user()) redirect('admin/' . $next);

$ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
$error = '';
$user = '';

// max. 5 pokusů za 15 minut z jedné IP
$recent = (int)q('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND created_at > ?', [$ip, ago(900)])->fetchColumn();
$locked = $recent >= 5;

if (is_post()) {
    csrf_check();
    $user = trim((string)($_POST['username'] ?? ''));
    $pass = (string)($_POST['password'] ?? '');
    if ($locked) {
        $error = 'Příliš mnoho pokusů. Zkuste to znovu za 15 minut.';
    } else {
        $row = q('SELECT * FROM admin_users WHERE username = ?', [$user])->fetch();
        if ($row && password_verify($pass, $row['pass_hash'])) {
            q('DELETE FROM login_attempts WHERE ip = ?', [$ip]);
            if (password_needs_rehash($row['pass_hash'], PASSWORD_DEFAULT)) {
                q('UPDATE admin_users SET pass_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $row['id']]);
            }
            session_regenerate_id(true);
            $_SESSION['admin'] = ['id' => (int)$row['id'], 'username' => $row['username']];
            $_SESSION['admin_seen'] = time();
            unset($_SESSION['csrf']);
            redirect('admin/' . $next);
        }
        q('INSERT INTO login_attempts (ip, created_at) VALUES (?, ?)', [$ip, now()]);
        q('DELETE FROM login_attempts WHERE created_at < ?', [ago(86400)]);
        usleep(400000);
        $error = 'Nesprávné jméno nebo heslo.';
        $locked = ($recent + 1) >= 5;
    }
}

admin_header('Přihlášení');
?>
<div class="adm-login">
  <h1><?= e(cfg('site_name')) ?></h1>
  <p class="muted">Administrace obchodu</p>
  <?php if ($error): ?><p class="adm-flash adm-flash-err" role="alert"><?= e($error) ?></p><?php endif; ?>
  <form method="post" action="<?= e(url('admin/login.php')) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="next" value="<?= e($next) ?>">
    <label class="f"><span>Uživatel</span><input name="username" autocomplete="username" required autofocus value="<?= e($user) ?>"></label>
    <label class="f"><span>Heslo</span><input name="password" type="password" autocomplete="current-password" required></label>
    <button class="b b-wide" type="submit"<?= $locked ? ' disabled' : '' ?>>Přihlásit</button>
  </form>
  <p class="muted small"><a href="<?= e(url('/')) ?>">← Zpět na web</a></p>
</div>
<?php admin_footer();
