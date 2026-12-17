<?php
$tabs = ['' => 'Přehled', 'objednavky' => 'Objednávky', 'prihozy' => 'Moje příhozy', 'vydrazeno' => 'Vydražené položky', 'sledovane' => 'Sledované', 'udaje' => 'Osobní údaje'];
$uid = (int)$u['id'];
$won = rows('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id WHERE l.closed=1 AND l.winner_id=? ORDER BY l.ends_at DESC', [$uid]);
$wonOpen = array_filter($won, function ($l) { return !$l['order_id']; });
function lot_rows(array $lots, array $u): string {
  if (!$lots) return '<div class="empty small"><p>Zatím zde nic není. <a href="' . url('aukce') . '">Prohlédnout aukce</a></p></div>';
  $o = '<table class="cart-table compact"><thead><tr><th colspan="2">Položka</th><th>Stav</th><th class="r">Cena</th></tr></thead><tbody>';
  foreach ($lots as $l) { $st = lot_state($l, $u);
    $lab = $st['closed'] ? ($st['you'] === 'won' ? '<span class="tag tag-ok">Vydraženo</span>' : '<span class="tag tag-muted">Skončeno</span>') : ['leading' => '<span class="tag tag-ok">Vedete</span>', 'outbid' => '<span class="tag tag-warn">Přehozeno</span>'][$st['you']] ?? '<span class="tag tag-muted">Sledujete</span>';
    $o .= '<tr><td class="c-img"><img src="' . img_url(lot_images($l)[0] ?? null) . '" alt="" width="56" height="56"></td><td><a href="' . e(lot_url($l)) . '">' . (int)$l['lot_no'] . ' · ' . e($l['title']) . '</a>' . ($st['yourMax'] ? '<small class="muted">Vaše maximum ' . czk($st['yourMax']) . '</small>' : '') . (!$st['closed'] ? '<small class="muted">Končí <span class="countdown" data-end="' . $st['endsTs'] . '"></span></small>' : '') . '</td><td>' . $lab . '</td><td class="r">' . czk($st['price']) . '</td></tr>'; }
  return $o . '</tbody></table>';
}
?>
<div class="wrap account">
<aside class="acc-nav"><p class="acc-hello"><b><?= e($u['name'] ?: $u['email']) ?></b><small>Přezdívka v aukcích: <?= e($u['alias']) ?></small></p><nav><ul>
<?php foreach ($tabs as $k => $l): ?><li><a href="<?= url('ucet' . ($k ? '/' . $k : '')) ?>"<?= $tab === $k ? ' aria-current="page"' : '' ?>><?= $l ?><?= $k === 'vydrazeno' && $wonOpen ? ' <b class="cnt">' . count($wonOpen) . '</b>' : '' ?></a></li><?php endforeach; ?>
</ul></nav><form method="post" action="<?= url('odhlaseni') ?>"><?= csrf_field() ?><button class="linkbtn">Odhlásit se</button></form></aside>
<section class="acc-main">
<?php if ($tab === ''): $orders = rows('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 3', [$uid]); ?>
  <h1>Můj účet</h1>
  <?php if (!profile_complete($u)): ?><p class="note">Pro dražení doplňte <a href="<?= url('ucet/udaje') ?>">adresu a telefon</a>.</p><?php endif; ?>
  <?php if ($wonOpen): ?><p class="note note-gold">Máte <?= count($wonOpen) ?> <?= plural(count($wonOpen), 'vydraženou položku', 'vydražené položky', 'vydražených položek') ?> k objednání. <a href="<?= url('ucet/vydrazeno') ?>">Dokončit objednávku</a></p><?php endif; ?>
  <div class="acc-cards"><a href="<?= url('ucet/objednavky') ?>"><b><?= (int)val('SELECT COUNT(*) FROM orders WHERE user_id=?', [$uid]) ?></b>objednávek</a><a href="<?= url('ucet/prihozy') ?>"><b><?= (int)val('SELECT COUNT(DISTINCT lot_id) FROM maxbids WHERE user_id=?', [$uid]) ?></b>položek s příhozem</a><a href="<?= url('ucet/vydrazeno') ?>"><b><?= count($won) ?></b>vydražených</a></div>
  <h2>Poslední objednávky</h2>
  <?php $tab = 'objednavky'; $list = $orders; include __DIR__ . '/account-orders.php'; ?>
