<?php $s = auction_state($a); $qs = $_GET; unset($qs['route']); ?>
<div class="wrap">
<nav class="crumbs"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('aukce') ?>">Aukce</a><span>Aukce č. <?= (int)$a['no'] ?></span></nav>
<header class="auction-head"><div><p class="eyebrow">Aukce č. <?= (int)$a['no'] ?> · <span class="tag tag-<?= $s === 'live' ? 'live' : 'muted' ?>"><?= auction_state_label($s) ?></span></p><h1><?= e($a['title']) ?></h1><p class="lead"><?= e($a['intro']) ?></p></div>
<dl class="auction-facts"><div><dt><?= $s === 'upcoming' ? 'Začátek' : 'Zahájena' ?></dt><dd><?= dt($a['starts_at']) ?></dd></div><div><dt>Uzavírání položek</dt><dd>od <?= dt($a['ends_at']) ?></dd></div><div><dt>Aukční přirážka</dt><dd><?= (int)premium_pct() ?> %</dd></div>
<?php if ($s === 'live'): ?><div><dt>Do konce první položky</dt><dd class="countdown big" data-end="<?= strtotime($a['ends_at']) ?>"></dd></div><?php endif; ?></dl></header>
<?php if (!current_user() && $s !== 'closed'): ?><p class="note">Pro dražení se <a href="<?= url('prihlaseni?next=' . rawurlencode(url('aukce/' . $a['no']))) ?>">přihlaste</a> nebo si <a href="<?= url('registrace') ?>">založte účet</a> – trvá to minutu. <a href="<?= url('stranka/jak-drazit') ?>">Jak dražit?</a></p><?php endif; ?>
<form class="lot-filter" method="get">
  <input type="search" name="q" value="<?= e($f['q']) ?>" placeholder="Hledat v katalogu aukce" aria-label="Hledat v katalogu aukce">
  <select name="kategorie" aria-label="Kategorie"><option value="">Všechny kategorie</option><?php foreach (categories() as $c): ?><option value="<?= e($c['slug']) ?>"<?= $f['cat'] === $c['slug'] ? ' selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?></select>
  <select name="stav" aria-label="Stav"><option value="">Všechny položky</option><option value="bez"<?= $f['stav'] === 'bez' ? ' selected' : '' ?>>Bez příhozu</option><?php if (current_user()): ?><option value="moje"<?= $f['stav'] === 'moje' ? ' selected' : '' ?>>Moje příhozy</option><?php endif; ?></select>
  <select name="razeni" aria-label="Řazení"><option value="">Podle čísla položky</option><option value="cena"<?= $f['razeni'] === 'cena' ? ' selected' : '' ?>>Vyvolávací cena ↑</option><option value="cena-desc"<?= $f['razeni'] === 'cena-desc' ? ' selected' : '' ?>>Vyvolávací cena ↓</option><option value="konec"<?= $f['razeni'] === 'konec' ? ' selected' : '' ?>>Nejdříve končící</option></select>
  <button class="btn btn-sm">Zobrazit</button>
</form>
<?php if (!$lots): ?><div class="empty"><h2><?= ($f['q'] || $f['cat'] || $f['stav']) ? 'Filtru neodpovídá žádná položka' : 'Katalog aukce připravujeme' ?></h2><p><?= ($f['q'] || $f['cat'] || $f['stav']) ? '<a href="' . url('aukce/' . $a['no']) . '">Zobrazit všechny položky</a>' : 'Položky zveřejníme nejpozději týden před zahájením.' ?></p></div>
<?php else: ?><div class="grid"><?php foreach ($lots as $l) echo lot_card($l); ?></div><?php endif; ?>
</div>
