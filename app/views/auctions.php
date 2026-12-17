<div class="wrap">
<nav class="crumbs"><a href="<?= url('') ?>">Úvod</a><span>Aukce</span></nav>
<header class="page-head"><h1>Aukce</h1><p class="lead">Online aukce s automatickým přihazováním. Položky se uzavírají postupně, příhoz v posledních dvou minutách prodlužuje konec o další dvě minuty.</p></header>
<?php if (!$auctions): ?><div class="empty"><h2>Zatím nemáme vypsanou žádnou aukci</h2><p>Termín příští aukce zveřejníme s předstihem.</p></div><?php endif; ?>
<div class="auction-list">
<?php foreach ($auctions as $a): $s = auction_state($a); $n = (int)val('SELECT COUNT(*) FROM lots WHERE auction_id=?', [$a['id']]); $cover = row('SELECT images FROM lots WHERE auction_id=? ORDER BY lot_no LIMIT 1', [$a['id']]); ?>
  <article class="auction-row state-<?= $s ?>">
    <div class="ar-img"><?php if ($cover): ?><img src="<?= img_url(json_decode($cover['images'], true)[0] ?? null) ?>" alt="" width="160" height="160" loading="lazy"><?php else: ?><span class="ar-no"><?= (int)$a['no'] ?></span><?php endif; ?></div>
    <div><p class="eyebrow">Aukce č. <?= (int)$a['no'] ?> · <span class="tag tag-<?= $s === 'live' ? 'live' : 'muted' ?>"><?= auction_state_label($s) ?></span></p>
      <h2><a href="<?= url('aukce/' . $a['no']) ?>"><?= e($a['title']) ?></a></h2><p><?= e($a['intro']) ?></p>
      <p class="muted small">Zahájení <?= dt($a['starts_at']) ?> · první položky končí <?= dt($a['ends_at']) ?> · <?= $n ?> <?= plural($n, 'položka', 'položky', 'položek') ?></p></div>
    <div class="ar-cta"><a class="btn<?= $s === 'live' ? ' btn-gold' : ' btn-ghost' ?>" href="<?= url('aukce/' . $a['no']) ?>"><?= $s === 'live' ? 'Dražit' : ($s === 'upcoming' ? 'Náhled katalogu' : 'Výsledky') ?></a></div>
  </article>
<?php endforeach; ?>
</div></div>
