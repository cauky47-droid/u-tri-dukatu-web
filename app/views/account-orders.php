<?php if (!$list): ?><div class="empty small"><p>Zatím žádné objednávky. <a href="<?= url('obchod') ?>">Do obchodu</a></p></div><?php else: ?>
<table class="cart-table compact"><thead><tr><th>Číslo</th><th>Datum</th><th>Stav</th><th class="r">Celkem</th></tr></thead><tbody>
<?php foreach ($list as $o): ?><tr><td><a href="<?= url('objednavka/' . $o['code']) ?>"><?= e($o['code']) ?></a></td><td><?= dt($o['created_at'], 'j. n. Y') ?></td><td><span class="tag tag-<?= $o['status'] === 'stornovana' ? 'warn' : 'ok' ?>"><?= e(status_label($o['status'])) ?></span></td><td class="r"><?= czk($o['total']) ?></td></tr><?php endforeach; ?>
</tbody></table><?php endif; ?>
