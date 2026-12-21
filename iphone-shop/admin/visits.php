<?php
require __DIR__ . '/_auth.php';
require_admin();

$ranges = [1 => 'Dnes', 7 => '7 dní', 30 => '30 dní', 90 => '90 dní'];
$dny = (int)($_GET['dny'] ?? 7);
if (!isset($ranges[$dny])) $dny = 7;
$ip = trim((string)($_GET['ip'] ?? ''));
$ip = filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '';
$od = $dny === 1 ? date('Y-m-d 00:00:00') : ago($dny * 86400);

$where = 'ts >= ?';
$args = [$od];
if ($ip !== '') { $where .= ' AND ip = ?'; $args[] = $ip; }

$err = '';
$sum = ['n' => 0, 'ips' => 0, 'sids' => 0];
$days = $pages = $refs = $topIps = $last = [];
try {
    $sum = q("SELECT COUNT(*) AS n, COUNT(DISTINCT ip) AS ips, COUNT(DISTINCT sid) AS sids FROM visits WHERE $where", $args)->fetch();
    $days = q("SELECT SUBSTR(ts, 1, 10) AS d, COUNT(*) AS n, COUNT(DISTINCT ip) AS ips FROM visits WHERE $where GROUP BY d ORDER BY d DESC LIMIT 90", $args)->fetchAll();
    $pages = q("SELECT path, COUNT(*) AS n, COUNT(DISTINCT ip) AS ips FROM visits WHERE $where GROUP BY path ORDER BY n DESC LIMIT 15", $args)->fetchAll();
    $refs = q("SELECT ref, COUNT(*) AS n FROM visits WHERE $where AND ref <> '' GROUP BY ref ORDER BY n DESC LIMIT 10", $args)->fetchAll();
    $topIps = q("SELECT ip, COUNT(*) AS n, MAX(ts) AS last, MAX(ua) AS ua FROM visits WHERE $where GROUP BY ip ORDER BY n DESC LIMIT 15", $args)->fetchAll();
    $last = q("SELECT * FROM visits WHERE $where ORDER BY id DESC LIMIT 300", $args)->fetchAll();
} catch (Throwable $e) {
    $err = is_sqlite() ? 'Tabulka návštěv se ještě nevytvořila – otevřete jednou web obchodu a obnovte tuto stránku.' : 'Na MySQL spusťte jednou soubor update_v7_mysql.sql (phpMyAdmin → SQL).';
}

$link = function ($d, $i = null) use ($ip) {
    $q = ['dny' => $d];
    $i = $i ?? $ip;
    if ($i !== '') $q['ip'] = $i;
    return url('admin/visits.php?' . http_build_query($q));
};
$short = function ($p) {
    $p = preg_replace('~^.*?/iphone/~', '/', $p);
    return rawurldecode($p);
};
$maxDay = $days ? max(array_column($days, 'n')) : 1;

admin_header('Návštěvnost', 'visits.php');
?>
<div class="page-h"><h1>Návštěvnost<?= $ip !== '' ? ' – IP ' . e($ip) : '' ?></h1></div>
<nav class="tabs" aria-label="Období">
  <?php foreach ($ranges as $d => $l): ?>
  <a href="<?= e($link($d)) ?>"<?= $dny === $d ? ' aria-current="page"' : '' ?>><?= e($l) ?></a>
  <?php endforeach; ?>
</nav>
<form class="search" method="get" action="<?= e(url('admin/visits.php')) ?>" role="search">
  <input type="hidden" name="dny" value="<?= $dny ?>">
  <label class="sr" for="vip">IP adresa</label>
  <input id="vip" type="search" name="ip" value="<?= e($ip) ?>" placeholder="Filtrovat podle IP adresy" inputmode="decimal">
  <button class="b b-ghost" type="submit">Filtrovat</button>
  <?php if ($ip !== ''): ?><a href="<?= e($link($dny, '')) ?>">Zrušit filtr</a><?php endif; ?>
</form>

<?php if ($err): ?>
  <div class="panel empty-s"><p><?= e($err) ?></p></div>
<?php elseif (!(int)$sum['n']): ?>
  <div class="panel empty-s"><p>Za zvolené období žádné návštěvy. Roboti a vaše vlastní návštěvy (přihlášený admin) se nepočítají.</p></div>
