<?php
// Společný základ administrace: session, přihlášení, layout
require_once __DIR__ . '/../includes/helpers.php';
start_session();
ini_set('display_errors', cfg('debug') ? '1' : '0');
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function admin_user() { return $_SESSION['admin'] ?? null; }

function require_admin() {
    if (!admin_user()) {
        $back = basename($_SERVER['SCRIPT_NAME'] ?? 'index.php') . (!empty($_SERVER['QUERY_STRING']) ? '?' . $_SERVER['QUERY_STRING'] : '');
        redirect('admin/login.php?next=' . rawurlencode($back));
    }
    // odhlášení po 8 h nečinnosti
    if (isset($_SESSION['admin_seen']) && time() - $_SESSION['admin_seen'] > 8 * 3600) {
        unset($_SESSION['admin'], $_SESSION['admin_seen']);
        redirect('admin/login.php');
    }
    $_SESSION['admin_seen'] = time();
}

function admin_header($title, $active = '') {
    $css = @filemtime(__DIR__ . '/../assets/css/admin.css') ?: 1;
    $nav = ['index.php' => 'Přehled', 'orders.php' => 'Objednávky', 'products.php' => 'Produkty', 'visits.php' => 'Návštěvnost', 'settings.php' => 'Nastavení', 'account.php' => 'Účet'];
    $newCount = admin_user() ? (int)q("SELECT COUNT(*) FROM orders WHERE status = 'new'")->fetchColumn() : 0;
    ?><!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title><?= e($title) ?> – administrace <?= e(cfg('site_name')) ?></title>
<link rel="stylesheet" href="<?= e(url('assets/css/admin.css')) ?>?v=<?= $css ?>">
</head>
<body class="adm">
<?php if (admin_user()): ?>
<header class="adm-top">
  <a class="adm-brand" href="<?= e(url('admin/')) ?>"><?= e(cfg('site_name')) ?> <span>admin</span></a>
  <nav class="adm-nav" aria-label="Administrace">
    <?php foreach ($nav as $file => $label): ?>
      <a href="<?= e(url('admin/' . $file)) ?>"<?= $active === $file ? ' aria-current="page"' : '' ?>><?= e($label) ?><?php if ($file === 'orders.php' && $newCount): ?> <span class="adm-badge"><?= $newCount ?></span><?php endif; ?></a>
    <?php endforeach; ?>
  </nav>
  <div class="adm-user">
    <a href="<?= e(url('/')) ?>" target="_blank" rel="noopener">Web ↗</a>
    <form method="post" action="<?= e(url('admin/logout.php')) ?>"><?= csrf_field() ?><button type="submit" class="adm-link">Odhlásit <?= e(admin_user()['username']) ?></button></form>
  </div>
</header>
<?php endif; ?>
<main class="adm-main">
<?php foreach (flash_all() as $f): ?>
  <p class="adm-flash adm-flash-<?= e($f[0]) ?>" role="status"><?= e($f[1]) ?></p>
<?php endforeach;
}

function admin_footer() {
    ?>
</main>
</body>
</html>
<?php
}

function status_badge($s) {
    $l = status_labels();
    return '<span class="st st-' . e($s) . '">' . e($l[$s] ?? $s) . '</span>';
}
