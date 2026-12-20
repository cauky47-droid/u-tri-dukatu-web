<?php $u = current_user(); $cc = cart_count(); $live = row("SELECT no FROM auctions WHERE published=1 AND starts_at<=? AND ends_at>? ORDER BY ends_at LIMIT 1", [db_now(), db_now()]); ?>
<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title ?? '') ?> | <?= e(setting('shop_name')) ?></title>
<meta name="description" content="<?= e($metaDesc ?? 'Zlaté pamětní mince ČNB, dukáty a sběratelské ražby. Online aukce numismatiky a výkup mincí.') ?>">
<?php if (!empty($noindex)): ?><meta name="robots" content="noindex"><?php endif; ?>
<?php $origin = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
$canon = $origin . strtok($_SERVER['REQUEST_URI'] ?? '/', '?'); $og = $origin . ($ogImage ?? asset('brand/og-default.jpg'));
$ogDesc = $metaDesc ?? 'Zlaté pamětní mince ČNB, dukáty a sběratelské ražby. Online aukce numismatiky a výkup mincí.'; ?>
<link rel="canonical" href="<?= e($canon) ?>">
<meta property="og:site_name" content="<?= e(setting('shop_name')) ?>"><meta property="og:locale" content="cs_CZ">
<meta property="og:type" content="<?= e($ogType ?? 'website') ?>"><meta property="og:url" content="<?= e($canon) ?>">
<meta property="og:title" content="<?= e($title ?? setting('shop_name')) ?>"><meta property="og:description" content="<?= e($ogDesc) ?>">
<meta property="og:image" content="<?= e($og) ?>">
<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="<?= e($title ?? setting('shop_name')) ?>">
<?php if (!empty($ogPrice)): ?><meta property="product:price:amount" content="<?= (int)$ogPrice ?>"><meta property="product:price:currency" content="CZK"><?php endif; ?>
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="<?= e($title ?? setting('shop_name')) ?>"><meta name="twitter:description" content="<?= e($ogDesc) ?>"><meta name="twitter:image" content="<?= e($og) ?>">
<meta name="theme-color" content="#172c24">
<link rel="icon" type="image/svg+xml" href="<?= url('brand/favicon.svg') ?>">
<link rel="stylesheet" href="<?= asset('assets/css/main.css') ?>">
<script src="<?= asset('assets/js/main.js') ?>" defer></script>
</head>
<body>
<a class="skip" href="#main">Přeskočit na obsah</a>
<div class="topbar"><div class="wrap">
  <span><?= e(setting('hours')) ?></span>
  <span class="tb-right"><?php if (setting('phone')): ?><a href="tel:<?= e(preg_replace('/\s+/', '', setting('phone'))) ?>"><?= e(setting('phone')) ?></a><?php endif; ?><a href="<?= url('stranka/doprava-a-platba') ?>">Doprava zdarma od <?= czk(setting('free_shipping_from')) ?></a></span>
</div></div>
<header class="header"><div class="wrap header-in">
  <button class="nav-toggle" aria-controls="mainnav" aria-expanded="false" aria-label="Menu"><span></span><span></span><span></span></button>
  <a class="logo" href="<?= url('') ?>"><img src="<?= url('brand/u-tri-dukatu-logo.svg') ?>" alt="U Tří dukátů" width="212" height="60"></a>
  <form class="search" action="<?= url('hledat') ?>" role="search"><label class="sr" for="q">Hledat</label><input id="q" name="q" type="search" placeholder="Hledat mince, ročník, motiv…" value="<?= e($_GET['q'] ?? '') ?>"><button aria-label="Hledat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button></form>
  <div class="hd-actions">
    <a class="hd-link" href="<?= url($u ? 'ucet' : 'prihlaseni') ?>"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span><?= $u ? e(mb_strimwidth($u['name'] ?: $u['alias'], 0, 18, '…')) : 'Přihlásit' ?></span></a>
    <a class="hd-link cart-link" href="<?= url('kosik') ?>"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4h2l2.4 11h11L21 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg><span>Košík</span><b class="cart-count" data-cart-count<?= $cc ? '' : ' hidden' ?>><?= $cc ?></b></a>
  </div>
