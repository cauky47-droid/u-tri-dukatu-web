<?php
$featured = rows('SELECT * FROM products WHERE active=1 AND featured=1 AND stock>0 ORDER BY id DESC LIMIT 8');
$a = row("SELECT * FROM auctions WHERE published=1 AND ends_at>? ORDER BY starts_at LIMIT 1", [db_now()]);
$lots = [];
if ($a) { $lots = rows('SELECT * FROM lots WHERE auction_id=? AND closed=0 ORDER BY lot_no LIMIT 4', [$a['id']]); foreach ($lots as &$l) { $l['auction_no'] = $a['no']; $l['st'] = lot_state($l, current_user()); } unset($l); $as = auction_state($a); }
?>
<section class="hero"><div class="wrap hero-in">
  <div class="hero-text">
    <p class="eyebrow">Numismatický e-shop a online aukce</p>
    <h1>Zlaté mince, dukáty a&nbsp;aukce pro sběratele</h1>
    <p class="lead">Pamětní mince ČNB, sběratelské ražby České mincovny a certifikované dukáty. Každý kus osobně kontrolujeme a odesíláme pojištěně.</p>
    <p class="hero-cta"><a class="btn btn-gold" href="<?= url('obchod') ?>">Prohlédnout nabídku</a><?php if ($a): ?> <a class="btn btn-outline-light" href="<?= url('aukce/' . $a['no']) ?>"><?= $as === 'live' ? 'Dražit v aukci č. ' . $a['no'] : 'Aukce č. ' . $a['no'] ?></a><?php endif; ?></p>
  </div>
  <figure class="hero-img"><img src="<?= img_url('knize-vaclav-10000-kc-2025-proof-1', 1200) ?>" alt="Zlatá mince Kníže Václav 10 000 Kč, proof" width="560" height="560" fetchpriority="high"></figure>
</div></section>
<section class="usp wrap"><ul>
  <li><b>Garance pravosti</b><span>Originální etue a certifikáty</span></li>
  <li><b>Pojištěná doprava</b><span>Zdarma od <?= czk(setting('free_shipping_from')) ?></span></li>
  <li><b>Zásilkovna i kurýr</b><span>Diskrétní balení, doručení do 2 dnů</span></li>
  <li><b>Výkup a konsignace</b><span>Férová nabídka do 24 hodin</span></li>
</ul></section>
<section class="wrap section"><div class="sec-head"><h2>Kategorie</h2></div><div class="cat-grid">
<?php $covers = ['zlate-mince-cnb' => 'tabor-5000-kc-2025-proof-1', 'sberatelske-razby' => 'freddie-mercury-1-2-oz-proof-1', 'dukaty' => 'dukat-sv-vaclav-2024-standard-1', 'historicke-mince' => 'historie-7082479129-1'];
foreach (categories() as $c): $h = $c['slug'] === 'historicke-mince'; $n = (int)val($h ? 'SELECT COUNT(*) FROM lots WHERE closed=1 AND category=?' : 'SELECT COUNT(*) FROM products WHERE active=1 AND category=?', [$c['slug']]); ?>
  <a class="cat-tile" href="<?= url('obchod/' . $c['slug']) ?>"><img src="<?= img_url($covers[$c['slug']] ?? null) ?>" alt="" loading="lazy" width="480" height="480"><span><b><?= e($c['name']) ?></b><small><?= $n ?> <?= plural($n, 'položka', 'položky', 'položek') ?><?= $h ? ' · výsledky aukcí' : '' ?></small></span></a>
<?php endforeach; ?>
</div></section>
<?php if ($lots): ?>
<section class="band"><div class="wrap section">
  <div class="sec-head"><div><p class="eyebrow">Aukce č. <?= (int)$a['no'] ?> · <?= auction_state_label($as) ?></p><h2><?= e($a['title']) ?></h2></div><a class="more" href="<?= url('aukce/' . $a['no']) ?>">Celý katalog aukce →</a></div>
  <div class="grid"><?php foreach ($lots as $l) echo lot_card($l); ?></div>
</div></section>
<?php endif; ?>
<section class="wrap section"><div class="sec-head"><h2>Doporučujeme</h2><a class="more" href="<?= url('obchod') ?>">Celá nabídka →</a></div>
<div class="grid"><?php foreach ($featured as $p) echo product_card($p); ?></div></section>
<section class="wrap section about"><div><h2>Obchod se sběratelským zlatem</h2><p>U Tří dukátů je numismatický obchod společnosti <?= e(setting('company')) ?>. Nabízíme novinky České národní banky a České mincovny i starší ročníky, které už v emisní ceně nekoupíte. V pravidelných online aukcích můžete získat kompletní série nebo vzácnější kusy.</p><p><a href="<?= url('stranka/o-nas') ?>">Více o nás</a> · <a href="<?= url('stranka/jak-drazit') ?>">Jak funguje aukce</a></p></div></section>
