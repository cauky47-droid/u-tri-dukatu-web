<?php
$eras = ['stredovek' => ['Středověk', 'Pražské groše a gotické dukáty', 0, 1499], 'baroko' => ['17. a 18. století', 'Tolary Leopolda I., dukáty Karla VI. a Marie Terezie', 1500, 1799],
  'monarchie' => ['Rakousko-Uhersko', 'Zlaté ražby Františka Josefa I.', 1800, 1918], 'republika' => ['První republika', 'Svatováclavské dukáty 1923–1938', 1919, 1950]];
$by = []; foreach ($lots as $l) { $y = (int)preg_replace('/\D.*/', '', $l['yr']); foreach ($eras as $k => $er) if ($y >= $er[2] && $y <= $er[3]) { $by[$k][] = $l; break; } }
$sold = array_filter($lots, function ($l) { return $l['st']['hasBids']; });
$top = $sold ? max(array_map(function ($l) { return $l['st']['price']; }, $sold)) : 0;
$auctions = []; foreach ($lots as $l) $auctions[$l['auction_no']] = $l['auction_title'];
?>
<div class="wrap">
<nav class="crumbs" aria-label="Drobečková navigace"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('obchod') ?>">Obchod</a><span>Historické mince</span></nav>
<header class="page-head"><p class="eyebrow">Výsledky proběhlých aukcí</p><h1>Historické mince</h1><p class="lead"><?= e($cat['intro']) ?></p></header>
<?php if (!$lots): ?>
<div class="empty"><h2>Zatím žádné vydražené historické mince</h2><p>Výsledky se zde objeví po skončení první aukce. <a href="<?= url('aukce') ?>">Přehled aukcí</a></p></div>
<?php else: ?>
<dl class="hist-stats">
  <div><dt>Položek</dt><dd><?= count($lots) ?></dd></div>
  <div><dt>Prodáno</dt><dd><?= count($sold) ?> <small>(<?= round(count($sold) / count($lots) * 100) ?> %)</small></dd></div>
  <div><dt>Nejvyšší cena</dt><dd><?= czk($top) ?></dd></div>
  <div><dt>Aukce</dt><dd><?php foreach ($auctions as $no => $t): ?><a href="<?= url('aukce/' . $no) ?>">č. <?= (int)$no ?></a> <?php endforeach; ?></dd></div>
</dl>
<nav class="era-nav" aria-label="Období"><?php foreach ($eras as $k => $er) if (!empty($by[$k])): ?><a href="#<?= $k ?>"><?= e($er[0]) ?> <span><?= count($by[$k]) ?></span></a><?php endif; ?></nav>
<?php foreach ($eras as $k => $er) if (!empty($by[$k])): ?>
<section class="era" id="<?= $k ?>"><header><h2><?= e($er[0]) ?></h2><p><?= e($er[1]) ?></p></header>
<div class="grid"><?php foreach ($by[$k] as $l) echo lot_card($l); ?></div></section>
<?php endif; ?>
<aside class="note hist-cta"><b>Máte doma historické mince?</b> Rádi je oceníme a zařadíme do příští aukce. <a href="<?= url('stranka/vykup') ?>">Výkup a aukční prodej</a></aside>
<?php endif; ?>
</div>