</div>
<nav id="mainnav" class="nav" aria-label="Hlavní navigace"><div class="wrap"><ul>
  <li class="nav-dd"><details><summary>Obchod</summary><ul>
    <li><a href="<?= url('obchod') ?>">Vše v obchodě</a></li>
    <?php foreach (categories() as $c): ?><li><a href="<?= url('obchod/' . $c['slug']) ?>"><?= e($c['name']) ?></a></li><?php endforeach; ?>
  </ul></details></li>
  <?php foreach (['zlate-mince-cnb', 'svatovaclavske-dukaty', 'historicke-mince', 'militaria'] as $sl): $c = categories()[$sl] ?? null; if ($c): ?><li class="nav-top"><a href="<?= url('obchod/' . $sl) ?>"><?= e(['historicke-mince' => 'Středověk a novověk', 'militaria' => 'Militaria'][$sl] ?? $c['name']) ?></a></li><?php endif; endforeach; ?>
  <li><a class="nav-auction" href="<?= url($live ? 'aukce/' . $live['no'] : 'aukce') ?>">Aukce<?= $live ? ' <span class="live-dot">probíhá</span>' : '' ?></a></li>
  <li><a href="<?= url('vysledky-trhu') ?>">Výsledky trhu</a></li>
  <li><a href="<?= url('stranka/vykup') ?>">Výkup</a></li>
  <li><a href="<?= url('stranka/kontakt') ?>">Kontakt</a></li>
</ul></div></nav>
</header>
<?php $sUntil = setting('sale_until'); if ($sUntil && strtotime($sUntil . ' 23:59:59') >= time()): ?>
<div class="promo-bar" role="region" aria-label="<?= e(setting('sale_label') ?: 'Akce') ?>"><div class="wrap"><strong><?= e(setting('sale_label') ?: 'Akce') ?></strong> · sleva i doručení do Vánoc platí pro objednávky do <?= e(setting('xmas_by') ?: dt($sUntil, 'j. n.')) ?></div></div>
<?php endif; ?>
<main id="main">
<?php foreach (flashes() as [$t, $m]): ?><div class="wrap"><p class="flash flash-<?= e($t) ?>" role="status"><?= e($m) ?></p></div><?php endforeach; ?>
<?= $content ?>
</main>
<footer class="footer"><div class="wrap foot-grid">
  <div><img src="<?= url('brand/u-tri-dukatu-logo-svetle.svg') ?>" alt="U Tří dukátů" width="212" height="60" loading="lazy"><p><?= e(setting('company')) ?><br><?= e(setting('address')) ?><br>IČO <?= e(setting('ico')) ?></p></div>
  <div><h3>Nakupování</h3><ul><li><a href="<?= url('stranka/doprava-a-platba') ?>">Doprava a platba</a></li><li><a href="<?= url('stranka/obchodni-podminky') ?>">Obchodní podmínky</a></li><li><a href="<?= url('stranka/reklamace') ?>">Reklamace a vrácení</a></li><li><a href="<?= url('stranka/ochrana-osobnich-udaju') ?>">Ochrana osobních údajů</a></li></ul></div>
  <div><h3>Aukce</h3><ul><li><a href="<?= url('aukce') ?>">Kalendář aukcí</a></li><li><a href="<?= url('vysledky-trhu') ?>">Výsledky trhu</a></li><li><a href="<?= url('stranka/aukcni-rad') ?>">Aukční řád</a></li><li><a href="<?= url('stranka/jak-drazit') ?>">Jak dražit</a></li><li><a href="<?= url('stranka/uschova') ?>">Úschova (escrow)</a></li><li><a href="<?= url('stranka/vykup') ?>">Výkup a konsignace</a></li></ul></div>
  <div><h3>Kontakt</h3><p><?= e(setting('hours')) ?><br><?php if (setting('phone')): ?><a href="tel:<?= e(preg_replace('/\s+/', '', setting('phone'))) ?>"><?= e(setting('phone')) ?></a><br><?php endif; ?><a href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a></p></div>
</div><div class="wrap foot-bottom">© <?= date('Y') ?> <?= e(setting('company')) ?> · Ceny jsou konečné. Investiční zlato je osvobozeno od DPH, u ostatního zboží jsou ceny uvedeny včetně případné DPH.</div></footer>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
</body>
</html>