<?php else: ?>
<div class="kpis">
  <div class="kpi"><span>Zobrazení stránek</span><strong><?= (int)$sum['n'] ?></strong></div>
  <div class="kpi"><span>Unikátní IP</span><strong><?= (int)$sum['ips'] ?></strong></div>
  <div class="kpi"><span>Návštěvy (relace)</span><strong><?= (int)$sum['sids'] ?></strong></div>
  <div class="kpi"><span>Stránek na návštěvu</span><strong><?= $sum['sids'] ? number_format($sum['n'] / $sum['sids'], 1, ',', '') : '–' ?></strong></div>
</div>

<div class="cols">
  <section class="panel">
    <div class="panel-h"><h2>Po dnech</h2></div>
    <table class="t">
      <thead><tr><th>Den</th><th>Zobrazení</th><th class="r">IP</th></tr></thead>
      <tbody>
      <?php foreach ($days as $d): ?>
        <tr><td class="nowrap"><?= e(['ne','po','út','st','čt','pá','so'][(int)date('w', strtotime($d['d']))] . ' ' . date('j. n.', strtotime($d['d']))) ?></td>
          <td><span style="display:inline-block;height:8px;border-radius:4px;background:#0071e3;vertical-align:middle;width:<?= max(2, round($d['n'] / $maxDay * 140)) ?>px"></span> <?= (int)$d['n'] ?></td>
          <td class="r"><?= (int)$d['ips'] ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>Nejčastější IP</h2></div>
    <table class="t">
      <thead><tr><th>IP</th><th>Zařízení</th><th class="r">Zobr.</th></tr></thead>
      <tbody>
      <?php foreach ($topIps as $r): ?>
        <tr><td><a href="<?= e($link($dny, $r['ip'])) ?>"><?= e($r['ip']) ?></a><br><span class="muted small"><?= e(date('j. n. H:i', strtotime($r['last']))) ?></span></td>
          <td class="small"><?= e(ua_label((string)$r['ua'])) ?></td><td class="r"><?= (int)$r['n'] ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>Nejnavštěvovanější stránky</h2></div>
    <table class="t">
      <thead><tr><th>Stránka</th><th class="r">Zobr.</th><th class="r">IP</th></tr></thead>
      <tbody>
      <?php foreach ($pages as $r): ?>
        <tr><td class="trunc" title="<?= e($short($r['path'])) ?>"><?= e($short($r['path'])) ?></td><td class="r"><?= (int)$r['n'] ?></td><td class="r"><?= (int)$r['ips'] ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>Odkud přišli</h2></div>
    <?php if (!$refs): ?><p class="empty-s">Zatím jen přímé návštěvy (zadaná adresa, záložka, aplikace).</p><?php else: ?>
    <table class="t">
      <thead><tr><th>Zdroj</th><th class="r">Zobr.</th></tr></thead>
      <tbody>
      <?php foreach ($refs as $r): ?>
        <tr><td class="trunc" title="<?= e($r['ref']) ?>"><?= e(preg_replace('~^https?://(www\.)?~', '', $r['ref'])) ?></td><td class="r"><?= (int)$r['n'] ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <?php endif; ?>
  </section>
</div>

<h2 style="margin-top:1.5rem">Poslední návštěvy</h2>
<div class="panel p0 t-scroll">
<table class="t">
  <thead><tr><th>Čas</th><th>IP</th><th>Stránka</th><th>Odkud</th><th>Zařízení</th></tr></thead>
  <tbody>
  <?php foreach ($last as $v): ?>
    <tr>
      <td class="nowrap"><?= e(date('j. n. H:i:s', strtotime($v['ts']))) ?></td>
      <td class="nowrap"><a href="<?= e($link($dny, $v['ip'])) ?>"><?= e($v['ip']) ?></a></td>
      <td class="trunc" title="<?= e($short($v['path'])) ?>"><?= e($short($v['path'])) ?></td>
      <td class="trunc small muted" title="<?= e((string)$v['ref']) ?>"><?= e(preg_replace('~^https?://(www\.)?~', '', (string)$v['ref'])) ?: '–' ?></td>
      <td class="small nowrap" title="<?= e((string)$v['ua']) ?>"><?= e(ua_label((string)$v['ua'])) ?></td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
</div>
<p class="muted small">Ukládá se IP, stránka, zdroj a prohlížeč; data se drží 180 dní. Roboti a přihlášený admin se nezapočítávají.</p>
<?php endif;
admin_footer();
