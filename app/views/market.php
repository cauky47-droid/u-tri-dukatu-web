<?php
$months = [1 => 'leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
$fmtDate = function (string $d) use ($months): string {
  $p = explode('-', $d);
  return count($p) === 3 ? (int)$p[2] . '. ' . (int)$p[1] . '. ' . $p[0] : $months[(int)$p[1]] . ' ' . $p[0];
};
$fmtOrig = function (array $m): string {
  return $m['currency'] === 'CZK' ? '' : number_format((float)$m['price'], fmod((float)$m['price'], 1) ? 2 : 0, ',', "\u{00a0}") . "\u{00a0}" . $m['currency'];
};
?>
<div class="wrap">
<nav class="crumbs"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('aukce') ?>">Aukce</a><span>Výsledky trhu</span></nav>
<header class="page-head"><h1>Výsledky trhu</h1>
  <p class="lead">Přehled vydražených a prodaných zlatých mincí s cenou od 100&nbsp;000&nbsp;Kč – stokoruny Františka Josefa&nbsp;I., svatováclavské dukáty a další ražby. U každé mince uvádíme aukční dům, datum prodeje a dosaženou cenu, ať máte reálnou představu o tom, kolik sběratelé za podobné kusy platí.</p></header>
<?php if (!$items): ?><div class="empty"><h2>Přehled připravujeme</h2></div><?php else: ?>
<div class="mk-list">
<?php foreach ($items as $m): $hasImg = is_file(APP_ROOT . '/images/p/' . $m['img'] . '-480.webp'); ?>
  <article class="mk-row">
    <a class="mk-img<?= $hasImg ? '' : ' mk-noimg' ?>" href="<?= e($hasImg ? img_url($m['img'], 1200) : $m['source']) ?>"<?= $hasImg ? ' target="_blank" rel="noopener"' : ' target="_blank" rel="noopener nofollow"' ?>><img src="<?= e(img_url($hasImg ? $m['img'] : null)) ?>" alt="<?= e($m['title'] . ' ' . $m['grade']) ?>" width="160" height="160" loading="lazy"></a>
    <div class="mk-body">
      <p class="eyebrow"><?= e($m['house']) ?> · <?= e($fmtDate($m['date'])) ?></p>
      <h2><?= e($m['title']) ?></h2>
      <p class="mk-meta"><?= e(trim($m['year'] . ($m['grade'] ? ' · ' . $m['grade'] : ''))) ?></p>
      <p><?= e($m['description']) ?></p>
      <p class="muted small"><a href="<?= e($m['source']) ?>" target="_blank" rel="noopener nofollow">Záznam v aukčním archivu <?= e($m['house']) ?> ↗</a></p>
    </div>
    <div class="mk-price"><span class="lbl">Dosažená cena</span><span class="price"><?= czk($m['czk']) ?></span><?php if ($o = $fmtOrig($m)): ?><span class="lbl"><?= e($o) ?></span><?php endif; ?></div>
  </article>
<?php endforeach; ?>
</div>
<p class="muted small mk-note">Ceny zahraničních aukcí jsou včetně aukční přirážky kupujícího a do korun přepočtené kurzem ČNB ze 7.&nbsp;12.&nbsp;2026 (1&nbsp;USD = 22,444&nbsp;Kč). Údaje a fotografie pocházejí z veřejných archivů uvedených aukčních domů (Heritage Auctions, Classical Numismatic Group, KENDRO) a slouží jako orientační přehled trhu – nejde o položky naší nabídky.</p>
<?php endif; ?>
</div>
