<?php $imgs = lot_images($lot); $u = current_user(); $base = url('aukce/' . $a['no'] . '/'); ?>
<div class="wrap">
<nav class="crumbs"><a href="<?= url('') ?>">Úvod</a><a href="<?= url('aukce') ?>">Aukce</a><a href="<?= url('aukce/' . $a['no']) ?>"><?= e($a['title']) ?></a><span>Položka <?= (int)$lot['lot_no'] ?></span></nav>
<div class="lot-nav"><?= $prev ? '<a href="' . e($base . $prev['lot_no'] . '-' . $prev['slug']) . '">← Položka ' . (int)$prev['lot_no'] . '</a>' : '<span></span>' ?><a href="<?= url('aukce/' . $a['no']) ?>">Katalog aukce</a><?= $next ? '<a href="' . e($base . $next['lot_no'] . '-' . $next['slug']) . '">Položka ' . (int)$next['lot_no'] . ' →</a>' : '<span></span>' ?></div>
<div class="detail">
  <div class="gallery" data-gallery>
    <div class="g-main"><span class="lot-no big"><?= (int)$lot['lot_no'] ?></span><a href="<?= img_url($imgs[0] ?? null, 1200) ?>" data-zoom><img src="<?= img_url($imgs[0] ?? null, 1200) ?>" alt="<?= e($lot['title']) ?>" width="600" height="600"></a></div>
    <?php if (count($imgs) > 1): ?><div class="g-thumbs"><?php foreach ($imgs as $i => $im): ?><button type="button" data-src="<?= img_url($im, 1200) ?>" aria-label="Fotografie <?= $i + 1 ?>"<?= $i ? '' : ' aria-current="true"' ?>><img src="<?= img_url($im) ?>" alt="" width="80" height="80" loading="lazy"></button><?php endforeach; ?></div><?php endif; ?>
  </div>
  <div class="d-info" id="prihoz">
    <p class="eyebrow">Aukce · položka <?= (int)$lot['lot_no'] ?></p>
    <h1><?= e($lot['title']) ?></h1>
    <ul class="d-facts"><?php foreach (['Ročník' => $lot['yr'], 'Zachovalost' => $lot['grade'], 'Hmotnost' => grams($lot['weight_g']), 'Odhad' => czk($lot['est_low'], false) . '–' . czk($lot['est_high'])] as $k => $v) if ($v) echo '<li><span>' . $k . '</span>' . e($v) . '</li>'; ?></ul>
    <div class="bidbox" data-lot="<?= (int)$lot['id'] ?>" data-poll="<?= url('ajax/lot/' . $lot['id']) ?>">
      <div class="bb-row"><div><span class="lbl" data-k="label"><?= $st['closed'] ? ($st['hasBids'] ? 'Konečná cena' : 'Neprodáno') : ($st['hasBids'] ? 'Aktuální cena' : 'Vyvolávací cena') ?></span><span class="d-price" data-k="price"><?= czk($st['price']) ?></span><span class="lbl"><span data-k="count"><?= $st['count'] ?></span> příhozů<?= $st['leader'] ? ' · vede <span data-k="leader">' . e($u && $st['you'] === 'leading' ? 'Vy' : $st['leader']) . '</span>' : '' ?></span></div>
        <div class="r"><span class="lbl"><?= $st['notStarted'] ? 'Aukce začíná' : 'Do konce' ?></span><span class="countdown big" data-end="<?= $st['notStarted'] ? strtotime($a['starts_at']) : $st['endsTs'] ?>" data-k="countdown"><?= dt($lot['ends_at']) ?></span><span class="lbl">konec <span data-k="ends"><?= dt($lot['ends_at'], 'j. n. H:i:s') ?></span></span></div></div>
      <p class="you-status" data-k="you"><?= ['leading' => 'Vedete. Vaše maximum: ' . czk($st['yourMax'] ?? 0), 'outbid' => 'Byli jste přehozeni. Vaše maximum ' . czk($st['yourMax'] ?? 0) . ' nestačí.', 'won' => 'Gratulujeme, položku jste vydražili.'][$st['you']] ?? '' ?></p>
      <?php if ($st['closed']): ?>
        <?php if ($st['you'] === 'won' && !$lot['order_id']): ?><form method="post" action="<?= url('ajax/vydrazeno') ?>"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$lot['id'] ?>"><button class="btn btn-gold btn-block">Objednat dopravu a zaplatit</button></form><?php else: ?><p class="muted">Dražba této položky skončila.</p><?php endif; ?>
      <?php elseif ($st['notStarted']): ?><p class="muted">Přihazovat bude možné od <?= dt($a['starts_at']) ?>.</p>
      <?php elseif (!$u): ?><a class="btn btn-gold btn-block" href="<?= url('prihlaseni?next=' . rawurlencode(lot_url($lot))) ?>">Přihlaste se a přihoďte</a><p class="muted small">Nemáte účet? <a href="<?= url('registrace?next=' . rawurlencode(lot_url($lot))) ?>">Registrace zdarma</a></p>
      <?php else: ?>
      <form method="post" class="bidform" data-bidform><?= csrf_field() ?>
        <label for="amount">Vaše maximální nabídka</label>
        <div class="bid-input"><input id="amount" name="amount" inputmode="numeric" value="<?= $st['min'] ?>" data-min="<?= $st['min'] ?>" required><span>Kč</span></div>
        <div class="quick"><?php $x = $st['min']; for ($i = 0; $i < 3; $i++): ?><button type="button" data-amount="<?= $x ?>"><?= czk($x) ?></button><?php $x += bid_step($x); endfor; ?></div>
        <small class="hint">Minimální příhoz <b data-k="min"><?= czk($st['min']) ?></b>. Systém za vás přihazuje o nejnižší krok až do zadaného maxima.</small>
        <label class="check"><input type="checkbox" name="confirm" value="1" required> Beru na vědomí, že příhoz je závazný (k ceně se připočítává přirážka <?= (int)premium_pct() ?> %).</label>
        <button class="btn btn-gold btn-lg btn-block">Přihodit</button>
      </form>
      <?php endif; ?>
      <?php if ($u): ?><form method="post" class="watch"><?= csrf_field() ?><button class="linkbtn" name="watch" value="1"><?= $watch ? '★ Sledujete – zrušit' : '☆ Sledovat položku' ?></button></form><?php endif; ?>
      <?= share_box(lot_url($lot), 'Aukce · položka ' . $lot['lot_no'] . ': ' . $lot['title'], 'a/' . $lot['auction_no'] . '-' . $lot['lot_no']) ?>
    </div>
    <section class="history"><h2>Historie příhozů</h2><ol data-k="history"><?php if (!$history): ?><li class="muted">Zatím bez příhozů – buďte první.</li><?php endif; ?><?php foreach ($history as $h): ?><li><span><?= e($h['who']) ?><?= $h['auto'] ? ' <small>(auto)</small>' : '' ?></span><b><?= czk($h['amount']) ?></b><time><?= e($h['at']) ?></time></li><?php endforeach; ?></ol></section>
  </div>
</div>
<div class="d-tabs"><section><h2>Popis</h2><p><?= nl2br(e($lot['description'])) ?></p></section>
<section><h2>Podmínky</h2><ul class="bul"><li>Ke konečné ceně se připočítává aukční přirážka <?= (int)premium_pct() ?> %.</li><li>Kroky příhozu: do 10 000 Kč po 200 Kč, do 20 000 Kč po 500 Kč, do 50 000 Kč po 1 000 Kč, do 100 000 Kč po 2 000 Kč.</li><li>Vydražené položky zaplatíte do <?= (int)setting('payment_days') ?> dnů od skončení aukce.</li><li><a href="<?= url('stranka/aukcni-rad') ?>">Aukční řád</a></li></ul></section></div>
</div>
