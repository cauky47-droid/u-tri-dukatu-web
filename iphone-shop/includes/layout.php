<?php
require_once __DIR__ . '/helpers.php';
start_session();
ini_set('display_errors', cfg('debug') ? '1' : '0');

function render_header($title = '', $desc = '', $opts = []) {
    $site = cfg('site_name');
    $full = $title === '' ? $site . ' – nové iPhony a příslušenství skladem' : $title . ' | ' . $site;
    $desc = $desc !== '' ? $desc : 'Nové iPhony a originální příslušenství skladem. Doručení po celé ČR, záruka 24 měsíců, vrácení do 14 dnů.';
    $canon = $opts['canonical'] ?? null;
    track_visit();
    $css = @filemtime(__DIR__ . '/../assets/css/style.css') ?: 1;
    $count = cart_count();
    $path = basename($_SERVER['SCRIPT_NAME'] ?? '');
    $kat = (string)($_GET['kat'] ?? '');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: SAMEORIGIN');
    ?><!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($full) ?></title>
<meta name="description" content="<?= e($desc) ?>">
<?php if ($canon): ?><link rel="canonical" href="<?= e(abs_url($canon)) ?>">
<?php endif; ?>
<?php if (!empty($opts['noindex'])): ?><meta name="robots" content="noindex,nofollow">
<?php endif; ?>
<meta property="og:type" content="website">
<meta property="og:locale" content="cs_CZ">
<meta property="og:title" content="<?= e($full) ?>">
<meta property="og:description" content="<?= e($desc) ?>">
<meta name="theme-color" content="#0b0b0c">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230b0b0c'/%3E%3Crect x='11' y='6' width='10' height='20' rx='3' fill='none' stroke='%23fff' stroke-width='2'/%3E%3Ccircle cx='16' cy='10' r='1.3' fill='%23e8762f'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="<?= e(url('assets/css/style.css')) ?>?v=<?= $css ?>">
<?= $opts['head'] ?? '' ?>
</head>
<body class="<?= e($opts['body_class'] ?? '') ?>">
<a class="skip" href="#obsah">Přeskočit na obsah</a>
<?php if (sale_active()): $sc = sale_cfg(); ?>
<div class="promo" role="region" aria-label="<?= e($sc['name']) ?>"><div class="wrap promo-in">
  <span><strong><?= e($sc['name']) ?>: −<?= sale_percent() ?> % na všechno</strong></span>
  <span>Sleva i doručení do Vánoc platí pro objednávky do <?= e($sc['xmas_by']) ?></span>
  <?php if (!empty($sc['gift_wrap'])): ?><span class="promo-x">Vánoční balení zdarma</span><?php endif; ?>
</div></div>
<?php endif; ?>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="<?= e(url('/')) ?>" aria-label="<?= e($site) ?> – úvodní strana">
      <svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2" width="11" height="20" rx="3.2"/><circle cx="12" cy="6" r="1.1"/></svg>
      <span><?= e($site) ?></span>
    </a>
    <nav id="nav" class="nav" aria-label="Hlavní navigace">
      <a href="<?= e(url('/?kat=telefony')) ?>#katalog"<?= $kat === 'telefony' ? ' aria-current="page"' : '' ?>>iPhony</a>
      <a href="<?= e(url('/?kat=pouzite')) ?>#katalog"<?= $kat === 'pouzite' ? ' aria-current="page"' : '' ?>>Použité</a>
      <a href="<?= e(url('/?kat=prislusenstvi')) ?>#katalog"<?= $kat === 'prislusenstvi' ? ' aria-current="page"' : '' ?>>Příslušenství</a>
      <a href="<?= e(url('/#srovnani')) ?>">Srovnání</a>
      <a href="<?= e(url('info.php')) ?>"<?= $path === 'info.php' ? ' aria-current="page"' : '' ?>>Doprava a záruka</a>
    </nav>
    <div class="bar-end">
      <a class="cart-link" href="<?= e(url('cart.php')) ?>"<?= $path === 'cart.php' ? ' aria-current="page"' : '' ?> aria-label="Košík<?= $count ? ', ' . (int)$count . ' ks' : '' ?>">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>
        <span class="badge" <?= $count ? '' : 'hidden' ?>><?= (int)$count ?></span>
      </a>
      <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="nav"><span class="sr">Menu</span><i></i><i></i></button>
    </div>
  </div>
</header>
<main id="obsah">
<?php foreach (flash_all() as $f): ?>
  <div class="wrap"><p class="flash flash-<?= e($f[0]) ?>" role="status"><?= e($f[1]) ?></p></div>
<?php endforeach;
}

function render_footer() {
    $js = @filemtime(__DIR__ . '/../assets/js/app.js') ?: 1;
    ?>
</main>
<footer class="site-footer">
  <div class="wrap foot">
    <div class="foot-main">
      <p class="foot-brand"><?= e(cfg('site_name')) ?></p>
      <p>Nové iPhony a ověřené příslušenství s českou zárukou. Poradíme vám s výběrem<?= cfg('site_phone') ? ' telefonem i' : '' ?> e-mailem.</p>
      <p class="foot-contact"><?php if (cfg('site_phone')): ?><a href="tel:<?= e(preg_replace('~\s+~', '', cfg('site_phone'))) ?>"><?= e(cfg('site_phone')) ?></a><?php endif; ?><a href="mailto:<?= e(cfg('site_email')) ?>"><?= e(cfg('site_email')) ?></a></p>
    </div>
    <div>
      <p class="foot-h">Nabídka</p>
      <ul>
        <li><a href="<?= e(url('/?kat=telefony')) ?>#katalog">iPhony</a></li>
        <li><a href="<?= e(url('/?kat=prislusenstvi')) ?>#katalog">Příslušenství</a></li>
        <li><a href="<?= e(url('/#srovnani')) ?>">Srovnání modelů</a></li>
      </ul>
    </div>
    <div>
      <p class="foot-h">Nákup</p>
      <ul>
        <li><a href="<?= e(url('info.php#doprava')) ?>">Doprava a platba</a></li>
        <li><a href="<?= e(url('info.php#zaruka')) ?>">Záruka a reklamace</a></li>
        <li><a href="<?= e(url('info.php#vraceni')) ?>">Vrácení do 14 dnů</a></li>
        <li><a href="<?= e(url('podminky.php')) ?>">Obchodní podmínky</a></li>
        <li><a href="<?= e(url('podminky.php#reklamace')) ?>">Reklamační řád</a></li>
        <li><a href="<?= e(url('podminky.php#osobni-udaje')) ?>">Ochrana osobních údajů</a></li>
        <li><a href="<?= e(url('cart.php')) ?>">Košík</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap legal">
    <p><?= e(cfg('company')) ?></p>
    <p>iPhone, MagSafe a AirTag jsou ochranné známky společnosti Apple Inc. Obchod není provozován společností Apple.</p>
  </div>
</footer>
<script src="<?= e(url('assets/js/app.js')) ?>?v=<?= $js ?>" defer></script>
</body>
</html>
<?php
}