<?php elseif ($tab === 'objednavky'): $list = rows('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC', [$uid]); ?>
  <h1>Objednávky</h1><?php include __DIR__ . '/account-orders.php'; ?>
<?php elseif ($tab === 'prihozy'): ?>
  <h1>Moje příhozy</h1><?= lot_rows(rows('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id WHERE l.id IN (SELECT lot_id FROM maxbids WHERE user_id=?) ORDER BY l.closed, l.ends_at', [$uid]), $u) ?>
<?php elseif ($tab === 'sledovane'): ?>
  <h1>Sledované položky</h1><?= lot_rows(rows('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id JOIN watchlist w ON w.lot_id=l.id WHERE w.user_id=? ORDER BY l.closed, l.ends_at', [$uid]), $u) ?>
<?php elseif ($tab === 'vydrazeno'): ?>
  <h1>Vydražené položky</h1>
  <?php if (!$won): ?><div class="empty small"><p>Zatím jste nic nevydražili. <a href="<?= url('aukce') ?>">Aktuální aukce</a></p></div><?php else: ?>
  <p class="muted">Cena zahrnuje aukční přirážku <?= (int)premium_pct() ?> %. Vydražené položky přidejte do košíku a zvolte dopravu a platbu jako u běžného nákupu.</p>
  <table class="cart-table compact"><tbody><?php foreach ($won as $l): ?><tr><td class="c-img"><img src="<?= img_url(lot_images($l)[0] ?? null) ?>" alt="" width="56" height="56"></td><td><a href="<?= e(lot_url($l)) ?>"><?= e($l['title']) ?></a><small class="muted">Aukce č. <?= (int)$l['auction_no'] ?>, položka <?= (int)$l['lot_no'] ?> · příklep <?= czk($l['hammer_czk']) ?></small></td><td class="r"><b><?= czk(lot_total_price($l)) ?></b></td>
  <td class="r"><?php if ($l['order_id']): $oc = val('SELECT code FROM orders WHERE id=?', [$l['order_id']]); ?><a href="<?= url('objednavka/' . $oc) ?>">Objednávka <?= e($oc) ?></a><?php elseif (isset(cart()['l:' . $l['id']])): ?><a class="btn btn-sm btn-ghost" href="<?= url('kosik') ?>">V košíku</a><?php else: ?><form method="post" action="<?= url('ajax/vydrazeno') ?>"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$l['id'] ?>"><button class="btn btn-sm btn-gold">Do košíku</button></form><?php endif; ?></td></tr><?php endforeach; ?></tbody></table><?php endif; ?>
<?php elseif ($tab === 'udaje'): ?>
  <h1>Osobní údaje</h1>
  <form method="post" class="form-col" novalidate><?= csrf_field() ?><input type="hidden" name="next" value="<?= e($_GET['next'] ?? '') ?>">
  <fieldset><legend>Kontakt</legend><p class="muted small">E-mail: <b><?= e($u['email'] ?: $u['login']) ?></b></p><div class="row2"><?= field('name', 'Jméno a příjmení', $u['name'], $errors, ['required' => true]) ?><?= field('phone', 'Telefon', $u['phone'], $errors, ['type' => 'tel', 'required' => true]) ?></div>
  <?= field('alias', 'Přezdívka v aukcích', $u['alias'], $errors, ['required' => true, 'maxlength' => 24, 'hint' => 'Zobrazuje se ostatním v historii příhozů.']) ?></fieldset>
  <fieldset><legend>Adresa</legend><?= field('street', 'Ulice a číslo popisné', $u['street'], $errors, ['required' => true, 'autocomplete' => 'street-address']) ?><div class="row2 zipcity"><?= field('zip', 'PSČ', $u['zip'], $errors, ['required' => true]) ?><?= field('city', 'Město', $u['city'], $errors, ['required' => true]) ?></div></fieldset>
  <fieldset><legend>Firma (nepovinné)</legend><?= field('company', 'Název firmy', $u['company'], $errors) ?><div class="row2"><?= field('ico', 'IČO', $u['ico'], $errors) ?><?= field('dic', 'DIČ', $u['dic'], $errors) ?></div></fieldset>
  <fieldset><legend>Změna hesla</legend><?= field('password', 'Nové heslo', '', $errors, ['type' => 'password', 'autocomplete' => 'new-password', 'hint' => 'Vyplňte jen pokud chcete heslo změnit.']) ?></fieldset>
  <button class="btn btn-lg">Uložit údaje</button></form>
<?php endif; ?>
</section></div>
