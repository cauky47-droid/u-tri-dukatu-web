<?php
require __DIR__ . '/_auth.php';
require_admin();

$file = __DIR__ . '/../data/settings.json';
$fields = [
    'site_name'          => ['Název obchodu', 'text', 80],
    'company'            => ['Provozovatel (firma, IČO, sídlo)', 'text', 200],
    'site_email'         => ['E-mail obchodu', 'email', 120],
    'notify_email'       => ['E-mail pro upozornění na nové objednávky', 'email', 120],
    'site_phone'         => ['Telefon', 'text', 30],
    'bank_account'       => ['Číslo účtu', 'text', 40],
    'iban'               => ['IBAN', 'text', 40],
    'free_shipping_from' => ['Doprava zdarma od (Kč)', 'number', 8],
];
$saleFields = [
    'percent' => ['Sleva akce v % (0 = vypnuto)', 'number', 3],
    'name'    => ['Název akce', 'text', 60],
    'until'   => ['Akce končí (RRRR-MM-DD HH:MM)', 'text', 16],
    'xmas_by' => ['Doručení do Vánoc při objednávce do (text)', 'text', 30],
];
$err = [];
if (is_post()) {
    csrf_check();
    $out = [];
    foreach ($fields as $k => [$l, $t, $max]) {
        $v = trim((string)($_POST[$k] ?? ''));
        if (mb_strlen($v) > $max) $v = mb_substr($v, 0, $max);
        if ($t === 'email' && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) $err[$k] = 'Neplatný e-mail.';
        $out[$k] = $t === 'number' ? max(0, (int)$v) : $v;
    }
    foreach ($saleFields as $k => [$l, $t, $max]) {
        $v = trim((string)($_POST['sale_' . $k] ?? ''));
        if ($k === 'until' && $v !== '' && strtotime($v) === false) $err['sale_until'] = 'Datum ve tvaru 2026-12-20 23:59.';
        $out['sale'][$k] = $t === 'number' ? max(0, min(90, (int)$v)) : mb_substr($v, 0, $max);
    }
    if ($out['site_name'] === '') $err['site_name'] = 'Vyplňte název obchodu.';
    if (!$err) {
        if (!is_dir(dirname($file))) @mkdir(dirname($file), 0775, true);
        if (@file_put_contents($file, json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX) === false) {
            flash('Nastavení se nepodařilo uložit – složka data/ není zapisovatelná.', 'err');
        } else {
            flash('Nastavení uloženo.');
        }
        redirect('admin/settings.php');
    }
}
$val = function ($k) use ($err) { return is_post() && $err ? (string)($_POST[$k] ?? '') : (string)cfg($k, ''); };
$sval = function ($k) use ($err) { return is_post() && $err ? (string)($_POST['sale_' . $k] ?? '') : (string)(sale_cfg()[$k] ?? ''); };
$fe = function ($k) use ($err) { return isset($err[$k]) ? '<span class="ferr">' . e($err[$k]) . '</span>' : ''; };

admin_header('Nastavení', 'settings.php');
?>
<h1>Nastavení obchodu</h1>
<form method="post" action="<?= e(url('admin/settings.php')) ?>">
  <?= csrf_field() ?>
  <section class="panel narrow">
    <h2>Provozovatel a kontakty</h2>
    <p class="muted">Zobrazuje se v patičce, v kontaktech, v potvrzení objednávky a v e-mailech.</p>
    <?php foreach ($fields as $k => [$l, $t, $max]): ?>
    <label class="f"><span><?= e($l) ?></span><input type="<?= $t ?>" name="<?= $k ?>" value="<?= e($val($k)) ?>" maxlength="<?= $max ?>"<?= isset($err[$k]) ? ' aria-invalid="true"' : '' ?>><?= $fe($k) ?></label>
    <?php endforeach; ?>
    <?php $nt = notify_target(); ?>
    <p class="<?= $nt ? 'muted' : 'ferr' ?>"><?= $nt
      ? 'Upozornění na každou objednávku chodí na <strong>' . e($nt) . '</strong> (přes FormSubmit.co). Po první objednávce přijde z FormSubmit aktivační e-mail – klikněte v něm na <em>Activate Form</em>, jinak další upozornění nedorazí.'
      : 'Upozornění na objednávky se neodesílají – vyplňte e-mail pro upozornění.' ?></p>
  </section>
  <section class="panel narrow">
    <h2>Akce</h2>
    <?php foreach ($saleFields as $k => [$l, $t, $max]): ?>
    <label class="f"><span><?= e($l) ?></span><input type="<?= $t ?>" name="sale_<?= $k ?>" value="<?= e($sval($k)) ?>" maxlength="<?= $max ?>"<?= isset($err['sale_' . $k]) ? ' aria-invalid="true"' : '' ?>><?= $fe('sale_' . $k) ?></label>
    <?php endforeach; ?>
  </section>
  <button class="b" type="submit">Uložit nastavení</button>
</form>
<?php admin_footer();
