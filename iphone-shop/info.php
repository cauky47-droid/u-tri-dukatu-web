<?php
require __DIR__ . '/includes/layout.php';
render_header('Doprava, platba a záruka', 'Jak doručujeme, jak se platí, záruka 24 měsíců a vrácení zboží do 14 dnů.', ['canonical' => '/info.php']);
?>
<div class="wrap narrow prose">
  <h1>Doprava, platba a záruka</h1>

  <h2 id="doprava">Doprava</h2>
  <ul>
    <?php foreach (cfg('shipping') as $k => $o): ?><li><?= e($o[0]) ?> – <?= $o[1] ? e(money($o[1])) : 'zdarma' ?></li><?php endforeach; ?>
  </ul>
  <p>Při nákupu nad <?= e(money(cfg('free_shipping_from'))) ?> je doprava zdarma. Skladové zboží odesíláme obvykle do dvou pracovních dnů.</p>

  <h2 id="platba">Platba</h2>
  <ul>
    <?php foreach (cfg('payment') as $k => $o): ?><li><?= e($o[0]) ?><?= $o[1] ? ' – příplatek ' . e(money($o[1])) : '' ?></li><?php endforeach; ?>
  </ul>

  <h2 id="zaruka">Záruka a reklamace</h2>
  <p>Na nové telefony poskytujeme záruku 24 měsíců, na použité 12 měsíců od převzetí. Celý postup popisuje <a href="<?= e(url('podminky.php#reklamace')) ?>">reklamační řád</a>. Reklamaci můžete uplatnit e-mailem na <a href="mailto:<?= e(cfg('site_email')) ?>"><?= e(cfg('site_email')) ?></a>, v e-mailu uveďte číslo objednávky a popis závady.</p>

  <h2 id="vraceni">Vrácení do 14 dnů</h2>
  <p>Při nákupu na dálku můžete od smlouvy odstoupit do 14 dnů od převzetí zboží, bez udání důvodu. Zboží nám pošlete zpět nepoškozené a kompletní. Peníze vrátíme nejpozději do 14 dnů od odstoupení. Podrobnosti a vzorový formulář najdete v <a href="<?= e(url('podminky.php#odstoupeni')) ?>">obchodních podmínkách</a>.</p>

  <h2 id="kontakt">Kontakt</h2>
  <p><?= e(cfg('company')) ?><br><a href="mailto:<?= e(cfg('site_email')) ?>"><?= e(cfg('site_email')) ?></a><?= cfg('site_phone') ? ' · ' . e(cfg('site_phone')) : '' ?></p>
</div>
<?php render_footer();
